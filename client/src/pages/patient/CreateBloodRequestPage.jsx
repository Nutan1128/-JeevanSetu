import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ClipboardPlus, Lock } from 'lucide-react';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
} from '../../components/ui';
import { getApiErrorMessage } from '../../services/api';
import { createBloodRequest } from '../../services/requestService';
import { BLOOD_GROUPS } from '../../utils/auth';
import {
  URGENCY_OPTIONS,
  getMinLocalDateTimeValue,
} from '../../utils/requests';

const MAX_NOTES_LENGTH = 500;

const INITIAL_FORM = {
  patientName: '',
  bloodGroup: '',
  unitsRequired: '1',
  hospitalName: '',
  city: '',
  locality: '',
  requiredBy: '',
  urgency: 'STANDARD',
  additionalNotes: '',
};

export default function CreateBloodRequestPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.patientName.trim()) {
      errors.patientName = 'Patient name is required.';
    }

    if (!BLOOD_GROUPS.includes(formData.bloodGroup)) {
      errors.bloodGroup = 'Please select a valid blood group.';
    }

    const parsedUnits = Number(formData.unitsRequired);
    if (!Number.isInteger(parsedUnits) || parsedUnits < 1 || parsedUnits > 10) {
      errors.unitsRequired = 'Units required must be a whole number from 1 to 10.';
    }

    if (!formData.hospitalName.trim()) {
      errors.hospitalName = 'Hospital name is required.';
    }

    if (!formData.city.trim()) {
      errors.city = 'City is required.';
    }

    if (!formData.locality.trim()) {
      errors.locality = 'Locality is required.';
    }

    if (!formData.requiredBy) {
      errors.requiredBy = 'Required-by date and time is required.';
    } else {
      const parsedDate = new Date(formData.requiredBy);
      if (Number.isNaN(parsedDate.getTime())) {
        errors.requiredBy = 'Please provide a valid date and time.';
      } else if (parsedDate.getTime() <= Date.now()) {
        errors.requiredBy = 'Required-by date and time must be in the future.';
      }
    }

    if (!URGENCY_OPTIONS.some((u) => u.value === formData.urgency)) {
      errors.urgency = 'Please select a valid urgency level.';
    }

    if (formData.additionalNotes.trim().length > MAX_NOTES_LENGTH) {
      errors.additionalNotes = `Additional notes cannot exceed ${MAX_NOTES_LENGTH} characters.`;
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
    if (!validateForm()) {
      return;
    }

    const parsedDate = new Date(formData.requiredBy);

    const payload = {
      patientName: formData.patientName.trim(),
      bloodGroup: formData.bloodGroup,
      unitsRequired: Number(formData.unitsRequired),
      hospitalName: formData.hospitalName.trim(),
      city: formData.city.trim(),
      locality: formData.locality.trim(),
      requiredBy: parsedDate.toISOString(),
      urgency: formData.urgency,
    };

    const trimmedNotes = formData.additionalNotes.trim();
    if (trimmedNotes) {
      payload.additionalNotes = trimmedNotes;
    }

    setIsSubmitting(true);
    try {
      const data = await createBloodRequest(payload);
      if (data.request?._id) {
        navigate(`/patient/requests/${data.request._id}`, {
          replace: true,
          state: { justCreated: true },
        });
      } else {
        navigate('/patient/requests', { replace: true });
      }
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error, 'Unable to create blood request. Please check your inputs.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            to="/patient/requests"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Requests
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#1F2937]">
            Create Blood Request
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Submit a coordination request so available donors nearby can view hospital and blood group details and express interest.
          </p>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2] p-4 text-xs leading-relaxed text-[#1F2937] sm:text-sm">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-[#B91C1C]">
            Patient Privacy Protected:
          </strong>{' '}
          The patient&apos;s name and additional notes remain private to your account and authorised administrators. General donor browsing displays only blood group, units, hospital, city, locality, urgency, and deadline.
        </p>
      </div>

      <Card className="space-y-6">
        <ErrorMessage
          title="Could not submit blood request"
          message={submitError}
        />

        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Patient Name (Private)"
              name="patientName"
              type="text"
              placeholder="Full name of patient"
              value={formData.patientName}
              onChange={(e) => updateField('patientName', e.target.value)}
              error={fieldErrors.patientName}
              disabled={isSubmitting}
              helperText="Hidden from general donor browsing"
              required
            />

            <div className="w-full space-y-1.5">
              <label
                htmlFor="request-blood-group"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Blood Group <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="request-blood-group"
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
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Units Required (1–10)"
              name="unitsRequired"
              type="number"
              min={1}
              max={10}
              step={1}
              value={formData.unitsRequired}
              onChange={(e) => updateField('unitsRequired', e.target.value)}
              error={fieldErrors.unitsRequired}
              disabled={isSubmitting}
              required
            />

            <div className="w-full space-y-1.5">
              <label
                htmlFor="request-urgency"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Urgency <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="request-urgency"
                name="urgency"
                value={formData.urgency}
                onChange={(e) => updateField('urgency', e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
              >
                {URGENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.urgency && (
                <p role="alert" className="text-xs font-medium text-[#DC2626]">
                  {fieldErrors.urgency}
                </p>
              )}
            </div>

            <Input
              label="Required By (Local Time)"
              name="requiredBy"
              type="datetime-local"
              min={getMinLocalDateTimeValue()}
              value={formData.requiredBy}
              onChange={(e) => updateField('requiredBy', e.target.value)}
              error={fieldErrors.requiredBy}
              disabled={isSubmitting}
              required
            />
          </div>

          <Input
            label="Hospital Name"
            name="hospitalName"
            type="text"
            placeholder="e.g. Sahyadri Hospital"
            value={formData.hospitalName}
            onChange={(e) => updateField('hospitalName', e.target.value)}
            error={fieldErrors.hospitalName}
            disabled={isSubmitting}
            required
          />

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
              placeholder="e.g. Kothrud"
              value={formData.locality}
              onChange={(e) => updateField('locality', e.target.value)}
              error={fieldErrors.locality}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="request-additional-notes"
                className="block text-sm font-medium text-[#1F2937]"
              >
                Additional Notes (Optional, Private)
              </label>
              <span className="text-xs text-gray-500">
                {formData.additionalNotes.length}/{MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="request-additional-notes"
              name="additionalNotes"
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              placeholder="Optional coordination notes (private to your account and admins)"
              value={formData.additionalNotes}
              onChange={(e) => updateField('additionalNotes', e.target.value)}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.additionalNotes)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-gray-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
            />
            {fieldErrors.additionalNotes && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {fieldErrors.additionalNotes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoadingSpinner
                  size="sm"
                  label="Submitting request..."
                  className="text-white [&>svg]:text-white"
                />
              ) : (
                <>
                  <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
                  Submit Blood Request
                </>
              )}
            </Button>

            <Link to="/patient/requests">
              <Button variant="outline" size="lg" disabled={isSubmitting}>
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
