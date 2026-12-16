import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Eye, EyeOff, Download, ExternalLink } from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  formatFileSize,
  formatLKR,
  maskAccountNumber,
  statusBadgeClass,
} from '../../utils/formatters.js';
import { subscribeHistoryByApplication } from '../../services/historyService.js';
import {
  describeStorageLocation,
  DocumentStorageService,
  subscribeApplicationDocuments,
} from '../../services/documentStorageService.js';
import { useData } from '../../context/DataContext.jsx';

export default function ApplicationDetailModal({ application, open, onClose }) {
  const { pushToast } = useData();
  const [revealAccount, setRevealAccount] = useState(false);
  const [history, setHistory] = useState([]);
  const [docs, setDocs] = useState([]);

  useEffect(() => {
    if (!open || !application?.id) return () => {};
    const u1 = subscribeHistoryByApplication(application.id, setHistory);
    const u2 = subscribeApplicationDocuments(application.id, setDocs);
    return () => {
      u1();
      u2();
    };
  }, [open, application?.id]);

  if (!open || !application) return null;

  const c = application.companyDetails || {};
  const t = application.turnoverDetails || {};
  const v = application.vatDetails || {};
  const b = application.bankDetails || {};
  const ird = application.irdDetails || {};
  const decl = application.declaration || {};
  const status = application.status || ird.applicationStatus || 'Draft';

  const handleOpenDoc = async (docItem) => {
    try {
      const url = await DocumentStorageService.getBlobUrlForPreview(docItem);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      pushToast(err?.message || 'Unable to open document.', 'error');
    }
  };

  const handleDownloadDoc = async (docItem) => {
    try {
      await DocumentStorageService.downloadDocument(docItem);
    } catch (err) {
      pushToast(err?.message || 'Unable to download document.', 'error');
    }
  };

  return (
    <div className="vtr-modal-backdrop" role="dialog" aria-modal="true" aria-label="VTR Application Details">
      <div className="vtr-modal vtr-modal-lg">
        <div className="row between" style={{ marginBottom: '1rem' }}>
          <div>
            <div className="row" style={{ gap: '.6rem' }}>
              <h2 style={{ marginBottom: 0 }}>{application.referenceNumber}</h2>
              <span className={statusBadgeClass(status)}>{status}</span>
            </div>
            <small>{c.companyName}</small>
          </div>
          <div className="row">
            <Link to={`/vtr/edit/${application.id}`} className="btn btn-sm" onClick={onClose}>
              Edit Application
            </Link>
            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
          <div className="vtr-kv">
            <span className="k">Assigned To</span>
            <span className="v">
              {application.assignedStaffName} ({application.assignedStaffId})
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Uploaded By</span>
            <span className="v">
              {application.uploadedByStaffName} ({application.uploadedByStaffId})
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Application Date</span>
            <span className="v">{ird.applicationDate || formatDate(application.createdAt)}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Last Updated</span>
            <span className="v">{formatDateTime(application.updatedAt)}</span>
          </div>
        </div>

        <h3>1. Company Details</h3>
        <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
          <div className="vtr-kv">
            <span className="k">Company Name</span>
            <span className="v">{c.companyName || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">BR Number</span>
            <span className="v">{c.brNumber || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">TIN Number</span>
            <span className="v">{c.tinNumber || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Company Type</span>
            <span className="v">{c.companyType || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Incorporation Date</span>
            <span className="v">{c.dateOfIncorporation || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Nature of Business</span>
            <span className="v">{c.natureOfBusiness || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Phone &amp; Email</span>
            <span className="v">
              {c.phoneNumber || '—'} | {c.email || '—'}
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Business Address</span>
            <span className="v">{c.businessAddress || '—'}</span>
          </div>
        </div>

        <h3>2. Directors / Owners ({application.directorDetails?.length || 0})</h3>
        <div className="table-wrap" style={{ marginBottom: '1.2rem' }}>
          <table>
            <thead>
              <tr>
                <th>Full Name</th>
                <th>NIC</th>
                <th>Designation</th>
                <th>Phone</th>
                <th>Ownership %</th>
              </tr>
            </thead>
            <tbody>
              {(application.directorDetails || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="muted">
                    No director records recorded.
                  </td>
                </tr>
              ) : (
                application.directorDetails.map((d, i) => (
                  <tr key={i}>
                    <td>{d.fullName}</td>
                    <td>{d.nicNumber}</td>
                    <td>{d.designation}</td>
                    <td>{d.phoneNumber}</td>
                    <td>{d.ownershipPercentage ? `${d.ownershipPercentage}%` : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h3>3. Turnover &amp; 4. VAT Details</h3>
        <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
          <div className="vtr-kv">
            <span className="k">Annual Turnover</span>
            <span className="v">{formatLKR(t.annualTurnover)}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Monthly Average</span>
            <span className="v">{formatLKR(t.monthlyAverageTurnover)}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">Taxable / Exempt Supplies</span>
            <span className="v">
              {formatLKR(t.taxableSupplies)} / {formatLKR(t.exemptSupplies)}
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Registration Reason</span>
            <span className="v">{t.registrationReason || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">VAT Type &amp; Tax Period</span>
            <span className="v">
              {v.vatRegistrationType || '—'} ({v.taxPeriod || '—'})
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Effective Date / Import-Export</span>
            <span className="v">
              {v.effectiveDate || '—'} | Import/Export: {v.importExportStatus || '—'}
            </span>
          </div>
        </div>

        <h3>5. Bank Details &amp; 6. IRD Filing</h3>
        <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
          <div className="vtr-kv">
            <span className="k">Bank &amp; Branch</span>
            <span className="v">
              {b.bankName || '—'} — {b.branchName || '—'}
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">Account Number (Masked)</span>
            <span className="v row" style={{ gap: '.5rem' }}>
              <span>{revealAccount ? b.accountNumber : maskAccountNumber(b.accountNumber)}</span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ padding: '.15rem .45rem' }}
                onClick={() => setRevealAccount((r) => !r)}
              >
                {revealAccount ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </span>
          </div>
          <div className="vtr-kv">
            <span className="k">IRD Reference Number</span>
            <span className="v">{ird.irdReferenceNumber || '—'}</span>
          </div>
          <div className="vtr-kv">
            <span className="k">VAT Number / Approval Date</span>
            <span className="v">
              {ird.vatNumber || '—'} | {ird.approvalDate || '—'}
            </span>
          </div>
          {ird.rejectionReason && (
            <div className="vtr-kv">
              <span className="k">Rejection Reason</span>
              <span className="v" style={{ color: 'var(--bad)' }}>
                {ird.rejectionReason}
              </span>
            </div>
          )}
          <div className="vtr-kv">
            <span className="k">Declaration</span>
            <span className="v">
              {decl.confirmed
                ? `Confirmed by ${decl.authorizedPersonName} on ${decl.declarationDate}`
                : 'Not yet confirmed'}
            </span>
          </div>
        </div>

        <h3>7. Supporting Documents ({docs.length})</h3>
        <div className="table-wrap" style={{ marginBottom: '1.2rem' }}>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>File Name</th>
                <th>Size</th>
                <th>Storage Status</th>
                <th>Uploaded By</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {docs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    No document metadata attached to this application.
                  </td>
                </tr>
              ) : (
                docs.map((d) => {
                  const loc = describeStorageLocation(d);
                  return (
                    <tr key={d.id}>
                      <td>{d.categoryLabel}</td>
                      <td>{d.fileName}</td>
                      <td>{formatFileSize(d.fileSizeBytes)}</td>
                      <td>
                        <span className={`badge ${loc.isCloud ? 'ok' : 'warn'}`}>{loc.label}</span>
                      </td>
                      <td>{d.uploadedByStaffName}</td>
                      <td>
                        <div className="row" style={{ gap: '.35rem' }}>
                          {loc.canOpen && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => handleOpenDoc(d)}
                              >
                                <ExternalLink size={13} /> Open
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => handleDownloadDoc(d)}
                              >
                                <Download size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <h3>8. Registration History Timeline</h3>
        {history.length === 0 ? (
          <p className="muted">No history events recorded yet.</p>
        ) : (
          <ul className="timeline">
            {history.map((h) => (
              <li key={h.id}>
                <div className="row between">
                  <strong>{h.eventType}</strong>
                  <small>{formatDateTime(h.timestamp || h.clientCreatedIso)}</small>
                </div>
                <div style={{ fontSize: '.86rem', color: 'var(--muted)' }}>
                  {h.previousValue ? `${h.previousValue} → ` : ''}
                  {h.newValue || ''}
                  {h.note ? ` — ${h.note}` : ''}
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
