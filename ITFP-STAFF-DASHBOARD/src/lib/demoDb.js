import { SEED_RULES } from './taxRules.js';
import { filingKey, canTransition, ruleKey } from './workflow.js';
import { sanitize, completionBlockers } from './validators.js';
import { computeTax } from './tax.js';

export const DEFAULT_SETTINGS = { tinPattern: '^\\d{9}$', maxFileMB: 10, t10Required: true, deadlines: [] };

const STORAGE_KEY = 'itfp-staff-demo-v1';
const OK_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const DEMO_DOCUMENT_LIMIT = 2 * 1024 * 1024;

const iso = (offsetMinutes = 0) => new Date(Date.now() - offsetMinutes * 60000).toISOString();

const seed = () => {
  const customers = {
    '900000001': {
      tin: '900000001', fullName: 'Sample Customer One', nic: '199900000001',
      phone: '+94 77 000 0001', email: 'customer.one@example.test', address: 'Fictional Address 1',
      marital: 'Married', createdAt: iso(5000), updatedAt: iso(5000),
    },
    '900000002': {
      tin: '900000002', fullName: 'Sample Customer Two', nic: '200000000002',
      phone: '+94 77 000 0002', email: 'customer.two@example.test', address: 'Fictional Address 2',
      marital: 'Single', createdAt: iso(4000), updatedAt: iso(4000),
    },
    '900000003': {
      tin: '900000003', fullName: 'Sample Customer Three', nic: '199800000003',
      phone: '+94 77 000 0003', email: 'customer.three@example.test', address: 'Fictional Address 3',
      marital: 'Other / Not Specified', createdAt: iso(3000), updatedAt: iso(3000),
    },
  };
  const employer = (name, apit = '') => ({
    id: `sample-${name.replace(/\W+/g, '-').toLowerCase()}`,
    name, tin: '800000001', designation: 'Sample Employee', period: 'Full Year',
    start: '', end: '', epfNo: 'DEMO-EPF',
    income: { basic: '1200000', transport: '100000', attendance: '50000', otherAllow: '30000', bonus: '150000', incentives: '25000', otherEmp: '0' },
    epfEmployee: '90000', etfEmployer: '30000', otherDeductions: '0', apit,
  });
  const filings = {
    '900000001_2025-2026': {
      id: '900000001_2025-2026', tin: '900000001', nic: '199900000001',
      fullName: 'Sample Customer One', phone: customers['900000001'].phone, email: customers['900000001'].email,
      address: customers['900000001'].address, marital: customers['900000001'].marital,
      assessmentYear: '2025/2026', employers: [employer('Fictional Employer One', '180000')],
      deductions: [], otherAssessable: '0', otherCredits: '0', status: 'In Progress',
      docCounts: {}, createdAt: iso(2400), updatedAt: iso(60), completedAt: null, filedAt: null, filingReference: '',
    },
    '900000002_2024-2025': {
      id: '900000002_2024-2025', tin: '900000002', nic: '200000000002',
      fullName: 'Sample Customer Two', phone: customers['900000002'].phone, email: customers['900000002'].email,
      address: customers['900000002'].address, marital: customers['900000002'].marital,
      assessmentYear: '2024/2025', employers: [employer('Fictional Employer Two', '120000')],
      deductions: [], otherAssessable: '0', otherCredits: '0', status: 'Draft',
      docCounts: {}, createdAt: iso(2000), updatedAt: iso(120), completedAt: null, filedAt: null, filingReference: '',
    },
  };
  Object.values(filings).forEach((filing) => {
    const rule = SEED_RULES[ruleKey(filing.assessmentYear)];
    const calculation = computeTax(filing, { ...rule, verified: false });
    filing.taxCalc = calculation;
    filing.ruleVerified = false;
    filing.taxPayableCents = calculation.taxPayable || 0;
    filing.balanceCents = calculation.balance || 0;
    filing.refundCents = calculation.refund || 0;
    filing.employerNames = filing.employers.map((item) => item.name).join(' | ');
  });
  return {
    customers,
    filings,
    notes: {
      '900000001_2025-2026': [{ id: 'demo-note-1', text: 'Synthetic demonstration note.', createdAt: iso(90) }],
    },
    documents: {},
    auditLogs: [
      { id: 'demo-audit-1', filingId: '900000001_2025-2026', action: 'created', detail: '', at: iso(2400) },
    ],
    taxRules: Object.fromEntries(Object.entries(SEED_RULES).map(([id, rule]) => [id, { ...rule, verified: false, lastVerified: null }])),
    systemSettings: { ...DEFAULT_SETTINGS, deadlines: [] },
  };
};

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed?.customers && parsed?.filings) return parsed;
  } catch {}
  const initial = seed();
  write(initial);
  return initial;
};

