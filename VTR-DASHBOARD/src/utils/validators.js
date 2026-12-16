import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from './constants.js';

export function normalizeBRNumber(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function normalizeTIN(value) {
  return String(value || '')
    .trim()
    .replace(/[\s-]/g, '');
}

export function normalizeNIC(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function validateCompanyName(name) {
  const v = String(name || '').trim();
  if (!v) return 'Company Name is required.';
  if (v.length < 2) return 'Company Name must be at least 2 characters.';
  if (v.length > 160) return 'Company Name must not exceed 160 characters.';
  return '';
}

export function validateBRNumber(br) {
  const v = String(br || '').trim();
  if (!v) return 'Business Registration (BR) Number is required.';
  if (!/^[A-Za-z0-9][A-Za-z0-9/\-\s]{1,29}$/.test(v)) {
    return 'Enter a valid BR Number (letters, numbers, hyphens, or slashes, 2–30 characters).';
  }
  return '';
}

/**
 * Sri Lanka IRD RAMIS core TIN validation:
 * Official core TINs issued under RAMIS consist of 9 digits (e.g., 123456789).
 */
export function validateTINNumber(tin) {
  const normalized = normalizeTIN(tin);
  if (!normalized) return 'TIN Number is required.';
  if (!/^\d{9}$/.test(normalized)) {
    return 'Sri Lankan IRD RAMIS core TIN must be exactly 9 digits (e.g., 123456789).';
  }
  return '';
}

/**
 * Sri Lanka NIC validation:
 * - Legacy NIC: 9 digits followed by V or X (e.g., 912345678V)
 * - New NIC: 12 digits (e.g., 199123456789)
 */
export function validateNIC(nic) {
  const v = normalizeNIC(nic);
  if (!v) return 'NIC Number is required.';
  const legacyOk = /^\d{9}[VX]$/.test(v);
  const newOk = /^\d{12}$/.test(v);
  if (!legacyOk && !newOk) {
    return 'Enter a valid Sri Lankan NIC (9 digits + V/X, or 12 digits).';
  }
  return '';
}

/**
 * Sri Lanka phone validation:
 * Supports local 10-digit mobile/landline (0XXXXXXXXX) and +94XXXXXXXXX.
 */
export function validatePhoneNumber(phone, { required = true } = {}) {
  const raw = String(phone || '').trim();
  if (!raw) return required ? 'Phone number is required.' : '';
  const cleaned = raw.replace(/[\s\-()]/g, '');
  const localOk = /^0[1-9]\d{8}$/.test(cleaned);
  const intlOk = /^\+94[1-9]\d{8}$/.test(cleaned);
  if (!localOk && !intlOk) {
    return 'Enter a valid Sri Lankan phone number (e.g., 0771234567, 0112345678, or +94771234567).';
  }
  return '';
}

export function validateEmail(email, { required = true } = {}) {
  const v = String(email || '').trim();
  if (!v) return required ? 'Email address is required.' : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    return 'Enter a valid email address.';
  }
  return '';
}

export function validateDate(
  dateStr,
  { required = true, allowFuture = false, label = 'Date', minYear = 1900 } = {}
) {
  const v = String(dateStr || '').trim();
  if (!v) return required ? `${label} is required.` : '';
  const parsed = new Date(`${v}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return `${label} is invalid.`;
  }
  if (parsed.getFullYear() < minYear) {
    return `${label} year must be ${minYear} or later.`;
  }
  if (!allowFuture) {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (parsed > today) {
      return `${label} cannot be in the future.`;
    }
  }
  return '';
}

export function validateNonNegativeMoney(
  value,
  { required = false, label = 'Amount' } = {}
) {
  const raw = value === null || value === undefined ? '' : String(value).trim();
  if (!raw) return required ? `${label} is required.` : '';
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return `${label} must be a non-negative number with up to 2 decimal places.`;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    return `${label} cannot be negative.`;
  }
  return '';
}

export function validateOwnershipPercentage(value, { required = false } = {}) {
  const raw = value === null || value === undefined ? '' : String(value).trim();
  if (!raw) return required ? 'Ownership percentage is required.' : '';
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    return 'Ownership percentage must be between 0 and 100 (max 2 decimals).';
  }
  const num = Number(raw);
  if (num < 0 || num > 100) {
    return 'Ownership percentage must be between 0% and 100%.';
  }
  return '';
}

export function validateBankAccountNumber(value) {
  const v = String(value || '').trim();
  if (!v) return 'Account Number is required.';
  if (!/^[A-Za-z0-9\-]{5,26}$/.test(v)) {
    return 'Account Number must be 5–26 digits/characters.';
  }
  return '';
}

export function validateIRDReference(value, { required = false } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? 'IRD Reference Number is required.' : '';
  if (!/^[A-Za-z0-9/\-]{4,40}$/.test(v)) {
    return 'IRD Reference Number must be 4–40 characters (letters, numbers, -, /).';
  }
  return '';
}

export function validateVATNumber(value, { required = false } = {}) {
  const v = String(value || '').trim();
  if (!v) return required ? 'VAT Number is required.' : '';
  const cleaned = v.replace(/\s+/g, '');
  if (!/^(\d{9}(-\d{4})?|\d{13}|[A-Za-z0-9\-]{9,20})$/.test(cleaned)) {
    return 'Enter a valid Sri Lankan VAT Number (e.g., 123456789-7000).';
  }
  return '';
}

export function validateFileUpload(file) {
  if (!file) return 'No file selected.';
  if (file.size === 0) {
    return 'Empty files (0 bytes) are not allowed.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File exceeds the maximum 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`;
  }
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!ALLOWED_FILE_EXTENSIONS.includes(ext)) {
    return `Unsupported file extension ".${ext}". Allowed: PDF, JPG, JPEG, PNG.`;
  }
  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
    return `Unsupported file MIME type "${file.type}". Allowed: PDF, JPG, JPEG, PNG.`;
  }
  return '';
}

