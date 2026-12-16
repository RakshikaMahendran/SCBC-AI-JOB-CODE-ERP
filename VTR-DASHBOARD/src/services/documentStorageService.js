import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { COLLECTIONS } from '../firebase/collections.js';
import { db, isEmulatorMode, requireDb } from '../firebase/firebase.js';
import { validateFileUpload } from '../utils/validators.js';
import { assertValidStaff } from './companyService.js';
import { recordHistoryEvent } from './historyService.js';
import { logAudit } from './auditService.js';

const IDB_NAME = 'vtr_local_document_store';
const IDB_STORE = 'files';
const IDB_VERSION = 1;

function openFileDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(IDB_STORE)) {
        database.createObjectStore(IDB_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open local IndexedDB store.'));
  });
}

async function putLocalFile(key, file) {
  const idb = await openFileDb();
  const buffer = await file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put({
      key,
      name: file.name,
      type: file.type,
      size: file.size,
      buffer,
      savedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to store file bytes locally.'));
  });
}

export async function getLocalFileBlob(key) {
  if (!key) return null;
  const idb = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => {
      const rec = req.result;
      if (!rec) {
        resolve(null);
        return;
      }
      resolve(new Blob([rec.buffer], { type: rec.type || 'application/octet-stream' }));
    };
    req.onerror = () => reject(req.error || new Error('Failed to read local file.'));
  });
}

async function deleteLocalFile(key) {
  if (!key || typeof indexedDB === 'undefined') return;
  const idb = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function computeSha256Hex(file) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await file.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback if WebCrypto is unavailable in insecure context
  }
  return null;
}

export function getStorageProviderStatus() {
  return {
    cloudStorageConfigured: false,
    firebaseStorageAvailableOnSpark: false,
    activeAdapter: 'local-indexeddb',
    activeLabel: isEmulatorMode
      ? 'Local Browser IndexedDB + Firestore Emulator Metadata'
      : 'Local Browser IndexedDB (Not Cloud-Backed)',
    limitationNotice:
      'Firebase Cloud Storage is unavailable on the Firebase Spark free plan without Blaze billing. File metadata is persisted in Firestore, while file bytes are stored only in this browser workstation IndexedDB adapter until a Spark-compatible external storage provider or approved backend is configured.',
  };
}

export function describeStorageLocation(docRecord) {
  if (!docRecord) return { label: 'Unavailable', canOpen: false, isCloud: false };
  if (docRecord.storageMode === 'external-cloud' && docRecord.externalUrl) {
    return { label: 'External Cloud File', canOpen: true, isCloud: true };
  }
  if (docRecord.storageMode === 'emulator') {
    return { label: 'Emulator File', canOpen: Boolean(docRecord.localKey), isCloud: false };
  }
  if (docRecord.storageMode === 'local-indexeddb' && docRecord.localKey) {
    return {
      label: 'Local Temporary File (This Browser Only)',
      canOpen: true,
      isCloud: false,
    };
  }
  return { label: 'Metadata Only (No File Stored)', canOpen: false, isCloud: false };
}

/**
 * DocumentStorageService: separates Firestore metadata from file byte storage.
 */
