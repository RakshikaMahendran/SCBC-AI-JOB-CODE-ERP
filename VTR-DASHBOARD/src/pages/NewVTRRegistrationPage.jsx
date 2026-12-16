import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Save, Send } from 'lucide-react';
import { useStaff } from '../context/StaffContext.jsx';
import { useData } from '../context/DataContext.jsx';
import {
  createVtrApplication,
  getApplicationById,
  updateVtrApplication,
} from '../services/vtrService.js';
import {
  DocumentStorageService,
  subscribeApplicationDocuments,
} from '../services/documentStorageService.js';
import { DOCUMENT_CATEGORIES } from '../utils/constants.js';
import {
  hasErrors,
  validateBankSection,
  validateCompanySection,
  validateDeclarationSection,
  validateDirectorsSection,
  validateFileUpload,
  validateIrdSection,
  validateTurnoverSection,
  validateVatSection,
} from '../utils/validators.js';
import {
  ConfirmDialog,
  LoadingState,
  PageHeader,
  StaffRequiredBanner,
} from '../components/common/CommonUI.jsx';
import {
  StepBankDetails,
  StepCompanyDetails,
  StepDeclarationReview,
  StepDirectorDetails,
  StepDocuments,
  StepIrdDetails,
  StepTurnoverDetails,
  StepVatDetails,
} from '../components/forms/WizardSteps.jsx';

const STEPS = [
  'Company Details',
  'Director / Owner Details',
  'Turnover Details',
  'VAT Details',
  'Bank Details',
  'IRD Filing Details',
  'Documents',
  'Declaration & Review',
];

function createEmptyDirector() {
  return {
    fullName: '',
    nicNumber: '',
    dateOfBirth: '',
    address: '',
    phoneNumber: '',
    designation: 'Director',
    ownershipPercentage: '',
  };
}

function createInitialForm() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    companyId: '',
    companyDetails: {
      companyName: '',
      brNumber: '',
      tinNumber: '',
      companyType: 'Private Limited',
      dateOfIncorporation: '',
      businessAddress: '',
      phoneNumber: '',
      email: '',
      natureOfBusiness: 'Trading',
    },
    directorDetails: [createEmptyDirector()],
    turnoverDetails: {
      annualTurnover: '',
      monthlyAverageTurnover: '',
      previousYearTurnover: '',
      expectedTurnoverNext12Months: '',
      taxableSupplies: '',
      exemptSupplies: '0',
      registrationReason: 'Mandatory',
    },
    vatDetails: {
      vatRegistrationType: 'Normal',
      effectiveDate: today,
      taxPeriod: 'Monthly',
      importExportStatus: 'No',
      customsReference: '',
    },
    bankDetails: {
      bankName: '',
      branchName: '',
      accountNumber: '',
      accountHolderName: '',
    },
    irdDetails: {
      applicationDate: today,
      irdReferenceNumber: '',
      applicationStatus: 'Draft',
      approvalDate: '',
      vatNumber: '',
      rejectionReason: '',
      staffRemarks: '',
    },
    declaration: {
      confirmed: false,
      authorizedPersonName: '',
      declarationDate: today,
    },
  };
}