const write = (state) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
  }
};

const withTimestamp = (value) => {
  if (!value || typeof value !== 'object') return value;
  const result = { ...value };
  ['createdAt', 'updatedAt', 'completedAt', 'filedAt', 'uploadedAt', 'at'].forEach((key) => {
    if (typeof result[key] === 'string') result[key] = { toDate: () => new Date(result[key]) };
  });
  return result;
};

export async function ensureSeeds() {
  read();
}

export const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...(read().systemSettings || {}) });
export const subscribeSettings = (next, error) => {
  try { next({ ...DEFAULT_SETTINGS, ...(read().systemSettings || {}) }); } catch (e) { error?.(e); return () => {}; }
  const handler = () => next({ ...DEFAULT_SETTINGS, ...(read().systemSettings || {}) });
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
};
export const saveSettings = async (settings) => {
  const state = read();
  state.systemSettings = { ...DEFAULT_SETTINGS, ...settings };
  write(state);
};
export const getRule = async (assessmentYear) => read().taxRules[ruleKey(assessmentYear)] || null;
export const listRules = async () => Object.entries(read().taxRules).map(([id, rule]) => ({ id, ...rule }));
export const saveRule = async (id, rule) => {
  const state = read();
  state.taxRules[id] = { ...rule, verified: false, lastVerified: null };
  write(state);
};

export const audit = async (filingId, action, detail = '') => {
  const state = read();
  state.auditLogs.push({ id: `demo-audit-${Date.now()}-${Math.random().toString(36).slice(2)}`, filingId, action, detail, at: iso() });
  write(state);
};

export async function createFiling(data) {
  const id = filingKey(data.tin, data.assessmentYear);
  const state = read();
  if (state.filings[id]) {
    const error = new Error('Duplicate Entry – An ITFP filing already exists for this TIN and Assessment Year.');
    error.code = 'duplicate';
    error.id = id;
    throw error;
  }
  const tin = String(data.tin).trim();
  const now = iso();
  state.customers[tin] = {
    tin, fullName: sanitize(data.fullName), nic: sanitize(data.nic), phone: data.phone || '',
    email: data.email || '', address: data.address || '', marital: data.marital || 'Other / Not Specified',
    createdAt: state.customers[tin]?.createdAt || now, updatedAt: now,
  };
  state.filings[id] = {
    ...data, id, tin, fullName: sanitize(data.fullName), nic: sanitize(data.nic), employers: [],
    deductions: [], otherAssessable: '', otherCredits: '', status: 'Draft', docCounts: {},
    createdAt: now, updatedAt: now, completedAt: null, filedAt: null, filingReference: '',
  };
  state.auditLogs.push({ id: `demo-audit-${Date.now()}`, filingId: id, action: 'created', detail: '', at: now });
  write(state);
  return id;
}

export async function getFiling(id) {
  const filing = read().filings[id];
  return filing ? withTimestamp({ ...filing }) : null;
}

