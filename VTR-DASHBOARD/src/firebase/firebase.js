import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';
const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || '';
const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY || '';
const envAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '';
const envAppId = import.meta.env.VITE_FIREBASE_APP_ID || '';
const envSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '';

export const isEmulatorMode = useEmulator;
export const isFirebaseConfigured = Boolean(
  useEmulator || (envProjectId && envApiKey && envAppId)
);

const firebaseConfig = useEmulator
  ? {
      apiKey: envApiKey || 'demo-emulator-api-key',
      authDomain: envAuthDomain || 'localhost',
      projectId: envProjectId || 'demo-vtr-dashboard',
      appId: envAppId || '1:000000000000:web:vtrdemo',
      messagingSenderId: envSenderId || '000000000000',
    }
  : {
      apiKey: envApiKey,
      authDomain: envAuthDomain,
      projectId: envProjectId,
      appId: envAppId,
      messagingSenderId: envSenderId,
    };

let app = null;
let db = null;
let emulatorConnected = false;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  db = getFirestore(app);
  if (useEmulator && !emulatorConnected) {
    const host = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    const port = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080);
    connectFirestoreEmulator(db, host, port);
    emulatorConnected = true;
  }
}

export function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase Firestore is not configured. Add your Spark project keys in .env.local or enable VITE_USE_FIREBASE_EMULATOR=true for local development.'
    );
  }
  return db;
}

export const firebaseConfigStatus = {
  isConfigured: isFirebaseConfigured,
  isEmulatorMode,
  projectId: firebaseConfig.projectId || null,
  planTarget: 'Firebase Spark (Free Plan)',
  storageNote:
    'Firebase Cloud Storage is disabled on Spark plan. Document metadata is stored in Firestore while file bytes use the replaceable DocumentStorageService local adapter.',
};

export { app, db };
