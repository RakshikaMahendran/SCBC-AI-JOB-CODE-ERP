import React from 'react';
import {
  BUSINESS_NATURES,
  COMPANY_TYPES,
  DOCUMENT_CATEGORIES,
  REGISTRATION_REASONS,
  TAX_PERIODS,
  VAT_TYPES,
  APPLICATION_STATUSES,
} from '../../utils/constants.js';
import { formatFileSize, formatLKR, maskAccountNumber } from '../../utils/formatters.js';
import {
  Plus,
  Trash2,
  Calculator,
  Upload,
  ExternalLink,
  Download,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { describeStorageLocation, getStorageProviderStatus } from '../../services/documentStorageService.js';

export function StepCompanyDetails({
  data,
  errors,
  companies,
  selectedCompanyId,
  onSelectExistingCompany,
  onChange,
}) {
  return (
    <div>
      <h2>Section 1 – Company Details</h2>
      <p>Enter client business details or link an existing registered company.</p>

      {companies.length > 0 && (
        <div className="field" style={{ maxWidth: '520px' }}>
          <label htmlFor="existing-company-picker">Load from Registered Companies (Optional)</label>
          <select
            id="existing-company-picker"
            value={selectedCompanyId || ''}
            onChange={(e) => onSelectExistingCompany(e.target.value)}
          >
            <option value="">— Enter New Company Details —</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.companyName} (BR: {c.brNumber} | TIN: {c.tinNumber})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid g2">
        <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
          <label htmlFor="w-c-name">
            1. Company Name *
            <span className="tamil-hint">Company peru enna?</span>
          </label>
          <input
            id="w-c-name"
            type="text"
            value={data.companyName}
            onChange={(e) => onChange('companyName', e.target.value)}
            placeholder="Registered business name"
          />
          {errors.companyName && <p className="err">{errors.companyName}</p>}
        </div>

        <div className={`field ${errors.brNumber ? 'has-error' : ''}`}>
          <label htmlFor="w-c-br">
            2. Business Registration Number (BR Number) *
            <span className="tamil-hint">Business Registration Number enna?</span>
          </label>
          <input
            id="w-c-br"
            type="text"
            value={data.brNumber}
            onChange={(e) => onChange('brNumber', e.target.value)}
            placeholder="e.g., PV 00123456"
          />
          {errors.brNumber && <p className="err">{errors.brNumber}</p>}
        </div>

        <div className={`field ${errors.tinNumber ? 'has-error' : ''}`}>
          <label htmlFor="w-c-tin">
            3. TIN Number (9-digit IRD RAMIS) *
            <span className="tamil-hint">TIN Number enna?</span>
          </label>
          <input
            id="w-c-tin"
            type="text"
            value={data.tinNumber}
            onChange={(e) => onChange('tinNumber', e.target.value)}
            placeholder="e.g., 123456789"
          />
          {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
        </div>

        <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
          <label htmlFor="w-c-type">
            4. Company Type *
            <span className="tamil-hint">Company type enna?</span>
          </label>
          <select
            id="w-c-type"
            value={data.companyType}
            onChange={(e) => onChange('companyType', e.target.value)}
          >
            {COMPANY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {errors.companyType && <p className="err">{errors.companyType}</p>}
        </div>

        <div className={`field ${errors.dateOfIncorporation ? 'has-error' : ''}`}>
          <label htmlFor="w-c-inc">
            5. Date of Incorporation *
            <span className="tamil-hint">Company aarambicha date enna?</span>
          </label>
          <input
            id="w-c-inc"
            type="date"
            value={data.dateOfIncorporation}
            onChange={(e) => onChange('dateOfIncorporation', e.target.value)}
          />
          {errors.dateOfIncorporation && <p className="err">{errors.dateOfIncorporation}</p>}
        </div>

        <div className={`field ${errors.natureOfBusiness ? 'has-error' : ''}`}>
          <label htmlFor="w-c-nature">
            9. Nature of Business *
            <span className="tamil-hint">Enna business?</span>
          </label>
          <select
            id="w-c-nature"
            value={data.natureOfBusiness}
            onChange={(e) => onChange('natureOfBusiness', e.target.value)}
          >
            {BUSINESS_NATURES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          {errors.natureOfBusiness && <p className="err">{errors.natureOfBusiness}</p>}
        </div>

        <div className={`field ${errors.phoneNumber ? 'has-error' : ''}`}>
          <label htmlFor="w-c-phone">
            7. Phone Number *
            <span className="tamil-hint">Phone number enna?</span>
          </label>
          <input
            id="w-c-phone"
            type="tel"
            value={data.phoneNumber}
            onChange={(e) => onChange('phoneNumber', e.target.value)}
            placeholder="0112345678 / 0771234567"
          />
          {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
        </div>

        <div className={`field ${errors.email ? 'has-error' : ''}`}>
          <label htmlFor="w-c-email">
            8. Email ID *
            <span className="tamil-hint">Email ID enna?</span>
          </label>
          <input
            id="w-c-email"
            type="email"
            value={data.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="client@company.lk"
          />
          {errors.email && <p className="err">{errors.email}</p>}
        </div>
      </div>

      <div className={`field ${errors.businessAddress ? 'has-error' : ''}`}>
        <label htmlFor="w-c-addr">
          6. Business Address *
          <span className="tamil-hint">Business address enna?</span>
        </label>
        <textarea
          id="w-c-addr"
          rows={2}
          value={data.businessAddress}
          onChange={(e) => onChange('businessAddress', e.target.value)}
          placeholder="Full registered business address"
        />
        {errors.businessAddress && <p className="err">{errors.businessAddress}</p>}
      </div>
    </div>
  );
}

export function StepDirectorDetails({
  directors,
  errors,
  onAddDirector,
  onRemoveDirector,
  onChangeDirector,
}) {
  return (
    <div>
      <div className="row between" style={{ marginBottom: '1rem' }}>
        <div>
          <h2 style={{ marginBottom: '.15rem' }}>Section 2 – Director / Owner Details</h2>
          <p style={{ marginBottom: 0 }}>
            Add all directors, partners, or proprietors. Duplicate NIC numbers are not permitted.
          </p>
        </div>
        <button type="button" className="btn btn-gold btn-sm" onClick={onAddDirector}>
          <Plus size={15} />
          <span>Add Another Director</span>
        </button>
      </div>

      {errors?._list && <div className="alert-danger">{errors._list}</div>}

      {directors.map((d, idx) => {
        const itemErr = errors?.items?.[idx] || {};
        return (
          <div key={idx} className="doc-slot" style={{ marginBottom: '1rem' }}>
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <strong>Director / Owner #{idx + 1}</strong>
              {directors.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onRemoveDirector(idx)}
                >
                  <Trash2 size={14} />
                  <span>Remove Director</span>
                </button>
              )}
            </div>

            <div className="grid g3">
              <div className={`field ${itemErr.fullName ? 'has-error' : ''}`}>
                <label>1. Director Full Name *</label>
                <input
                  type="text"
                  value={d.fullName}
                  onChange={(e) => onChangeDirector(idx, 'fullName', e.target.value)}
                  placeholder="Full name as per NIC"
                />
                {itemErr.fullName && <p className="err">{itemErr.fullName}</p>}
              </div>

              <div className={`field ${itemErr.nicNumber ? 'has-error' : ''}`}>
                <label>2. NIC Number *</label>
                <input
                  type="text"
                  value={d.nicNumber}
                  onChange={(e) => onChangeDirector(idx, 'nicNumber', e.target.value)}
                  placeholder="912345678V or 199123456789"
                />
                {itemErr.nicNumber && <p className="err">{itemErr.nicNumber}</p>}
              </div>

              <div className={`field ${itemErr.dateOfBirth ? 'has-error' : ''}`}>
                <label>3. Date of Birth *</label>
                <input
                  type="date"
                  value={d.dateOfBirth}
                  onChange={(e) => onChangeDirector(idx, 'dateOfBirth', e.target.value)}
                />
                {itemErr.dateOfBirth && <p className="err">{itemErr.dateOfBirth}</p>}
              </div>

              <div className={`field ${itemErr.phoneNumber ? 'has-error' : ''}`}>
                <label>5. Director Phone Number *</label>
                <input
                  type="tel"
                  value={d.phoneNumber}
                  onChange={(e) => onChangeDirector(idx, 'phoneNumber', e.target.value)}
                  placeholder="0771234567"
                />
                {itemErr.phoneNumber && <p className="err">{itemErr.phoneNumber}</p>}
              </div>

              <div className={`field ${itemErr.designation ? 'has-error' : ''}`}>
                <label>6. Designation *</label>
                <input
                  type="text"
                  value={d.designation}
                  onChange={(e) => onChangeDirector(idx, 'designation', e.target.value)}
                  placeholder="Director / Managing Partner / Proprietor"
                />
                {itemErr.designation && <p className="err">{itemErr.designation}</p>}
              </div>

              <div className={`field ${itemErr.ownershipPercentage ? 'has-error' : ''}`}>
                <label>7. Ownership Percentage (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={d.ownershipPercentage}
                  onChange={(e) => onChangeDirector(idx, 'ownershipPercentage', e.target.value)}
                  placeholder="e.g., 50"
                />
                {itemErr.ownershipPercentage && <p className="err">{itemErr.ownershipPercentage}</p>}
              </div>
            </div>

            <div className={`field ${itemErr.address ? 'has-error' : ''}`} style={{ marginBottom: 0 }}>
              <label>4. Director Address *</label>
              <input
                type="text"
                value={d.address}
                onChange={(e) => onChangeDirector(idx, 'address', e.target.value)}
                placeholder="Residential address"
              />
              {itemErr.address && <p className="err">{itemErr.address}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StepTurnoverDetails({ data, errors, settings, onChange, onCalculateMonthly }) {
  const reasons = settings?.registrationReasonOptions || REGISTRATION_REASONS;
  const rules = settings?.turnoverRules || [];
  const annualVal = Number(data.annualTurnover || 0);
  const computedMonthly = Number.isFinite(annualVal) && annualVal > 0 ? annualVal / 12 : 0;

  return (
    <div>
      <h2>Section 3 – Turnover Details</h2>
      <p>Enter financial turnover figures in LKR. Manual entries are never altered automatically.</p>

      {rules.length > 0 && (
        <div className="notice">
          <strong>Configurable VTR Rules (Verify Against Official IRD Guidance):</strong>
          <ul style={{ margin: '.4rem 0 0', paddingLeft: '1.2rem' }}>
            {rules.map((r) => (
              <li key={r.id}>
                <strong>{r.ruleName}:</strong>{' '}
                {r.unit === 'LKR' ? formatLKR(r.ruleValue) : r.ruleValue} (Effective{' '}
                {r.effectiveDate})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid g2">
        <div className={`field ${errors.annualTurnover ? 'has-error' : ''}`}>
          <label htmlFor="t-annual">1. Annual Turnover (LKR) *</label>
          <input
            id="t-annual"
            type="number"
            step="0.01"
            min="0"
            value={data.annualTurnover}
            onChange={(e) => onChange('annualTurnover', e.target.value)}
            placeholder="0.00"
          />
          <small>Display: {formatLKR(data.annualTurnover)}</small>
          {errors.annualTurnover && <p className="err">{errors.annualTurnover}</p>}
        </div>

        <div className={`field ${errors.monthlyAverageTurnover ? 'has-error' : ''}`}>
          <div className="row between">
            <label htmlFor="t-monthly">2. Monthly Average Turnover (LKR)</label>
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: '.2rem .55rem', fontSize: '.74rem' }}
              onClick={onCalculateMonthly}
            >
              <Calculator size={12} /> Fill Annual ÷ 12
            </button>
          </div>
          <input
            id="t-monthly"
            type="number"
            step="0.01"
            min="0"
            value={data.monthlyAverageTurnover}
            onChange={(e) => onChange('monthlyAverageTurnover', e.target.value)}
            placeholder="0.00"
          />
          <small>
            Reference Annual ÷ 12: {formatLKR(computedMonthly)} | Entered:{' '}
            {formatLKR(data.monthlyAverageTurnover)}
          </small>
          {errors.monthlyAverageTurnover && <p className="err">{errors.monthlyAverageTurnover}</p>}
        </div>

        <div className={`field ${errors.previousYearTurnover ? 'has-error' : ''}`}>
          <label htmlFor="t-prev">3. Previous Year Turnover (LKR)</label>
          <input
            id="t-prev"
            type="number"
            step="0.01"
            min="0"
            value={data.previousYearTurnover}
            onChange={(e) => onChange('previousYearTurnover', e.target.value)}
            placeholder="0.00"
          />
          <small>Display: {formatLKR(data.previousYearTurnover)}</small>
          {errors.previousYearTurnover && <p className="err">{errors.previousYearTurnover}</p>}
        </div>

        <div className={`field ${errors.expectedTurnoverNext12Months ? 'has-error' : ''}`}>
          <label htmlFor="t-next">4. Expected Turnover – Next 12 Months (LKR) *</label>
          <input
            id="t-next"
            type="number"
            step="0.01"
            min="0"
            value={data.expectedTurnoverNext12Months}
            onChange={(e) => onChange('expectedTurnoverNext12Months', e.target.value)}
            placeholder="0.00"
          />
          <small>Display: {formatLKR(data.expectedTurnoverNext12Months)}</small>
          {errors.expectedTurnoverNext12Months && (
            <p className="err">{errors.expectedTurnoverNext12Months}</p>
          )}
        </div>

        <div className={`field ${errors.taxableSupplies ? 'has-error' : ''}`}>
          <label htmlFor="t-taxable">5. Taxable Supplies (LKR) *</label>
          <input
            id="t-taxable"
            type="number"
            step="0.01"
            min="0"
            value={data.taxableSupplies}
            onChange={(e) => onChange('taxableSupplies', e.target.value)}
            placeholder="0.00"
          />
          <small>Display: {formatLKR(data.taxableSupplies)}</small>
          {errors.taxableSupplies && <p className="err">{errors.taxableSupplies}</p>}
        </div>

        <div className={`field ${errors.exemptSupplies ? 'has-error' : ''}`}>
          <label htmlFor="t-exempt">6. Exempt Supplies (LKR)</label>
          <input
            id="t-exempt"
            type="number"
            step="0.01"
            min="0"
            value={data.exemptSupplies}
            onChange={(e) => onChange('exemptSupplies', e.target.value)}
            placeholder="0.00"
          />
          <small>Display: {formatLKR(data.exemptSupplies)}</small>
          {errors.exemptSupplies && <p className="err">{errors.exemptSupplies}</p>}
        </div>
      </div>

      <div className={`field ${errors.registrationReason ? 'has-error' : ''}`} style={{ maxWidth: '380px' }}>
        <label htmlFor="t-reason">7. Registration Reason *</label>
        <select
          id="t-reason"
          value={data.registrationReason}
          onChange={(e) => onChange('registrationReason', e.target.value)}
        >
          {reasons.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        {errors.registrationReason && <p className="err">{errors.registrationReason}</p>}
      </div>
    </div>
  );
}

export function StepVatDetails({ data, errors, settings, onChange }) {
  const vatTypes = settings?.vatRegistrationTypes || VAT_TYPES;
  const taxPeriods = settings?.taxPeriodOptions || TAX_PERIODS;

  return (
    <div>
      <h2>Section 4 – VAT Details</h2>
      <p>Specify VAT registration classification and tax period options.</p>

      <div className="alert-info">
        Confirm applicant eligibility under current Sri Lanka IRD rules before selecting{' '}
        <strong>Simplified</strong> or <strong>Normal</strong> VAT registration.
      </div>

      <div className="grid g2">
        <div className={`field ${errors.vatRegistrationType ? 'has-error' : ''}`}>
          <label htmlFor="v-type">1. VAT Registration Type *</label>
          <select
            id="v-type"
            value={data.vatRegistrationType}
            onChange={(e) => onChange('vatRegistrationType', e.target.value)}
          >
            {vatTypes.map((vt) => (
              <option key={vt} value={vt}>
                {vt}
              </option>
            ))}
          </select>
          {errors.vatRegistrationType && <p className="err">{errors.vatRegistrationType}</p>}
        </div>

        <div className={`field ${errors.effectiveDate ? 'has-error' : ''}`}>
          <label htmlFor="v-eff">2. Effective Date *</label>
          <input
            id="v-eff"
            type="date"
            value={data.effectiveDate}
            onChange={(e) => onChange('effectiveDate', e.target.value)}
          />
          {errors.effectiveDate && <p className="err">{errors.effectiveDate}</p>}
        </div>

        <div className={`field ${errors.taxPeriod ? 'has-error' : ''}`}>
          <label htmlFor="v-period">3. Tax Period *</label>
          <select
            id="v-period"
            value={data.taxPeriod}
            onChange={(e) => onChange('taxPeriod', e.target.value)}
          >
            {taxPeriods.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </select>
          {errors.taxPeriod && <p className="err">{errors.taxPeriod}</p>}
        </div>

        <div className={`field ${errors.importExportStatus ? 'has-error' : ''}`}>
          <label htmlFor="v-imp">4. Import / Export Status *</label>
          <select
            id="v-imp"
            value={data.importExportStatus}
            onChange={(e) => onChange('importExportStatus', e.target.value)}
          >
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
          {errors.importExportStatus && <p className="err">{errors.importExportStatus}</p>}
        </div>
      </div>

      {data.importExportStatus === 'Yes' && (
        <div className="field">
          <label htmlFor="v-customs">Customs / Import-Export Registration Reference (Conditional)</label>
          <input
            id="v-customs"
            type="text"
            value={data.customsReference || ''}
            onChange={(e) => onChange('customsReference', e.target.value)}
            placeholder="Sri Lanka Customs TIN/Importer registration details if applicable"
          />
        </div>
      )}
    </div>
  );
}

export function StepBankDetails({ data, errors, onChange }) {
  return (
    <div>
      <h2>Section 5 – Bank Details</h2>
      <p>Bank account number is stored as text and masked in summary views.</p>

      <div className="grid g2">
        <div className={`field ${errors.bankName ? 'has-error' : ''}`}>
          <label htmlFor="b-name">1. Bank Name *</label>
          <input
            id="b-name"
            type="text"
            value={data.bankName}
            onChange={(e) => onChange('bankName', e.target.value)}
            placeholder="e.g., Commercial Bank of Ceylon"
          />
          {errors.bankName && <p className="err">{errors.bankName}</p>}
        </div>

        <div className={`field ${errors.branchName ? 'has-error' : ''}`}>
          <label htmlFor="b-branch">2. Branch Name *</label>
          <input
            id="b-branch"
            type="text"
            value={data.branchName}
            onChange={(e) => onChange('branchName', e.target.value)}
            placeholder="e.g., Colombo 03"
          />
          {errors.branchName && <p className="err">{errors.branchName}</p>}
        </div>

        <div className={`field ${errors.accountNumber ? 'has-error' : ''}`}>
          <label htmlFor="b-acc">3. Account Number *</label>
          <input
            id="b-acc"
            type="text"
            value={data.accountNumber}
            onChange={(e) => onChange('accountNumber', e.target.value)}
            placeholder="Account number (stored as string)"
          />
          {errors.accountNumber && <p className="err">{errors.accountNumber}</p>}
        </div>

        <div className={`field ${errors.accountHolderName ? 'has-error' : ''}`}>
          <label htmlFor="b-holder">4. Account Holder Name *</label>
          <input
            id="b-holder"
            type="text"
            value={data.accountHolderName}
            onChange={(e) => onChange('accountHolderName', e.target.value)}
            placeholder="Exact bank account holder name"
          />
          {errors.accountHolderName && <p className="err">{errors.accountHolderName}</p>}
        </div>
      </div>
    </div>
  );
}

export function StepIrdDetails({ data, errors, settings, onChange }) {
  const statusOptions = settings?.applicationStatusOptions || APPLICATION_STATUSES;

  return (
    <div>
      <h2>Section 6 – IRD Filing Details</h2>
      <p>Track internal IRD filing reference, status transitions, and approval/rejection details.</p>

      <div className="grid g2">
        <div className={`field ${errors.applicationDate ? 'has-error' : ''}`}>
          <label htmlFor="i-date">1. Application Date *</label>
          <input
            id="i-date"
            type="date"
            value={data.applicationDate}
            onChange={(e) => onChange('applicationDate', e.target.value)}
          />
          {errors.applicationDate && <p className="err">{errors.applicationDate}</p>}
        </div>

        <div className={`field ${errors.irdReferenceNumber ? 'has-error' : ''}`}>
          <label htmlFor="i-ref">2. IRD Reference Number</label>
          <input
            id="i-ref"
            type="text"
            value={data.irdReferenceNumber}
            onChange={(e) => onChange('irdReferenceNumber', e.target.value)}
            placeholder="IRD e-Services reference (if issued)"
          />
          {errors.irdReferenceNumber && <p className="err">{errors.irdReferenceNumber}</p>}
        </div>

        <div className={`field ${errors.applicationStatus ? 'has-error' : ''}`}>
          <label htmlFor="i-status">3. Application Status *</label>
          <select
            id="i-status"
            value={data.applicationStatus}
            onChange={(e) => onChange('applicationStatus', e.target.value)}
          >
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {errors.applicationStatus && <p className="err">{errors.applicationStatus}</p>}
        </div>

        {data.applicationStatus === 'Approved' && (
          <>
            <div className={`field ${errors.approvalDate ? 'has-error' : ''}`}>
              <label htmlFor="i-app-date">4. Approval Date *</label>
              <input
                id="i-app-date"
                type="date"
                value={data.approvalDate}
                onChange={(e) => onChange('approvalDate', e.target.value)}
              />
              {errors.approvalDate && <p className="err">{errors.approvalDate}</p>}
            </div>

            <div className={`field ${errors.vatNumber ? 'has-error' : ''}`}>
              <label htmlFor="i-vat">5. VAT Number *</label>
              <input
                id="i-vat"
                type="text"
                value={data.vatNumber}
                onChange={(e) => onChange('vatNumber', e.target.value)}
                placeholder="e.g., 123456789-7000"
              />
              {errors.vatNumber && <p className="err">{errors.vatNumber}</p>}
            </div>
          </>
        )}
      </div>

      {data.applicationStatus === 'Rejected' && (
        <div className={`field ${errors.rejectionReason ? 'has-error' : ''}`}>
          <label htmlFor="i-reject">6. Rejection Reason *</label>
          <textarea
            id="i-reject"
            rows={2}
            value={data.rejectionReason}
            onChange={(e) => onChange('rejectionReason', e.target.value)}
            placeholder="Reason recorded from IRD rejection notice"
          />
          {errors.rejectionReason && <p className="err">{errors.rejectionReason}</p>}
        </div>
      )}

      <div className="field">
        <label htmlFor="i-remarks">7. Staff Remarks</label>
        <textarea
          id="i-remarks"
          rows={2}
          value={data.staffRemarks}
          onChange={(e) => onChange('staffRemarks', e.target.value)}
          placeholder="Internal notes for Corporate Legal Division staff"
        />
      </div>
    </div>
  );
}

export function StepDocuments({
  isEditMode,
  stagedFiles,
  existingDocs,
  uploadProgress,
  fileErrors,
  onSelectFile,
  onRemoveStaged,
  onRemoveExisting,
  onPreviewDoc,
  onDownloadDoc,
}) {
  const storageInfo = getStorageProviderStatus();

  return (
    <div>
      <h2>Section 7 – Supporting Documents</h2>
      <p>
        Allowed formats: <strong>PDF, JPG, JPEG, PNG</strong> | Maximum size: <strong>5 MB</strong>{' '}
        per file.
      </p>

      <div className="notice">
        <div className="row" style={{ gap: '.55rem', alignItems: 'flex-start' }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Spark Plan Storage Transparency:</strong> {storageInfo.limitationNotice}
          </div>
        </div>
      </div>

      {DOCUMENT_CATEGORIES.map((cat) => {
        const existing = existingDocs.find((d) => d.category === cat.key);
        const staged = stagedFiles[cat.key];
        const err = fileErrors[cat.key];
        const progress = uploadProgress[cat.key];
        const loc = existing ? describeStorageLocation(existing) : null;

        return (
          <div key={cat.key} className={`doc-slot ${existing || staged ? 'has-file' : ''}`}>
            <div className="row between" style={{ marginBottom: '.55rem' }}>
              <div>
                <strong>{cat.label}</strong>
                {cat.requiredByDefault && (
                  <span className="badge gold" style={{ marginLeft: '.5rem' }}>
                    Standard Checklist
                  </span>
                )}
              </div>
              {existing && <span className="badge warn">{loc.label}</span>}
              {!existing && staged && (
                <span className="badge cyan">Staged for Local Adapter Save</span>
              )}
            </div>

            {existing && (
              <div className="row between" style={{ marginBottom: '.65rem', fontSize: '.86rem' }}>
                <div>
                  <div>
                    <strong>{existing.fileName}</strong> ({formatFileSize(existing.fileSizeBytes)} •{' '}
                    {existing.mimeType})
                  </div>
                  <small>Uploaded by: {existing.uploadedByStaffName}</small>
                </div>
                <div className="row" style={{ gap: '.4rem' }}>
                  {loc.canOpen && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onPreviewDoc(existing)}
                      >
                        <ExternalLink size={13} /> Preview
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onDownloadDoc(existing)}
                      >
                        <Download size={13} /> Download
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onRemoveExisting(existing)}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            )}

            {staged && (
              <div className="row between" style={{ marginBottom: '.65rem', fontSize: '.86rem' }}>
                <div>
                  <strong>{staged.name}</strong> ({formatFileSize(staged.size)} • {staged.type || 'Unknown MIME'})
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onRemoveStaged(cat.key)}
                >
                  <Trash2 size={13} /> Clear
                </button>
              </div>
            )}

            {typeof progress === 'number' && progress > 0 && progress < 100 && (
              <div className="progress" style={{ marginBottom: '.55rem' }}>
                <div style={{ width: `${progress}%` }} />
              </div>
            )}

            <div className="row" style={{ gap: '.6rem' }}>
              <label className="btn btn-sm" style={{ marginBottom: 0 }}>
                {existing ? <RefreshCw size={14} /> : <Upload size={14} />}
                <span>
                  {existing
                    ? 'Replace Document'
                    : isEditMode
                      ? 'Select & Store Locally'
                      : 'Select File'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectFile(cat, f, existing || null);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {err && (
              <p className="err" style={{ marginTop: '.4rem' }}>
                {err}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function StepDeclarationReview({
  form,
  stagedFiles,
  existingDocs,
  errors,
  selectedStaff,
  onChangeDeclaration,
}) {
  const stagedCount = Object.keys(stagedFiles).length;
  const totalDocsCount = existingDocs.length + stagedCount;

  return (
    <div>
      <h2>Section 8 – Declaration &amp; Final Review</h2>
      <p>Review all entered details carefully before saving or recording IRD submission.</p>

      <div className="vtr-detail-grid" style={{ marginBottom: '1.2rem' }}>
        <div className="vtr-kv">
          <span className="k">Company Name &amp; BR</span>
          <span className="v">
            {form.companyDetails.companyName} ({form.companyDetails.brNumber})
          </span>
        </div>
        <div className="vtr-kv">
          <span className="k">TIN &amp; Type</span>
          <span className="v">
            {form.companyDetails.tinNumber} • {form.companyDetails.companyType}
          </span>
        </div>
        <div className="vtr-kv">
          <span className="k">Directors / Owners</span>
          <span className="v">{form.directorDetails.length} entry(s)</span>
        </div>
        <div className="vtr-kv">
          <span className="k">Annual Turnover</span>
          <span className="v">{formatLKR(form.turnoverDetails.annualTurnover)}</span>
        </div>
        <div className="vtr-kv">
          <span className="k">VAT Type &amp; Period</span>
          <span className="v">
            {form.vatDetails.vatRegistrationType} ({form.vatDetails.taxPeriod})
          </span>
        </div>
        <div className="vtr-kv">
          <span className="k">Bank Account (Masked)</span>
          <span className="v">
            {form.bankDetails.bankName} — {maskAccountNumber(form.bankDetails.accountNumber)}
          </span>
        </div>
        <div className="vtr-kv">
          <span className="k">IRD Status</span>
          <span className="v">{form.irdDetails.applicationStatus}</span>
        </div>
        <div className="vtr-kv">
          <span className="k">Attached Documents</span>
          <span className="v">{totalDocsCount} file(s)</span>
        </div>
        <div className="vtr-kv">
          <span className="k">Assigned Staff</span>
          <span className="v">
            {selectedStaff
              ? `${selectedStaff.fullName} (${selectedStaff.staffId})`
              : 'Selection Required'}
          </span>
        </div>
      </div>

      <div className="alert-info">
        <strong>Submission Notice:</strong> Clicking <strong>Submit to IRD</strong> records the
        internal application status as <em>Submitted</em> inside this dashboard. It does not
        automatically transmit filings to IRD RAMIS unless an official IRD integration is added.
      </div>

      <div className="grid g2">
        <div className={`field ${errors.authorizedPersonName ? 'has-error' : ''}`}>
          <label htmlFor="d-auth">Authorized Person Name *</label>
          <input
            id="d-auth"
            type="text"
            value={form.declaration.authorizedPersonName}
            onChange={(e) => onChangeDeclaration('authorizedPersonName', e.target.value)}
            placeholder="Authorized director / staff signatory name"
          />
          {errors.authorizedPersonName && <p className="err">{errors.authorizedPersonName}</p>}
        </div>

        <div className={`field ${errors.declarationDate ? 'has-error' : ''}`}>
          <label htmlFor="d-date">Declaration Date *</label>
          <input
            id="d-date"
            type="date"
            value={form.declaration.declarationDate}
            onChange={(e) => onChangeDeclaration('declarationDate', e.target.value)}
          />
          {errors.declarationDate && <p className="err">{errors.declarationDate}</p>}
        </div>
      </div>

      <div className={`field ${errors.confirmed ? 'has-error' : ''}`}>
        <label className="check">
          <input
            type="checkbox"
            checked={Boolean(form.declaration.confirmed)}
            onChange={(e) => onChangeDeclaration('confirmed', e.target.checked)}
          />
          <span>
            I confirm that all information entered in this VTR VAT registration application has been
            reviewed against supporting client records and is accurate to the best of my knowledge.
          </span>
        </label>
        {errors.confirmed && <p className="err">{errors.confirmed}</p>}
      </div>
    </div>
  );
}
