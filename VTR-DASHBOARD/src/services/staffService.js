import {
  addDoc,
  collection,
  doc,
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
import { validateEmail, validatePhoneNumber } from '../utils/validators.js';
import { logAudit } from './auditService.js';

export function validateStaffPayload(payload) {
  const errors = {};
  if (!String(payload.staffId || '').trim()) {
    errors.staffId = 'Staff ID is required.';
  } else if (!/^[A-Za-z0-9\-_]{2,24}$/.test(String(payload.staffId).trim())) {
    errors.staffId = 'Staff ID must be 2–24 letters, numbers, hyphens, or underscores.';
  }
  if (!String(payload.fullName || '').trim()) {
    errors.fullName = 'Staff Full Name is required.';
  }
  if (!String(payload.designation || '').trim()) {
    errors.designation = 'Designation is required.';
  }
  if (!String(payload.department || '').trim()) {
    errors.department = 'Department is required.';
  }
  const phoneErr = validatePhoneNumber(payload.phoneNumber, { required: true });
  if (phoneErr) errors.phoneNumber = phoneErr;
  const emailErr = validateEmail(payload.email, { required: true });
  if (emailErr) errors.email = emailErr;
  return errors;
}

export function subscribeStaff(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTIONS.STAFF), orderBy('fullName', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => onError?.(err)
  );
}

export async function createStaff(payload, actorStaff = null) {
  const database = requireDb();
  const normalizedStaffId = String(payload.staffId || '').trim().toUpperCase();
  const dupSnap = await getDocs(
    query(collection(database, COLLECTIONS.STAFF), where('staffId', '==', normalizedStaffId))
  );
  if (!dupSnap.empty) {
    throw new Error(`A staff record with Staff ID "${normalizedStaffId}" already exists.`);
  }

  const record = {
    staffId: normalizedStaffId,
    fullName: String(payload.fullName).trim(),
    designation: String(payload.designation).trim(),
    department: String(payload.department).trim(),
    phoneNumber: String(payload.phoneNumber).trim(),
    email: String(payload.email).trim().toLowerCase(),
    active: payload.active !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(database, COLLECTIONS.STAFF), record);
  await logAudit({
    action: 'STAFF_CREATED',
    entityType: 'STAFF',
    entityReference: normalizedStaffId,
    staff: actorStaff,
    newValue: { staffId: normalizedStaffId, fullName: record.fullName, active: record.active },
    details: actorStaff
      ? `Created by ${actorStaff.fullName}`
      : 'Initial staff profile added before active staff selection',
  });
  return { id: docRef.id, ...record };
}

export async function updateStaff(id, payload, actorStaff = null, previousRecord = null) {
  const database = requireDb();
  const normalizedStaffId = String(payload.staffId || '').trim().toUpperCase();
  const dupSnap = await getDocs(
    query(collection(database, COLLECTIONS.STAFF), where('staffId', '==', normalizedStaffId))
  );
  const conflict = dupSnap.docs.find((d) => d.id !== id);
  if (conflict) {
    throw new Error(`Another staff member already uses Staff ID "${normalizedStaffId}".`);
  }

  const updates = {
    staffId: normalizedStaffId,
    fullName: String(payload.fullName).trim(),
    designation: String(payload.designation).trim(),
    department: String(payload.department).trim(),
    phoneNumber: String(payload.phoneNumber).trim(),
    email: String(payload.email).trim().toLowerCase(),
    active: Boolean(payload.active),
    updatedAt: serverTimestamp(),
  };

  await updateDoc(doc(database, COLLECTIONS.STAFF, id), updates);
  await logAudit({
    action: 'STAFF_UPDATED',
    entityType: 'STAFF',
    entityReference: normalizedStaffId,
    staff: actorStaff,
    previousValue: previousRecord
      ? { fullName: previousRecord.fullName, active: previousRecord.active }
      : null,
    newValue: { fullName: updates.fullName, active: updates.active },
  });
}

export async function toggleStaffStatus(staffRecord, actorStaff = null) {
  const database = requireDb();
  const nextActive = !staffRecord.active;
  await updateDoc(doc(database, COLLECTIONS.STAFF, staffRecord.id), {
    active: nextActive,
    updatedAt: serverTimestamp(),
  });
  await logAudit({
    action: nextActive ? 'STAFF_ACTIVATED' : 'STAFF_DEACTIVATED',
    entityType: 'STAFF',
    entityReference: staffRecord.staffId,
    staff: actorStaff,
    previousValue: { active: staffRecord.active },
    newValue: { active: nextActive },
  });
}
