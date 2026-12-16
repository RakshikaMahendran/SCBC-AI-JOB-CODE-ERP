import { describe, expect, it, vi, beforeEach } from 'vitest';

// Mock Firebase Firestore & firebase.js before importing services
const mockAddDoc = vi.fn();
const mockUpdateDoc = vi.fn();
const mockGetDocs = vi.fn();
const mockRunTransaction = vi.fn();

vi.mock('firebase/firestore', () => ({
  addDoc: (...args) => mockAddDoc(...args),
  updateDoc: (...args) => mockUpdateDoc(...args),
  getDocs: (...args) => mockGetDocs(...args),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  runTransaction: (...args) => mockRunTransaction(...args),
  collection: vi.fn((_db, name) => ({ _collection: name })),
  doc: vi.fn((_db, col, id) => ({ _collection: col, id })),
  query: vi.fn((...args) => ({ _query: args })),
  where: vi.fn((...args) => ({ _where: args })),
  orderBy: vi.fn(),
  limit: vi.fn(),
  onSnapshot: vi.fn(() => () => {}),
  writeBatch: vi.fn(() => ({ update: vi.fn(), commit: vi.fn() })),
  serverTimestamp: vi.fn(() => ({ _serverTimestamp: true })),
}));

vi.mock('../firebase/firebase.js', () => ({
  db: { _mockDb: true },
  requireDb: () => ({ _mockDb: true }),
  isFirebaseConfigured: true,
  isEmulatorMode: true,
  firebaseConfigStatus: { isConfigured: true, isEmulatorMode: true },
}));

import { assertValidStaff, checkCompanyDuplicate } from '../services/companyService.js';
import { updateApplicationStatus } from '../services/vtrService.js';
import {
  formatReferenceNumber,
  generateNextReferenceNumber,
} from '../utils/referenceGenerator.js';
import {
  buildApplicationsCsv,
  computeApplicationsByStaff,
  computeDashboardStats,
  computeMonthlyApplications,
} from '../services/reportService.js';
import { getStorageProviderStatus } from '../services/documentStorageService.js';

describe('Staff Enforcement & Reference Generation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects missing, blank, or inactive staff selection', () => {
    expect(() => assertValidStaff(null)).toThrow(/mandatory/i);
    expect(() => assertValidStaff({ staffId: '', fullName: '' })).toThrow(/mandatory/i);
    expect(() =>
      assertValidStaff({ staffId: 'VTR-1', fullName: 'Nimal', active: false })
    ).toThrow(/inactive/i);
    expect(() =>
      assertValidStaff({ staffId: 'VTR-1', fullName: 'Nimal', active: true })
    ).not.toThrow();
  });

  it('formats and atomically generates unique VTR reference numbers via transaction', async () => {
    expect(formatReferenceNumber('vtr', 2026, 7, 4, true)).toBe('VTR-2026-0007');

    mockRunTransaction.mockImplementation(async (_db, fn) => {
      const tx = {
        get: vi.fn(async () => ({ exists: () => true, data: () => ({ lastSequence: 41 }) })),
        set: vi.fn(),
      };
      return fn(tx);
    });

    const ref = await generateNextReferenceNumber({ _mockDb: true }, { year: 2026 });
    expect(ref).toBe('VTR-2026-0042');
    expect(mockRunTransaction).toHaveBeenCalledTimes(1);
  });
});

