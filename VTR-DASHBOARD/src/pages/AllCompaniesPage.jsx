import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building, Eye, Edit3, Search, FilePlus2, X } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { useStaff } from '../context/StaffContext.jsx';
import { BUSINESS_NATURES, COMPANY_TYPES } from '../utils/constants.js';
import { updateCompany } from '../services/companyService.js';
import { hasErrors, validateCompanySection } from '../utils/validators.js';
import { formatDateTime, statusBadgeClass } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StaffRequiredBanner,
} from '../components/common/CommonUI.jsx';

export default function AllCompaniesPage() {
  const { companies, applications, loading, error, pushToast } = useData();
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();

  const [search, setSearch] = useState('');
  const [viewCompany, setViewCompany] = useState(null);
  const [editCompany, setEditCompany] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.companyName?.toLowerCase().includes(q) ||
        c.brNumber?.toLowerCase().includes(q) ||
        c.tinNumber?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const linkedApps = useMemo(() => {
    if (!viewCompany) return [];
    return applications.filter(
      (a) =>
        a.companyId === viewCompany.id ||
        a.companyDetails?.brNormalized === viewCompany.brNormalized
    );
  }, [applications, viewCompany]);

  const startEdit = (company) => {
    if (!hasValidStaff) {
      openSelector();
      return;
    }
    setEditCompany(company);
    setEditForm({
      companyName: company.companyName || '',
      brNumber: company.brNumber || '',
      tinNumber: company.tinNumber || '',
      companyType: company.companyType || '',
      dateOfIncorporation: company.dateOfIncorporation || '',
      businessAddress: company.businessAddress || '',
      phoneNumber: company.phoneNumber || '',
      email: company.email || '',
      natureOfBusiness: company.natureOfBusiness || '',
    });
    setEditErrors({});
    setSaveErr('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaveErr('');
    if (!hasValidStaff) {
      openSelector();
      return;
    }
    const errs = validateCompanySection(editForm);
    setEditErrors(errs);
    if (hasErrors(errs)) return;

    try {
      setSaving(true);
      await updateCompany(editCompany.id, editForm, selectedStaff, editCompany);
      pushToast(`Company "${editForm.companyName}" updated.`, 'success');
      setEditCompany(null);
    } catch (err) {
      setSaveErr(err?.message || 'Failed to update company.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="All Companies"
        subtitle="Manage registered client business entities, search by BR/TIN, and view linked VTR applications."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'All Companies' }]}
        actions={
          <Link to="/companies/new" className="btn btn-gold">
            <Building size={16} />
            <span>Register Company</span>
          </Link>
        }
      />

      <StaffRequiredBanner />

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div className="row" style={{ gap: '.5rem', flex: '1 1 280px' }}>
            <Search size={16} color="#94A3B8" />
            <input
              type="text"
              placeholder="Search by Company Name, BR Number, TIN, or Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: '440px' }}
            />
          </div>
          <small>{filtered.length} company record(s)</small>
        </div>

        {loading ? (
          <LoadingState message="Loading companies..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No companies registered"
            description="Register a client company first or create a new VTR registration to add one automatically."
            action={
              <Link to="/companies/new" className="btn btn-gold btn-sm">
                <Building size={15} /> Register Company
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>BR Number</th>
                  <th>TIN</th>
                  <th>Type</th>
                  <th>Nature</th>
                  <th>VTR Apps</th>
                  <th>Last Updated By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const appCount = applications.filter(
                    (a) =>
                      a.companyId === c.id ||
                      a.companyDetails?.brNormalized === c.brNormalized
                  ).length;
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.companyName}</strong>
                      </td>
                      <td>{c.brNumber}</td>
                      <td>{c.tinNumber}</td>
                      <td>{c.companyType}</td>
                      <td>{c.natureOfBusiness}</td>
                      <td>
                        <span className="badge cyan">{appCount}</span>
                      </td>
                      <td>
                        <div>{c.updatedByStaffName || c.createdByStaffName || '—'}</div>
                        <small>{formatDateTime(c.updatedAt)}</small>
                      </td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="View Company Details"
                            onClick={() => setViewCompany(c)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            title="Edit Company"
                            onClick={() => startEdit(c)}
                          >
                            <Edit3 size={14} />
                          </button>
                          <Link
                            to={`/vtr/new?companyId=${c.id}`}
                            className="btn btn-sm btn-gold"
                            title="Start VTR Application for Company"
                          >
                            <FilePlus2 size={14} />
                          </Link>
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

      {viewCompany && (
        <div className="vtr-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vtr-modal vtr-modal-lg">
            <div className="row between" style={{ marginBottom: '1rem' }}>
              <div>
                <h2 style={{ marginBottom: '.15rem' }}>{viewCompany.companyName}</h2>
                <small>
                  BR: {viewCompany.brNumber} | TIN: {viewCompany.tinNumber}
                </small>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setViewCompany(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
              <div className="vtr-kv">
                <span className="k">Company Type</span>
                <span className="v">{viewCompany.companyType}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Date of Incorporation</span>
                <span className="v">{viewCompany.dateOfIncorporation}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Nature of Business</span>
                <span className="v">{viewCompany.natureOfBusiness}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Phone &amp; Email</span>
                <span className="v">
                  {viewCompany.phoneNumber} | {viewCompany.email}
                </span>
              </div>
              <div className="vtr-kv">
                <span className="k">Business Address</span>
                <span className="v">{viewCompany.businessAddress}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Created / Updated By</span>
                <span className="v">
                  {viewCompany.createdByStaffName} / {viewCompany.updatedByStaffName}
                </span>
              </div>
            </div>

            <h3>Linked VTR Applications ({linkedApps.length})</h3>
            {linkedApps.length === 0 ? (
              <p className="muted">No VTR applications linked to this company yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reference Number</th>
                      <th>Application Date</th>
                      <th>VAT Type</th>
                      <th>Assigned To</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linkedApps.map((a) => {
                      const st = a.status || a.irdDetails?.applicationStatus || 'Draft';
                      return (
                        <tr key={a.id}>
                          <td>{a.referenceNumber}</td>
                          <td>{a.irdDetails?.applicationDate || '—'}</td>
                          <td>{a.vatDetails?.vatRegistrationType || '—'}</td>
                          <td>{a.assignedStaffName}</td>
                          <td>
                            <span className={statusBadgeClass(st)}>{st}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {editCompany && (
        <div className="vtr-modal-backdrop" role="dialog" aria-modal="true">
          <div className="vtr-modal vtr-modal-lg">
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <h2>Edit Company: {editCompany.companyName}</h2>
              <button type="button" className="btn btn-sm" onClick={() => setEditCompany(null)}>
                <X size={16} />
              </button>
            </div>
            {saveErr && <div className="alert-danger">{saveErr}</div>}

            <form onSubmit={handleSaveEdit}>
              <div className="grid g2">
                <div className={`field ${editErrors.companyName ? 'has-error' : ''}`}>
                  <label>Company Name *</label>
                  <input
                    type="text"
                    value={editForm.companyName}
                    onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })}
                  />
                  {editErrors.companyName && <p className="err">{editErrors.companyName}</p>}
                </div>
                <div className={`field ${editErrors.brNumber ? 'has-error' : ''}`}>
                  <label>BR Number *</label>
                  <input
                    type="text"
                    value={editForm.brNumber}
                    onChange={(e) => setEditForm({ ...editForm, brNumber: e.target.value })}
                  />
                  {editErrors.brNumber && <p className="err">{editErrors.brNumber}</p>}
                </div>
                <div className={`field ${editErrors.tinNumber ? 'has-error' : ''}`}>
                  <label>TIN Number (9 Digits) *</label>
                  <input
                    type="text"
                    value={editForm.tinNumber}
                    onChange={(e) => setEditForm({ ...editForm, tinNumber: e.target.value })}
                  />
                  {editErrors.tinNumber && <p className="err">{editErrors.tinNumber}</p>}
                </div>
                <div className={`field ${editErrors.companyType ? 'has-error' : ''}`}>
                  <label>Company Type *</label>
                  <select
                    value={editForm.companyType}
                    onChange={(e) => setEditForm({ ...editForm, companyType: e.target.value })}
                  >
                    {COMPANY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {editErrors.companyType && <p className="err">{editErrors.companyType}</p>}
                </div>
                <div className={`field ${editErrors.dateOfIncorporation ? 'has-error' : ''}`}>
                  <label>Date of Incorporation *</label>
                  <input
                    type="date"
                    value={editForm.dateOfIncorporation}
                    onChange={(e) =>
                      setEditForm({ ...editForm, dateOfIncorporation: e.target.value })
                    }
                  />
                  {editErrors.dateOfIncorporation && (
                    <p className="err">{editErrors.dateOfIncorporation}</p>
                  )}
                </div>
                <div className={`field ${editErrors.natureOfBusiness ? 'has-error' : ''}`}>
                  <label>Nature of Business *</label>
                  <select
                    value={editForm.natureOfBusiness}
                    onChange={(e) =>
                      setEditForm({ ...editForm, natureOfBusiness: e.target.value })
                    }
                  >
                    {BUSINESS_NATURES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  {editErrors.natureOfBusiness && (
                    <p className="err">{editErrors.natureOfBusiness}</p>
                  )}
                </div>
                <div className={`field ${editErrors.phoneNumber ? 'has-error' : ''}`}>
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    value={editForm.phoneNumber}
                    onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                  />
                  {editErrors.phoneNumber && <p className="err">{editErrors.phoneNumber}</p>}
                </div>
                <div className={`field ${editErrors.email ? 'has-error' : ''}`}>
                  <label>Email Address *</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                  {editErrors.email && <p className="err">{editErrors.email}</p>}
                </div>
              </div>
              <div className={`field ${editErrors.businessAddress ? 'has-error' : ''}`}>
                <label>Business Address *</label>
                <textarea
                  rows={2}
                  value={editForm.businessAddress}
                  onChange={(e) => setEditForm({ ...editForm, businessAddress: e.target.value })}
                />
                {editErrors.businessAddress && <p className="err">{editErrors.businessAddress}</p>}
              </div>

              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-sm" onClick={() => setEditCompany(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-gold btn-sm" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
