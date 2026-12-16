# VTR – VAT Registration Staff Dashboard (Corporate Legal Division)

Internal Sri Lanka VAT registration management dashboard built with **React 18 + Vite**, **React Router**, **Chart.js**, and **Firebase Firestore (Spark Free Plan)**.

## Key Architecture Notes & Firebase Spark Constraints

1. **No Login / Manual Staff Identity Selection**
   - Opens directly to the Dashboard (`/`).
   - Staff must manually select an active staff profile before creating, editing, uploading documents, or submitting any registration.
   - **Security Limitation**: Manual staff selection is an operational label, **not** cryptographic authentication. Do **not** deploy `firestore.rules` (development-only) to production with real client, NIC, or bank data. Place production deployments behind corporate VPN / Identity-Aware Proxy or Firebase Auth with server-enforced rules.

2. **Document Storage on Firebase Spark Plan**
   - Firebase Cloud Storage requires the Blaze plan for default buckets under updated Firebase billing rules.
   - This app **never** upgrades to Blaze, **never** stores fake cloud URLs, and **never** dumps base64 binary blobs into Firestore documents.
   - Instead, `src/services/documentStorageService.js` implements a replaceable `DocumentStorageService` adapter:
     - Firestore `documents` collection stores **metadata only**.
     - File bytes are stored locally on the staff browser via **IndexedDB** (`isCloudBacked: false`, `storageMode: 'local-indexeddb'`), clearly labelled in the UI as **Local Temporary File (This Browser Only)**.

3. **Sri Lanka TIN & VTR Thresholds**
   - Core TIN validation checks the official 9-digit Sri Lankan IRD RAMIS TIN format.
   - VAT turnover thresholds in **Settings & VTR Rules** are stored as configurable reference rules (including effective date and last updated by) and must be verified against official IRD notices before treating as statutory advice.

## Local Development Setup

```bash
npm install
cp .env.example .env.local
```

### Option A: Local Firebase Firestore Emulator (Recommended for Development)
1. Set `VITE_USE_FIREBASE_EMULATOR=true` in `.env.local`.
2. Start the emulator: `firebase emulators:start --only firestore`
3. Run the app: `npm run dev`

### Option B: Firebase Spark Project
Fill `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, and `VITE_FIREBASE_MESSAGING_SENDER_ID` in `.env.local`, then run `npm run dev`.

## Scripts
- `npm run dev` — Start Vite development server
- `npm run test` — Run Vitest validation, service, calculation, and routing tests
- `npm run build` — Production bundle build