export function validateCompanySection(data) {
  const errors = {};
  const nameErr = validateCompanyName(data.companyName);
  if (nameErr) errors.companyName = nameErr;

  const brErr = validateBRNumber(data.brNumber);
  if (brErr) errors.brNumber = brErr;

  const tinErr = validateTINNumber(data.tinNumber);
  if (tinErr) errors.tinNumber = tinErr;

  if (!String(data.companyType || '').trim()) {
    errors.companyType = 'Company Type is required.';
  }

  const incErr = validateDate(data.dateOfIncorporation, {
    required: true,
    allowFuture: false,
    label: 'Date of Incorporation',
    minYear: 1850,
  });
  if (incErr) errors.dateOfIncorporation = incErr;

  if (!String(data.businessAddress || '').trim()) {
    errors.businessAddress = 'Business Address is required.';
  }

  const phoneErr = validatePhoneNumber(data.phoneNumber, { required: true });
  if (phoneErr) errors.phoneNumber = phoneErr;

  const emailErr = validateEmail(data.email, { required: true });
  if (emailErr) errors.email = emailErr;

  if (!String(data.natureOfBusiness || '').trim()) {
    errors.natureOfBusiness = 'Nature of Business is required.';
  }

  return errors;
}

export function validateDirectorsSection(directors = [], companyType = '') {
  const errors = { _list: '', items: [] };
  const isRequired = companyType !== 'Other';

  if (isRequired && (!Array.isArray(directors) || directors.length === 0)) {
    errors._list = 'At least one Director / Owner record is required.';
    return errors;
  }

  const seenNics = new Set();
  let totalOwnership = 0;

  directors.forEach((d, idx) => {
    const itemErr = {};
    if (!String(d.fullName || '').trim()) {
      itemErr.fullName = 'Director / Owner Full Name is required.';
    }
    const nicErr = validateNIC(d.nicNumber);
    if (nicErr) {
      itemErr.nicNumber = nicErr;
    } else {
      const norm = normalizeNIC(d.nicNumber);
      if (seenNics.has(norm)) {
        itemErr.nicNumber = 'Duplicate NIC within the same application.';
      } else {
        seenNics.add(norm);
      }
    }

    const dobErr = validateDate(d.dateOfBirth, {
      required: true,
      allowFuture: false,
      label: 'Date of Birth',
      minYear: 1920,
    });
    if (dobErr) itemErr.dateOfBirth = dobErr;

    if (!String(d.address || '').trim()) {
      itemErr.address = 'Director Address is required.';
    }

    const phoneErr = validatePhoneNumber(d.phoneNumber, { required: true });
    if (phoneErr) itemErr.phoneNumber = phoneErr;

    if (!String(d.designation || '').trim()) {
      itemErr.designation = 'Designation is required.';
    }

    const pctErr = validateOwnershipPercentage(d.ownershipPercentage, { required: false });
    if (pctErr) {
      itemErr.ownershipPercentage = pctErr;
    } else if (d.ownershipPercentage !== '' && d.ownershipPercentage !== undefined) {
      totalOwnership += Number(d.ownershipPercentage);
    }

    errors.items[idx] = itemErr;
  });

  if (totalOwnership > 100.001) {
    errors._list = `Combined ownership percentages (${totalOwnership.toFixed(2)}%) cannot exceed 100%.`;
  }

  return errors;
}

