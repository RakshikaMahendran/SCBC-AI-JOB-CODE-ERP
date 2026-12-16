import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { subscribeStaff } from '../services/staffService.js';
import { isFirebaseConfigured } from '../firebase/firebase.js';

const StaffContext = createContext(null);
const STORAGE_KEY = 'vtr_selected_staff_v1';

export function StaffProvider({ children }) {
  const [staffList, setStaffList] = useState([]);
  const [loadingStaff, setLoadingStaff] = useState(isFirebaseConfigured);
  const [staffError, setStaffError] = useState('');
  const [selectorOpen, setSelectorOpen] = useState(false);

  const [selectedStaff, setSelectedStaffState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.staffId && parsed.fullName) return parsed;
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoadingStaff(false);
      return () => {};
    }
    setLoadingStaff(true);
    const unsub = subscribeStaff(
      (list) => {
        setStaffList(list);
        setLoadingStaff(false);
        setStaffError('');
        // Keep selected staff synced with latest Firestore active status
        setSelectedStaffState((prev) => {
          if (!prev) return null;
          const match = list.find((s) => s.staffId === prev.staffId || s.id === prev.id);
          if (!match) return prev;
          if (match.active === false) {
            localStorage.removeItem(STORAGE_KEY);
            return null;
          }
          const updated = {
            id: match.id,
            staffId: match.staffId,
            fullName: match.fullName,
            designation: match.designation,
            department: match.department,
            phoneNumber: match.phoneNumber,
            email: match.email,
            active: match.active,
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
      },
      (err) => {
        setLoadingStaff(false);
        setStaffError(err?.message || 'Failed to load staff records.');
      }
    );
    return () => unsub();
  }, []);

  const selectStaff = useCallback((staffRecord) => {
    if (!staffRecord || !staffRecord.staffId || !staffRecord.fullName) return;
    if (staffRecord.active === false) return;
    const clean = {
      id: staffRecord.id,
      staffId: staffRecord.staffId,
      fullName: staffRecord.fullName,
      designation: staffRecord.designation,
      department: staffRecord.department,
      phoneNumber: staffRecord.phoneNumber,
      email: staffRecord.email,
      active: staffRecord.active !== false,
    };
    setSelectedStaffState(clean);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    setSelectorOpen(false);
  }, []);

  const clearStaffSelection = useCallback(() => {
    setSelectedStaffState(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const activeStaffList = useMemo(
    () => staffList.filter((s) => s.active !== false),
    [staffList]
  );

  const hasValidStaff = Boolean(
    selectedStaff && selectedStaff.staffId && selectedStaff.fullName && selectedStaff.active !== false
  );

  const value = useMemo(
    () => ({
      staffList,
      activeStaffList,
      loadingStaff,
      staffError,
      selectedStaff: hasValidStaff ? selectedStaff : null,
      hasValidStaff,
      selectorOpen,
      openSelector: () => setSelectorOpen(true),
      closeSelector: () => setSelectorOpen(false),
      selectStaff,
      clearStaffSelection,
    }),
    [
      staffList,
      activeStaffList,
      loadingStaff,
      staffError,
      selectedStaff,
      hasValidStaff,
      selectorOpen,
      selectStaff,
      clearStaffSelection,
    ]
  );

  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

export function useStaff() {
  const ctx = useContext(StaffContext);
  if (!ctx) throw new Error('useStaff must be used inside StaffProvider');
  return ctx;
}
