import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, requireDb } from '../firebase/firebase.js';
import { DEFAULT_SETTINGS } from '../utils/constants.js';
import { assertValidStaff } from './companyService.js';
import { logAudit } from './auditService.js';

const SETTINGS_DOC_ID = 'vtrConfig';

export function mergeWithDefaultSettings(raw = null) {
  if (!raw) return structuredClone(DEFAULT_SETTINGS);
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    companyInfo: {
      ...DEFAULT_SETTINGS.companyInfo,
      ...(raw.companyInfo || {}),
    },
    staffSettings: {
      ...DEFAULT_SETTINGS.staffSettings,
      ...(raw.staffSettings || {}),
    },
    referenceFormat: {
      ...DEFAULT_SETTINGS.referenceFormat,
      ...(raw.referenceFormat || {}),
    },
    documentRequirements: {
      ...DEFAULT_SETTINGS.documentRequirements,
      ...(raw.documentRequirements || {}),
    },
    turnoverRules: Array.isArray(raw.turnoverRules)
      ? raw.turnoverRules
      : DEFAULT_SETTINGS.turnoverRules,
  };
}

export async function getSettings() {
  if (!db) return mergeWithDefaultSettings(null);
  const snap = await getDoc(doc(db, COLLECTIONS.SETTINGS, SETTINGS_DOC_ID));
  return mergeWithDefaultSettings(snap.exists() ? snap.data() : null);
}

export function subscribeSettings(callback, onError) {
  if (!db) {
    callback(mergeWithDefaultSettings(null));
    return () => {};
  }
  return onSnapshot(
    doc(db, COLLECTIONS.SETTINGS, SETTINGS_DOC_ID),
    (snap) => callback(mergeWithDefaultSettings(snap.exists() ? snap.data() : null)),
    (err) => onError?.(err)
  );
}

export async function saveSettings(nextSettings, staff) {
  assertValidStaff(staff);
  const database = requireDb();

  const payload = {
    ...nextSettings,
    updatedByStaffId: staff.staffId,
    updatedByStaffName: staff.fullName,
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(database, COLLECTIONS.SETTINGS, SETTINGS_DOC_ID), payload, {
    merge: true,
  });

  await logAudit({
    action: 'SETTINGS_UPDATED',
    entityType: 'SETTINGS',
    entityReference: SETTINGS_DOC_ID,
    staff,
    newValue: {
      prefix: payload.referenceFormat?.prefix,
      rulesCount: payload.turnoverRules?.length || 0,
    },
  });
}
