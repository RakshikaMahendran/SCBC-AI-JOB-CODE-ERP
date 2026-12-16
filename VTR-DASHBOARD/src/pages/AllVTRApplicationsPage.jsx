import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Eye,
  Edit3,
  RefreshCw,
  FolderOpen,
  History,
  ArrowUpDown,
} from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { useStaff } from '../context/StaffContext.jsx';
import { APPLICATION_STATUSES, COMPANY_TYPES } from '../utils/constants.js';
import { formatDate, formatDateTime, statusBadgeClass } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StaffRequiredBanner,
} from '../components/common/CommonUI.jsx';
import ApplicationDetailModal from '../components/modals/ApplicationDetailModal.jsx';
import StatusUpdateModal from '../components/modals/StatusUpdateModal.jsx';

const PAGE_SIZE = 10;

export default function AllVTRApplicationsPage() {
  const navigate = useNavigate();
  const { applications, loading, error } = useData();
  const { staffList } = useStaff();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortField, setSortField] = useState('updatedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [detailApp, setDetailApp] = useState(null);
  const [statusApp, setStatusApp] = useState(null);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = applications.filter((app) => {
      const c = app.companyDetails || {};
      const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
      const appDate = app.irdDetails?.applicationDate || '';

      if (q) {
        const match =
          app.referenceNumber?.toLowerCase().includes(q) ||
          c.companyName?.toLowerCase().includes(q) ||
          c.brNumber?.toLowerCase().includes(q) ||
          c.tinNumber?.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter && st !== statusFilter) return false;
      if (typeFilter && c.companyType !== typeFilter) return false;
      if (staffFilter && app.assignedStaffId !== staffFilter) return false;
      if (dateFilter && appDate !== dateFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = '';
      let vb = '';
      if (sortField === 'referenceNumber') {
        va = a.referenceNumber || '';
        vb = b.referenceNumber || '';
      } else if (sortField === 'companyName') {
        va = a.companyDetails?.companyName || '';
        vb = b.companyDetails?.companyName || '';
      } else if (sortField === 'applicationDate') {
        va = a.irdDetails?.applicationDate || '';
        vb = b.irdDetails?.applicationDate || '';
      } else if (sortField === 'status') {
        va = a.status || a.irdDetails?.applicationStatus || '';
        vb = b.status || b.irdDetails?.applicationStatus || '';
      } else {
        va = a.updatedAt?.seconds || 0;
        vb = b.updatedAt?.seconds || 0;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [applications, search, statusFilter, typeFilter, staffFilter, dateFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="All VTR Applications"
        subtitle="Search, filter, sort, and manage all VAT registration applications."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'All VTR Applications' }]}
        actions={
          <Link to="/vtr/new" className="btn btn-gold">
            <Plus size={16} />
            <span>New VTR Registration</span>
          </Link>
        }
      />

      <StaffRequiredBanner />

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search (Ref / Company / BR / TIN)</label>
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Company Type</label>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Types</option>
              {COMPANY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Assigned Staff</label>
            <select
              value={staffFilter}
              onChange={(e) => {
                setStaffFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Staff</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.staffId}>
                  {s.fullName} ({s.staffId})
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Application Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading VTR applications..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching VTR applications"
            description="Adjust your filters or create a new VTR registration."
            action={
              <Link to="/vtr/new" className="btn btn-gold btn-sm">
                <Plus size={15} /> New VTR Registration
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('referenceNumber')}
                        style={{ background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        Reference Number <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('companyName')}
                        style={{ background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        Company Name <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>BR Number</th>
                    <th>TIN</th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('applicationDate')}
                        style={{ background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        Application Date <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>VAT Type</th>
                    <th>Assigned To</th>
                    <th>Uploaded By</th>
                    <th>
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        style={{ background: 'none', border: 0, color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        Status <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>Last Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((app) => {
                    const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
                    return (
                      <tr key={app.id}>
                        <td>
                          <strong>{app.referenceNumber}</strong>
                        </td>
                        <td>{app.companyDetails?.companyName || '—'}</td>
                        <td>{app.companyDetails?.brNumber || '—'}</td>
                        <td>{app.companyDetails?.tinNumber || '—'}</td>
                        <td>{app.irdDetails?.applicationDate || formatDate(app.createdAt)}</td>
                        <td>{app.vatDetails?.vatRegistrationType || '—'}</td>
                        <td>{app.assignedStaffName || '—'}</td>
                        <td>{app.uploadedByStaffName || '—'}</td>
                        <td>
                          <span className={statusBadgeClass(st)}>{st}</span>
                        </td>
                        <td>{formatDateTime(app.updatedAt)}</td>
                        <td>
                          <div className="row" style={{ gap: '.3rem' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="View"
                              onClick={() => setDetailApp(app)}
                            >
                              <Eye size={13} />
                            </button>
                            <Link
                              to={`/vtr/edit/${app.id}`}
                              className="btn btn-sm"
                              title="Edit"
                            >
                              <Edit3 size={13} />
                            </Link>
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="Update Status"
                              onClick={() => setStatusApp(app)}
                            >
                              <RefreshCw size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="View Documents"
                              onClick={() =>
                                navigate(`/documents?ref=${encodeURIComponent(app.referenceNumber)}`)
                              }
                            >
                              <FolderOpen size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              title="View History"
                              onClick={() =>
                                navigate(`/vtr/history?ref=${encodeURIComponent(app.referenceNumber)}`)
                              }
                            >
                              <History size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pager between">
              <small>
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </small>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <small>
                  Page {currentPage} of {totalPages}
                </small>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <ApplicationDetailModal
        application={detailApp}
        open={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
      />
      <StatusUpdateModal
        application={statusApp}
        open={Boolean(statusApp)}
        onClose={() => setStatusApp(null)}
      />
    </div>
  );
}