export default function NewVTRRegistrationPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const { selectedStaff, hasValidStaff, openSelector } = useStaff();
  const { companies, settings, pushToast } = useData();

  const [step, setStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [form, setForm] = useState(createInitialForm);
  const [existingRecord, setExistingRecord] = useState(null);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Documents state
  const [stagedFiles, setStagedFiles] = useState({});
  const [existingDocs, setExistingDocs] = useState([]);
  const [fileErrors, setFileErrors] = useState({});
  const [uploadProgress, setUploadProgress] = useState({});
  const [docToRemove, setDocToRemove] = useState(null);

  // Load existing application when editing
  useEffect(() => {
    if (!isEditMode) return;
    let active = true;
    setLoadingRecord(true);
    getApplicationById(id)
      .then((rec) => {
        if (!active) return;
        if (!rec) {
          setSubmitError('Application record not found.');
          setLoadingRecord(false);
          return;
        }
        setExistingRecord(rec);
        setForm({
          companyId: rec.companyId || '',
          companyDetails: { ...createInitialForm().companyDetails, ...(rec.companyDetails || {}) },
          directorDetails:
            Array.isArray(rec.directorDetails) && rec.directorDetails.length > 0
              ? rec.directorDetails
              : [createEmptyDirector()],
          turnoverDetails: { ...createInitialForm().turnoverDetails, ...(rec.turnoverDetails || {}) },
          vatDetails: { ...createInitialForm().vatDetails, ...(rec.vatDetails || {}) },
          bankDetails: { ...createInitialForm().bankDetails, ...(rec.bankDetails || {}) },
          irdDetails: { ...createInitialForm().irdDetails, ...(rec.irdDetails || {}) },
          declaration: { ...createInitialForm().declaration, ...(rec.declaration || {}) },
        });
        setCompletedSteps([0, 1, 2, 3, 4, 5, 6]);
        setLoadingRecord(false);
      })
      .catch((err) => {
        if (!active) return;
        setSubmitError(err?.message || 'Unable to load application.');
        setLoadingRecord(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  // Subscribe to attached documents in edit mode
  useEffect(() => {
    if (!isEditMode || !id) return () => {};
    return subscribeApplicationDocuments(id, setExistingDocs);
  }, [isEditMode, id]);

  // Pre-fill company if ?companyId= is passed
  useEffect(() => {
    const cid = searchParams.get('companyId');
    if (!cid || isEditMode || companies.length === 0) return;
    const match = companies.find((c) => c.id === cid);
    if (match) {
      setForm((prev) => ({
        ...prev,
        companyId: match.id,
        companyDetails: {
          companyName: match.companyName || '',
          brNumber: match.brNumber || '',
          tinNumber: match.tinNumber || '',
          companyType: match.companyType || 'Private Limited',
          dateOfIncorporation: match.dateOfIncorporation || '',
          businessAddress: match.businessAddress || '',
          phoneNumber: match.phoneNumber || '',
          email: match.email || '',
          natureOfBusiness: match.natureOfBusiness || 'Trading',
        },
      }));
    }
  }, [searchParams, companies, isEditMode]);

  // Warn before leaving unsaved form
  useEffect(() => {
    const handler = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const handleSelectExistingCompany = (cid) => {
    markDirty();
    if (!cid) {
      setForm((prev) => ({ ...prev, companyId: '' }));
      return;
    }
    const c = companies.find((item) => item.id === cid);
    if (!c) return;
    setForm((prev) => ({
      ...prev,
      companyId: c.id,
      companyDetails: {
        companyName: c.companyName || '',
        brNumber: c.brNumber || '',
        tinNumber: c.tinNumber || '',
        companyType: c.companyType || 'Private Limited',
        dateOfIncorporation: c.dateOfIncorporation || '',
        businessAddress: c.businessAddress || '',
        phoneNumber: c.phoneNumber || '',
        email: c.email || '',
        natureOfBusiness: c.natureOfBusiness || 'Trading',
      },
    }));
    setErrors({});
  };

  const validateStep = (targetStep) => {
    switch (targetStep) {
      case 0:
        return validateCompanySection(form.companyDetails);
      case 1:
        return validateDirectorsSection(form.directorDetails, form.companyDetails.companyType);
      case 2:
        return validateTurnoverSection(form.turnoverDetails);
      case 3:
        return validateVatSection(form.vatDetails, settings?.taxPeriodOptions);
      case 4:
        return validateBankSection(form.bankDetails);
      case 5:
        return validateIrdSection(form.irdDetails);
      case 6:
        return {}; // Document errors are tracked per-slot on file selection
      case 7:
        return validateDeclarationSection(form.declaration);
      default:
        return {};
    }
  };

  const handleNext = () => {
    const stepErrs = validateStep(step);
    setErrors(stepErrs);
    if (hasErrors(stepErrs)) {
      pushToast('Please fix the validation errors in this section before continuing.', 'error');
      return;
    }
    setCompletedSteps((prev) => Array.from(new Set([...prev, step])));
    setErrors({});
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handlePrev = () => {
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  };

  const handleStepJump = (idx) => {
    if (idx <= step || completedSteps.includes(idx - 1) || completedSteps.includes(idx)) {
      if (idx > step) {
        const stepErrs = validateStep(step);
        setErrors(stepErrs);
        if (hasErrors(stepErrs)) return;
      }
      setErrors({});
      setStep(idx);
    }
  };

  const handleSelectFile = async (categoryObj, file, existingDocToReplace) => {
    const err = validateFileUpload(file);
    if (err) {
      setFileErrors((prev) => ({ ...prev, [categoryObj.key]: err }));
      return;
    }
    setFileErrors((prev) => ({ ...prev, [categoryObj.key]: '' }));
    markDirty();

    if (isEditMode && id) {
      if (!hasValidStaff) {
        openSelector();
        setFileErrors((prev) => ({
          ...prev,
          [categoryObj.key]: 'Select staff identity before storing documents.',
        }));
        return;
      }
      try {
        await DocumentStorageService.storeDocument({
          file,
          applicationId: id,
          referenceNumber: existingRecord?.referenceNumber || '',
          companyId: form.companyId || existingRecord?.companyId || '',
          companyName: form.companyDetails.companyName,
          category: categoryObj.key,
          categoryLabel: categoryObj.label,
          staff: selectedStaff,
          existingDocToReplace,
          onProgress: (pct) =>
            setUploadProgress((prev) => ({ ...prev, [categoryObj.key]: pct })),
        });
        pushToast(`${categoryObj.label} stored locally (metadata saved in Firestore).`, 'success');
      } catch (uploadErr) {
        setFileErrors((prev) => ({
          ...prev,
          [categoryObj.key]: uploadErr?.message || 'Failed to store file.',
        }));
      }
    } else {
      setStagedFiles((prev) => ({ ...prev, [categoryObj.key]: file }));
    }
  };

  const handleRemoveExistingDoc = async () => {
    if (!docToRemove) return;
    if (!hasValidStaff) {
      openSelector();
      setDocToRemove(null);
      return;
    }
    try {
      await DocumentStorageService.removeDocument(docToRemove, selectedStaff);
      pushToast(`Removed ${docToRemove.categoryLabel}.`, 'info');
    } catch (err) {
      pushToast(err?.message || 'Failed to remove document.', 'error');
    } finally {
      setDocToRemove(null);
    }
  };

  const persistApplication = async (mode) => {
    setSubmitError('');
    if (!hasValidStaff) {
      openSelector();
      setSubmitError('Staff identity selection is mandatory before saving or submitting.');
      return;
    }

    // For Draft, validate at least Company Details; for Save / Submit to IRD, validate all steps!
    if (mode === 'draft') {
      const cErrs = validateCompanySection(form.companyDetails);
      if (hasErrors(cErrs)) {
        setStep(0);
        setErrors(cErrs);
        setSubmitError('Company Details must be valid even when saving a draft.');
        return;
      }
    } else {
      for (let i = 0; i < STEPS.length; i += 1) {
        if (i === 6) continue;
        const sErrs = validateStep(i);
        if (hasErrors(sErrs)) {
          setStep(i);
          setErrors(sErrs);
          setSubmitError(`Please fix errors in "${STEPS[i]}" before saving.`);
          return;
        }
      }
    }

    const finalStatus =
      mode === 'draft'
        ? 'Draft'
        : mode === 'submit'
          ? 'Submitted'
          : form.irdDetails.applicationStatus || 'Draft';

    const payload = {
      ...form,
      irdDetails: {
        ...form.irdDetails,
        applicationStatus: finalStatus,
      },
    };

    try {
      setSaving(true);
      let appId = id;
      let refNumber = existingRecord?.referenceNumber || '';

      if (isEditMode) {
        await updateVtrApplication(id, payload, selectedStaff, existingRecord);
      } else {
        const created = await createVtrApplication(payload, selectedStaff, settings);
        appId = created.id;
        refNumber = created.referenceNumber;

        // Persist any staged documents via DocumentStorageService
        const stagedEntries = Object.entries(stagedFiles);
        for (const [catKey, file] of stagedEntries) {
          const catMeta = DOCUMENT_CATEGORIES.find((c) => c.key === catKey);
          await DocumentStorageService.storeDocument({
            file,
            applicationId: appId,
            referenceNumber: refNumber,
            companyId: created.companyId || '',
            companyName: payload.companyDetails.companyName,
            category: catKey,
            categoryLabel: catMeta?.label || catKey,
            staff: selectedStaff,
            onProgress: (pct) => setUploadProgress((prev) => ({ ...prev, [catKey]: pct })),
          });
        }
      }

      setIsDirty(false);
      pushToast(
        isEditMode
          ? `Application ${refNumber} updated (${finalStatus}).`
          : `Application ${refNumber} created (${finalStatus}).`,
        'success'
      );
      navigate('/vtr');
    } catch (err) {
      setSubmitError(err?.message || 'Failed to save VTR application.');
    } finally {
      setSaving(false);
    }
  };

  const progressPct = useMemo(() => Math.round(((step + 1) / STEPS.length) * 100), [step]);

  if (loadingRecord) {
    return <LoadingState message="Loading VTR application..." />;
  }

  return (
    <div>
      <PageHeader
        title={
          isEditMode
            ? `Edit VTR Application: ${existingRecord?.referenceNumber || ''}`
            : 'New VTR Registration'
        }
        subtitle="Complete all 8 sections to prepare and track a Sri Lanka VAT registration filing."
        breadcrumbs={[
          { label: 'Dashboard', to: '/' },
          { label: 'VTR Applications', to: '/vtr' },
          { label: isEditMode ? 'Edit Application' : 'New Registration' },
        ]}
      />

      <StaffRequiredBanner />

      <div className="glass" style={{ marginBottom: '1rem' }}>
        <div className="row between" style={{ marginBottom: '.65rem' }}>
          <strong>
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </strong>
          <small>{progressPct}%</small>
        </div>
        <div className="progress" style={{ marginBottom: '1rem' }}>
          <div style={{ width: `${progressPct}%` }} />
        </div>

        <div className="steps" role="tablist" aria-label="Wizard steps">
          {STEPS.map((label, idx) => {
            const cls =
              idx === step
                ? 'step-btn active'
                : completedSteps.includes(idx)
                  ? 'step-btn done'
                  : 'step-btn';
            return (
              <button
                key={label}
                type="button"
                className={cls}
                onClick={() => handleStepJump(idx)}
              >
                {idx + 1}. {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="glass">
        {submitError && <div className="alert-danger">{submitError}</div>}

        {step === 0 && (
          <StepCompanyDetails
            data={form.companyDetails}
            errors={errors}
            companies={companies}
            selectedCompanyId={form.companyId}
            onSelectExistingCompany={handleSelectExistingCompany}
            onChange={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                companyDetails: { ...prev.companyDetails, [field]: val },
              }));
            }}
          />
        )}

        {step === 1 && (
          <StepDirectorDetails
            directors={form.directorDetails}
            errors={errors}
            onAddDirector={() => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                directorDetails: [...prev.directorDetails, createEmptyDirector()],
              }));
            }}
            onRemoveDirector={(idx) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                directorDetails: prev.directorDetails.filter((_, i) => i !== idx),
              }));
            }}
            onChangeDirector={(idx, field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                directorDetails: prev.directorDetails.map((d, i) =>
                  i === idx ? { ...d, [field]: val } : d
                ),
              }));
            }}
          />
        )}

        {step === 2 && (
          <StepTurnoverDetails
            data={form.turnoverDetails}
            errors={errors}
            settings={settings}
            onChange={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                turnoverDetails: { ...prev.turnoverDetails, [field]: val },
              }));
            }}
            onCalculateMonthly={() => {
              const annual = Number(form.turnoverDetails.annualTurnover || 0);
              if (Number.isFinite(annual) && annual >= 0) {
                markDirty();
                setForm((prev) => ({
                  ...prev,
                  turnoverDetails: {
                    ...prev.turnoverDetails,
                    monthlyAverageTurnover: (annual / 12).toFixed(2),
                  },
                }));
              }
            }}
          />
        )}

        {step === 3 && (
          <StepVatDetails
            data={form.vatDetails}
            errors={errors}
            settings={settings}
            onChange={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                vatDetails: { ...prev.vatDetails, [field]: val },
              }));
            }}
          />
        )}

        {step === 4 && (
          <StepBankDetails
            data={form.bankDetails}
            errors={errors}
            onChange={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                bankDetails: { ...prev.bankDetails, [field]: val },
              }));
            }}
          />
        )}

        {step === 5 && (
          <StepIrdDetails
            data={form.irdDetails}
            errors={errors}
            settings={settings}
            onChange={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                irdDetails: { ...prev.irdDetails, [field]: val },
              }));
            }}
          />
        )}

        {step === 6 && (
          <StepDocuments
            isEditMode={isEditMode}
            stagedFiles={stagedFiles}
            existingDocs={existingDocs}
            uploadProgress={uploadProgress}
            fileErrors={fileErrors}
            onSelectFile={handleSelectFile}
            onRemoveStaged={(catKey) => {
              markDirty();
              setStagedFiles((prev) => {
                const next = { ...prev };
                delete next[catKey];
                return next;
              });
            }}
            onRemoveExisting={(docItem) => setDocToRemove(docItem)}
            onPreviewDoc={async (docItem) => {
              try {
                const url = await DocumentStorageService.getBlobUrlForPreview(docItem);
                window.open(url, '_blank', 'noopener,noreferrer');
              } catch (err) {
                pushToast(err?.message || 'Unable to preview local document.', 'error');
              }
            }}
            onDownloadDoc={async (docItem) => {
              try {
                await DocumentStorageService.downloadDocument(docItem);
              } catch (err) {
                pushToast(err?.message || 'Unable to download document.', 'error');
              }
            }}
          />
        )}

        {step === 7 && (
          <StepDeclarationReview
            form={form}
            stagedFiles={stagedFiles}
            existingDocs={existingDocs}
            errors={errors}
            selectedStaff={selectedStaff}
            onChangeDeclaration={(field, val) => {
              markDirty();
              setForm((prev) => ({
                ...prev,
                declaration: { ...prev.declaration, [field]: val },
              }));
            }}
          />
        )}

        <div className="row between" style={{ marginTop: '1.6rem', paddingTop: '1rem', borderTop: '1px solid var(--line)' }}>
          <div className="row">
            <button type="button" className="btn" disabled={step === 0} onClick={handlePrev}>
              <ArrowLeft size={16} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              className="btn"
              disabled={saving || !hasValidStaff}
              onClick={() => persistApplication('draft')}
            >
              <Save size={16} />
              <span>Save as Draft</span>
            </button>
          </div>

          <div className="row">
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn-gold" onClick={handleNext}>
                <span>Next</span>
                <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-green"
                  disabled={saving || !hasValidStaff}
                  onClick={() => persistApplication('save')}
                >
                  <CheckCircle2 size={16} />
                  <span>{saving ? 'Saving...' : 'Save Registration'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  disabled={saving || !hasValidStaff}
                  onClick={() => persistApplication('submit')}
                >
                  <Send size={16} />
                  <span>{saving ? 'Submitting...' : 'Submit to IRD'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(docToRemove)}
        title="Remove Supporting Document?"
        message={`Remove "${docToRemove?.fileName}" from ${docToRemove?.categoryLabel}? This marks the document metadata as removed and records the change in registration history.`}
        confirmLabel="Remove Document"
        danger
        onConfirm={handleRemoveExistingDoc}
        onCancel={() => setDocToRemove(null)}
      />
    </div>
  );
}
