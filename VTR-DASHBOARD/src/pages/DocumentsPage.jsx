import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, ExternalLink, AlertTriangle } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { DOCUMENT_CATEGORIES } from '../utils/constants.js';
import {
  describeStorageLocation,
  DocumentStorageService,
  getStorageProviderStatus,
} from '../services/documentStorageService.js';
import { formatDate, formatDateTime, formatFileSize } from '../utils/formatters.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

export default function DocumentsPage() {
  const [searchParams] = useSearchParams();
  const { documents, loading, error, pushToast } = useData();

  const [companySearch, setCompanySearch] = useState('');
  const [refSearch, setRefSearch] = useState(searchParams.get('ref') || '');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const storageStatus = getStorageProviderStatus();

  const filtered = useMemo(() => {
    const cq = companySearch.trim().toLowerCase();
    const rq = refSearch.trim().toLowerCase();
    return documents.filter((d) => {
      if (cq && !d.companyName?.toLowerCase().includes(cq)) return false;
      if (rq && !d.referenceNumber?.toLowerCase().includes(rq)) return false;
      if (categoryFilter && d.category !== categoryFilter) return false;
      if (dateFilter) {
        const docDate = formatDate(d.uploadedAt || d.clientUploadedIso);
        if (docDate !== dateFilter) return false;
      }
      return true;
    });
  }, [documents, companySearch, refSearch, categoryFilter, dateFilter]);

  const handleOpen = async (docItem) => {
    try {
      const url = await DocumentStorageService.getBlobUrlForPreview(docItem);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      pushToast(err?.message || 'Unable to open document.', 'error');
    }
  };

  const handleDownload = async (docItem) => {
    try {
      await DocumentStorageService.downloadDocument(docItem);
    } catch (err) {
      pushToast(err?.message || 'Unable to download document.', 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Inspect document metadata, storage provider status, and locally stored supporting files."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Documents' }]}
      />

      <div className="notice">
        <div className="row" style={{ gap: '.55rem', alignItems: 'flex-start' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Storage Adapter Status ({storageStatus.activeLabel}):</strong>{' '}
            {storageStatus.limitationNotice}
          </div>
        </div>
      </div>

      {error && <ErrorState message={error} />}

      <div className="glass">
        <div className="filter-bar">
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search by Company</label>
            <input
              type="text"
              placeholder="Company name..."
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Search by Reference Number</label>
            <input
              type="text"
              placeholder="e.g., VTR-2026-0001"
              value={refSearch}
              onChange={(e) => setRefSearch(e.target.value)}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Document Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Upload Date</label>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading document records..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No document records found"
            description="Upload documents inside a VTR application to see metadata and storage status here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Company</th>
                  <th>Category</th>
                  <th>File Name &amp; Type</th>
                  <th>Size</th>
                  <th>Storage / Upload Status</th>
                  <th>Uploaded By</th>
                  <th>Uploaded At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => {
                  const loc = describeStorageLocation(d);
                  return (
                    <tr key={d.id}>
                      <td>
                        <strong>{d.referenceNumber || '—'}</strong>
                      </td>
                      <td>{d.companyName || '—'}</td>
                      <td>{d.categoryLabel || d.category}</td>
                      <td>
                        <div>{d.fileName}</div>
                        <small>{d.mimeType}</small>
                      </td>
                      <td>{formatFileSize(d.fileSizeBytes)}</td>
                      <td>
                        <span className={`badge ${loc.isCloud ? 'ok' : 'warn'}`}>
                          {loc.label}
                        </span>
                      </td>
                      <td>{d.uploadedByStaffName || '—'}</td>
                      <td>{formatDateTime(d.uploadedAt || d.clientUploadedIso)}</td>
                      <td>
                        {loc.canOpen ? (
                          <div className="row" style={{ gap: '.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => handleOpen(d)}
                            >
                              <ExternalLink size={13} /> Open
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => handleDownload(d)}
                            >
                              <Download size={13} />
                            </button>
                          </div>
                        ) : (
                          <small>Unavailable</small>
                        )}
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
  );
}
