import React, { useState } from 'react';
import { X } from 'lucide-react';
import { APPLICATION_STATUSES } from '../../utils/constants.js';
import { useStaff } from '../../context/StaffContext.jsx';
import { useData } from '../../context/DataContext.jsx';
import { updateApplicationStatus } from '../../services/vtrService.js';
import { validateDate, validateIRDReference, validateVATNumber } from '../../utils/validators.js';

export default function StatusUpdateModal({ application, open, onClose }) {
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();
  const { pushToast, settings } = useData();
  const statusOptions = settings?.applicationStatusOptions || APPLICATION_STATUSES;

  const [newStatus, setNewStatus] = useState(
    application?.status || application?.irdDetails?.applicationStatus || 'Draft'
  );
  const [irdReferenceNumber, setIrdReferenceNumber] = useState(
    application?.irdDetails?.irdReferenceNumber || ''
  );
  const [approvalDate, setApprovalDate] = useState(
    application?.irdDetails?.approvalDate || ''
  );
  const [vatNumber, setVatNumber] = useState(application?.irdDetails?.vatNumber || '');
  const [rejectionReason, setRejectionReason] = useState(
    application?.irdDetails?.rejectionReason || ''
  );
  const [staffRemarks, setStaffRemarks] = useState(
    application?.irdDetails?.staffRemarks || ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open || !application) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!hasValidStaff) {
      openSelector();
      setError('Select an active staff identity before updating application status.');
      return;
    }

    if (irdReferenceNumber.trim()) {
      const irdErr = validateIRDReference(irdReferenceNumber);
      if (irdErr) {
        setError(irdErr);
        return;
      }
    }

    if (newStatus === 'Approved') {
      const dErr = validateDate(approvalDate, {
        required: true,
        allowFuture: false,
        label: 'Approval Date',
        minYear: 2000,
      });
      if (dErr) {
        setError(dErr);
        return;
      }
      const vErr = validateVATNumber(vatNumber, { required: true });
      if (vErr) {
        setError(vErr);
        return;
      }
    }

    if (newStatus === 'Rejected' && !rejectionReason.trim()) {
      setError('Rejection Reason is required when status is Rejected.');
      return;
    }

    try {
      setSaving(true);
      await updateApplicationStatus(
        application,
        {
          newStatus,
          approvalDate,
          vatNumber,
          rejectionReason,
          irdReferenceNumber,
          staffRemarks,
        },
        selectedStaff
      );
      pushToast(`Status updated to "${newStatus}" for ${application.referenceNumber}.`, 'success');
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="vtr-modal-backdrop" role="dialog" aria-modal="true" aria-label="Update Application Status">
      <div className="vtr-modal">
        <div className="row between" style={{ marginBottom: '.8rem' }}>
          <div>
            <h2 style={{ marginBottom: '.1rem' }}>Update Status: {application.referenceNumber}</h2>
            <small>{application.companyDetails?.companyName}</small>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="status-select">Application Status</label>
            <select
              id="status-select"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="status-ird-ref">IRD Reference Number</label>
            <input
              id="status-ird-ref"
              type="text"
              value={irdReferenceNumber}
              onChange={(e) => setIrdReferenceNumber(e.target.value)}
              placeholder="e.g., IRD/VAT/2026/00124"
            />
          </div>

          {newStatus === 'Approved' && (
            <div className="grid g2">
              <div className="field">
                <label htmlFor="status-approval-date">Approval Date *</label>
                <input
                  id="status-approval-date"
                  type="date"
                  value={approvalDate}
                  onChange={(e) => setApprovalDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="status-vat-num">VAT Number *</label>
                <input
                  id="status-vat-num"
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="e.g., 123456789-7000"
                />
              </div>
            </div>
          )}

          {newStatus === 'Rejected' && (
            <div className="field">
              <label htmlFor="status-rejection-reason">Rejection Reason *</label>
              <textarea
                id="status-rejection-reason"
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Document the IRD rejection reason..."
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="status-remarks">Staff Remarks</label>
            <textarea
              id="status-remarks"
              rows={2}
              value={staffRemarks}
              onChange={(e) => setStaffRemarks(e.target.value)}
              placeholder="Internal follow-up remarks..."
            />
          </div>

          <div className="row between" style={{ marginTop: '1rem' }}>
            <small>
              Recorded by: {hasValidStaff ? `${selectedStaff.fullName} (${selectedStaff.staffId})` : 'Staff selection required'}
            </small>
            <div className="row">
              <button type="button" className="btn btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-gold btn-sm" disabled={saving}>
                {saving ? 'Updating...' : 'Save Status Change'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
