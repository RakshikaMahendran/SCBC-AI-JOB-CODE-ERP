export function formatLKR(amount) {
  if (amount === '' || amount === null || amount === undefined) return 'LKR 0.00';
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'LKR 0.00';
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatFileSize(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function maskAccountNumber(accountNumber) {
  const s = String(accountNumber || '').trim();
  if (!s) return '—';
  if (s.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

export function toDateObj(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value) {
  const d = toDateObj(value);
  if (!d) return '—';
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD
}

export function formatDateTime(value) {
  const d = toDateObj(value);
  if (!d) return '—';
  return d.toLocaleString('en-LK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateDaysPending(startDateValue) {
  const d = toDateObj(startDateValue);
  if (!d) return 0;
  const diffMs = Date.now() - d.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'Approved':
      return 'badge ok';
    case 'Rejected':
      return 'badge bad';
    case 'Pending IRD':
      return 'badge warn';
    case 'Submitted':
      return 'badge cyan';
    case 'Draft':
    default:
      return 'badge muted';
  }
}

export function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
