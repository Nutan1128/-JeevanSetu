import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ShieldAlert,
  UserCheck,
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
  getMyDonorProfile,
  saveMyDonorProfile,
  updateMyDonorAvailability,
} from '../../services/donorService';
import { BLOOD_GROUPS } from '../../utils/auth';

const MAX_NOTES_LENGTH = 500;

const toDateInputValue = (isoValue) => {
  if (!isoValue) {
    return '';
  }
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toISOString().slice(0, 10);
};

export default function DonorProfilePage() {
  const { user } = useAuth();

  const [existingProfile, setExistingProfile] = useState(null);
  const [formData, setFormData] = useState({
    bloodGroup: '',
    isAvailable: true,
    lastDonationDate: '',
    preferredCity: user?.city || '',
    preferredLocality: user?.locality || '',
    notes: '',
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [availabilitySuccess, setAvailabilitySuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyDonorProfile({ signal: controller.signal })
      .then((profileData) => {
        if (!active) {
          return;
        }
        setExistingProfile(profileData);
        if (profileData) {
          setFormData({
            bloodGroup: profileData.bloodGroup || '',
            isAvailable: Boolean(profileData.isAvailable),
            lastDonationDate: toDateInputValue(profileData.lastDonationDate),
            preferredCity: profileData.preferredCity || '',
            preferredLocality: profileData.preferredLocality || '',
            notes: profileData.notes || '',
          });
        }
        setLoadError('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setLoadError(
          getApiErrorMessage(error, 'Unable to load your donor profile.')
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
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!BLOOD_GROUPS.includes(formData.bloodGroup)) {
      errors.bloodGroup = 'Please select a valid blood group.';
    }

    if (formData.lastDonationDate) {
      const parsed = new Date(formData.lastDonationDate);
      if (Number.isNaN(parsed.getTime())) {
        errors.lastDonationDate = 'Please provide a valid last donation date.';
      }
    }

    if (formData.notes.trim().length > MAX_NOTES_LENGTH) {
      errors.notes = `Notes cannot exceed ${MAX_NOTES_LENGTH} characters.`;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError('');
    setSubmitSuccess('');
    setAvailabilityError('');
    setAvailabilitySuccess('');

    if (!validateForm()) {
      return;
    }

    const payload = {
      bloodGroup: formData.bloodGroup,
      isAvailable: Boolean(formData.isAvailable),
      lastDonationDate: formData.lastDonationDate || '',
      preferredCity: formData.preferredCity.trim(),
      preferredLocality: formData.preferredLocality.trim(),
      notes: formData.notes.trim(),
    };

    setIsSubmitting(true);
    try {
      const result = await saveMyDonorProfile(payload);
      if (result.profile) {
        setExistingProfile(result.profile);
        setFormData({
          bloodGroup: result.profile.bloodGroup || '',
          isAvailable: Boolean(result.profile.isAvailable),
          lastDonationDate: toDateInputValue(result.profile.lastDonationDate),
          preferredCity: result.profile.preferredCity || '',
          preferredLocality: result.profile.preferredLocality || '',
          notes: result.profile.notes || '',
        });
      }
      setSubmitSuccess(result.message || 'Donor profile saved successfully.');
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Unable to save donor profile.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAvailabilityToggle = async () => {
    if (!existingProfile || isTogglingAvailability) {
      return;
    }

    const previousState = existingProfile.isAvailable;
    const nextState = !previousState;

    setAvailabilityError('');
    setAvailabilitySuccess('');
    setIsTogglingAvailability(true);
    setExistingProfile((prev) =>
      prev ? { ...prev, isAvailable: nextState } : prev
    );
    setFormData((prev) => ({ ...prev, isAvailable: nextState }));

    try {
      const result = await updateMyDonorAvailability(nextState);
      if (result.profile) {
        setExistingProfile(result.profile);
        setFormData((prev) => ({
          ...prev,
          isAvailable: Boolean(result.profile.isAvailable),
        }));
      }
      setAvailabilitySuccess(
        nextState
          ? 'Availability updated: you are now marked Available.'
          : 'Availability updated: you are now marked Unavailable.'
      );
    } catch (error) {
      // Restore previous availability state when request fails
      setExistingProfile((prev) =>
        prev ? { ...prev, isAvailable: previousState } : prev
      );
      setFormData((prev) => ({ ...prev, isAvailable: previousState }));
      setAvailabilityError(
        getApiErrorMessage(error, 'Failed to update availability. Previous status restored.')
      );
    } finally {
      setIsTogglingAvailability(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/donor/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Donor Overview
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[#1F2937]">
          {existingProfile ? 'My Donor Profile' : 'Create Donor Profile'}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Keep your reported blood group, preferred coordination area, and availability accurate.
        </p>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your donor profile..." />
        </Card>
      ) : loadError ? (
        <ErrorMessage
          title="Could not load donor profile"
          message={loadError}
          onRetry={handleRetry}
        />
      ) : (
        <>
          {/* Quick Availability Control when profile exists */}
          {existingProfile && (
            <Card highlight className="space-y-3">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#1F2937]">
                    Quick Availability Toggle
                  </h2>
                  <p className="text-xs text-gray-700">
                    When marked Available, your non-contact match details appear in locality searches and you can respond to open requests. Availability is self-reported and does not confirm medical eligibility.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={existingProfile.isAvailable}
                  onClick={handleQuickAvailabilityToggle}
                  disabled={isTogglingAvailability || isSubmitting}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-60 ${
                    existingProfile.isAvailable
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      existingProfile.isAvailable ? 'bg-emerald-600' : 'bg-gray-500'
                    }`}
                  />
                  {isTogglingAvailability
                    ? 'Saving...'
                    : existingProfile.isAvailable
                      ? 'Available'
                      : 'Unavailable'}
                </button>
              </div>

              <ErrorMessage
                title="Availability update failed"
                message={availabilityError}
              />

              {availabilitySuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{availabilitySuccess}</span>
                </div>
              )}
            </Card>
          )}

          {/* Profile Form */}
          <Card className="space-y-5">
            <ErrorMessage
              title="Could not save donor profile"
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
                <div className="w-full space-y-1.5">
                  <label
                    htmlFor="donor-profile-blood-group"
                    className="block text-sm font-medium text-[#1F2937]"
                  >
                    Blood Group <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="donor-profile-blood-group"
                    name="bloodGroup"
                    value={formData.bloodGroup}
                    onChange={(e) => updateField('bloodGroup', e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.bloodGroup)}
                    className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30 ${
                      fieldErrors.bloodGroup
                        ? 'border-[#DC2626]'
                        : 'border-gray-300 focus:border-[#B91C1C]'
                    }`}
                  >
                    <option value="">Select blood group</option>
                    {BLOOD_GROUPS.map((group) => (
                      <option key={group} value={group}>
                        {group}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.bloodGroup && (
                    <p role="alert" className="text-xs font-medium text-[#DC2626]">
                      {fieldErrors.bloodGroup}
                    </p>
                  )}
                </div>

                <Input
                  label="Last Donation Date (Optional)"
                  name="lastDonationDate"
                  type="date"
                  value={formData.lastDonationDate}
                  onChange={(e) => updateField('lastDonationDate', e.target.value)}
                  error={fieldErrors.lastDonationDate}
                  disabled={isSubmitting}
                  helperText="Personal reference only — does not determine medical eligibility"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Preferred City"
                  name="preferredCity"
                  type="text"
                  placeholder="e.g. Pune"
                  value={formData.preferredCity}
                  onChange={(e) => updateField('preferredCity', e.target.value)}
                  disabled={isSubmitting}
                />

                <Input
                  label="Preferred Locality"
                  name="preferredLocality"
                  type="text"
                  placeholder="e.g. Kothrud"
                  value={formData.preferredLocality}
                  onChange={(e) => updateField('preferredLocality', e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-sm text-[#1F2937]">
                <input
                  type="checkbox"
                  name="isAvailable"
                  checked={formData.isAvailable}
                  onChange={(e) => updateField('isAvailable', e.target.checked)}
                  disabled={isSubmitting}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#B91C1C] focus:ring-[#B91C1C]"
                />
                <span className="text-xs leading-relaxed text-gray-700">
                  <strong className="font-semibold text-[#1F2937]">
                    Mark my profile as Available for coordination
                  </strong>
                  <br />
                  Only available donors appear in locality search results (without phone/email) and can respond to pending blood requests.
                </span>
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="donor-profile-notes"
                    className="block text-sm font-medium text-[#1F2937]"
                  >
                    Availability Notes (Optional)
                  </label>
                  <span className="text-xs text-gray-500">
                    {formData.notes.length}/{MAX_NOTES_LENGTH}
                  </span>
                </div>
                <textarea
                  id="donor-profile-notes"
                  name="notes"
                  rows={3}
                  maxLength={MAX_NOTES_LENGTH}
                  placeholder="e.g. Available weekday evenings or weekends"
                  value={formData.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.notes)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-gray-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                />
                {fieldErrors.notes && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {fieldErrors.notes}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#B91C1C]/15 bg-[#FFF1F2]/60 p-3.5 text-xs text-gray-700">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                <p>
                  JeevanSetu does not infer or certify medical eligibility from your last donation date or profile fields. An authorised blood bank or healthcare professional must confirm eligibility prior to donation.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <LoadingSpinner
                      size="sm"
                      label="Saving profile..."
                      className="text-white [&>svg]:text-white"
                    />
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" aria-hidden="true" />
                      {existingProfile ? 'Save Profile Changes' : 'Create Donor Profile'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
