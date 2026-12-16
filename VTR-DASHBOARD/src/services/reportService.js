import { APPLICATION_STATUSES, COMPANY_TYPES, PENDING_STATUSES } from '../utils/constants.js';
import { escapeCsvCell, formatDate, toDateObj } from '../utils/formatters.js';

export function computeDashboardStats({
  companies = [],
  applications = [],
  documents = [],
}) {
  const pendingApplications = applications.filter((a) =>
    PENDING_STATUSES.includes(a.status || a.irdDetails?.applicationStatus)
  ).length;
  const approvedRegistrations = applications.filter(
    (a) => (a.status || a.irdDetails?.applicationStatus) === 'Approved'
  ).length;
  const rejectedApplications = applications.filter(
    (a) => (a.status || a.irdDetails?.applicationStatus) === 'Rejected'
  ).length;

  const statusCounts = APPLICATION_STATUSES.reduce((acc, st) => {
    acc[st] = applications.filter(
      (a) => (a.status || a.irdDetails?.applicationStatus || 'Draft') === st
    ).length;
    return acc;
  }, {});

  return {
    totalCompanies: companies.length,
    totalApplications: applications.length,
    pendingApplications,
    approvedRegistrations,
    rejectedApplications,
    totalDocuments: documents.length,
    statusCounts,
  };
}

export function computeMonthlyApplications(applications = []) {
  const map = new Map();
  applications.forEach((app) => {
    const d =
      toDateObj(app.irdDetails?.applicationDate) ||
      toDateObj(app.createdAt) ||
      new Date();
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map.set(key, (map.get(key) || 0) + 1);
  });
  const sortedKeys = Array.from(map.keys()).sort();
  return {
    labels: sortedKeys,
    counts: sortedKeys.map((k) => map.get(k)),
  };
}

export function computeApplicationsByStaff(applications = []) {
  const map = new Map();
  applications.forEach((app) => {
    const name = app.assignedStaffName || 'Unassigned';
    map.set(name, (map.get(name) || 0) + 1);
  });
  const labels = Array.from(map.keys());
  return {
    labels,
    counts: labels.map((l) => map.get(l)),
  };
}

export function computeRegistrationsByCompanyType(applications = []) {
  const map = new Map(COMPANY_TYPES.map((t) => [t, 0]));
  applications.forEach((app) => {
    const type = app.companyDetails?.companyType || 'Other';
    map.set(type, (map.get(type) || 0) + 1);
  });
  const labels = Array.from(map.keys());
  return {
    labels,
    counts: labels.map((l) => map.get(l)),
  };
}

export function computeStatusDistribution(applications = []) {
  const counts = APPLICATION_STATUSES.map(
    (st) =>
      applications.filter(
        (a) => (a.status || a.irdDetails?.applicationStatus || 'Draft') === st
      ).length
  );
  return {
    labels: APPLICATION_STATUSES,
    counts,
  };
}

/**
 * Exports non-sensitive VTR operational data to CSV.
 * Intentionally excludes bank account numbers, NICs, and passwords/credentials.
 */
export function buildApplicationsCsv(applications = []) {
  const headers = [
    'Reference Number',
    'Company Name',
    'BR Number',
    'TIN Number',
    'Company Type',
    'Nature of Business',
    'VAT Type',
    'Tax Period',
    'Application Date',
    'Status',
    'IRD Reference Number',
    'Approval Date',
    'VAT Number',
    'Assigned Staff ID',
    'Assigned Staff Name',
    'Uploaded By Staff Name',
    'Last Updated',
  ];

  const rows = applications.map((app) => [
    app.referenceNumber || '',
    app.companyDetails?.companyName || '',
    app.companyDetails?.brNumber || '',
    app.companyDetails?.tinNumber || '',
    app.companyDetails?.companyType || '',
    app.companyDetails?.natureOfBusiness || '',
    app.vatDetails?.vatRegistrationType || '',
    app.vatDetails?.taxPeriod || '',
    app.irdDetails?.applicationDate || '',
    app.status || app.irdDetails?.applicationStatus || 'Draft',
    app.irdDetails?.irdReferenceNumber || '',
    app.irdDetails?.approvalDate || '',
    app.irdDetails?.vatNumber || '',
    app.assignedStaffId || '',
    app.assignedStaffName || '',
    app.uploadedByStaffName || '',
    formatDate(app.updatedAt),
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadCsvFile(csvContent, filename = 'vtr-applications-report.csv') {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
