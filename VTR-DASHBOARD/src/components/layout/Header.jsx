import React from 'react';
import { Link } from 'react-router-dom';
import { Menu, Plus, UserCheck, AlertCircle } from 'lucide-react';
import { useStaff } from '../../context/StaffContext.jsx';

export default function Header({ onToggleSidebar }) {
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="row" style={{ gap: '.75rem' }}>
          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle navigation menu"
            onClick={onToggleSidebar}
          >
            <Menu size={18} />
          </button>

          <Link to="/" className="brand">
            <div className="vtr-logo-box" aria-hidden="true">
              VTR
            </div>
            <div className="brand-text">
              <strong>VTR – VAT Registration</strong>
              <small>CORPORATE LEGAL DIVISION</small>
            </div>
          </Link>
        </div>

        <div className="vtr-header-actions">
          <Link to="/vtr/new" className="btn btn-gold btn-sm">
            <Plus size={16} />
            <span>New VTR Registration</span>
          </Link>

          <button
            type="button"
            onClick={openSelector}
            className={`staff-selector-btn ${hasValidStaff ? 'selected' : 'unselected'}`}
            title="Select active staff identity"
          >
            {hasValidStaff ? (
              <>
                <UserCheck size={16} color="#10B981" />
                <span>
                  {selectedStaff.fullName} ({selectedStaff.staffId})
                </span>
              </>
            ) : (
              <>
                <AlertCircle size={16} color="#F87171" />
                <span>Select Staff (Required)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
