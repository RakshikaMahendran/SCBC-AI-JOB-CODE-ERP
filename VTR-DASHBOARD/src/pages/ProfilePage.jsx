import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { UserCog, UserCheck } from 'lucide-react';
import { useStaff } from '../context/StaffContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { EmptyState, PageHeader, StaffRequiredBanner } from '../components/common/CommonUI.jsx';
import { formatDate, statusBadgeClass } from '../utils/formatters.js';

export default function ProfilePage() {
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();
  const { applications, documents } = useData();

  const myApps = useMemo(() => {
    if (!selectedStaff) return [];
    return applications.filter(
      (a) =>
        a.assignedStaffId === selectedStaff.staffId ||
        a.uploadedByStaffId === selectedStaff.staffId
    );
  }, [applications, selectedStaff]);

  const myDocsCount = useMemo(() => {
    if (!selectedStaff) return 0;
    return documents.filter((d) => d.uploadedByStaffId === selectedStaff.staffId).length;
  }, [documents, selectedStaff]);

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Currently selected manual staff identity and assigned workload summary."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'My Profile' }]}
        actions={
          <button type="button" className="btn btn-gold" onClick={openSelector}>
            <UserCog size={16} />
            <span>{hasValidStaff ? 'Switch Staff Identity' : 'Select Staff Identity'}</span>
          </button>
        }
      />

      <StaffRequiredBanner />

      {!hasValidStaff ? (
        <EmptyState
          title="Staff Identity Not Selected"
          description="Select an active staff member from the Staff Selector to view your working profile and assigned applications."
          action={
            <button type="button" className="btn btn-gold btn-sm" onClick={openSelector}>
              Select Staff Identity
            </button>
          }
        />
      ) : (
        <>
          <div className="glass" style={{ marginBottom: '1.2rem' }}>
            <div className="row between" style={{ marginBottom: '1rem' }}>
              <div className="row">
                <div className="card-icon" style={{ marginBottom: 0 }}>
                  <UserCheck size={20} />
                </div>
                <div>
                  <h2 style={{ marginBottom: '.1rem' }}>{selectedStaff.fullName}</h2>
                  <small>
                    {selectedStaff.designation} • {selectedStaff.department}
                  </small>
                </div>
              </div>
              <span className="badge ok">Active Working Identity</span>
            </div>

            <div className="vtr-detail-grid">
              <div className="vtr-kv">
                <span className="k">Staff ID</span>
                <span className="v">{selectedStaff.staffId}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Email</span>
                <span className="v">{selectedStaff.email}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Phone</span>
                <span className="v">{selectedStaff.phoneNumber}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Assigned / Uploaded Applications</span>
                <span className="v">{myApps.length}</span>
              </div>
              <div className="vtr-kv">
                <span className="k">Documents Uploaded</span>
                <span className="v">{myDocsCount}</span>
              </div>
            </div>
          </div>

          <div className="glass">
            <h2>Applications Handled by {selectedStaff.fullName}</h2>
            {myApps.length === 0 ? (
              <p className="muted">No applications assigned to or uploaded by you yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Reference Number</th>
                      <th>Company</th>
                      <th>BR Number</th>
                      <th>Application Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myApps.map((a) => {
                      const st = a.status || a.irdDetails?.applicationStatus || 'Draft';
                      return (
                        <tr key={a.id}>
                          <td>{a.referenceNumber}</td>
                          <td>{a.companyDetails?.companyName}</td>
                          <td>{a.companyDetails?.brNumber}</td>
                          <td>{a.irdDetails?.applicationDate || formatDate(a.createdAt)}</td>
                          <td>
                            <span className={statusBadgeClass(st)}>{st}</span>
                          </td>
                          <td>
                            <Link to={`/vtr/edit/${a.id}`} className="btn btn-sm">
                              Open
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
