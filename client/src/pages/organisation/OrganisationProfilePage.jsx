import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Lock,
  Mail,
} from 'lucide-react';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import {
  getMyOrganisationProfile,
  saveMyOrganisationProfile,
} from '../../services/organisationService';
import { ORGANISATION_TYPES } from '../../utils/auth';
import {
  ORG_STATUS_BADGE_MAP,
  VERIFICATION_RELEVANT_ORG_FIELDS,
} from '../../utils/organisations';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const MAX_DESCRIPTION_LENGTH = 1000;

export default function OrganisationProfilePage() {
  const { user } = useAuth();

  const [existingProfile, setExistingProfile] = useState(null);
  const [formData, setFormData] = useState({
    organisationName: '',
    organisationType: 'HOSPITAL',
    description: '',
    city: user?.city || '',
    locality: user?.locality || '',
    address: '',
    contactEmail: '',
    contactPhone: '',
    publishContact: false,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmReverifyOpen, setConfirmReverifyOpen] = useState(false);

  const [isTogglingConsent, setIsTogglingConsent] = useState(false);
  const [consentError, setConsentError] = useState('');
  const [consentSuccess, setConsentSuccess] = useState('');

  const syncFormFromProfile = (org) => {
    setFormData({
      organisationName: org.organisationName || '',
      organisationType: org.organisationType || 'HOSPITAL',
      description: org.description || '',
      city: org.city || '',
      locality: org.locality || '',
      address: org.address || '',
      contactEmail: org.contactEmail || '',
      contactPhone: org.contactPhone || '',
      publishContact: Boolean(org.publishContact),
    });
  };

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyOrganisationProfile({ signal: controller.signal })
      .then((data) => {
        if (!active) {
          return;
        }
        setExistingProfile(data.organisation);
        if (data.organisation) {
          syncFormFromProfile(data.organisation);
        }
        setLoadError('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setLoadError(
          getApiErrorMessage(error, 'Unable to load your organisation profile.')
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryCount]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError('');
    setRetryCount((prev) => prev + 1);
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setConfirmReverifyOpen(false);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const willResetApprovedStatus = (() => {
    if (!existingProfile || existingProfile.verificationStatus !== 'APPROVED') {
      return false;
    }
    return VERIFICATION_RELEVANT_ORG_FIELDS.some((field) => {
      const prevVal = (existingProfile[field] || '').trim();
      const nextVal =
        field === 'organisationType'
          ? (formData[field] || '').trim().toUpperCase()
          : (formData[field] || '').trim();
      return prevVal !== nextVal;
    });
  })();

  const validateForm = () => {
    const errors = {};

    if (!formData.organisationName.trim()) {
      errors.organisationName = 'Organisation name is required.';
    }

    if (!ORGANISATION_TYPES.some((t) => t.value === formData.organisationType)) {
      errors.organisationType = 'Organisation type must be NGO, HOSPITAL, or BLOOD_BANK.';
    }

    if (!formData.city.trim()) {
      errors.city = 'City is required.';
    }

    if (!formData.locality.trim()) {
      errors.locality = 'Locality is required.';
    }

    if (formData.description.trim().length > MAX_DESCRIPTION_LENGTH) {
      errors.description = `Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`;
    }

    if (
      formData.contactEmail.trim() &&
      !EMAIL_REGEX.test(formData.contactEmail.trim())
    ) {
      errors.contactEmail = 'Please provide a valid official contact email address.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const executeSaveProfile = async () => {
    if (isSubmitting) {
      return;
    }

    const payload = {
      organisationName: formData.organisationName.trim(),
      organisationType: formData.organisationType,
      description: formData.description.trim(),
      city: formData.city.trim(),
      locality: formData.locality.trim(),
      address: formData.address.trim(),
      contactEmail: formData.contactEmail.trim().toLowerCase(),
      contactPhone: formData.contactPhone.trim(),
      publishContact: Boolean(formData.publishContact),
    };

    setIsSubmitting(true);
    setSubmitError('');
    setSubmitSuccess('');
    setConsentError('');
    setConsentSuccess('');

    try {
      const result = await saveMyOrganisationProfile(payload);
      if (result.organisation) {
        setExistingProfile(result.organisation);
        syncFormFromProfile(result.organisation);
      }
      setConfirmReverifyOpen(false);
      setSubmitSuccess(result.message || 'Organisation profile saved successfully.');
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Unable to save organisation profile.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError('');
    setSubmitSuccess('');

    if (!validateForm()) {
      return;
    }

    if (willResetApprovedStatus && !confirmReverifyOpen) {
      setConfirmReverifyOpen(true);
      return;
    }

    await executeSaveProfile();
  };

  const handleToggleConsent = async () => {
    if (!existingProfile || isTogglingConsent || isSubmitting) {
      return;
    }

    const previousConsent = Boolean(existingProfile.publishContact);
    const nextConsent = !previousConsent;

    setConsentError('');
    setConsentSuccess('');
    setIsTogglingConsent(true);
    setExistingProfile((prev) =>
      prev ? { ...prev, publishContact: nextConsent } : prev
    );
    setFormData((prev) => ({ ...prev, publishContact: nextConsent }));

    try {
      const result = await saveMyOrganisationProfile({
        publishContact: nextConsent,
      });
      if (result.organisation) {
        setExistingProfile(result.organisation);
        syncFormFromProfile(result.organisation);
      }
      setConsentSuccess(
        nextConsent
          ? 'Contact publication consent enabled. Official contact details will appear in the public directory when approved.'
          : 'Contact publication consent revoked. Official contact email and phone are now hidden from the public directory.'
      );
    } catch (error) {
      // Preserve previous saved preference on failure
      setExistingProfile((prev) =>
        prev ? { ...prev, publishContact: previousConsent } : prev
      );
      setFormData((prev) => ({ ...prev, publishContact: previousConsent }));
      setConsentError(
        getApiErrorMessage(
          error,
          'Could not update contact publication preference. Previous setting preserved.'
        )
      );
    } finally {
      setIsTogglingConsent(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/organisation/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A6192E] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Organisation Overview
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#202B35]">
              {existingProfile ? 'My Organisation Profile' : 'Create Organisation Profile'}
            </h1>
            {existingProfile && (
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  ORG_STATUS_BADGE_MAP[existingProfile.verificationStatus] || ''
                }`}
              >
                {existingProfile.verificationStatus}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Manage your official organisation listing details and contact publication consent.
          </p>
        </div>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading organisation profile..." />
        </Card>
      ) : loadError ? (
        <ErrorMessage
          title="Could not load organisation profile"
          message={loadError}
          onRetry={handleRetry}
        />
      ) : (
        <>
          {/* Quick Contact Publication Consent Control for existing profiles */}
          {existingProfile && (
            <Card highlight className="space-y-3">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#202B35]">
                    Contact Publication Preference
                  </h2>
                  <p className="text-xs leading-relaxed text-gray-700">
                    When enabled, your official contact email and phone may appear in the public directory once your organisation is approved. Updating this preference alone does not reset verification.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(existingProfile.publishContact)}
                  onClick={handleToggleConsent}
                  disabled={isTogglingConsent || isSubmitting}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] disabled:cursor-not-allowed disabled:opacity-60 ${
                    existingProfile.publishContact
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {existingProfile.publishContact ? (
                    <Mail className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-gray-500" aria-hidden="true" />
                  )}
                  {isTogglingConsent
                    ? 'Saving...'
                    : existingProfile.publishContact
                      ? 'Contact Published (Revoke)'
                      : 'Contact Private (Enable)'}
                </button>
              </div>

              <ErrorMessage
                title="Consent update failed"
                message={consentError}
              />

              {consentSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{consentSuccess}</span>
                </div>
              )}
            </Card>
          )}

          {/* Main Profile Form */}
          <Card className="space-y-5">
            <ErrorMessage
              title="Could not save organisation profile"
              message={submitError}
            />

            {submitSuccess && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>{submitSuccess}</span>
              </div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Organisation Name"
                  name="organisationName"
                  type="text"
                  placeholder="e.g. Sahyadri Blood Bank"
                  value={formData.organisationName}
                  onChange={(e) =>
                    updateField('organisationName', e.target.value)
                  }
                  error={fieldErrors.organisationName}
                  disabled={isSubmitting}
                  required
                />

                <div className="w-full space-y-1.5">
                  <label
                    htmlFor="org-profile-type"
                    className="block text-sm font-medium text-[#202B35]"
                  >
                    Organisation Type <span className="text-[#D32F3A]">*</span>
                  </label>
                  <select
                    id="org-profile-type"
                    name="organisationType"
                    value={formData.organisationType}
                    onChange={(e) =>
                      updateField('organisationType', e.target.value)
                    }
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#202B35] focus:border-[#A6192E] focus:outline-none focus:ring-2 focus:ring-[#A6192E]/30"
                  >
                    {ORGANISATION_TYPES.map((typeOption) => (
                      <option key={typeOption.value} value={typeOption.value}>
                        {typeOption.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.organisationType && (
                    <p role="alert" className="text-xs font-medium text-[#D32F3A]">
                      {fieldErrors.organisationType}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="City"
                  name="city"
                  type="text"
                  placeholder="e.g. Pune"
                  value={formData.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={fieldErrors.city}
                  disabled={isSubmitting}
                  required
                />

                <Input
                  label="Locality"
                  name="locality"
                  type="text"
                  placeholder="e.g. Deccan Gymkhana"
                  value={formData.locality}
                  onChange={(e) => updateField('locality', e.target.value)}
                  error={fieldErrors.locality}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <Input
                label="Street Address (Optional)"
                name="address"
                type="text"
                placeholder="Building, street, landmark"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                disabled={isSubmitting}
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="org-profile-description"
                    className="block text-sm font-medium text-[#202B35]"
                  >
                    Description (Optional)
                  </label>
                  <span className="text-xs text-gray-500">
                    {formData.description.length}/{MAX_DESCRIPTION_LENGTH}
                  </span>
                </div>
                <textarea
                  id="org-profile-description"
                  name="description"
                  rows={3}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  placeholder="Overview of your hospital, blood bank, or NGO coordination desk"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.description)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#202B35] placeholder:text-gray-400 focus:border-[#A6192E] focus:outline-none focus:ring-2 focus:ring-[#A6192E]/30"
                />
                {fieldErrors.description && (
                  <p role="alert" className="text-xs font-medium text-[#D32F3A]">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Official Contact Email (Optional)"
                  name="contactEmail"
                  type="email"
                  placeholder="desk@organisation.org"
                  value={formData.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                  error={fieldErrors.contactEmail}
                  disabled={isSubmitting}
                />

                <Input
                  label="Official Contact Phone (Optional)"
                  name="contactPhone"
                  type="tel"
                  placeholder="Official helpline number"
                  value={formData.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-gray-200 bg-[#FFF5F3]/50 p-4 text-sm text-[#202B35]">
                <input
                  type="checkbox"
                  name="publishContact"
                  checked={formData.publishContact}
                  onChange={(e) =>
                    updateField('publishContact', e.target.checked)
                  }
                  disabled={isSubmitting}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#A6192E] focus:ring-[#A6192E]"
                />
                <span className="text-xs leading-relaxed text-gray-700">
                  <strong className="font-semibold text-[#202B35]">
                    When enabled, your official contact email and phone may appear in the public directory once your organisation is approved.
                  </strong>
                  <br />
                  Unchecked by default. Private login account details are never exposed in the public directory.
                </span>
              </label>

              {/* Inline warning when editing verification-relevant fields on an APPROVED profile */}
              {willResetApprovedStatus && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Identity or Location Change Requires Admin Re-Verification
                    </p>
                    <p className="mt-0.5">
                      You modified one or more verification-relevant fields (organisation name, type, city, locality, or address). Saving these changes will reset your status from APPROVED to PENDING and temporarily hide your listing from the public directory until re-approved.
                    </p>
                  </div>
                </div>
              )}

              {confirmReverifyOpen && (
                <div
                  role="alertdialog"
                  aria-labelledby="reverify-confirm-heading"
                  className="space-y-3 rounded-xl border border-[#A6192E]/30 bg-[#FFF5F3] p-4"
                >
                  <h2
                    id="reverify-confirm-heading"
                    className="text-sm font-semibold text-[#A6192E]"
                  >
                    Confirm Changes That Reset Verification to PENDING
                  </h2>
                  <p className="text-xs leading-relaxed text-[#202B35]">
                    Saving these identity or location updates will return your approved organisation to PENDING review. Do you want to proceed?
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={executeSaveProfile}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Saving...' : 'Confirm & Submit for Review'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmReverifyOpen(false)}
                      disabled={isSubmitting}
                    >
                      Review Changes
                    </Button>
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" disabled={isSubmitting}>
                {isSubmitting ? (
                  <LoadingSpinner
                    size="sm"
                    label="Saving profile..."
                    className="text-white [&>svg]:text-white"
                  />
                ) : (
                  <>
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                    {existingProfile
                      ? 'Save Profile Changes'
                      : 'Create Organisation Profile'}
                  </>
                )}
              </Button>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
