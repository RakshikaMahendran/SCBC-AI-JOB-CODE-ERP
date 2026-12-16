import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { subscribeAllHistory } from '../services/historyService.js';
import { formatDateTime } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

export default function RegistrationHistoryPage() {
  const [searchParams] = useSearchParams();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refFilter, setRefFilter] = useState(searchParams.get('ref') || '');
  const [eventFilter, setEventFilter] = useState('');

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeAllHistory(
      (rows) => {
        setHistory(rows);
        setLoading(false);
        setError('');
      },
      (err) => {
        setError(err?.message || 'Unable to load registration history.');
        setLoading(false);
      },
      400
    );
    return () => unsub();
  }, []);

  const eventTypes = useMemo(
    () => Array.from(new Set(history.map((h) => h.eventType).filter(Boolean))),
    [history]
  );

  const filtered = useMemo(() => {
    const q = refFilter.trim().toLowerCase();
    return history.filter((h) => {
      if (q && !h.referenceNumber?.toLowerCase().includes(q) && !h.staffName?.toLowerCase().includes(q)) {
        return false;
      }
      if (eventFilter && h.eventType !== eventFilter) return false;
      return true;
    });
  }, [history, refFilter, eventFilter]);

  return (
    <div>
      <PageHeader
        title="Registration History"
        subtitle="Append-only timeline of application creation, updates, status transitions, and document changes."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Registration History' },
        ]}
      />

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Filter by Reference Number or Staff</label>
            <input
              type="text"
              placeholder="e.g., VTR-2026-0001 or staff name..."
              value={refFilter}
              onChange={(e) => setRefFilter(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Event Type</label>
            <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}>
              <option value="">All Event Types</option>
              {eventTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading registration history..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No history records found"
            description="Events are automatically appended whenever applications or documents are created or updated."
          />
        ) : (
          <ul className="timeline">
            {filtered.map((h) => (
              <li key={h.id}>
                <div className="row between">
                  <div>
                    <span className="badge gold" style={{ marginRight: '.5rem' }}>
                      {h.referenceNumber || '—'}
                    </span>
                    <strong>{h.eventType}</strong>
                  </div>
                  <small>{formatDateTime(h.timestamp || h.clientCreatedIso)}</small>
                </div>
                <div style={{ margin: '.35rem 0', fontSize: '.9rem', color: 'var(--text)' }}>
                  {h.previousValue ? (
                    <>
                      <span className="muted">{h.previousValue}</span> →{' '}
                    </>
                  ) : null}
                  <span>{h.newValue || ''}</span>
                  {h.note ? <span className="muted"> ({h.note})</span> : null}
                </div>
                <small>
                  Staff: {h.staffName} ({h.staffId})
                </small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
