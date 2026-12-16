import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import { useStaff } from '../context/StaffContext.jsx';
import { saveSettings } from '../services/settingsService.js';
import { DOCUMENT_CATEGORIES } from '../utils/constants.js';
import { PageHeader, StaffRequiredBanner } from '../components/common/CommonUI.jsx';

export default function SettingsPage() {
  const { settings, pushToast } = useData();
  const { selectedStaff, hasValidStaff, openSelector } = useStaff();

  const [draft, setDraft] = useState(() => structuredClone(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(structuredClone(settings));
  }, [settings]);

  const parseListInput = (text) =>
    text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleRuleChange = (idx, field, value) => {
    setDraft((prev) => ({
      ...prev,
      turnoverRules: prev.turnoverRules.map((r, i) =>
        i === idx
          ? {
              ...r,
              [field]: value,
              lastUpdatedBy: selectedStaff?.fullName || r.lastUpdatedBy,
              lastUpdatedDate: new Date().toISOString().slice(0, 10),
            }
          : r
      ),
    }));
  };

  const handleAddRule = () => {
    setDraft((prev) => ({
      ...prev,
      turnoverRules: [
        ...prev.turnoverRules,
        {
          id: `rule_${Date.now()}`,
          ruleName: '',
          ruleValue: '',
          unit: 'LKR',
          effectiveDate: new Date().toISOString().slice(0, 10),
          description: '',
          lastUpdatedBy: selectedStaff?.fullName || 'Staff',
          lastUpdatedDate: new Date().toISOString().slice(0, 10),
        },
      ],
    }));
  };

  const handleRemoveRule = (idx) => {
    setDraft((prev) => ({
      ...prev,
      turnoverRules: prev.turnoverRules.filter((_, i) => i !== idx),
    }));
  };

  const toggleRequiredDocCategory = (catKey) => {
    setDraft((prev) => {
      const current = prev.documentRequirements?.requiredCategories || [];
      const next = current.includes(catKey)
        ? current.filter((k) => k !== catKey)
        : [...current, catKey];
      return {
        ...prev,
        documentRequirements: {
          ...prev.documentRequirements,
          requiredCategories: next,
        },
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!hasValidStaff) {
      openSelector();
      setError('Staff identity selection is required before updating Settings & VTR Rules.');
      return;
    }

    if (!draft.companyInfo.firmName?.trim()) {
      setError('Company / Firm Name is required.');
      return;
    }
    if (!draft.referenceFormat.prefix?.trim()) {
      setError('Reference Number Prefix is required.');
      return;
    }
    if (draft.taxPeriodOptions.length === 0 || draft.vatRegistrationTypes.length === 0) {
      setError('VAT Registration Types and Tax Period Options cannot be empty.');
      return;
    }
    for (const r of draft.turnoverRules) {
      if (!r.ruleName?.trim() || !r.ruleValue?.trim()) {
        setError('Every turnover rule must have both a Rule Name and Rule Value.');
        return;
      }
    }

    try {
      setSaving(true);
      await saveSettings(draft, selectedStaff);
      pushToast('Settings & VTR Rules saved to Firestore.', 'success');
    } catch (err) {
      setError(err?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Settings & VTR Rules"
        subtitle="Configure VTR dashboard options, reference format, document rules, and verifiable Sri Lanka IRD threshold references."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Settings & VTR Rules' }]}
      />

      <StaffRequiredBanner />

      <div className="notice">
        <strong>Statutory Disclaimer:</strong> Configurable turnover thresholds and rules below are
        operational reference values for staff guidance. Always verify statutory VAT thresholds,
        tax rates, and registration deadlines against official Sri Lanka Inland Revenue Department
        (IRD) publications before presenting them as legal facts.
      </div>

      {error && <div className="alert-danger">{error}</div>}

      <form onSubmit={handleSave} style={{ display: 'grid', gap: '1.2rem' }}>
        <div className="glass">
          <h2>1. Company Information</h2>
          <div className="grid g2">
            <div className="field">
              <label>Firm / Organization Name *</label>
              <input
                type="text"
                value={draft.companyInfo.firmName}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    companyInfo: { ...draft.companyInfo, firmName: e.target.value },
                  })
                }
              />
            </div>
            <div className="field">
              <label>Division Subtitle</label>
              <input
                type="text"
                value={draft.companyInfo.division}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    companyInfo: { ...draft.companyInfo, division: e.target.value },
                  })
                }
              />
            </div>
            <div className="field">
              <label>Office Address</label>
              <input
                type="text"
                value={draft.companyInfo.officeAddress}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    companyInfo: { ...draft.companyInfo, officeAddress: e.target.value },
                  })
                }
              />
            </div>
            <div className="field">
              <label>Contact Email</label>
              <input
                type="email"
                value={draft.companyInfo.contactEmail}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    companyInfo: { ...draft.companyInfo, contactEmail: e.target.value },
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="glass">
          <h2>2. Staff Settings &amp; 8. Reference Number Format</h2>
          <div className="grid g3">
            <div className="field">
              <label>Reference Prefix *</label>
              <input
                type="text"
                value={draft.referenceFormat.prefix}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    referenceFormat: {
                      ...draft.referenceFormat,
                      prefix: e.target.value.toUpperCase(),
                    },
                  })
                }
              />
            </div>
            <div className="field">
              <label>Sequence Padding</label>
              <input
                type="number"
                min={3}
                max={8}
                value={draft.referenceFormat.padding}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    referenceFormat: {
                      ...draft.referenceFormat,
                      padding: Number(e.target.value || 4),
                    },
                  })
                }
              />
            </div>
            <div className="field">
              <label>Include Year (e.g., VTR-2026-0001)</label>
              <select
                value={draft.referenceFormat.includeYear ? 'yes' : 'no'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    referenceFormat: {
                      ...draft.referenceFormat,
                      includeYear: e.target.value === 'yes',
                    },
                  })
                }
              >
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(draft.staffSettings.requireActiveStaffForActions)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  staffSettings: {
                    ...draft.staffSettings,
                    requireActiveStaffForActions: e.target.checked,
                  },
                })
              }
            />
            <span>Require active selected staff member for all write operations</span>
          </label>
        </div>

        <div className="glass">
          <h2>3–5 &amp; 9. Dropdown Options (Comma-Separated)</h2>
          <div className="grid g2">
            <div className="field">
              <label>VAT Registration Types</label>
              <input
                type="text"
                value={(draft.vatRegistrationTypes || []).join(', ')}
                onChange={(e) =>
                  setDraft({ ...draft, vatRegistrationTypes: parseListInput(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Tax Period Options</label>
              <input
                type="text"
                value={(draft.taxPeriodOptions || []).join(', ')}
                onChange={(e) =>
                  setDraft({ ...draft, taxPeriodOptions: parseListInput(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Registration Reason Options</label>
              <input
                type="text"
                value={(draft.registrationReasonOptions || []).join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    registrationReasonOptions: parseListInput(e.target.value),
                  })
                }
              />
            </div>
            <div className="field">
              <label>Application Status Options</label>
              <input
                type="text"
                value={(draft.applicationStatusOptions || []).join(', ')}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    applicationStatusOptions: parseListInput(e.target.value),
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="glass">
          <div className="row between" style={{ marginBottom: '1rem' }}>
            <div>
              <h2 style={{ marginBottom: '.15rem' }}>6. Configurable Turnover &amp; VTR Rules</h2>
              <small>Editable rule structure with effective date and update tracking</small>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleAddRule}>
              <Plus size={14} /> Add Rule
            </button>
          </div>

          {draft.turnoverRules.map((rule, idx) => (
            <div key={rule.id || idx} className="doc-slot">
              <div className="grid g3">
                <div className="field">
                  <label>Rule Name *</label>
                  <input
                    type="text"
                    value={rule.ruleName}
                    onChange={(e) => handleRuleChange(idx, 'ruleName', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Rule Value *</label>
                  <input
                    type="text"
                    value={rule.ruleValue}
                    onChange={(e) => handleRuleChange(idx, 'ruleValue', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Effective Date</label>
                  <input
                    type="date"
                    value={rule.effectiveDate}
                    onChange={(e) => handleRuleChange(idx, 'effectiveDate', e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label>Description</label>
                <input
                  type="text"
                  value={rule.description}
                  onChange={(e) => handleRuleChange(idx, 'description', e.target.value)}
                />
              </div>
              <div className="row between">
                <small>
                  Last updated by: {rule.lastUpdatedBy || '—'} on {rule.lastUpdatedDate || '—'}
                </small>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRemoveRule(idx)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="glass">
          <h2>7. Document Requirements</h2>
          <p>Select standard checklist document categories for internal missing-document reminders.</p>
          <div className="grid g3">
            {DOCUMENT_CATEGORIES.map((cat) => (
              <label key={cat.key} className="check">
                <input
                  type="checkbox"
                  checked={(draft.documentRequirements?.requiredCategories || []).includes(
                    cat.key
                  )}
                  onChange={() => toggleRequiredDocCategory(cat.key)}
                />
                <span>{cat.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="row between">
          <small>
            Saving as:{' '}
            {hasValidStaff
              ? `${selectedStaff.fullName} (${selectedStaff.staffId})`
              : 'Staff selection required'}
          </small>
          <button type="submit" className="btn btn-gold" disabled={saving || !hasValidStaff}>
            <Save size={16} />
            <span>{saving ? 'Saving Settings...' : 'Save Settings & Rules'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
