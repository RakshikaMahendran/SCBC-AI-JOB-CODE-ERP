import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Building,
  FilePlus2,
  Files,
  Clock,
  CheckCircle2,
  History,
  FolderOpen,
  BarChart3,
  Bell,
  Users,
  ShieldAlert,
  Settings,
  UserCog,
  UserCircle2,
} from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import { useStaff } from '../../context/StaffContext.jsx';

export default function Sidebar({ isOpen, onClose }) {
  const { pendingCount, unreadNotificationsCount } = useData();
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();

  const navClass = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main navigation">
      <div className="side-title">VTR Staff Console</div>

      <div className="label">OVERVIEW</div>
      <NavLink to="/" end className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <LayoutDashboard size={16} />
          <span>Dashboard</span>
        </span>
      </NavLink>

      <div className="label">COMPANIES</div>
      <NavLink to="/companies" end className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Building2 size={16} />
          <span>All Companies</span>
        </span>
      </NavLink>
      <NavLink to="/companies/new" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Building size={16} />
          <span>Register Company</span>
        </span>
      </NavLink>

      <div className="label">VTR REGISTRATION</div>
      <NavLink to="/vtr/new" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <FilePlus2 size={16} />
          <span>New VTR Registration</span>
        </span>
      </NavLink>
      <NavLink to="/vtr" end className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Files size={16} />
          <span>All VTR Applications</span>
        </span>
      </NavLink>
      <NavLink to="/vtr/pending" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Clock size={16} />
          <span>Pending Applications</span>
        </span>
        <span className="pill">{pendingCount}</span>
      </NavLink>
      <NavLink to="/vtr/approved" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <CheckCircle2 size={16} />
          <span>Approved Registrations</span>
        </span>
      </NavLink>
      <NavLink to="/vtr/history" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <History size={16} />
          <span>Registration History</span>
        </span>
      </NavLink>

      <div className="label">RECORDS</div>
      <NavLink to="/documents" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <FolderOpen size={16} />
          <span>Documents</span>
        </span>
      </NavLink>
      <NavLink to="/reports" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <BarChart3 size={16} />
          <span>Reports &amp; Analytics</span>
        </span>
      </NavLink>
      <NavLink to="/notifications" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Bell size={16} />
          <span>Notifications</span>
        </span>
        {unreadNotificationsCount > 0 && (
          <span className="pill">{unreadNotificationsCount}</span>
        )}
      </NavLink>

      <div className="label">ADMINISTRATION</div>
      <NavLink to="/staff" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Users size={16} />
          <span>Staff</span>
        </span>
      </NavLink>
      <NavLink to="/audit-logs" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <ShieldAlert size={16} />
          <span>Audit Logs</span>
        </span>
      </NavLink>
      <NavLink to="/settings" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <Settings size={16} />
          <span>Settings &amp; VTR Rules</span>
        </span>
      </NavLink>

      <div className="label">WORKING AS</div>
      <a
        href="#select-staff"
        className={hasValidStaff ? '' : 'sub-warn'}
        onClick={(e) => {
          e.preventDefault();
          openSelector();
          onClose?.();
        }}
      >
        <span className="sidebar-link-content">
          <UserCog size={16} />
          <span>
            {hasValidStaff
              ? selectedStaff.fullName
              : 'Staff Identity (Select Required)'}
          </span>
        </span>
      </a>
      <NavLink to="/profile" className={navClass} onClick={onClose}>
        <span className="sidebar-link-content">
          <UserCircle2 size={16} />
          <span>My Profile</span>
        </span>
      </NavLink>
    </aside>
  );
}
