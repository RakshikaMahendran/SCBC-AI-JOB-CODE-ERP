
import {
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';

import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';

import {
  db,
  isFirebaseConfigured,
  isStorageFlagEnabled,
  storage,
} from '../firebase/firebase';

import {
  idbDeleteFileBlob,
  idbGetFileBlob,
  idbSaveFileBlob,
} from './localStore';

// Each raw chunk is 256 KB.
// Encoded chunk documents remain comfortably below Firestore's 1 MiB limit.
const CHUNK_SIZE = 192 * 1024;
const MAX_FILE_SIZE = 1024 * 1024;

function getChunkId(documentId, index) {
  return `${documentId}_${String(index).padStart(4, '0')}`;
}

function bytesToBase64(bytes) {
  let binary = '';
  const step = 8192;

  for (let i = 0; i < bytes.length; i += step) {
    const part = bytes.subarray(i, i + step);
    binary += String.fromCharCode(...part);
  }

  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

async function deleteFirestoreChunks(documentId, chunkCount) {
  for (let i = 0; i < chunkCount; i++) {
    await deleteDoc(
      doc(db, 'documentFileChunks', getChunkId(documentId, i))
    );
  }
}

export function getStorageStatus() {
  if (isFirebaseConfigured && db && isStorageFlagEnabled && storage) {
    return {
      mode: 'firebase-storage',
      available: true,
      label: 'Firebase Storage Active',
      description: 'Documents upload to Firebase Storage.',
    };
  }

  if (isFirebaseConfigured && db) {
    return {
      mode: 'firestore-chunks',
      available: true,
      label: 'Firebase Firestore Document Storage',
      description:
        'Small documents are stored in Firestore chunks and shared through the Firebase project.',
    };
  }

  return {
    mode: 'local-indexeddb',
    available: false,
    label: 'Local IndexedDB Storage',
    description:
      'Firebase is not configured. Files are stored locally in this browser.',
  };
}

export async function uploadDocumentBinary({
  file,
  documentId,
  storagePath,
  onProgress,
}) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      'File is larger than 1 MiB. Please upload a smaller file.'
    );
  }

  // Keep compatibility with existing Firebase Storage configuration.
  if (isFirebaseConfigured && isStorageFlagEnabled && storage) {
    const storageRef = ref(storage, storagePath);

    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    return new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round(
                (snapshot.bytesTransferred / snapshot.totalBytes) * 100
              )
            : 0;

          if (onProgress) onProgress(pct);
        },
        (error) => {
          reject(
            new Error(
              `Firebase Storage upload failed: ${error.message}`
            )
          );
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(
              uploadTask.snapshot.ref
            );

            resolve({
              storageProvider: 'firebase-storage',
              storagePath,
              downloadUrl,
              isLocalFallback: false,
            });
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  // Firebase Firestore chunk storage for Spark-plan testing.
  if (isFirebaseConfigured && db) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    const chunkCount = Math.max(
      1,
      Math.ceil(bytes.length / CHUNK_SIZE)
    );

    let uploadedCount = 0;

    try {
      for (let i = 0; i < chunkCount; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, bytes.length);

        const chunkBytes = bytes.subarray(start, end);
        const base64Data = bytesToBase64(chunkBytes);

        await setDoc(
          doc(
            db,
            'documentFileChunks',
            getChunkId(documentId, i)
          ),
          {
            documentId,
            chunkIndex: i,
            data: base64Data,
            createdAt: serverTimestamp(),
          }
        );

        uploadedCount++;

        if (onProgress) {
          onProgress(
            Math.round((uploadedCount / chunkCount) * 100)
          );
        }
      }

      return {
        storageProvider: 'firestore-chunks',
        storagePath: `firestore-chunks/${documentId}`,
        downloadUrl: '',
        isLocalFallback: false,
      };
    } catch (error) {
      // Clean up partially uploaded chunks.
      try {
        await deleteFirestoreChunks(documentId, uploadedCount);
      } catch {
        // Preserve the original upload error.
      }

      throw new Error(
        `Firestore document upload failed: ${error.message}`
      );
    }
  }

  // Local fallback when Firebase is not configured.
  if (onProgress) onProgress(25);

  await idbSaveFileBlob(documentId, file, {
    fileName: file.name,
    mimeType: file.type,
  });

  if (onProgress) onProgress(100);

  return {
    storageProvider: 'local-indexeddb',
    storagePath: `indexeddb://localFiles/${documentId}`,
    downloadUrl: '',
    isLocalFallback: true,
  };
}

export async function resolveDocumentPreviewUrl(docRecord) {
  if (!docRecord) return null;

  if (
    docRecord.storageProvider === 'firebase-storage' &&
    docRecord.downloadUrl
  ) {
    return {
      url: docRecord.downloadUrl,
      revokeAfter: false,
    };
  }

  if (docRecord.storageProvider === 'firestore-chunks') {
    if (!isFirebaseConfigured || !db) {
      throw new Error('Firebase Firestore is not configured.');
    }

    const chunkCount = Math.max(
      1,
      Math.ceil((docRecord.fileSize || 0) / CHUNK_SIZE)
    );

    const chunks = [];

    for (let i = 0; i < chunkCount; i++) {
      const chunkSnap = await getDoc(
        doc(
          db,
          'documentFileChunks',
          getChunkId(docRecord.id, i)
        )
      );

      if (!chunkSnap.exists()) {
        throw new Error(`Document chunk ${i + 1} is missing.`);
      }

      chunks.push(base64ToBytes(chunkSnap.data().data));
    }

    const totalLength = chunks.reduce(
      (total, chunk) => total + chunk.length,
      0
    );

    const combined = new Uint8Array(totalLength);
    let offset = 0;

    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const blob = new Blob([combined], {
      type: docRecord.mimeType || 'application/octet-stream',
    });

    const objectUrl = URL.createObjectURL(blob);

    return {
      url: objectUrl,
      revokeAfter: true,
    };
  }

  if (docRecord.storageProvider === 'local-indexeddb') {
    const blob = await idbGetFileBlob(docRecord.id);

    if (!blob) return null;

    const objectUrl = URL.createObjectURL(blob);

    return {
      url: objectUrl,
      revokeAfter: true,
    };
  }

  return null;
}

export async function deleteDocumentBinary(docRecord) {
  if (!docRecord) return;

  if (
    docRecord.storageProvider === 'firebase-storage' &&
    storage &&
    docRecord.storagePath
  ) {
    try {
      await deleteObject(ref(storage, docRecord.storagePath));
    } catch (error) {
      if (error?.code !== 'storage/object-not-found') {
        throw error;
      }
    }

    return;
  }

  if (docRecord.storageProvider === 'firestore-chunks') {
    if (!isFirebaseConfigured || !db) {
      throw new Error('Firebase Firestore is not configured.');
    }

    const chunkCount = Math.max(
      1,
      Math.ceil((docRecord.fileSize || 0) / CHUNK_SIZE)
    );

    await deleteFirestoreChunks(docRecord.id, chunkCount);
    return;
  }

  if (docRecord.storageProvider === 'local-indexeddb') {
    await idbDeleteFileBlob(docRecord.id);
  }
}

