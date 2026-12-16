import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useStaff } from '../../context/StaffContext.jsx';

export function PageHeader({ title, subtitle, breadcrumbs = [], actions = null }) {
  return (
    <div className="page-head">
      <div>
        {breadcrumbs.length > 0 && (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {breadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span>/</span>}
                {b.to ? <Link to={b.to}>{b.label}</Link> : <span>{b.label}</span>}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

export function StaffRequiredBanner() {
  const { hasValidStaff, openSelector } = useStaff();
  if (hasValidStaff) return null;
  return (
    <div className="alert-danger row between" role="alert">
      <div className="row">
        <AlertTriangle size={18} />
        <div>
          <strong>Staff Identity Selection Required:</strong> Select an active staff member before creating, editing, uploading documents, or submitting any VTR registration.
        </div>
      </div>
      <button type="button" className="btn btn-gold btn-sm" onClick={openSelector}>
        Select Staff Identity
      </button>
    </div>
  );
}

export function LoadingState({ message = 'Loading records from Firestore...' }) {
  return (
    <div className="glass empty-state" role="status">
      <div className="spinner" aria-hidden="true" />
      <p style={{ marginTop: '.75rem', marginBottom: 0 }}>{message}</p>
    </div>
  );
}

export function ErrorState({ title = 'Unable to load data', message }) {
  return (
    <div className="alert-danger" role="alert">
      <strong>{title}: </strong>
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="glass empty-state">
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <div className="vtr-modal-backdrop" role="dialog" aria-modal="true">
      <div className="vtr-modal">
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="row right" style={{ justifyContent: 'flex-end', marginTop: '1.2rem' }}>
          <button type="button" className="btn btn-sm" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-sm ${danger ? 'btn-danger' : 'btn-gold'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;
  return (
    <div className="flash-wrap" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`flash ${t.type}`}>
          <div className="row" style={{ gap: '.55rem' }}>
            {t.type === 'success' ? (
              <CheckCircle2 size={17} color="#10B981" />
            ) : t.type === 'error' ? (
              <AlertTriangle size={17} color="#F87171" />
            ) : (
              <Info size={17} color="#22D3EE" />
            )}
            <span style={{ fontSize: '.88rem' }}>{t.message}</span>
          </div>
          <button type="button" aria-label="Dismiss" onClick={() => onDismiss(t.id)}>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
