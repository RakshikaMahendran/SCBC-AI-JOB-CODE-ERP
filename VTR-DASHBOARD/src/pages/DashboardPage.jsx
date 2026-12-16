import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Building,
  FilePlus2,
  Clock,
  BarChart3,
  Eye,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { computeDashboardStats } from '../services/reportService.js';
import { subscribeAllHistory } from '../services/historyService.js';
import { APPLICATION_STATUSES } from '../utils/constants.js';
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

export default function DashboardPage() {
  const { companies, applications, documents, loading, error } = useData();
  const [recentHistory, setRecentHistory] = useState([]);
  const [detailApp, setDetailApp] = useState(null);
  const [statusApp, setStatusApp] = useState(null);

  useEffect(() => {
    const unsub = subscribeAllHistory((rows) => setRecentHistory(rows.slice(0, 8)), null, 12);
    return () => unsub();
  }, []);

  const stats = useMemo(
    () => computeDashboardStats({ companies, applications, documents }),
    [companies, applications, documents]
  );

  const recentApps = useMemo(() => applications.slice(0, 8), [applications]);

  return (
    <div>
      <PageHeader
        title="VAT Registration Overview"
        subtitle="Manage business VAT registrations and IRD application progress."
        actions={
          <Link to="/vtr/new" className="btn btn-gold">
            <Plus size={17} />
            <span>New VTR Registration</span>
          </Link>
        }
      />

      <StaffRequiredBanner />

      {error && <ErrorState message={error} />}

      {loading ? (
        <LoadingState />
      ) : (
        <>
          <div className="vtr-stat-grid">
            <div className="glass stat-card">
              <span className="stat-label">Total Companies</span>
              <div className="stat">{stats.totalCompanies}</div>
              <small>Registered business entities</small>
            </div>
            <div className="glass stat-card gold">
              <span className="stat-label">Total VTR Applications</span>
              <div className="stat">{stats.totalApplications}</div>
              <small>All internal records</small>
            </div>
            <div className="glass stat-card cyan">
              <span className="stat-label">Pending Applications</span>
              <div className="stat">{stats.pendingApplications}</div>
              <small>Draft, Submitted &amp; Pending IRD</small>
            </div>
            <div className="glass stat-card emerald">
              <span className="stat-label">Approved Registrations</span>
              <div className="stat">{stats.approvedRegistrations}</div>
              <small>VAT issued / approved</small>
            </div>
            <div className="glass stat-card bad">
              <span className="stat-label">Rejected Applications</span>
              <div className="stat">{stats.rejectedApplications}</div>
              <small>Requires review / re-filing</small>
            </div>
            <div className="glass stat-card">
              <span className="stat-label">Total Documents</span>
              <div className="stat">{stats.totalDocuments}</div>
              <small>Active document records</small>
            </div>
          </div>

          <div className="glass" style={{ marginBottom: '1.2rem' }}>
            <div className="row between" style={{ marginBottom: '1rem' }}>
              <div>
                <h2 style={{ marginBottom: '.15rem' }}>Recent VTR Applications</h2>
                <small>Latest VAT registration records from Firestore</small>
              </div>
              <Link to="/vtr" className="btn btn-sm">
                View All Applications
              </Link>
            </div>

            {recentApps.length === 0 ? (
              <EmptyState
                title="No VTR applications yet"
                description="Select your staff identity and start a new VTR registration to populate live application tracking."
                action={
                  <Link to="/vtr/new" className="btn btn-gold btn-sm">
                    <Plus size={15} /> Create First VTR Application
                  </Link>
                }
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reference Number</th>
                      <th>Company Name</th>
                      <th>BR Number</th>
                      <th>TIN</th>
                      <th>Assigned To</th>
                      <th>Uploaded By</th>
                      <th>Application Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApps.map((app) => {
                      const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
                      return (
                        <tr key={app.id}>
                          <td>
                            <strong>{app.referenceNumber}</strong>
                          </td>
                          <td>{app.companyDetails?.companyName || '—'}</td>
                          <td>{app.companyDetails?.brNumber || '—'}</td>
                          <td>{app.companyDetails?.tinNumber || '—'}</td>
                          <td>{app.assignedStaffName || '—'}</td>
                          <td>{app.uploadedByStaffName || '—'}</td>
                          <td>{app.irdDetails?.applicationDate || formatDate(app.createdAt)}</td>
                          <td>
                            <span className={statusBadgeClass(st)}>{st}</span>
                          </td>
                          <td>
                            <div className="row" style={{ gap: '.35rem' }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                title="View Details"
                                onClick={() => setDetailApp(app)}
                              >
                                <Eye size={14} />
                              </button>
                              <Link
                                to={`/vtr/edit/${app.id}`}
                                className="btn btn-sm"
                                title="Edit Application"
                              >
                                <Edit3 size={14} />
                              </Link>
                              <button
                                type="button"
                                className="btn btn-sm"
                                title="Update Status"
                                onClick={() => setStatusApp(app)}
                              >
                                <RefreshCw size={14} />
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

          <div className="grid g2" style={{ marginBottom: '1.2rem' }}>
            <div className="glass">
              <h2>Application Status Overview</h2>
              <small>Live counts across all workflow stages</small>
              <div style={{ display: 'grid', gap: '.75rem', marginTop: '1rem' }}>
                {APPLICATION_STATUSES.map((st) => {
                  const count = stats.statusCounts[st] || 0;
                  const pct =
                    stats.totalApplications > 0
                      ? Math.round((count / stats.totalApplications) * 100)
                      : 0;
                  return (
                    <div key={st}>
                      <div className="row between" style={{ marginBottom: '.25rem' }}>
                        <span className={statusBadgeClass(st)}>{st}</span>
                        <strong>
                          {count} ({pct}%)
                        </strong>
                      </div>
                      <div className="progress">
                        <div style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass">
              <h2>Quick Actions</h2>
              <small>Jump directly to primary staff workflows</small>
              <div className="grid g2" style={{ marginTop: '1rem' }}>
                <Link to="/companies/new" className="btn">
                  <Building size={16} color="#22D3EE" />
                  <span>Register Company</span>
                </Link>
                <Link to="/vtr/new" className="btn btn-gold">
                  <FilePlus2 size={16} />
                  <span>New VTR Registration</span>
                </Link>
                <Link to="/vtr/pending" className="btn">
                  <Clock size={16} color="#FBBF24" />
                  <span>View Pending ({stats.pendingApplications})</span>
                </Link>
                <Link to="/reports" className="btn">
                  <BarChart3 size={16} color="#10B981" />
                  <span>View Reports</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="glass">
            <div className="row between" style={{ marginBottom: '.9rem' }}>
              <div>
                <h2 style={{ marginBottom: '.1rem' }}>Recent Activities</h2>
                <small>Latest registration events recorded by staff</small>
              </div>
              <Link to="/vtr/history" className="btn btn-sm">
                Full History
              </Link>
            </div>
            {recentHistory.length === 0 ? (
              <p className="muted">No recent registration activities recorded yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Activity Description</th>
                      <th>Staff Name</th>
                      <th>Reference Number</th>
                      <th>Date &amp; Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentHistory.map((h) => (
                      <tr key={h.id}>
                        <td>
                          <strong>{h.eventType}</strong>
                          {h.previousValue || h.newValue ? (
                            <div className="muted" style={{ fontSize: '.82rem' }}>
                              {h.previousValue ? `${h.previousValue} → ` : ''}
                              {h.newValue || ''}
                            </div>
                          ) : null}
                        </td>
                        <td>{h.staffName}</td>
                        <td>{h.referenceNumber || '—'}</td>
                        <td>{formatDateTime(h.timestamp || h.clientCreatedIso)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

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