describe('Company Duplicate Checks & Status Transitions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAddDoc.mockResolvedValue({ id: 'hist-1' });
    mockUpdateDoc.mockResolvedValue();
  });

  it('detects duplicate BR Number or TIN', async () => {
    mockGetDocs
      .mockResolvedValueOnce({
        docs: [
          {
            id: 'comp-1',
            data: () => ({ companyName: 'Existing Co', brNumber: 'PV 001', tinNumber: '123456789' }),
          },
        ],
      })
      .mockResolvedValueOnce({ docs: [] });

    const dup = await checkCompanyDuplicate({ brNumber: 'pv001', tinNumber: '999999999' });
    expect(dup.isDuplicate).toBe(true);
    expect(dup.field).toBe('brNumber');
  });

  it('enforces Approval Date and VAT Number on Approved status transition and records history', async () => {
    const staff = { staffId: 'VTR-01', fullName: 'K. Fernando', active: true };
    const app = {
      id: 'app-1',
      referenceNumber: 'VTR-2026-0001',
      status: 'Pending IRD',
      companyDetails: { companyName: 'Test Co' },
      irdDetails: { applicationStatus: 'Pending IRD', irdReferenceNumber: 'IRD-100' },
    };

    await expect(
      updateApplicationStatus(app, { newStatus: 'Approved', approvalDate: '', vatNumber: '' }, staff)
    ).rejects.toThrow();

    await updateApplicationStatus(
      app,
      {
        newStatus: 'Approved',
        approvalDate: '2026-06-01',
        vatNumber: '123456789-7000',
      },
      staff
    );

    expect(mockUpdateDoc).toHaveBeenCalledTimes(1);
    // Records history, VAT number added, audit log, and notification
    expect(mockAddDoc).toHaveBeenCalled();
  });
});

describe('Dashboard Calculations, Reports CSV, and Spark Storage Adapter', () => {
  it('computes accurate dashboard stats and monthly/staff reports', () => {
    const apps = [
      {
        referenceNumber: 'VTR-2026-0001',
        status: 'Draft',
        assignedStaffId: 'S1',
        assignedStaffName: 'Amal',
        uploadedByStaffName: 'Amal',
        companyDetails: {
          companyName: 'Alpha Ltd',
          brNumber: 'PV1',
          tinNumber: '111111111',
          companyType: 'Private Limited',
        },
        bankDetails: { accountNumber: '998877665544' },
        irdDetails: { applicationDate: '2026-02-10', applicationStatus: 'Draft' },
      },
      {
        referenceNumber: 'VTR-2026-0002',
        status: 'Approved',
        assignedStaffId: 'S2',
        assignedStaffName: 'Nimali',
        uploadedByStaffName: 'Nimali',
        companyDetails: {
          companyName: 'Beta Trading',
          brNumber: 'BR2',
          tinNumber: '222222222',
          companyType: 'Sole Proprietorship',
        },
        irdDetails: {
          applicationDate: '2026-02-15',
          applicationStatus: 'Approved',
          vatNumber: '222222222-7000',
        },
      },
      {
        referenceNumber: 'VTR-2026-0003',
        status: 'Rejected',
        assignedStaffId: 'S1',
        assignedStaffName: 'Amal',
        uploadedByStaffName: 'Amal',
        companyDetails: {
          companyName: 'Gamma',
          brNumber: 'BR3',
          tinNumber: '333333333',
          companyType: 'Partnership',
        },
        irdDetails: { applicationDate: '2026-03-01', applicationStatus: 'Rejected' },
      },
    ];

    const stats = computeDashboardStats({
      companies: [{ id: 'c1' }, { id: 'c2' }],
      applications: apps,
      documents: [{ id: 'd1' }],
    });

    expect(stats.totalCompanies).toBe(2);
    expect(stats.totalApplications).toBe(3);
    expect(stats.pendingApplications).toBe(1);
    expect(stats.approvedRegistrations).toBe(1);
    expect(stats.rejectedApplications).toBe(1);
    expect(stats.totalDocuments).toBe(1);

    const monthly = computeMonthlyApplications(apps);
    expect(monthly.labels).toEqual(['2026-02', '2026-03']);
    expect(monthly.counts).toEqual([2, 1]);

    const byStaff = computeApplicationsByStaff(apps);
    expect(byStaff.labels).toEqual(['Amal', 'Nimali']);
    expect(byStaff.counts).toEqual([2, 1]);

    const csv = buildApplicationsCsv(apps);
    expect(csv).toContain('VTR-2026-0001');
    expect(csv).not.toContain('998877665544'); // Sensitive bank account excluded
  });

  it('honestly reports Spark plan cloud storage unavailability', () => {
    const status = getStorageProviderStatus();
    expect(status.cloudStorageConfigured).toBe(false);
    expect(status.firebaseStorageAvailableOnSpark).toBe(false);
  });
});
