import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  Lock,
  MapPin,
  Phone,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import {
  getMyDonorProfile,
  getMyDonorResponses,
} from '../../services/donorService';
import {
  getBloodRequestById,
  respondToBloodRequest,
  updateDonorResponseConsent,
  withdrawDonorResponse,
} from '../../services/requestService';
import {
  REQUEST_STATUS_BADGE_MAP,
  RESPONSE_STATUS_BADGE_MAP,
  URGENCY_BADGE_MAP,
  formatDateTime,
  isRequestDeadlinePassed,
} from '../../utils/requests';

const MAX_MESSAGE_LENGTH = 500;

export default function DonorRequestDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [request, setRequest] = useState(null);
  const [donorProfile, setDonorProfile] = useState(null);
  const [existingResponse, setExistingResponse] = useState(null);
  const [disclaimer, setDisclaimer] = useState(
    'Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isNonRetryable, setIsNonRetryable] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  // Express Interest form state (shareContact defaults strictly to false)
  const [message, setMessage] = useState('');
  const [shareContact, setShareContact] = useState(false);
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Manage existing response state
  const [isUpdatingConsent, setIsUpdatingConsent] = useState(false);
  const [confirmWithdrawOpen, setConfirmWithdrawOpen] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      getBloodRequestById(id, { signal: controller.signal }),
      getMyDonorProfile({ signal: controller.signal }),
      getMyDonorResponses({ requestId: id, page: 1, limit: 1, signal: controller.signal }),
    ])
      .then(([reqData, profileData, respData]) => {
        if (!active) {
          return;
        }
        setRequest(reqData.request);
        setDonorProfile(profileData);
        setExistingResponse(respData.responses?.[0] || null);
        if (reqData.disclaimer) {
          setDisclaimer(reqData.disclaimer);
        }
        setLoadError('');
        setIsNonRetryable(false);
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        const status = error?.response?.status;
        if (status === 400 || status === 403 || status === 404) {
          setIsNonRetryable(true);
        }
        setLoadError(
          getApiErrorMessage(error, 'Unable to load blood request details.')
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
  }, [id, reloadTick]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError('');
    setIsNonRetryable(false);
    setReloadTick((prev) => prev + 1);
  };

  const handleSubmitResponse = async (event) => {
    event.preventDefault();
    if (isSubmittingResponse) {
      return;
    }

    setActionError('');
    setActionSuccess('');

    if (message.trim().length > MAX_MESSAGE_LENGTH) {
      setActionError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setIsSubmittingResponse(true);
    try {
      const data = await respondToBloodRequest(id, {
        message: message.trim(),
        shareContact: Boolean(shareContact),
      });
      if (data.response) {
        setExistingResponse(data.response);
      }
      setActionSuccess(
        data.message || 'Your interest has been recorded for coordination.'
      );
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to submit your response.')
      );
    } finally {
      setIsSubmittingResponse(false);
    }
  };

  const handleToggleConsent = async () => {
    if (!existingResponse || isUpdatingConsent || isWithdrawing) {
      return;
    }

    const nextConsent = !existingResponse.shareContact;
    setActionError('');
    setActionSuccess('');
    setIsUpdatingConsent(true);

    try {
      const data = await updateDonorResponseConsent(id, nextConsent);
      if (data.response) {
        setExistingResponse((prev) => ({
          ...prev,
          ...data.response,
          request: prev?.request,
        }));
      }
      setActionSuccess(
        nextConsent
          ? 'Contact sharing enabled: your phone number is now visible to the request owner.'
          : 'Contact sharing revoked: your phone number is now hidden from the request owner.'
      );
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to update contact-sharing preference.')
      );
    } finally {
      setIsUpdatingConsent(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!existingResponse || isWithdrawing) {
      return;
    }

    setActionError('');
    setActionSuccess('');
    setIsWithdrawing(true);

    try {
      const data = await withdrawDonorResponse(id);
      if (data.response) {
        setExistingResponse((prev) => ({
          ...prev,
          ...data.response,
          request: prev?.request,
        }));
      }
      setConfirmWithdrawOpen(false);
      setActionSuccess(
        'Response withdrawn. Your phone number is no longer shared with the request owner.'
      );
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to withdraw response.')
      );
    } finally {
      setIsWithdrawing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Link
          to="/donor/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Find Blood Requests
        </Link>
        <Card className="flex min-h-[260px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading blood request details..." />
        </Card>
      </div>
    );
  }

  if (loadError || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <Link
          to="/donor/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Find Blood Requests
        </Link>
        <ErrorMessage
          title="Could not load blood request"
          message={loadError || 'Blood request not found.'}
          onRetry={isNonRetryable ? undefined : handleRetry}
        />
      </div>
    );
  }

  const isPending = request.status === 'PENDING';
  const expired = isRequestDeadlinePassed(request);
  const canRespond =
    Boolean(donorProfile) &&
    donorProfile.isAvailable === true &&
    isPending &&
    !expired;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/donor/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Find Blood Requests
        </Link>
      </div>

      {/* Coordination Request Summary (no private patientName/additionalNotes) */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#FFF1F2] px-3 py-1 text-base font-bold text-[#B91C1C]">
                {request.bloodGroup}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  REQUEST_STATUS_BADGE_MAP[request.status] || ''
                }`}
              >
                {request.status}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  URGENCY_BADGE_MAP[request.urgency] || ''
                }`}
              >
                {request.urgency}
              </span>
              {expired && (
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                  Required-By Date Passed
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-[#1F2937]">
              {request.hospitalName}
            </h1>
            <p className="text-sm text-gray-600">
              {request.unitsRequired} unit{request.unitsRequired === 1 ? '' : 's'} requested • Posted {formatDateTime(request.createdAt)}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Hospital Location
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2937]">
              <MapPin className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
              {request.locality}, {request.city}
            </p>
          </div>

          <div className="space-y-1 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Required By
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2937]">
              <CalendarClock className="h-4 w-4 text-[#B91C1C]" aria-hidden="true" />
              {formatDateTime(request.requiredBy)}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2]/70 p-3.5 text-xs text-[#1F2937]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]"
            aria-hidden="true"
          />
          <p>
            {disclaimer} Private patient details are withheld during request discovery.
          </p>
        </div>
      </Card>

      {/* Response & Consent Panel */}
      <Card className="space-y-5">
        <div className="flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#1F2937]">
            {existingResponse ? 'Your Response Status' : 'Express Interest to Coordinate'}
          </h2>
        </div>

        <ErrorMessage title="Response action failed" message={actionError} />

        {actionSuccess && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {existingResponse ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      RESPONSE_STATUS_BADGE_MAP[existingResponse.status] || ''
                    }`}
                  >
                    {existingResponse.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    Submitted {formatDateTime(existingResponse.createdAt)}
                  </span>
                </div>
                {existingResponse.message && (
                  <p className="text-sm text-[#1F2937]">
                    Message: &ldquo;{existingResponse.message}&rdquo;
                  </p>
                )}
                <p className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                  {existingResponse.shareContact &&
                  existingResponse.status === 'INTERESTED' ? (
                    <>
                      <Phone className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      <span className="font-medium text-emerald-800">
                        {user?.phone
                          ? `Your phone number (${user.phone}) is shared with the request owner.`
                          : 'Contact consent is enabled, though no phone number is saved on your user account.'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
                      <span>Your phone number is currently hidden from the request owner.</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {existingResponse.status === 'INTERESTED' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleToggleConsent}
                    disabled={isUpdatingConsent || isWithdrawing}
                  >
                    {isUpdatingConsent
                      ? 'Updating consent...'
                      : existingResponse.shareContact
                        ? 'Revoke Contact Sharing'
                        : 'Share Phone With Request Owner'}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setActionError('');
                      setConfirmWithdrawOpen(true);
                    }}
                    disabled={isUpdatingConsent || isWithdrawing}
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Withdraw Response
                  </Button>
                </div>

                {confirmWithdrawOpen && (
                  <div
                    role="alertdialog"
                    aria-labelledby="withdraw-confirm-heading"
                    className="space-y-3 rounded-xl border border-[#B91C1C]/30 bg-[#FFF1F2] p-4"
                  >
                    <h3
                      id="withdraw-confirm-heading"
                      className="text-sm font-semibold text-[#B91C1C]"
                    >
                      Confirm Response Withdrawal
                    </h3>
                    <p className="text-xs leading-relaxed text-[#1F2937]">
                      Withdrawing your response marks it as WITHDRAWN, immediately hides your phone number from the request owner, and cannot be undone for this request.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleConfirmWithdraw}
                        disabled={isWithdrawing}
                      >
                        {isWithdrawing ? 'Withdrawing...' : 'Confirm Withdraw'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmWithdrawOpen(false)}
                        disabled={isWithdrawing}
                      >
                        Keep Response
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-600">
                You have withdrawn your response to this request. Contact sharing is disabled and duplicate responses cannot be created for the same request.
              </p>
            )}
          </div>
        ) : !donorProfile ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-medium">
              A donor profile is required before you can respond to blood requests.
            </p>
            <Link to="/donor/profile">
              <Button size="sm">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Create Donor Profile
              </Button>
            </Link>
          </div>
        ) : !donorProfile.isAvailable ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-medium">
              Your donor profile is currently marked Unavailable. Enable availability in your profile before responding to requests.
            </p>
            <Link to="/donor/profile">
              <Button size="sm" variant="secondary">
                Update Availability
              </Button>
            </Link>
          </div>
        ) : !isPending || expired ? (
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
            {!isPending
              ? `This blood request is ${request.status} and is no longer accepting donor responses.`
              : 'The required-by deadline for this blood request has passed, so it is no longer accepting new responses.'}
          </div>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmitResponse} noValidate>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="donor-response-message"
                  className="block text-sm font-medium text-[#1F2937]"
                >
                  Optional Coordination Message
                </label>
                <span className="text-xs text-gray-500">
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="donor-response-message"
                name="message"
                rows={3}
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder="e.g. Available this evening near Kothrud"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={isSubmittingResponse || !canRespond}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-gray-400 focus:border-[#B91C1C] focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/30"
              />
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-gray-200 bg-[#FFF1F2]/50 p-4 text-sm text-[#1F2937]">
              <input
                type="checkbox"
                name="shareContact"
                checked={shareContact}
                onChange={(e) => setShareContact(e.target.checked)}
                disabled={isSubmittingResponse}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#B91C1C] focus:ring-[#B91C1C]"
              />
              <span className="text-xs leading-relaxed text-gray-700">
                <strong className="font-semibold text-[#1F2937]">
                  When selected, your phone number will be shared with the owner of this blood request.
                </strong>
                <br />
                {user?.phone
                  ? `Your registered phone number (${user.phone}) will only be visible to the patient/requester who created this request while your response remains INTERESTED.`
                  : 'Your account currently has no phone number saved; even if checked, no phone number will be fabricated or shown.'}
              </span>
            </label>

            <p className="text-xs text-gray-600">
              Expressing interest notifies the request owner for coordination only and does not confirm donation or medical eligibility.
            </p>

            <Button type="submit" size="lg" disabled={isSubmittingResponse || !canRespond}>
              {isSubmittingResponse ? (
                <LoadingSpinner
                  size="sm"
                  label="Submitting interest..."
                  className="text-white [&>svg]:text-white"
                />
              ) : (
                <>
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  Express Interest
                </>
              )}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
