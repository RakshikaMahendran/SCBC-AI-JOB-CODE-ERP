export const COMPANY_TYPES = [
  'Private Limited',
  'Sole Proprietorship',
  'Partnership',
  'Guarantee Limited',
  'Public Limited',
  'Other',
];

export const BUSINESS_NATURES = [
  'Trading',
  'Services',
  'Manufacturing',
  'Construction',
  'Import / Export',
  'Other',
];

export const REGISTRATION_REASONS = [
  'Mandatory',
  'Voluntary',
  'Import Related',
  'Other',
];

export const VAT_TYPES = ['Normal', 'Simplified'];

export const TAX_PERIODS = ['Monthly', 'Quarterly'];

export const APPLICATION_STATUSES = [
  'Draft',
  'Submitted',
  'Pending IRD',
  'Approved',
  'Rejected',
];

export const PENDING_STATUSES = ['Draft', 'Submitted', 'Pending IRD'];

export const DOCUMENT_CATEGORIES = [
  { key: 'brCertificate', label: 'BR Certificate', requiredByDefault: true },
  { key: 'nicCopy', label: 'NIC Copy', requiredByDefault: true },
  { key: 'tinCertificate', label: 'TIN Certificate', requiredByDefault: true },
  { key: 'addressProof', label: 'Address Proof', requiredByDefault: true },
  { key: 'bankStatement', label: 'Bank Statement / Turnover Proof', requiredByDefault: true },
  { key: 'companyArticles', label: 'Company Articles', requiredByDefault: false },
  { key: 'otherSupporting', label: 'Other Supporting Documents', requiredByDefault: false },
];

export const ALLOWED_FILE_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const DEFAULT_SETTINGS = {
  companyInfo: {
    firmName: 'VTR Corporate Legal Division',
    division: 'CORPORATE LEGAL DIVISION',
    officeAddress: 'Colombo, Sri Lanka',
    contactEmail: '',
    contactPhone: '',
  },
  staffSettings: {
    requireActiveStaffForActions: true,
    allowInactiveStaffSelection: false,
  },
  vatRegistrationTypes: ['Normal', 'Simplified'],
  taxPeriodOptions: ['Monthly', 'Quarterly'],
  registrationReasonOptions: ['Mandatory', 'Voluntary', 'Import Related', 'Other'],
  applicationStatusOptions: ['Draft', 'Submitted', 'Pending IRD', 'Approved', 'Rejected'],
  referenceFormat: {
    prefix: 'VTR',
    padding: 4,
    includeYear: true,
  },
  documentRequirements: {
    maxFileSizeMb: 5,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    requiredCategories: [
      'brCertificate',
      'nicCopy',
      'tinCertificate',
      'addressProof',
      'bankStatement',
    ],
  },
  turnoverRules: [
    {
      id: 'annual-vat-threshold',
      ruleName: 'General Annual Taxable Supplies Threshold (Reference)',
      ruleValue: '60000000',
      unit: 'LKR',
      effectiveDate: '2024-01-01',
      description:
        'Configurable reference threshold for annual taxable supplies (12-month period). Verify against current official Sri Lanka IRD gazettes/notices before treating as a statutory determination.',
      lastUpdatedBy: 'System Default',
      lastUpdatedDate: '2026-01-01',
    },
    {
      id: 'quarterly-vat-threshold',
      ruleName: 'General Quarterly Taxable Supplies Threshold (Reference)',
      ruleValue: '15000000',
      unit: 'LKR',
      effectiveDate: '2024-01-01',
      description:
        'Configurable reference threshold for any taxable quarter. Verify against current official Sri Lanka IRD guidance before relying on it for legal advice.',
      lastUpdatedBy: 'System Default',
      lastUpdatedDate: '2026-01-01',
    },
    {
      id: 'import-export-mandatory',
      ruleName: 'Commercial Import / Export Registration Guidance',
      ruleValue: 'Verify IRD commercial importer/exporter rule',
      unit: 'Policy',
      effectiveDate: '2024-01-01',
      description:
        'Configurable flag noting that commercial importers/exporters may require VAT registration regardless of turnover. Staff must confirm current IRD eligibility.',
      lastUpdatedBy: 'System Default',
      lastUpdatedDate: '2026-01-01',
    },
  ],
};
