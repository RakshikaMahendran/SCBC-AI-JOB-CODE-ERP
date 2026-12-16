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
import {
  normalizeBRNumber,
  normalizeTIN,
  validateCompanySection,
  hasErrors,
} from '../utils/validators.js';
import { logAudit } from './auditService.js';

export function assertValidStaff(staff) {
  if (!staff || !String(staff.staffId || '').trim() || !String(staff.fullName || '').trim()) {
    throw new Error('Staff identity selection is mandatory before saving or submitting.');
  }
  if (staff.active === false) {
    throw new Error('Selected staff identity is inactive. Please select an active staff member.');
  }
}

export async function checkCompanyDuplicate({ brNumber, tinNumber, excludeId = null }) {
  const database = requireDb();
  const brNorm = normalizeBRNumber(brNumber);
  const tinNorm = normalizeTIN(tinNumber);

  const [brSnap, tinSnap] = await Promise.all([
    brNorm
      ? getDocs(
          query(collection(database, COLLECTIONS.COMPANIES), where('brNormalized', '==', brNorm))
        )
      : Promise.resolve({ docs: [] }),
    tinNorm
      ? getDocs(
          query(collection(database, COLLECTIONS.COMPANIES), where('tinNormalized', '==', tinNorm))
        )
      : Promise.resolve({ docs: [] }),
  ]);

  const brConflict = brSnap.docs.find((d) => d.id !== excludeId);
  if (brConflict) {
    return {
      isDuplicate: true,
      field: 'brNumber',
      existing: { id: brConflict.id, ...brConflict.data() },
      message: `A company with BR Number "${brConflict.data().brNumber}" already exists (${brConflict.data().companyName}).`,
    };
  }

  const tinConflict = tinSnap.docs.find((d) => d.id !== excludeId);
  if (tinConflict) {
    return {
      isDuplicate: true,
      field: 'tinNumber',
      existing: { id: tinConflict.id, ...tinConflict.data() },
      message: `A company with TIN "${tinConflict.data().tinNumber}" already exists (${tinConflict.data().companyName}).`,
    };
  }

  return { isDuplicate: false, field: null, existing: null, message: '' };
}

export function subscribeCompanies(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTIONS.COMPANIES), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError?.(err)
  );
}

export async function getCompanyById(id) {
  const database = requireDb();
  const snap = await getDoc(doc(database, COLLECTIONS.COMPANIES, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function createCompany(data, staff) {
  assertValidStaff(staff);
  const errors = validateCompanySection(data);
  if (hasErrors(errors)) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Company fields contain errors.';
    throw new Error(firstMsg);
  }

  const database = requireDb();
  const dup = await checkCompanyDuplicate({
    brNumber: data.brNumber,
    tinNumber: data.tinNumber,
  });
  if (dup.isDuplicate) {
    throw new Error(dup.message);
  }

  const record = {
    companyName: String(data.companyName).trim(),
    brNumber: String(data.brNumber).trim(),
    brNormalized: normalizeBRNumber(data.brNumber),
    tinNumber: normalizeTIN(data.tinNumber),
    tinNormalized: normalizeTIN(data.tinNumber),
    companyType: String(data.companyType).trim(),
    dateOfIncorporation: String(data.dateOfIncorporation).trim(),
    businessAddress: String(data.businessAddress).trim(),
    phoneNumber: String(data.phoneNumber).trim(),
    email: String(data.email).trim().toLowerCase(),
    natureOfBusiness: String(data.natureOfBusiness).trim(),
    createdByStaffId: staff.staffId,
    createdByStaffName: staff.fullName,
    updatedByStaffId: staff.staffId,
    updatedByStaffName: staff.fullName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(database, COLLECTIONS.COMPANIES), record);
  await logAudit({
    action: 'COMPANY_CREATED',
    entityType: 'COMPANY',
    entityReference: `${record.companyName} (${record.brNumber})`,
    staff,
    newValue: { brNumber: record.brNumber, tinNumber: record.tinNumber },
  });

  return { id: docRef.id, ...record };
}

export async function updateCompany(id, data, staff, previousRecord = null) {
  assertValidStaff(staff);
  const errors = validateCompanySection(data);
  if (hasErrors(errors)) {
    const firstMsg = Object.values(errors).find(Boolean) || 'Company fields contain errors.';
    throw new Error(firstMsg);
  }

  const database = requireDb();
  const dup = await checkCompanyDuplicate({
    brNumber: data.brNumber,
    tinNumber: data.tinNumber,
    excludeId: id,
  });
  if (dup.isDuplicate) {
    throw new Error(dup.message);
  }

  const updates = {
    companyName: String(data.companyName).trim(),
    brNumber: String(data.brNumber).trim(),
    brNormalized: normalizeBRNumber(data.brNumber),
    tinNumber: normalizeTIN(data.tinNumber),
    tinNormalized: normalizeTIN(data.tinNumber),
    companyType: String(data.companyType).trim(),
    dateOfIncorporation: String(data.dateOfIncorporation).trim(),
    businessAddress: String(data.businessAddress).trim(),
    phoneNumber: String(data.phoneNumber).trim(),
    email: String(data.email).trim().toLowerCase(),
    natureOfBusiness: String(data.natureOfBusiness).trim(),
    updatedByStaffId: staff.staffId,
    updatedByStaffName: staff.fullName,
    updatedAt: serverTimestamp(),
  };

  await updateDoc(doc(database, COLLECTIONS.COMPANIES, id), updates);
  await logAudit({
    action: 'COMPANY_UPDATED',
    entityType: 'COMPANY',
    entityReference: `${updates.companyName} (${updates.brNumber})`,
    staff,
    previousValue: previousRecord
      ? { companyName: previousRecord.companyName, brNumber: previousRecord.brNumber }
      : null,
    newValue: { companyName: updates.companyName, brNumber: updates.brNumber },
  });
}
