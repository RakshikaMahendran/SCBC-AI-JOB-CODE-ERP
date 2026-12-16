import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, UserCheck, ShieldAlert, X, UserPlus } from 'lucide-react';
import { useStaff } from '../../context/StaffContext.jsx';

export default function StaffSelectorModal() {
  const {
    activeStaffList,
    staffList,
    selectedStaff,
    selectorOpen,
    closeSelector,
    selectStaff,
    clearStaffSelection,
    loadingStaff,
  } = useStaff();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeStaffList;
    return activeStaffList.filter(
      (s) =>
        s.fullName?.toLowerCase().includes(q) ||
        s.staffId?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.designation?.toLowerCase().includes(q)
    );
  }, [activeStaffList, search]);

  if (!selectorOpen) return null;

  return (
    <div className="vtr-modal-backdrop" role="dialog" aria-modal="true" aria-label="Select Staff Identity">
      <div className="vtr-modal">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <div>
            <h2 style={{ marginBottom: '.15rem' }}>Select Working Staff Identity</h2>
            <small>Compulsory before creating, editing, or submitting VTR registrations.</small>
          </div>
          <button type="button" className="btn btn-sm" onClick={closeSelector} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="alert-info" style={{ fontSize: '.82rem', padding: '.65rem .85rem' }}>
          <div className="row" style={{ gap: '.5rem', alignItems: 'flex-start' }}>
            <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>
              <strong>Operational Label Only:</strong> Manual staff selection identifies the operator
              for internal tracking and audit logs. It is not cryptographic authentication.
            </span>
          </div>
        </div>

        <div className="field">
          <label htmlFor="staff-selector-search">Search Active Staff</label>
          <div className="row" style={{ gap: '.5rem' }}>
            <Search size={16} color="#94A3B8" />
            <input
              id="staff-selector-search"
              type="text"
              placeholder="Search by name, Staff ID, designation, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loadingStaff ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <div className="spinner" />
            <p>Loading staff directory...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: '1.5rem' }}>
            <p>
              {staffList.length === 0
                ? 'No staff members exist in Firestore yet. Create a staff profile first to begin.'
                : 'No active staff members match your search.'}
            </p>
            <Link to="/staff" className="btn btn-gold btn-sm" onClick={closeSelector}>
              <UserPlus size={15} />
              <span>Manage / Add Staff</span>
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '.55rem', maxHeight: '320px', overflowY: 'auto' }}>
            {filtered.map((s) => {
              const isCurrent = selectedStaff?.staffId === s.staffId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectStaff(s)}
                  className="glass"
                  style={{
                    padding: '.8rem 1rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                    borderColor: isCurrent ? 'var(--emerald)' : 'var(--line)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text)' }}>
                      {s.fullName}{' '}
                      <span className="badge gold" style={{ marginLeft: '.35rem' }}>
                        {s.staffId}
                      </span>
                    </div>
                    <small>
                      {s.designation} — {s.department}
                    </small>
                  </div>
                  {isCurrent && (
                    <span className="badge ok">
                      <UserCheck size={12} style={{ marginRight: '4px' }} />
                      Selected
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="row between" style={{ marginTop: '1.1rem' }}>
          {selectedStaff ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={clearStaffSelection}>
              Clear Current Selection
            </button>
          ) : (
            <span />
          )}
          <div className="row">
            <Link to="/staff" className="btn btn-sm" onClick={closeSelector}>
              Staff Directory
            </Link>
            <button type="button" className="btn btn-sm" onClick={closeSelector}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
