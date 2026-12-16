import React, { useMemo, useState } from 'react';
import { UserPlus, Edit3, Eye, CheckCircle2, Power, Search, UserCheck } from 'lucide-react';
import { useStaff } from '../context/StaffContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  createStaff,
  toggleStaffStatus,
  updateStaff,
  validateStaffPayload,
} from '../services/staffService.js';
import { hasErrors } from '../utils/validators.js';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

const emptyForm = {
  staffId: '',
  fullName: '',
  designation: '',
  department: 'Corporate Legal Division',
  phoneNumber: '',
  email: '',
  active: true,
};

export default function StaffPage() {
  const {
    staffList,
    loadingStaff,
    staffError,
    selectedStaff,
    selectStaff,
  } = useStaff();
  const { pushToast } = useData();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (s) =>
        s.staffId?.toLowerCase().includes(q) ||
        s.fullName?.toLowerCase().includes(q) ||
        s.designation?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
    );
  }, [staffList, search]);

  const openNewForm = () => {
    setEditingRecord(null);
    setForm(emptyForm);
    setErrors({});
    setSubmitError('');
    setFormOpen(true);
  };

  const openEditForm = (rec) => {
    setEditingRecord(rec);
    setForm({
      staffId: rec.staffId || '',
      fullName: rec.fullName || '',
      designation: rec.designation || '',
      department: rec.department || '',
      phoneNumber: rec.phoneNumber || '',
      email: rec.email || '',
      active: rec.active !== false,
    });
    setErrors({});
    setSubmitError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = validateStaffPayload(form);
    setErrors(errs);
    if (hasErrors(errs)) return;

    try {
      setSaving(true);
      if (editingRecord) {
        await updateStaff(editingRecord.id, form, selectedStaff, editingRecord);
        pushToast(`Staff profile ${form.fullName} updated.`, 'success');
      } else {
        const created = await createStaff(form, selectedStaff);
        pushToast(`Staff profile ${created.fullName} created.`, 'success');
        if (!selectedStaff && created.active) {
          selectStaff(created);
        }
      }
      setFormOpen(false);
    } catch (err) {
      setSubmitError(err?.message || 'Unable to save staff profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmToggle) return;
    try {
      await toggleStaffStatus(confirmToggle, selectedStaff);
      pushToast(
        `${confirmToggle.fullName} ${confirmToggle.active ? 'deactivated' : 'activated'}.`,
        'info'
      );
    } catch (err) {
      pushToast(err?.message || 'Failed to update staff status.', 'error');
    } finally {
      setConfirmToggle(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Staff Management"
        subtitle="Manage internal Corporate Legal Division staff identities. Manual selection is an operational label, not authentication."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Staff' }]}
        actions={
          <button type="button" className="btn btn-gold" onClick={openNewForm}>
            <UserPlus size={16} />
            <span>Add Staff</span>
          </button>
        }
      />

      <div className="alert-info">
        <strong>Security Note:</strong> Because this internal staff console intentionally omits login
        and passwords, selecting a staff profile sets an operational label for Assigned To, Uploaded
        By, and audit history. Do not rely on manual selection as secure authorization.
      </div>

      {staffError && <ErrorState message={staffError} />}

      {formOpen && (
        <div className="glass" style={{ marginBottom: '1.2rem' }}>
          <h2 style={{ marginBottom: '.8rem' }}>
            {editingRecord ? `Edit Staff: ${editingRecord.fullName}` : 'Add Staff Member'}
          </h2>
          {submitError && <div className="alert-danger">{submitError}</div>}
          <form onSubmit={handleSave}>
            <div className="grid g3">
              <div className={`field ${errors.staffId ? 'has-error' : ''}`}>
                <label htmlFor="st-id">Staff ID *</label>
                <input
                  id="st-id"
                  type="text"
                  value={form.staffId}
                  onChange={(e) => setForm({ ...form, staffId: e.target.value })}
                  placeholder="e.g., VTR-001"
                />
                {errors.staffId && <p className="err">{errors.staffId}</p>}
              </div>

              <div className={`field ${errors.fullName ? 'has-error' : ''}`}>
                <label htmlFor="st-name">Staff Full Name *</label>
                <input
                  id="st-name"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Full name"
                />
                {errors.fullName && <p className="err">{errors.fullName}</p>}
              </div>

              <div className={`field ${errors.designation ? 'has-error' : ''}`}>
                <label htmlFor="st-desig">Designation *</label>
                <input
                  id="st-desig"
                  type="text"
                  value={form.designation}
                  onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  placeholder="e.g., Legal Compliance Officer"
                />
                {errors.designation && <p className="err">{errors.designation}</p>}
              </div>

              <div className={`field ${errors.department ? 'has-error' : ''}`}>
                <label htmlFor="st-dept">Department *</label>
                <input
                  id="st-dept"
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
                {errors.department && <p className="err">{errors.department}</p>}
              </div>

              <div className={`field ${errors.phoneNumber ? 'has-error' : ''}`}>
                <label htmlFor="st-phone">Phone Number *</label>
                <input
                  id="st-phone"
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="0771234567"
                />
                {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
              </div>

              <div className={`field ${errors.email ? 'has-error' : ''}`}>
                <label htmlFor="st-email">Email Address *</label>
                <input
                  id="st-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="staff@company.lk"
                />
                {errors.email && <p className="err">{errors.email}</p>}
              </div>
            </div>

            <label className="check" style={{ marginBottom: '1rem' }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span>Active Staff Member (available in working identity selector)</span>
            </label>

            <div className="row">
              <button type="submit" className="btn btn-gold" disabled={saving}>
                {saving ? 'Saving...' : editingRecord ? 'Update Staff' : 'Create Staff'}
              </button>
              <button type="button" className="btn" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="glass">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.5rem', flex: '1 1 280px' }}>
            <Search size={16} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search staff by ID, name, designation, department, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: '420px' }}
            />
          </div>
          <small>{filtered.length} staff member(s)</small>
        </div>

        {loadingStaff ? (
          <LoadingState message="Loading staff directory..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No staff records found"
            description="Add your internal staff profiles to enable staff identity selection and VTR application tracking."
            action={
              <button type="button" className="btn btn-gold btn-sm" onClick={openNewForm}>
                <UserPlus size={15} /> Add First Staff Member
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Staff ID</th>
                  <th>Full Name</th>
                  <th>Designation</th>
                  <th>Department</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const isCurrent = selectedStaff?.staffId === s.staffId;
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.staffId}</strong>
                      </td>
                      <td>
                        {s.fullName}{' '}
                        {isCurrent && <span className="badge ok">Working As</span>}
                      </td>
                      <td>{s.designation}</td>
                      <td>{s.department}</td>
                      <td>{s.phoneNumber}</td>
                      <td>{s.email}</td>
                      <td>
                        <span className={`badge ${s.active !== false ? 'ok' : 'bad'}`}>
                          {s.active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          {s.active !== false && !isCurrent && (
                            <button
                              type="button"
                              className="btn btn-sm btn-green"
                              title="Work as this staff member"
                              onClick={() => {
                                selectStaff(s);
                                pushToast(`Working identity set to ${s.fullName}.`, 'success');
                              }}
                            >
                              <UserCheck size={14} /> Use
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="View"
                            onClick={() => setViewingRecord(s)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="Edit"
                            onClick={() => openEditForm(s)}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${s.active !== false ? 'btn-danger' : ''}`}
                            title={s.active !== false ? 'Deactivate' : 'Activate'}
                            onClick={() => setConfirmToggle(s)}
                          >
                            {s.active !== false ? <Power size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewingRecord && (
        <div className="vtr-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vtr-modal">
            <h2>{viewingRecord.fullName}</h2>
            <div className="vtr-detail-grid" style={{ marginTop: '1rem' }}>
              <div className="vtr-kv">
                <span className="k">Staff ID</span>
                <span className="v">{viewingRecord.staffId}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Designation</span>
                <span className="v">{viewingRecord.designation}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Department</span>
                <span className="v">{viewingRecord.department}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Phone Number</span>
                <span className="v">{viewingRecord.phoneNumber}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Email Address</span>
                <span className="v">{viewingRecord.email}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Status</span>
                <span className="v">{viewingRecord.active !== false ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: '1.2rem' }}>
              <button type="button" className="btn btn-sm" onClick={() => setViewingRecord(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmToggle)}
        title={confirmToggle?.active !== false ? 'Deactivate Staff Member?' : 'Activate Staff Member?'}
        message={
          confirmToggle?.active !== false
            ? `Deactivating ${confirmToggle?.fullName} prevents selecting them as the active working identity.`
            : `Activate ${confirmToggle?.fullName} so they can be selected as the working identity?`
        }
        confirmLabel={confirmToggle?.active !== false ? 'Deactivate' : 'Activate'}
        danger={confirmToggle?.active !== false}
        onConfirm={handleConfirmToggle}
        onCancel={() => setConfirmToggle(null)}
      />
    </div>
  );
}
