import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, RefreshCw, Edit3 } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { PENDING_STATUSES } from '../utils/constants.js';
import {
  calculateDaysPending,
  formatDateTime,
  statusBadgeClass,
} from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StaffRequiredBanner,
} from '../components/common/CommonUI.jsx';
import ApplicationDetailModal from '../components/modals/ApplicationDetailModal.jsx';
import StatusUpdateModal from '../components/modals/StatusUpdateModal.jsx';

export default function PendingApplicationsPage() {
  const { applications, loading, error } = useData();
  const [statusFilter, setStatusFilter] = useState('');
  const [detailApp, setDetailApp] = useState(null);
  const [statusApp, setStatusApp] = useState(null);

  const pendingApps = useMemo(() => {
    return applications.filter((app) => {
      const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
      if (!PENDING_STATUSES.includes(st)) return false;
      if (statusFilter && st !== statusFilter) return false;
      return true;
    });
  }, [applications, statusFilter]);

  return (
    <div>
      <PageHeader
        title="Pending Applications"
        subtitle="Track Draft, Submitted, and Pending IRD applications requiring follow-up."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Pending Applications' },
        ]}
        actions={
          <span className="badge gold" style={{ fontSize: '.9rem', padding: '.35rem .85rem' }}>
            Pending Count: {pendingApps.length}
          </span>
        }
      />

      <StaffRequiredBanner />
      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${statusFilter === '' ? 'active' : ''}`}
            onClick={() => setStatusFilter('')}
          >
            All Pending
          </button>
          {PENDING_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Loading pending applications..." />
        ) : pendingApps.length === 0 ? (
          <EmptyState
            title="No pending applications"
            description="All Draft, Submitted, and Pending IRD applications have been resolved or none exist yet."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference Number</th>
                  <th>Company Name</th>
                  <th>Status</th>
                  <th>Days Pending</th>
                  <th>Assigned Staff</th>
                  <th>Last Updated</th>
                  <th>Follow-up Remarks</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingApps.map((app) => {
                  const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
                  const days = calculateDaysPending(
                    app.irdDetails?.applicationDate || app.createdAt
                  );
                  return (
                    <tr key={app.id}>
                      <td>
                        <strong>{app.referenceNumber}</strong>
                      </td>
                      <td>{app.companyDetails?.companyName || '—'}</td>
                      <td>
                        <span className={statusBadgeClass(st)}>{st}</span>
                      </td>
                      <td>
                        <span className={`badge ${days > 14 ? 'warn' : 'cyan'}`}>
                          {days} day(s)
                        </span>
                      </td>
                      <td>{app.assignedStaffName || '—'}</td>
                      <td>{formatDateTime(app.updatedAt)}</td>
                      <td>{app.irdDetails?.staffRemarks || '—'}</td>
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
                          <Link to={`/vtr/edit/${app.id}`} className="btn btn-sm" title="Edit">
                            <Edit3 size={14} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-gold"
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
