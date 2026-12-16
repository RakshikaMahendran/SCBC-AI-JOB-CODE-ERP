import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save } from 'lucide-react';
import { BUSINESS_NATURES, COMPANY_TYPES } from '../utils/constants.js';
import { createCompany } from '../services/companyService.js';
import { hasErrors, validateCompanySection } from '../utils/validators.js';
import { useStaff } from '../context/StaffContext.jsx';
import { useData } from '../context/DataContext.jsx';
import { PageHeader, StaffRequiredBanner } from '../components/common/CommonUI.jsx';

const initialCompany = {
  companyName: '',
  brNumber: '',
  tinNumber: '',
  companyType: 'Private Limited',
  dateOfIncorporation: '',
  businessAddress: '',
  phoneNumber: '',
  email: '',
  natureOfBusiness: 'Trading',
};

export default function RegisterCompanyPage() {
  const navigate = useNavigate();
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();
  const { pushToast } = useData();

  const [form, setForm] = useState(initialCompany);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!hasValidStaff) {
      openSelector();
      setSubmitError('Please select a working staff identity before registering a company.');
      return;
    }

    const errs = validateCompanySection(form);
    setErrors(errs);
    if (hasErrors(errs)) return;

    try {
      setSaving(true);
      const created = await createCompany(form, selectedStaff);
      pushToast(`Company "${created.companyName}" registered successfully.`, 'success');
      navigate('/companies');
    } catch (err) {
      setSubmitError(err?.message || 'Unable to register company.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Register Company"
        subtitle="Create a verified client company record with duplicate BR Number and TIN checks."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'Companies', to: '/companies' },
          { label: 'Register Company' },
        ]}
      />

      <StaffRequiredBanner />

      <div className="glass">
        {submitError && <div className="alert-danger">{submitError}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid g2">
            <div className={`field ${errors.companyName ? 'has-error' : ''}`}>
              <label htmlFor="c-name">Company Name *</label>
              <input
                id="c-name"
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="e.g., Lanka Precision Holdings (Pvt) Ltd"
              />
              {errors.companyName && <p className="err">{errors.companyName}</p>}
            </div>

            <div className={`field ${errors.brNumber ? 'has-error' : ''}`}>
              <label htmlFor="c-br">Business Registration Number *</label>
              <input
                id="c-br"
                type="text"
                value={form.brNumber}
                onChange={(e) => setForm({ ...form, brNumber: e.target.value })}
                placeholder="e.g., PV 00123456"
              />
              {errors.brNumber && <p className="err">{errors.brNumber}</p>}
            </div>

            <div className={`field ${errors.tinNumber ? 'has-error' : ''}`}>
              <label htmlFor="c-tin">TIN Number (9-digit IRD RAMIS) *</label>
              <input
                id="c-tin"
                type="text"
                value={form.tinNumber}
                onChange={(e) => setForm({ ...form, tinNumber: e.target.value })}
                placeholder="e.g., 123456789"
              />
              {errors.tinNumber && <p className="err">{errors.tinNumber}</p>}
            </div>

            <div className={`field ${errors.companyType ? 'has-error' : ''}`}>
              <label htmlFor="c-type">Company Type *</label>
              <select
                id="c-type"
                value={form.companyType}
                onChange={(e) => setForm({ ...form, companyType: e.target.value })}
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
              <label htmlFor="c-inc">Date of Incorporation *</label>
              <input
                id="c-inc"
                type="date"
                value={form.dateOfIncorporation}
                onChange={(e) => setForm({ ...form, dateOfIncorporation: e.target.value })}
              />
              {errors.dateOfIncorporation && <p className="err">{errors.dateOfIncorporation}</p>}
            </div>

            <div className={`field ${errors.natureOfBusiness ? 'has-error' : ''}`}>
              <label htmlFor="c-nature">Nature of Business *</label>
              <select
                id="c-nature"
                value={form.natureOfBusiness}
                onChange={(e) => setForm({ ...form, natureOfBusiness: e.target.value })}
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
              <label htmlFor="c-phone">Phone Number *</label>
              <input
                id="c-phone"
                type="tel"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                placeholder="e.g., 0112345678 or 0771234567"
              />
              {errors.phoneNumber && <p className="err">{errors.phoneNumber}</p>}
            </div>

            <div className={`field ${errors.email ? 'has-error' : ''}`}>
              <label htmlFor="c-email">Email Address *</label>
              <input
                id="c-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="accounts@company.lk"
              />
              {errors.email && <p className="err">{errors.email}</p>}
            </div>
          </div>

          <div className={`field ${errors.businessAddress ? 'has-error' : ''}`}>
            <label htmlFor="c-addr">Business Address *</label>
            <textarea
              id="c-addr"
              rows={3}
              value={form.businessAddress}
              onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
              placeholder="Registered business address in Sri Lanka"
            />
            {errors.businessAddress && <p className="err">{errors.businessAddress}</p>}
          </div>

          <div className="row between" style={{ marginTop: '1.2rem' }}>
            <small>
              Recorded by:{' '}
              {hasValidStaff
                ? `${selectedStaff.fullName} (${selectedStaff.staffId})`
                : 'Staff selection required'}
            </small>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => navigate('/companies')}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-gold" disabled={saving || !hasValidStaff}>
                <Save size={16} />
                <span>{saving ? 'Registering...' : 'Register Company'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