export function validateTurnoverSection(data) {
  const errors = {};
  const checks = [
    ['annualTurnover', 'Annual Turnover', true],
    ['monthlyAverageTurnover', 'Monthly Average Turnover', false],
    ['previousYearTurnover', 'Previous Year Turnover', false],
    ['expectedTurnoverNext12Months', 'Expected Turnover (Next 12 Months)', true],
    ['taxableSupplies', 'Taxable Supplies', true],
    ['exemptSupplies', 'Exempt Supplies', false],
  ];

  checks.forEach(([key, label, required]) => {
    const err = validateNonNegativeMoney(data[key], { required, label });
    if (err) errors[key] = err;
  });

  if (!String(data.registrationReason || '').trim()) {
    errors.registrationReason = 'Registration Reason is required.';
  }

  return errors;
}

export function validateVatSection(data, availableTaxPeriods = ['Monthly', 'Quarterly']) {
  const errors = {};
  if (!String(data.vatRegistrationType || '').trim()) {
    errors.vatRegistrationType = 'VAT Registration Type is required.';
  }
  const effErr = validateDate(data.effectiveDate, {
    required: true,
    allowFuture: true,
    label: 'Effective Date',
    minYear: 2000,
  });
  if (effErr) errors.effectiveDate = effErr;

  if (!String(data.taxPeriod || '').trim()) {
    errors.taxPeriod = 'Tax Period is required.';
  } else if (!availableTaxPeriods.includes(data.taxPeriod)) {
    errors.taxPeriod = 'Selected Tax Period is not enabled in Settings & VTR Rules.';
  }

  if (!['Yes', 'No'].includes(data.importExportStatus)) {
    errors.importExportStatus = 'Please select Import / Export status.';
  }

  return errors;
}

export function validateBankSection(data) {
  const errors = {};
  if (!String(data.bankName || '').trim()) {
    errors.bankName = 'Bank Name is required.';
  }
  if (!String(data.branchName || '').trim()) {
    errors.branchName = 'Branch Name is required.';
  }
  const accErr = validateBankAccountNumber(data.accountNumber);
  if (accErr) errors.accountNumber = accErr;

  if (!String(data.accountHolderName || '').trim()) {
    errors.accountHolderName = 'Account Holder Name is required.';
  }
  return errors;
}

export function validateIrdSection(data) {
  const errors = {};
  const appDateErr = validateDate(data.applicationDate, {
    required: true,
    allowFuture: true,
    label: 'Application Date',
    minYear: 2000,
  });
  if (appDateErr) errors.applicationDate = appDateErr;

  const irdRefErr = validateIRDReference(data.irdReferenceNumber, { required: false });
  if (irdRefErr) errors.irdReferenceNumber = irdRefErr;

  if (!String(data.applicationStatus || '').trim()) {
    errors.applicationStatus = 'Application Status is required.';
  }

  if (data.applicationStatus === 'Approved') {
    const approvalErr = validateDate(data.approvalDate, {
      required: true,
      allowFuture: false,
      label: 'Approval Date',
      minYear: 2000,
    });
    if (approvalErr) errors.approvalDate = approvalErr;

    const vatErr = validateVATNumber(data.vatNumber, { required: true });
    if (vatErr) errors.vatNumber = vatErr;
  } else if (data.vatNumber) {
    const vatErr = validateVATNumber(data.vatNumber, { required: false });
    if (vatErr) errors.vatNumber = vatErr;
  }

  if (data.applicationStatus === 'Rejected' && !String(data.rejectionReason || '').trim()) {
    errors.rejectionReason = 'Rejection Reason is required when status is Rejected.';
  }

  return errors;
}

export function validateDeclarationSection(data) {
  const errors = {};
  if (!data.confirmed) {
    errors.confirmed = 'You must confirm the declaration before submitting.';
  }
  if (!String(data.authorizedPersonName || '').trim()) {
    errors.authorizedPersonName = 'Authorized Person Name is required.';
  }
  const dateErr = validateDate(data.declarationDate, {
    required: true,
    allowFuture: false,
    label: 'Declaration Date',
    minYear: 2020,
  });
  if (dateErr) errors.declarationDate = dateErr;
  return errors;
}

export function hasErrors(errObj) {
  if (!errObj) return false;
  if (errObj._list) return true;
  if (Array.isArray(errObj.items)) {
    if (errObj.items.some((item) => item && Object.keys(item).length > 0)) return true;
  }
  return Object.entries(errObj).some(
    ([k, v]) => k !== 'items' && k !== '_list' && Boolean(v)
  );
}