export async function saveFiling(id, data) {
  const state = read();
  if (!state.filings[id]) throw new Error('Filing not found.');
  const { createdAt, completedAt, filedAt, status, docCounts, id: _id, ...rest } = data;
  const now = iso();
  state.filings[id] = { ...state.filings[id], ...rest, id, status: state.filings[id].status,
    docCounts: state.filings[id].docCounts, updatedAt: now };
  state.customers[data.tin] = {
    ...(state.customers[data.tin] || { tin: data.tin, createdAt: now }),
    tin: data.tin, fullName: sanitize(data.fullName), nic: sanitize(data.nic), phone: data.phone || '',
    email: data.email || '', address: data.address || '', marital: data.marital || 'Other / Not Specified', updatedAt: now,
  };
  write(state);
}

export const listFilings = async () => Object.values(read().filings)
  .map(withTimestamp).sort((a, b) => String(b.updatedAt?.toDate?.() || b.updatedAt || '').localeCompare(String(a.updatedAt?.toDate?.() || a.updatedAt || '')));
export const subscribeFilings = (next, error) => {
  const emit = () => next(Object.values(read().filings).map(withTimestamp).sort((a, b) =>
    String(b.updatedAt?.toDate?.() || b.updatedAt || '').localeCompare(String(a.updatedAt?.toDate?.() || a.updatedAt || ''))));
  try { emit(); } catch (e) { error?.(e); return () => {}; }
  window.addEventListener('storage', emit);
  return () => window.removeEventListener('storage', emit);
};
export const listCustomerFilings = async (tin) => listFilings().then((rows) =>
  rows.filter((filing) => filing.tin === tin).sort((a, b) => a.assessmentYear.localeCompare(b.assessmentYear)));
export const listCustomers = async () => Object.values(read().customers).map(withTimestamp)
  .sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || '')));
export const subscribeCustomers = (next, error) => {
  const emit = () => next(Object.values(read().customers).map(withTimestamp).sort((a, b) =>
    String(a.fullName || '').localeCompare(String(b.fullName || ''))));
  try { emit(); } catch (e) { error?.(e); return () => {}; }
  window.addEventListener('storage', emit);
  return () => window.removeEventListener('storage', emit);
};
export const countCustomers = async () => Object.keys(read().customers).length;
export const getCustomer = async (tin) => {
  const customer = read().customers[String(tin).trim()];
  return customer ? withTimestamp({ ...customer }) : null;
};

export async function saveCustomer(data, mode = 'create') {
  const tin = String(data.tin || '').trim();
  if (!tin) throw new Error('TIN is required.');
  const state = read();
  if (mode === 'create' && state.customers[tin]) {
    const error = new Error('A customer with this TIN already exists.');
    error.code = 'duplicate';
    error.tin = tin;
    throw error;
  }
  const now = iso();
  const customer = {
    tin, fullName: sanitize(data.fullName), nic: String(data.nic || '').trim(),
    phone: String(data.phone || '').trim(), email: String(data.email || '').trim(),
    address: String(data.address || '').trim(), marital: data.marital || 'Other / Not Specified',
    updatedAt: now, ...(mode === 'create' ? { createdAt: now } : {}),
  };
  state.customers[tin] = mode === 'edit'
    ? { ...state.customers[tin], ...customer }
    : customer;
  if (mode === 'edit') {
    Object.values(state.filings).filter((filing) => filing.tin === tin).forEach((filing) => {
      Object.assign(filing, {
        fullName: customer.fullName, nic: customer.nic, phone: customer.phone,
        email: customer.email, address: customer.address, marital: customer.marital, updatedAt: now,
      });
    });
  }
  state.auditLogs.push({ id: `demo-audit-${Date.now()}`, filingId: `customer:${tin}`,
    action: mode === 'create' ? 'customer:created' : 'customer:updated', detail: tin, at: now });
  write(state);
  return tin;
}

