import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, requireDb } from '../firebase/firebase.js';

/**
 * Append-only client-side audit log writer.
 * SECURITY LIMITATION: Because this internal dashboard intentionally has no
 * authentication, client-side Firestore writes cannot be considered tamper-proof.
 * Production deployments must enforce authentication and server-side/immutable rules.
 */
export async function logAudit({
  action,
  entityType,
  entityReference,
  staff,
  previousValue = null,
  newValue = null,
  details = '',
}) {
  const database = requireDb();
  return addDoc(collection(database, COLLECTIONS.AUDIT_LOGS), {
    action: String(action || 'UNKNOWN_ACTION'),
    entityType: String(entityType || 'SYSTEM'),
    entityReference: String(entityReference || '—'),
    staffId: staff?.staffId || 'SYSTEM_INIT',
    staffName: staff?.fullName || 'System Initialization',
    previousValue: previousValue ?? null,
    newValue: newValue ?? null,
    details: String(details || ''),
    timestamp: serverTimestamp(),
    clientCreatedIso: new Date().toISOString(),
  });
}

export function subscribeAuditLogs(callback, onError, maxRows = 300) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, COLLECTIONS.AUDIT_LOGS),
    orderBy('timestamp', 'desc'),
    limit(maxRows)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
