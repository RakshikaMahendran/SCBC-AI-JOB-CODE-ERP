import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured } from '../firebase/firebase.js';
import { subscribeCompanies } from '../services/companyService.js';
import { subscribeApplications } from '../services/vtrService.js';
import { subscribeAllDocuments } from '../services/documentStorageService.js';
import { subscribeNotifications } from '../services/notificationService.js';
import { subscribeSettings, mergeWithDefaultSettings } from '../services/settingsService.js';
import { PENDING_STATUSES } from '../utils/constants.js';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [settings, setSettings] = useState(() => mergeWithDefaultSettings(null));

  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');
  const [toasts, setToasts] = useState([]);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return () => {};
    }

    let pendingSubs = 4;
    const doneOne = () => {
      pendingSubs -= 1;
      if (pendingSubs <= 0) setLoading(false);
    };
    const onErr = (err) => {
      setError(err?.message || 'Error connecting to Firestore.');
      setLoading(false);
    };

    const u1 = subscribeCompanies((rows) => {
      setCompanies(rows);
      doneOne();
    }, onErr);
    const u2 = subscribeApplications((rows) => {
      setApplications(rows);
      doneOne();
    }, onErr);
    const u3 = subscribeAllDocuments((rows) => {
      setDocuments(rows);
      doneOne();
    }, onErr);
    const u4 = subscribeNotifications((rows) => {
      setNotifications(rows);
      doneOne();
    }, onErr);
    const u5 = subscribeSettings((cfg) => {
      setSettings(cfg);
    }, onErr);

    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const pendingCount = useMemo(
    () =>
      applications.filter((a) =>
        PENDING_STATUSES.includes(a.status || a.irdDetails?.applicationStatus || 'Draft')
      ).length,
    [applications]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      companies,
      applications,
      documents,
      notifications,
      settings,
      loading,
      error,
      pendingCount,
      unreadNotificationsCount,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      companies,
      applications,
      documents,
      notifications,
      settings,
      loading,
      error,
      pendingCount,
      unreadNotificationsCount,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
