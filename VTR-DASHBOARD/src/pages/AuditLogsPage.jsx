import React, { useEffect, useMemo, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { subscribeAuditLogs } from '../services/auditService.js';
import { formatDateTime } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeAuditLogs(
      (rows) => {
        setLogs(rows);
        setLoading(false);
        setError('');
      },
      (err) => {
        setError(err?.message || 'Unable to load audit logs.');
        setLoading(false);
      },
      300
    );
    return () => unsub();
  }, []);

  const entityTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType).filter(Boolean))),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (entityFilter && l.entityType !== entityFilter) return false;
      if (!q) return true;
      return (
        l.action?.toLowerCase().includes(q) ||
        l.entityReference?.toLowerCase().includes(q) ||
        l.staffName?.toLowerCase().includes(q) ||
        l.staffId?.toLowerCase().includes(q)
      );
    });
  }, [logs, search, entityFilter]);

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        subtitle="Append-only operational audit trail for staff, company, application, document, and rule updates."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Audit Logs' }]}
      />

      <div className="alert-info">
        <div className="row" style={{ gap: '.55rem', alignItems: 'flex-start' }}>
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Security Limitation Notice:</strong> Audit logs are append-only from this UI and
            development Firestore rules prohibit client updates/deletes on <code>auditLogs</code>.
            However, because this dashboard intentionally has no user authentication, client-side
            logs cannot be guaranteed tamper-proof without authenticated server-side enforcement.
          </div>
        </div>
      </div>

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search (Action / Entity / Staff)</label>
            <input
              type="text"
              placeholder="Search audit logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Entity Type</label>
            <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)}>
              <option value="">All Entities</option>
              {entityTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading audit logs..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No audit log entries found"
            description="Staff actions across the dashboard automatically append entries here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Action</th>
                  <th>Entity Type</th>
                  <th>Entity Reference</th>
                  <th>Staff</th>
                  <th>Previous Value</th>
                  <th>New Value</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td>{formatDateTime(l.timestamp || l.clientCreatedIso)}</td>
                    <td>
                      <span className="badge cyan">{l.action}</span>
                    </td>
                    <td>{l.entityType}</td>
                    <td>
                      <strong>{l.entityReference}</strong>
                    </td>
                    <td>
                      {l.staffName} ({l.staffId})
                    </td>
                    <td>
                      <small>
                        {l.previousValue ? JSON.stringify(l.previousValue) : '—'}
                      </small>
                    </td>
                    <td>
                      <small>{l.newValue ? JSON.stringify(l.newValue) : '—'}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
