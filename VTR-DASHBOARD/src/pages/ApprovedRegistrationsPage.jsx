import React, { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';
import ApplicationDetailModal from '../components/modals/ApplicationDetailModal.jsx';

export default function ApprovedRegistrationsPage() {
  const { applications, loading, error } = useData();
  const [search, setSearch] = useState('');
  const [detailApp, setDetailApp] = useState(null);

  const approved = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      const st = app.status || app.irdDetails?.applicationStatus;
      if (st !== 'Approved') return false;
      if (!q) return true;
      return (
        app.companyDetails?.companyName?.toLowerCase().includes(q) ||
        app.companyDetails?.brNumber?.toLowerCase().includes(q) ||
        app.companyDetails?.tinNumber?.toLowerCase().includes(q) ||
        app.irdDetails?.vatNumber?.toLowerCase().includes(q) ||
        app.referenceNumber?.toLowerCase().includes(q)
      );
    });
  }, [applications, search]);

  return (
    <div>
      <PageHeader
        title="Approved Registrations"
        subtitle="Completed Sri Lanka VAT registrations with issued VAT numbers and effective dates."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Approved Registrations' },
        ]}
      />

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Search by Company, BR, TIN, VAT Number, or Ref..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: '420px' }}
          />
          <span className="badge ok">{approved.length} Approved</span>
        </div>

        {loading ? (
          <LoadingState message="Loading approved registrations..." />
        ) : approved.length === 0 ? (
          <EmptyState
            title="No approved registrations yet"
            description="Applications marked as Approved (with Approval Date and VAT Number) appear here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>BR Number</th>
                  <th>TIN</th>
                  <th>VAT Number</th>
                  <th>VAT Registration Type</th>
                  <th>Effective Date</th>
                  <th>Approval Date</th>
                  <th>Assigned To</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {approved.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <strong>{app.companyDetails?.companyName || '—'}</strong>
                      <div>
                        <small>{app.referenceNumber}</small>
                      </div>
                    </td>
                    <td>{app.companyDetails?.brNumber || '—'}</td>
                    <td>{app.companyDetails?.tinNumber || '—'}</td>
                    <td>
                      <span className="badge ok">{app.irdDetails?.vatNumber || '—'}</span>
                    </td>
                    <td>{app.vatDetails?.vatRegistrationType || '—'}</td>
                    <td>{app.vatDetails?.effectiveDate || '—'}</td>
                    <td>{app.irdDetails?.approvalDate || '—'}</td>
                    <td>{app.assignedStaffName || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setDetailApp(app)}
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))}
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
    </div>
  );
}
