import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, requireDb } from '../firebase/firebase.js';
import { generateNextReferenceNumber } from '../utils/referenceGenerator.js';
import {
  normalizeBRNumber,
  normalizeTIN,
  validateIRDReference,
  validateVATNumber,
  validateDate,
} from '../utils/validators.js';
import { assertValidStaff, checkCompanyDuplicate, createCompany } from './companyService.js';
import { recordHistoryEvent } from './historyService.js';
import { createNotification } from './notificationService.js';
import { logAudit } from './auditService.js';

export async function checkDuplicateIrdReference(irdReferenceNumber, excludeAppId = null) {
  const ref = String(irdReferenceNumber || '').trim();
  if (!ref) return null;
  const database = requireDb();
  const snap = await getDocs(
    query(
      collection(database, COLLECTIONS.VTR_APPLICATIONS),
      where('irdDetails.irdReferenceNumber', '==', ref)
    )
  );
  const conflict = snap.docs.find((d) => d.id !== excludeAppId);
  return conflict ? { id: conflict.id, ...conflict.data() } : null;
}

export function subscribeApplications(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTIONS.VTR_APPLICATIONS), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError?.(err)
  );
}

export async function getApplicationById(id) {
  const database = requireDb();
  const snap = await getDoc(doc(database, COLLECTIONS.VTR_APPLICATIONS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

async function resolveOrCreateCompany(companyDetails, existingCompanyId, staff) {
  if (existingCompanyId) {
    return existingCompanyId;
  }
  const dup = await checkCompanyDuplicate({
    brNumber: companyDetails.brNumber,
    tinNumber: companyDetails.tinNumber,
  });
  if (dup.isDuplicate && dup.existing?.id) {
    return dup.existing.id;
  }
  const created = await createCompany(companyDetails, staff);
  return created.id;
}

export async function createVtrApplication(payload, staff, settings = null) {
  assertValidStaff(staff);
  const database = requireDb();

  const irdRef = String(payload.irdDetails?.irdReferenceNumber || '').trim();
  if (irdRef) {
    const dupIrd = await checkDuplicateIrdReference(irdRef);
    if (dupIrd) {
      throw new Error(
        `IRD Reference "${irdRef}" is already used by application ${dupIrd.referenceNumber}.`
      );
    }
  }

  const companyId = await resolveOrCreateCompany(
    payload.companyDetails,
    payload.companyId || null,
    staff
  );

  const refFmt = settings?.referenceFormat || {
    prefix: 'VTR',
    padding: 4,
    includeYear: true,
  };
  const referenceNumber = await generateNextReferenceNumber(database, {
    prefix: refFmt.prefix,
    padding: refFmt.padding,
    includeYear: refFmt.includeYear,
  });

  const status = payload.irdDetails?.applicationStatus || 'Draft';
  const nowIso = new Date().toISOString();

  const record = {
    referenceNumber,
    companyId,
    companyDetails: {
      ...payload.companyDetails,
      brNormalized: normalizeBRNumber(payload.companyDetails.brNumber),
      tinNormalized: normalizeTIN(payload.companyDetails.tinNumber),
    },
    directorDetails: Array.isArray(payload.directorDetails) ? payload.directorDetails : [],
    turnoverDetails: payload.turnoverDetails || {},
    vatDetails: payload.vatDetails || {},
    bankDetails: {
      bankName: String(payload.bankDetails?.bankName || '').trim(),
      branchName: String(payload.bankDetails?.branchName || '').trim(),
      accountNumber: String(payload.bankDetails?.accountNumber || '').trim(),
      accountHolderName: String(payload.bankDetails?.accountHolderName || '').trim(),
    },
    irdDetails: {
      applicationDate: payload.irdDetails?.applicationDate || nowIso.slice(0, 10),
      irdReferenceNumber: irdRef,
      applicationStatus: status,
      approvalDate: payload.irdDetails?.approvalDate || '',
      vatNumber: String(payload.irdDetails?.vatNumber || '').trim(),
      rejectionReason: String(payload.irdDetails?.rejectionReason || '').trim(),
      staffRemarks: String(payload.irdDetails?.staffRemarks || '').trim(),
    },
    declaration: payload.declaration || {},
    documentMetadata: payload.documentMetadata || [],
    status,
    assignedStaffId: staff.staffId,
    assignedStaffName: staff.fullName,
    uploadedByStaffId: staff.staffId,
    uploadedByStaffName: staff.fullName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    submittedAt: status === 'Submitted' || status === 'Pending IRD' ? serverTimestamp() : null,
    approvedAt: status === 'Approved' ? serverTimestamp() : null,
  };

  const docRef = await addDoc(collection(database, COLLECTIONS.VTR_APPLICATIONS), record);

  await recordHistoryEvent({
    applicationId: docRef.id,
    referenceNumber,
    eventType: 'Application Created',
    previousValue: null,
    newValue: `Status: ${status}`,
    staff,
    note: `Created for ${record.companyDetails.companyName}`,
  });

  if (status !== 'Draft') {
    await recordHistoryEvent({
      applicationId: docRef.id,
      referenceNumber,
      eventType: status === 'Approved' ? 'Approval Recorded' : status === 'Rejected' ? 'Rejection Recorded' : 'Status Changed',
      previousValue: 'Draft',
      newValue: status,
      staff,
    });
  }

  await logAudit({
    action: 'APPLICATION_CREATED',
    entityType: 'VTR_APPLICATION',
    entityReference: referenceNumber,
    staff,
    newValue: {
      companyName: record.companyDetails.companyName,
      status,
    },
  });

  await createNotification({
    type: status === 'Approved' ? 'success' : status === 'Rejected' ? 'error' : 'info',
    title: status === 'Submitted' ? 'Application Submitted (Internal Status)' : 'New VTR Application Created',
    message: `${referenceNumber} for ${record.companyDetails.companyName} recorded as "${status}" by ${staff.fullName}.`,
    referenceNumber,
    applicationId: docRef.id,
    staff,
  });

  return { id: docRef.id, ...record };
}

export async function updateVtrApplication(id, payload, staff, previousRecord) {
  assertValidStaff(staff);
  const database = requireDb();

  const irdRef = String(payload.irdDetails?.irdReferenceNumber || '').trim();
  if (irdRef) {
    const dupIrd = await checkDuplicateIrdReference(irdRef, id);
    if (dupIrd) {
      throw new Error(
        `IRD Reference "${irdRef}" is already used by application ${dupIrd.referenceNumber}.`
      );
    }
  }

  const prevStatus = previousRecord?.status || previousRecord?.irdDetails?.applicationStatus || 'Draft';
  const nextStatus = payload.irdDetails?.applicationStatus || prevStatus;
  const prevIrdRef = previousRecord?.irdDetails?.irdReferenceNumber || '';
  const prevVatNum = previousRecord?.irdDetails?.vatNumber || '';
  const nextVatNum = String(payload.irdDetails?.vatNumber || '').trim();

  const updates = {
    companyDetails: {
      ...payload.companyDetails,
      brNormalized: normalizeBRNumber(payload.companyDetails.brNumber),
      tinNormalized: normalizeTIN(payload.companyDetails.tinNumber),
    },
    directorDetails: Array.isArray(payload.directorDetails) ? payload.directorDetails : [],
    turnoverDetails: payload.turnoverDetails || {},
    vatDetails: payload.vatDetails || {},
    bankDetails: {
      bankName: String(payload.bankDetails?.bankName || '').trim(),
      branchName: String(payload.bankDetails?.branchName || '').trim(),
      accountNumber: String(payload.bankDetails?.accountNumber || '').trim(),
      accountHolderName: String(payload.bankDetails?.accountHolderName || '').trim(),
    },
    irdDetails: {
      ...payload.irdDetails,
      irdReferenceNumber: irdRef,
      applicationStatus: nextStatus,
      vatNumber: nextVatNum,
    },
    declaration: payload.declaration || {},
    documentMetadata: payload.documentMetadata || previousRecord?.documentMetadata || [],
    status: nextStatus,
    assignedStaffId: staff.staffId,
    assignedStaffName: staff.fullName,
    updatedAt: serverTimestamp(),
  };

  if (nextStatus === 'Submitted' && prevStatus === 'Draft') {
    updates.submittedAt = serverTimestamp();
  }
  if (nextStatus === 'Approved' && prevStatus !== 'Approved') {
    updates.approvedAt = serverTimestamp();
  }

  await updateDoc(doc(database, COLLECTIONS.VTR_APPLICATIONS, id), updates);

  const refNum = previousRecord?.referenceNumber || id;

  await recordHistoryEvent({
    applicationId: id,
    referenceNumber: refNum,
    eventType: 'Application Updated',
    previousValue: prevStatus,
    newValue: nextStatus,
    staff,
  });

  if (prevIrdRef !== irdRef) {
    await recordHistoryEvent({
      applicationId: id,
      referenceNumber: refNum,
      eventType: 'IRD Reference Updated',
      previousValue: prevIrdRef || 'None',
      newValue: irdRef || 'Cleared',
      staff,
    });
  }

  if (prevVatNum !== nextVatNum && nextVatNum) {
    await recordHistoryEvent({
      applicationId: id,
      referenceNumber: refNum,
      eventType: 'VAT Number Added',
      previousValue: prevVatNum || 'None',
      newValue: nextVatNum,
      staff,
    });
  }

  if (prevStatus !== nextStatus) {
    const eventType =
      nextStatus === 'Approved'
        ? 'Approval Recorded'
        : nextStatus === 'Rejected'
          ? 'Rejection Recorded'
          : 'Status Changed';
    await recordHistoryEvent({
      applicationId: id,
      referenceNumber: refNum,
      eventType,
      previousValue: prevStatus,
      newValue: nextStatus,
      staff,
    });

    await createNotification({
      type: nextStatus === 'Approved' ? 'success' : nextStatus === 'Rejected' ? 'error' : 'info',
      title: `Application ${nextStatus}`,
      message: `${refNum} status changed from "${prevStatus}" to "${nextStatus}" by ${staff.fullName}.`,
      referenceNumber: refNum,
      applicationId: id,
      staff,
    });
  }

  await logAudit({
    action: 'APPLICATION_UPDATED',
    entityType: 'VTR_APPLICATION',
    entityReference: refNum,
    staff,
    previousValue: { status: prevStatus },
    newValue: { status: nextStatus },
  });
}

export async function updateApplicationStatus(
  application,
  {
    newStatus,
    approvalDate = '',
    vatNumber = '',
    rejectionReason = '',
    irdReferenceNumber = '',
    staffRemarks = '',
  },
  staff
) {
  assertValidStaff(staff);
  const database = requireDb();

  if (newStatus === 'Approved') {
    const dateErr = validateDate(approvalDate, {
      required: true,
      allowFuture: false,
      label: 'Approval Date',
      minYear: 2000,
    });
    if (dateErr) throw new Error(dateErr);
    const vatErr = validateVATNumber(vatNumber, { required: true });
    if (vatErr) throw new Error(vatErr);
  }

  if (newStatus === 'Rejected' && !String(rejectionReason || '').trim()) {
    throw new Error('Rejection Reason is required when changing status to Rejected.');
  }

  const trimmedIrd = String(irdReferenceNumber || '').trim();
  if (trimmedIrd) {
    const irdErr = validateIRDReference(trimmedIrd, { required: false });
    if (irdErr) throw new Error(irdErr);
    const dupIrd = await checkDuplicateIrdReference(trimmedIrd, application.id);
    if (dupIrd) {
      throw new Error(
        `IRD Reference "${trimmedIrd}" is already assigned to ${dupIrd.referenceNumber}.`
      );
    }
  }

  const prevStatus = application.status || application.irdDetails?.applicationStatus || 'Draft';
  const prevIrd = application.irdDetails?.irdReferenceNumber || '';
  const prevVat = application.irdDetails?.vatNumber || '';

  const nextIrdDetails = {
    ...(application.irdDetails || {}),
    applicationStatus: newStatus,
    approvalDate: approvalDate || application.irdDetails?.approvalDate || '',
    vatNumber: String(vatNumber || application.irdDetails?.vatNumber || '').trim(),
    rejectionReason: String(rejectionReason || application.irdDetails?.rejectionReason || '').trim(),
    irdReferenceNumber: trimmedIrd || prevIrd,
    staffRemarks: String(staffRemarks ?? application.irdDetails?.staffRemarks ?? '').trim(),
  };

  const updates = {
    status: newStatus,
    irdDetails: nextIrdDetails,
    assignedStaffId: staff.staffId,
    assignedStaffName: staff.fullName,
    updatedAt: serverTimestamp(),
  };

  if (newStatus === 'Submitted' && prevStatus === 'Draft') {
    updates.submittedAt = serverTimestamp();
  }
  if (newStatus === 'Approved') {
    updates.approvedAt = serverTimestamp();
  }

  await updateDoc(doc(database, COLLECTIONS.VTR_APPLICATIONS, application.id), updates);

  const eventType =
    newStatus === 'Approved'
      ? 'Approval Recorded'
      : newStatus === 'Rejected'
        ? 'Rejection Recorded'
        : 'Status Changed';

  await recordHistoryEvent({
    applicationId: application.id,
    referenceNumber: application.referenceNumber,
    eventType,
    previousValue: prevStatus,
    newValue: newStatus,
    staff,
    note: staffRemarks || rejectionReason || '',
  });

  if (nextIrdDetails.irdReferenceNumber !== prevIrd && nextIrdDetails.irdReferenceNumber) {
    await recordHistoryEvent({
      applicationId: application.id,
      referenceNumber: application.referenceNumber,
      eventType: 'IRD Reference Updated',
      previousValue: prevIrd || 'None',
      newValue: nextIrdDetails.irdReferenceNumber,
      staff,
    });
  }

  if (nextIrdDetails.vatNumber !== prevVat && nextIrdDetails.vatNumber) {
    await recordHistoryEvent({
      applicationId: application.id,
      referenceNumber: application.referenceNumber,
      eventType: 'VAT Number Added',
      previousValue: prevVat || 'None',
      newValue: nextIrdDetails.vatNumber,
      staff,
    });
  }

  await logAudit({
    action: 'APPLICATION_STATUS_UPDATED',
    entityType: 'VTR_APPLICATION',
    entityReference: application.referenceNumber,
    staff,
    previousValue: { status: prevStatus },
    newValue: { status: newStatus, vatNumber: nextIrdDetails.vatNumber || null },
  });

  await createNotification({
    type: newStatus === 'Approved' ? 'success' : newStatus === 'Rejected' ? 'error' : 'info',
    title: `Application ${newStatus}`,
    message: `${application.referenceNumber} (${application.companyDetails?.companyName || ''}) moved from ${prevStatus} to ${newStatus}.`,
    referenceNumber: application.referenceNumber,
    applicationId: application.id,
    staff,
  });
}
