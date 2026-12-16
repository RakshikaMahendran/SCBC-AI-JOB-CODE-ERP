import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, requireDb } from '../firebase/firebase.js';

export async function recordHistoryEvent({
  applicationId,
  referenceNumber,
  eventType,
  previousValue = null,
  newValue = null,
  staff,
  note = '',
}) {
  if (!staff?.staffId || !staff?.fullName) {
    throw new Error('Valid staff identity is required to record registration history.');
  }
  const database = requireDb();
  return addDoc(collection(database, COLLECTIONS.REGISTRATION_HISTORY), {
    applicationId,
    referenceNumber: referenceNumber || '',
    eventType,
    previousValue: previousValue ?? null,
    newValue: newValue ?? null,
    staffId: staff.staffId,
    staffName: staff.fullName,
    note: String(note || ''),
    timestamp: serverTimestamp(),
    clientCreatedIso: new Date().toISOString(),
  });
}

export function subscribeAllHistory(callback, onError, maxRows = 300) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, COLLECTIONS.REGISTRATION_HISTORY),
    orderBy('timestamp', 'desc'),
    limit(maxRows)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => onError?.(err)
  );
}

export function subscribeHistoryByApplication(applicationId, callback, onError) {
  if (!db || !applicationId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, COLLECTIONS.REGISTRATION_HISTORY),
    where('applicationId', '==', applicationId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      rows.sort((a, b) => {
        const ta = a.timestamp?.seconds || Date.parse(a.clientCreatedIso || 0) / 1000;
        const tb = b.timestamp?.seconds || Date.parse(b.clientCreatedIso || 0) / 1000;
        return tb - ta;
      });
      callback(rows);
    },
    (err) => onError?.(err)
  );
}
