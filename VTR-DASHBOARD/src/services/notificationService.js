import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, requireDb } from '../firebase/firebase.js';

export async function createNotification({
  type = 'info',
  title,
  message,
  referenceNumber = '',
  applicationId = '',
  staff = null,
}) {
  const database = requireDb();
  return addDoc(collection(database, COLLECTIONS.NOTIFICATIONS), {
    type,
    title,
    message,
    referenceNumber,
    applicationId,
    triggeredByStaffId: staff?.staffId || '',
    triggeredByStaffName: staff?.fullName || '',
    read: false,
    createdAt: serverTimestamp(),
    clientCreatedIso: new Date().toISOString(),
  });
}

export function subscribeNotifications(callback, onError, maxRows = 150) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, COLLECTIONS.NOTIFICATIONS),
    orderBy('createdAt', 'desc'),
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

export async function markNotificationAsRead(id) {
  const database = requireDb();
  await updateDoc(doc(database, COLLECTIONS.NOTIFICATIONS, id), {
    read: true,
    readAt: serverTimestamp(),
  });
}

export async function markAllNotificationsAsRead(notifications = []) {
  const database = requireDb();
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(database);
  unread.forEach((n) => {
    batch.update(doc(database, COLLECTIONS.NOTIFICATIONS, n.id), {
      read: true,
      readAt: serverTimestamp(),
    });
  });
  await batch.commit();
}
