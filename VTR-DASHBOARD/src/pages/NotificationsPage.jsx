import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Check, AlertTriangle } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';
import { formatDateTime } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

export default function NotificationsPage() {
  const { notifications, applications, documents, settings, loading, error, pushToast } = useData();
  const [filter, setFilter] = useState('all');

  const requiredCats = settings?.documentRequirements?.requiredCategories || [];

  const missingDocAlerts = useMemo(() => {
    return applications
      .filter((app) => {
        const st = app.status || app.irdDetails?.applicationStatus || 'Draft';
        return st !== 'Rejected';
      })
      .map((app) => {
        const appDocs = documents.filter((d) => d.applicationId === app.id);
        const presentCats = new Set(appDocs.map((d) => d.category));
        const missingCount = requiredCats.filter((c) => !presentCats.has(c)).length;
        return { app, missingCount };
      })
      .filter((x) => x.missingCount > 0);
  }, [applications, documents, requiredCats]);

  const displayed = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id) => {
    try {
      await markNotificationAsRead(id);
    } catch (err) {
      pushToast(err?.message || 'Failed to mark notification as read.', 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsAsRead(notifications);
      pushToast('All notifications marked as read.', 'success');
    } catch (err) {
      pushToast(err?.message || 'Failed to mark notifications as read.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Internal workflow notifications and missing-document reminders."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Notifications' }]}
        actions={
          unreadCount > 0 && (
            <button type="button" className="btn btn-gold" onClick={handleMarkAll}>
              <CheckCheck size={16} />
              <span>Mark All as Read ({unreadCount})</span>
            </button>
          )
        }
      />

      {error && <ErrorState message={error} />}

      {missingDocAlerts.length > 0 && (
        <div className="notice" style={{ marginBottom: '1.2rem' }}>
          <div className="row" style={{ gap: '.5rem', marginBottom: '.4rem' }}>
            <AlertTriangle size={16} />
            <strong>Applications Missing Standard Required Documents ({missingDocAlerts.length})</strong>
          </div>
          <div style={{ display: 'grid', gap: '.35rem' }}>
            {missingDocAlerts.slice(0, 6).map(({ app, missingCount }) => (
              <div key={app.id} className="row between" style={{ fontSize: '.85rem' }}>
                <span>
                  <strong>{app.referenceNumber}</strong> — {app.companyDetails?.companyName} (missing{' '}
                  {missingCount} standard category file(s))
                </span>
                <Link to={`/vtr/edit/${app.id}`} className="btn btn-sm">
                  Upload Docs
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${filter === 'unread' ? 'active' : ''}`}
            onClick={() => setFilter('unread')}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {loading ? (
          <LoadingState message="Loading notifications..." />
        ) : displayed.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="Internal notifications appear here when applications are created, submitted, approved, or rejected."
          />
        ) : (
          <div style={{ display: 'grid', gap: '.7rem' }}>
            {displayed.map((n) => (
              <div
                key={n.id}
                className="doc-slot"
                style={{
                  marginBottom: 0,
                  borderColor: n.read ? 'var(--line)' : 'rgba(234,179,8,.5)',
                  background: n.read ? 'rgba(11,15,25,.35)' : 'rgba(234,179,8,.06)',
                }}
              >
                <div className="row between">
                  <div className="row" style={{ gap: '.55rem' }}>
                    <Bell size={16} color={n.read ? '#94A3B8' : '#EAB308'} />
                    <strong>{n.title}</strong>
                    {!n.read && <span className="badge gold">Unread</span>}
                    {n.referenceNumber && (
                      <span className="badge cyan">{n.referenceNumber}</span>
                    )}
                  </div>
                  <div className="row" style={{ gap: '.5rem' }}>
                    <small>{formatDateTime(n.createdAt || n.clientCreatedIso)}</small>
                    {!n.read && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleMarkRead(n.id)}
                      >
                        <Check size={13} /> Mark Read
                      </button>
                    )}
                  </div>
                </div>
                <p style={{ margin: '.4rem 0 0', fontSize: '.9rem' }}>{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