export const DocumentStorageService = {
  getProviderStatus: getStorageProviderStatus,

  async storeDocument({
    file,
    applicationId,
    referenceNumber,
    companyId = '',
    companyName = '',
    category,
    categoryLabel,
    staff,
    onProgress = null,
    existingDocToReplace = null,
  }) {
    assertValidStaff(staff);
    const fileError = validateFileUpload(file);
    if (fileError) {
      throw new Error(fileError);
    }

    const database = requireDb();
    onProgress?.(20);

    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const checksumSha256 = await computeSha256Hex(file);
    const localKey = `vtr_doc_${applicationId}_${category}_${Date.now()}`;

    onProgress?.(55);
    await putLocalFile(localKey, file);
    onProgress?.(85);

    const metaRecord = {
      applicationId,
      referenceNumber: referenceNumber || '',
      companyId: companyId || '',
      companyName: companyName || '',
      category,
      categoryLabel: categoryLabel || category,
      fileName: file.name,
      fileExtension: ext,
      mimeType: file.type || 'application/octet-stream',
      fileSizeBytes: file.size,
      checksumSha256,
      storageMode: 'local-indexeddb',
      isCloudBacked: false,
      uploadStatus: 'stored-locally-only',
      localKey,
      externalUrl: null,
      uploadedByStaffId: staff.staffId,
      uploadedByStaffName: staff.fullName,
      isRemoved: false,
      replacedDocumentId: existingDocToReplace?.id || null,
      uploadedAt: serverTimestamp(),
      clientUploadedIso: new Date().toISOString(),
    };

    const docRef = await addDoc(collection(database, COLLECTIONS.DOCUMENTS), metaRecord);

    if (existingDocToReplace?.id) {
      await updateDoc(doc(database, COLLECTIONS.DOCUMENTS, existingDocToReplace.id), {
        isRemoved: true,
        replacedByDocumentId: docRef.id,
        removedByStaffId: staff.staffId,
        removedByStaffName: staff.fullName,
        removedAt: serverTimestamp(),
      });
      await deleteLocalFile(existingDocToReplace.localKey).catch(() => {});
    }

    await recordHistoryEvent({
      applicationId,
      referenceNumber,
      eventType: existingDocToReplace ? 'Document Replaced' : 'Document Added',
      previousValue: existingDocToReplace
        ? `${existingDocToReplace.categoryLabel}: ${existingDocToReplace.fileName}`
        : null,
      newValue: `${categoryLabel || category}: ${file.name} (Local Browser Storage)`,
      staff,
    });

    await logAudit({
      action: existingDocToReplace ? 'DOCUMENT_REPLACED' : 'DOCUMENT_ADDED',
      entityType: 'DOCUMENT',
      entityReference: `${referenceNumber || applicationId} / ${categoryLabel || category}`,
      staff,
      previousValue: existingDocToReplace?.fileName || null,
      newValue: file.name,
      details: 'Stored locally in browser IndexedDB adapter; metadata saved in Firestore.',
    });

    onProgress?.(100);
    return { id: docRef.id, ...metaRecord };
  },

  async removeDocument(docRecord, staff) {
    assertValidStaff(staff);
    const database = requireDb();

    await updateDoc(doc(database, COLLECTIONS.DOCUMENTS, docRecord.id), {
      isRemoved: true,
      removedByStaffId: staff.staffId,
      removedByStaffName: staff.fullName,
      removedAt: serverTimestamp(),
    });
    await deleteLocalFile(docRecord.localKey).catch(() => {});

    await recordHistoryEvent({
      applicationId: docRecord.applicationId,
      referenceNumber: docRecord.referenceNumber,
      eventType: 'Document Removed',
      previousValue: `${docRecord.categoryLabel}: ${docRecord.fileName}`,
      newValue: 'Removed',
      staff,
    });

    await logAudit({
      action: 'DOCUMENT_REMOVED',
      entityType: 'DOCUMENT',
      entityReference: `${docRecord.referenceNumber || docRecord.applicationId} / ${docRecord.categoryLabel}`,
      staff,
      previousValue: docRecord.fileName,
      newValue: null,
    });
  },

  async getBlobUrlForPreview(docRecord) {
    if (docRecord.externalUrl) return docRecord.externalUrl;
    const blob = await getLocalFileBlob(docRecord.localKey);
    if (!blob) {
      throw new Error(
        'Local file bytes were not found in this browser (it may have been uploaded from another workstation or cleared from browser storage).'
      );
    }
    return URL.createObjectURL(blob);
  },

  async downloadDocument(docRecord) {
    const url = await this.getBlobUrlForPreview(docRecord);
    const a = document.createElement('a');
    a.href = url;
    a.download = docRecord.fileName || 'vtr-document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (!docRecord.externalUrl) {
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  },
};

export function subscribeAllDocuments(callback, onError) {
  if (!db) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, COLLECTIONS.DOCUMENTS), orderBy('uploadedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((item) => !item.isRemoved);
      callback(items);
    },
    (err) => onError?.(err)
  );
}

export function subscribeApplicationDocuments(applicationId, callback, onError) {
  if (!db || !applicationId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, COLLECTIONS.DOCUMENTS),
    where('applicationId', '==', applicationId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((item) => !item.isRemoved);
      callback(items);
    },
    (err) => onError?.(err)
  );
}