export async function setStatus(id, to, extra = {}) {
  const state = read();
  const filing = state.filings[id];
  if (!filing) throw new Error('Filing not found.');
  if (!canTransition(filing.status, to)) throw new Error(`Cannot move from ${filing.status} to ${to}.`);
  const now = iso();
  filing.status = to;
  filing.updatedAt = now;
  if (to === 'Filed') {
    filing.filedAt = now;
    filing.filingReference = typeof extra.filingReference === 'string' ? extra.filingReference : '';
  }
  if (to === 'Completed') {
    const rule = state.taxRules[ruleKey(filing.assessmentYear)];
    const blockers = completionBlockers(filing, rule, state.systemSettings, filing.docCounts || {});
    if (blockers.length) throw new Error(blockers.join(' | '));
    const calculation = computeTax(filing, rule);
    filing.completedAt = now;
    filing.taxCalc = calculation;
    filing.ruleVerified = false;
    filing.taxPayableCents = calculation.taxPayable;
    filing.balanceCents = calculation.balance;
    filing.refundCents = calculation.refund;
  }
  state.auditLogs.push({ id: `demo-audit-${Date.now()}`, filingId: id, action: `status:${to}`,
    detail: extra.filingReference || '', at: now });
  write(state);
}

export const addNote = async (id, text) => {
  const state = read();
  state.notes[id] = state.notes[id] || [];
  state.notes[id].push({ id: `demo-note-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text: sanitize(text), createdAt: iso() });
  write(state);
};
export const listNotes = async (id) => (read().notes[id] || []).map(withTimestamp)
  .sort((a, b) => String(b.createdAt?.toDate?.() || '').localeCompare(String(a.createdAt?.toDate?.() || '')));

export async function uploadDoc(id, file, category, employerIdx, onProgress) {
  if (!OK_TYPES.includes(file.type)) throw new Error('Only PDF, JPG and PNG files are allowed.');
  if (file.size > DEMO_DOCUMENT_LIMIT) throw new Error('Demo document storage is limited to 2 MB per file.');
  const settings = await getSettings();
  if (file.size > settings.maxFileMB * 1024 * 1024) throw new Error(`File exceeds ${settings.maxFileMB} MB limit.`);
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    reader.onload = () => { onProgress?.(100); resolve(reader.result); };
    reader.onerror = () => reject(reader.error || new Error('Could not read demo file.'));
    reader.readAsDataURL(file);
  });
  const state = read();
  if (!state.filings[id]) throw new Error('Filing not found.');
  const documentId = `demo-doc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const path = `demo-storage/${id}/${documentId}`;
  const document = { id: documentId, name: file.name, size: file.size, type: file.type,
    category, employerIdx, path, dataUrl, uploadedAt: iso() };
  state.documents[id] = state.documents[id] || [];
  state.documents[id].push(document);
  state.filings[id].docCounts[category] = (state.filings[id].docCounts[category] || 0) + 1;
  state.filings[id].updatedAt = iso();
  state.auditLogs.push({ id: `demo-audit-${Date.now()}`, filingId: id, action: 'document:upload',
    detail: `${category}: ${file.name}`, at: iso() });
  write(state);
}

export const listDocs = async (id) => (read().documents[id] || []).map(withTimestamp)
  .sort((a, b) => String(b.uploadedAt?.toDate?.() || '').localeCompare(String(a.uploadedAt?.toDate?.() || '')));

export const docUrl = async (path) => {
  for (const documents of Object.values(read().documents)) {
    const document = documents.find((item) => item.path === path);
    if (document) return document.dataUrl;
  }
  throw new Error('Demo document not found.');
};

export async function deleteDocument(id, document) {
  const state = read();
  state.documents[id] = (state.documents[id] || []).filter((item) => item.id !== document.id);
  const filing = state.filings[id];
  if (filing) {
    filing.docCounts[document.category] = Math.max(0, (filing.docCounts[document.category] || 0) - 1);
    filing.updatedAt = iso();
  }
  state.auditLogs.push({ id: `demo-audit-${Date.now()}`, filingId: id, action: 'document:delete',
    detail: document.name, at: iso() });
  write(state);
}
