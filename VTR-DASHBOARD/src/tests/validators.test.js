import { describe, expect, it } from 'vitest';
import {
  normalizeBRNumber,
  normalizeTIN,
  validateBankAccountNumber,
  validateCompanySection,
  validateDeclarationSection,
  validateDirectorsSection,
  validateFileUpload,
  validateIrdSection,
  validateNIC,
  validateNonNegativeMoney,
  validateOwnershipPercentage,
  validatePhoneNumber,
  validateTINNumber,
  validateTurnoverSection,
  validateVATNumber,
  hasErrors,
} from '../utils/validators.js';

describe('Sri Lanka Field Validators', () => {
  it('validates 9-digit IRD RAMIS TIN and rejects invalid lengths', () => {
    expect(validateTINNumber('123456789')).toBe('');
    expect(validateTINNumber('123 456 789')).toBe('');
    expect(validateTINNumber('1234567890')).not.toBe('');
    expect(validateTINNumber('12345')).not.toBe('');
    expect(normalizeTIN('123-456-789')).toBe('123456789');
  });

  it('validates legacy (9+V/X) and new (12-digit) Sri Lankan NIC formats', () => {
    expect(validateNIC('912345678V')).toBe('');
    expect(validateNIC('912345678x')).toBe('');
    expect(validateNIC('199123456789')).toBe('');
    expect(validateNIC('12345')).not.toBe('');
    expect(validateNIC('912345678Z')).not.toBe('');
  });

  it('validates Sri Lankan mobile and landline phone numbers', () => {
    expect(validatePhoneNumber('0771234567')).toBe('');
    expect(validatePhoneNumber('011-234-5678')).toBe('');
    expect(validatePhoneNumber('+94771234567')).toBe('');
    expect(validatePhoneNumber('12345')).not.toBe('');
  });

  it('normalizes BR numbers for duplicate detection', () => {
    expect(normalizeBRNumber(' pv 001234 ')).toBe('PV001234');
  });

  it('validates money and ownership percentage rules', () => {
    expect(validateNonNegativeMoney('60000000', { required: true })).toBe('');
    expect(validateNonNegativeMoney('-100', { required: true })).not.toBe('');
    expect(validateNonNegativeMoney('12.345', { required: true })).not.toBe('');
    expect(validateOwnershipPercentage('50')).toBe('');
    expect(validateOwnershipPercentage('105')).not.toBe('');
  });

  it('validates bank account numbers and VAT numbers', () => {
    expect(validateBankAccountNumber('001234567890')).toBe('');
    expect(validateBankAccountNumber('12')).not.toBe('');
    expect(validateVATNumber('123456789-7000', { required: true })).toBe('');
    expect(validateVATNumber('', { required: true })).not.toBe('');
  });
});

describe('Wizard Section Validators', () => {
  it('validates Company Details section', () => {
    const valid = {
      companyName: 'Ceylon Exports (Pvt) Ltd',
      brNumber: 'PV 00112233',
      tinNumber: '123456789',
      companyType: 'Private Limited',
      dateOfIncorporation: '2020-05-01',
      businessAddress: '10 Galle Road, Colombo 03',
      phoneNumber: '0112345678',
      email: 'tax@ceylonexports.lk',
      natureOfBusiness: 'Import / Export',
    };
    expect(hasErrors(validateCompanySection(valid))).toBe(false);
    expect(hasErrors(validateCompanySection({ ...valid, tinNumber: '123' }))).toBe(true);
  });

  it('prevents duplicate NICs and >100% ownership in Directors section', () => {
    const dupDirectors = [
      {
        fullName: 'A. Perera',
        nicNumber: '901234567V',
        dateOfBirth: '1990-01-10',
        address: 'Colombo',
        phoneNumber: '0771112223',
        designation: 'Director',
        ownershipPercentage: '60',
      },
      {
        fullName: 'B. Silva',
        nicNumber: '901234567v',
        dateOfBirth: '1991-02-10',
        address: 'Kandy',
        phoneNumber: '0772223334',
        designation: 'Director',
        ownershipPercentage: '50',
      },
    ];
    const errs = validateDirectorsSection(dupDirectors, 'Private Limited');
    expect(hasErrors(errs)).toBe(true);
    expect(errs.items[1].nicNumber).toContain('Duplicate NIC');
    expect(errs._list).toContain('exceed 100%');
  });

  it('enforces IRD Approved and Rejected conditional requirements', () => {
    const approvedMissing = validateIrdSection({
      applicationDate: '2026-01-10',
      applicationStatus: 'Approved',
      approvalDate: '',
      vatNumber: '',
    });
    expect(approvedMissing.approvalDate).toBeTruthy();
    expect(approvedMissing.vatNumber).toBeTruthy();

    const rejectedMissing = validateIrdSection({
      applicationDate: '2026-01-10',
      applicationStatus: 'Rejected',
      rejectionReason: '',
    });
    expect(rejectedMissing.rejectionReason).toBeTruthy();
  });

  it('validates Turnover & Declaration sections', () => {
    expect(
      hasErrors(
        validateTurnoverSection({
          annualTurnover: '75000000',
          monthlyAverageTurnover: '6250000',
          previousYearTurnover: '62000000',
          expectedTurnoverNext12Months: '80000000',
          taxableSupplies: '75000000',
          exemptSupplies: '0',
          registrationReason: 'Mandatory',
        })
      )
    ).toBe(false);

    expect(
      hasErrors(
        validateDeclarationSection({
          confirmed: false,
          authorizedPersonName: '',
          declarationDate: '2026-01-10',
        })
      )
    ).toBe(true);
  });
});

describe('Document File Validation', () => {
  it('accepts valid PDF/JPG/PNG under 5MB and rejects invalid files', () => {
    const goodPdf = new File([new Uint8Array(1024)], 'br.pdf', { type: 'application/pdf' });
    expect(validateFileUpload(goodPdf)).toBe('');

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    expect(validateFileUpload(emptyFile)).toContain('Empty files');

    const badExt = new File([new Uint8Array(100)], 'malware.exe', {
      type: 'application/x-msdownload',
    });
    expect(validateFileUpload(badExt)).toContain('Unsupported');

    const tooBig = {
      name: 'huge.png',
      type: 'image/png',
      size: 6 * 1024 * 1024,
    };
    expect(validateFileUpload(tooBig)).toContain('5 MB');
  });
});
