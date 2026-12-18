import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { Button, Card, ErrorMessage, Input, LoadingSpinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import {
  BLOOD_GROUPS,
  ORGANISATION_TYPES,
  PUBLIC_ROLES,
  ROLES,
  getDashboardPathForRole,
} from '../utils/auth';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const INITIAL_FORM = {
  role: ROLES.PATIENT,
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  city: '',
  locality: '',
  // Donor fields supported by POST /api/auth/register
  bloodGroup: '',
  preferredCity: '',
  preferredLocality: '',
  lastDonationDate: '',
  notes: '',
  // Organisation fields supported by POST /api/auth/register
  organisationName: '',
  organisationType: 'HOSPITAL',
  description: '',
  address: '',
  contactEmail: '',
  contactPhone: '',
  publishContact: false,
};

export default function RegisterPage() {
  const { register, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedRole = (searchParams.get('role') || '').toUpperCase();
  const initialRole = PUBLIC_ROLES.some((item) => item.value === requestedRole)
    ? requestedRole
    : ROLES.PATIENT;

  const [formData, setFormData] = useState(() => ({
    ...INITIAL_FORM,
    role: initialRole,
  }));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      clearAuthError();
    };
  }, [clearAuthError]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Full name is required.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'Please provide a valid email address.';
    }

    if (!formData.password) {
      errors.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (formData.role === ROLES.DONOR) {
      if (formData.bloodGroup && !BLOOD_GROUPS.includes(formData.bloodGroup)) {
        errors.bloodGroup = 'Please select a valid blood group.';
      }
      if (formData.notes.trim().length > 500) {
        errors.notes = 'Notes cannot exceed 500 characters.';
      }
    }

    if (formData.role === ROLES.ORGANISATION) {
      if (!formData.organisationName.trim()) {
        errors.organisationName = 'Organisation name is required.';
      }
      if (!formData.organisationType) {
        errors.organisationType = 'Organisation type is required.';
      }
      if (!formData.city.trim()) {
        errors.city = 'City is required for organisation profiles.';
      }
      if (!formData.locality.trim()) {
        errors.locality = 'Locality is required for organisation profiles.';
      }
      if (formData.description.trim().length > 1000) {
        errors.description = 'Description cannot exceed 1000 characters.';
      }
      if (
        formData.contactEmail.trim() &&
        !EMAIL_REGEX.test(formData.contactEmail.trim())
      ) {
        errors.contactEmail = 'Please provide a valid official contact email.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const buildPayload = () => {
    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      role: formData.role,
    };

    if (formData.phone.trim()) {
      payload.phone = formData.phone.trim();
    }
    if (formData.city.trim()) {
      payload.city = formData.city.trim();
    }
    if (formData.locality.trim()) {
      payload.locality = formData.locality.trim();
    }

    if (formData.role === ROLES.DONOR && formData.bloodGroup) {
      payload.bloodGroup = formData.bloodGroup;
      if (formData.preferredCity.trim()) {
        payload.preferredCity = formData.preferredCity.trim();
      }
      if (formData.preferredLocality.trim()) {
        payload.preferredLocality = formData.preferredLocality.trim();
      }
      if (formData.lastDonationDate) {
        payload.lastDonationDate = formData.lastDonationDate;
      }
      if (formData.notes.trim()) {
        payload.notes = formData.notes.trim();
      }
    }

    if (formData.role === ROLES.ORGANISATION) {
      payload.organisationName = formData.organisationName.trim();
      payload.organisationType = formData.organisationType;
      payload.publishContact = Boolean(formData.publishContact);

      if (formData.description.trim()) {
        payload.description = formData.description.trim();
      }
      if (formData.address.trim()) {
        payload.address = formData.address.trim();
      }
      if (formData.contactEmail.trim()) {
        payload.contactEmail = formData.contactEmail.trim().toLowerCase();
      }
      if (formData.contactPhone.trim()) {
        payload.contactPhone = formData.contactPhone.trim();
      }
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setSubmitError('');
    clearAuthError();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register(buildPayload());
      const roleDashboard = getDashboardPathForRole(result.user.role);
      navigate(roleDashboard, { replace: true });
    } catch (error) {
      setSubmitError(error.message || 'Unable to complete registration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedError = submitError || authError;

  return (
    <div className="mx-auto max-w-2xl py-4 sm:py-6">
      <Card className="space-y-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Create Your Account
          </span>
          <h1 className="text-2xl font-bold text-[#1F2937]">
            Join JeevanSetu
          </h1>
          <p className="text-sm text-gray-600">
            Select your coordination role and complete your details below.
          </p>
        </div>

        <ErrorMessage title="Registration failed" message={displayedError} />

        <form className="space-y-6" onSubmit={handleSubmit} noValidate>
          {/* Role selector */}
          <fieldset className="space-y-2.5" disabled={isSubmitting}>
            <legend className="text-sm font-medium text-[#1F2937]">
              Select Account Role <span className="text-[#DC2626]">*</span>
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {PUBLIC_ROLES.map((item) => {
                const isSelected = formData.role === item.value;
                return (
                  <label
                    key={item.value}
                    className={`cursor-pointer rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-[#B91C1C] ${
                      isSelected
                        ? 'border-[#B91C1C] bg-[#FFF1F2]'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={item.value}
                      checked={isSelected}
                      onChange={(e) => {
                        setFieldErrors({});
                        updateField('role', e.target.value);
                      }}
                      className="sr-only"
                    />
                    <span
                      className={`block text-sm font-semibold ${
                        isSelected ? 'text-[#B91C1C]' : 'text-[#1F2937]'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-gray-600">
                      {item.description}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Common fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={
                formData.role === ROLES.ORGANISATION
                  ? 'Representative Full Name'
                  : 'Full Name'
              }
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Enter full name"
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
              error={fieldErrors.name}
              disabled={isSubmitting}
              required
            />

            <Input
              label="Email Address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={fieldErrors.email}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={formData.password}
                onChange={(e) => updateField('password', e.target.value)}
                error={fieldErrors.password}
                disabled={isSubmitting}
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                disabled={isSubmitting}
                className="absolute right-2.5 top-[34px] rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="relative">
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={formData.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                error={fieldErrors.confirmPassword}
                disabled={isSubmitting}
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                aria-pressed={showConfirmPassword}
                disabled={isSubmitting}
                className="absolute right-2.5 top-[34px] rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Phone Number"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Optional contact number"
              value={formData.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              disabled={isSubmitting}
            />

            <Input
              label="City"
              name="city"
              type="text"
              placeholder="e.g. Pune"
              value={formData.city}
              onChange={(e) => updateField('city', e.target.value)}
              error={fieldErrors.city}
              disabled={isSubmitting}
              required={formData.role === ROLES.ORGANISATION}
            />

            <Input
              label="Locality"
              name="locality"
              type="text"
              placeholder="e.g. Kothrud"
              value={formData.locality}
              onChange={(e) => updateField('locality', e.target.value)}
              error={fieldErrors.locality}
              disabled={isSubmitting}
              required={formData.role === ROLES.ORGANISATION}
            />
          </div>

          {/* Donor-specific section */}
          {formData.role === ROLES.DONOR && (
            <div className="space-y-4 rounded-xl border border-[#B91C1C]/15 bg-[#FFF1F2]/50 p-4 sm:p-5">
              <div>
                <h2 className="text-sm font-semibold text-[#B91C1C]">
                  Optional Donor Profile Details
                </h2>
                <p className="mt-0.5 text-xs text-gray-600">
                  Select your self-reported blood group to create your donor profile immediately, or leave it blank to set up later. Blood compatibility is always verified clinically before any donation.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="donor-blood-group"
                    className="block text-sm font-medium text-[#1F2937]"
                  >
                    Blood Group
                  </label>
                  <select
                    id="donor-blood-group"
                    name="bloodGroup"
                    value={formData.bloodGroup}
                    onChange={(e) => updateField('bloodGroup', e.target.value)}
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                  >
                    <option value="">Set up later</option>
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
                  disabled={isSubmitting || !formData.bloodGroup}
                />
              </div>

              {formData.bloodGroup && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Preferred Coordination City"
                      name="preferredCity"
                      type="text"
                      placeholder="Defaults to your city"
                      value={formData.preferredCity}
                      onChange={(e) => updateField('preferredCity', e.target.value)}
                      disabled={isSubmitting}
                    />
                    <Input
                      label="Preferred Coordination Locality"
                      name="preferredLocality"
                      type="text"
                      placeholder="Defaults to your locality"
                      value={formData.preferredLocality}
                      onChange={(e) =>
                        updateField('preferredLocality', e.target.value)
                      }
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="donor-notes"
                      className="block text-sm font-medium text-[#1F2937]"
                    >
                      Availability Notes (Optional)
                    </label>
                    <textarea
                      id="donor-notes"
                      name="notes"
                      rows={2}
                      maxLength={500}
                      placeholder="e.g. Available on weekends"
                      value={formData.notes}
                      onChange={(e) => updateField('notes', e.target.value)}
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#1F2937] placeholder:text-gray-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                    />
                    {fieldErrors.notes && (
                      <p role="alert" className="text-xs font-medium text-[#DC2626]">
                        {fieldErrors.notes}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Organisation-specific section */}
          {formData.role === ROLES.ORGANISATION && (
            <div className="space-y-4 rounded-xl border border-[#B91C1C]/15 bg-[#FFF1F2]/50 p-4 sm:p-5">
              <div>
                <h2 className="text-sm font-semibold text-[#B91C1C]">
                  Organisation Profile Details
                </h2>
                <p className="mt-0.5 text-xs text-gray-600">
                  New organisations start in PENDING verification status until reviewed by a platform administrator.
                </p>
              </div>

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

                <div className="space-y-1.5">
                  <label
                    htmlFor="organisation-type"
                    className="block text-sm font-medium text-[#1F2937]"
                  >
                    Organisation Type <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="organisation-type"
                    name="organisationType"
                    value={formData.organisationType}
                    onChange={(e) =>
                      updateField('organisationType', e.target.value)
                    }
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                  >
                    {ORGANISATION_TYPES.map((typeOption) => (
                      <option key={typeOption.value} value={typeOption.value}>
                        {typeOption.label}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.organisationType && (
                    <p role="alert" className="text-xs font-medium text-[#DC2626]">
                      {fieldErrors.organisationType}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="organisation-description"
                  className="block text-sm font-medium text-[#1F2937]"
                >
                  Description (Optional)
                </label>
                <textarea
                  id="organisation-description"
                  name="description"
                  rows={2}
                  maxLength={1000}
                  placeholder="Brief overview of your coordination desk or services"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-[#1F2937] placeholder:text-gray-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
                />
                {fieldErrors.description && (
                  <p role="alert" className="text-xs font-medium text-[#DC2626]">
                    {fieldErrors.description}
                  </p>
                )}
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

              <label className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-3 text-sm text-[#1F2937]">
                <input
                  type="checkbox"
                  name="publishContact"
                  checked={formData.publishContact}
                  onChange={(e) =>
                    updateField('publishContact', e.target.checked)
                  }
                  disabled={isSubmitting}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#B91C1C] focus:ring-[#B91C1C]"
                />
                <span className="text-xs leading-relaxed text-gray-700">
                  <strong className="font-semibold text-[#1F2937]">
                    Publish official contact details in the public directory
                  </strong>
                  <br />
                  When unchecked (default), your contact email and phone remain private to administrators. Even when checked, contact details appear publicly only after administrator approval.
                </span>
              </label>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <LoadingSpinner size="sm" label="Creating account..." className="text-white [&>svg]:text-white" />
            ) : (
              'Create Account'
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#B91C1C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
