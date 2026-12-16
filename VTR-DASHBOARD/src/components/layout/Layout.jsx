import React, { useState } from 'react';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import StaffSelectorModal from '../modals/StaffSelectorModal.jsx';
import { ToastStack } from '../common/CommonUI.jsx';
import { useData } from '../../context/DataContext.jsx';
import { isFirebaseConfigured, firebaseConfigStatus } from '../../firebase/firebase.js';

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toasts, dismissToast } = useData();

  return (
    <>
      <Header onToggleSidebar={() => setSidebarOpen((v) => !v)} />

      <div className="portal">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice" role="status">
              <strong>Firebase Spark Configuration Required:</strong> Firestore is not yet connected.
              Create a <code>.env.local</code> file with your Firebase Spark project keys (see{' '}
              <code>.env.example</code>) or set <code>VITE_USE_FIREBASE_EMULATOR=true</code> to run
              with the local Firebase Firestore Emulator. Target plan: {firebaseConfigStatus.planTarget}.
            </div>
          )}

          {children}
        </main>
      </div>

      <StaffSelectorModal />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
