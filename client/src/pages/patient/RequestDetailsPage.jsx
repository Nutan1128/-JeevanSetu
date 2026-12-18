import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Lock,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/ui';
import { getApiErrorMessage } from '../../services/api';
import {
  getBloodRequestById,
  getBloodRequestResponses,
  updateBloodRequestStatus,
} from '../../services/requestService';
import {
  REQUEST_STATUS_BADGE_MAP,
  RESPONSE_STATUS_BADGE_MAP,
  URGENCY_BADGE_MAP,
  formatDateTime,
  isRequestDeadlinePassed,
} from '../../utils/requests';

export default function RequestDetailsPage() {
  const { id } = useParams();
  const location = useLocation();

  const [request, setRequest] = useState(null);
  const [responses, setResponses] = useState([]);
  const [disclaimer, setDisclaimer] = useState(
    'Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isNonRetryable, setIsNonRetryable] = useState(false);

  const [isRefreshingResponses, setIsRefreshingResponses] = useState(false);
  const [responsesError, setResponsesError] = useState('');

  const [pendingStatusAction, setPendingStatusAction] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [statusSuccessMessage, setStatusSuccessMessage] = useState(
    location.state?.justCreated ? 'Blood request created successfully.' : ''
  );

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      getBloodRequestById(id, { signal: controller.signal }),
      getBloodRequestResponses(id, { signal: controller.signal }),
    ])
      .then(([reqData, respData]) => {
        if (!active) {
          return;
        }
        setRequest(reqData.request);
        setResponses(respData.responses);
        if (respData.disclaimer || reqData.disclaimer) {
          setDisclaimer(respData.disclaimer || reqData.disclaimer);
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

  const handleRetryAll = () => {
    setIsLoading(true);
    setLoadError('');
    setIsNonRetryable(false);
    setReloadTick((prev) => prev + 1);
  };

  const handleRefreshResponses = async () => {
    if (isRefreshingResponses) {
      return;
    }
    setIsRefreshingResponses(true);
    setResponsesError('');
    try {
      const data = await getBloodRequestResponses(id);
      setResponses(data.responses);
      if (data.disclaimer) {
        setDisclaimer(data.disclaimer);
      }
    } catch (error) {
      setResponsesError(
        getApiErrorMessage(error, 'Unable to refresh donor responses.')
      );
    } finally {
      setIsRefreshingResponses(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusAction || isUpdatingStatus) {
      return;
    }

    setIsUpdatingStatus(true);
    setStatusError('');
    setStatusSuccessMessage('');

    try {
      const data = await updateBloodRequestStatus(id, pendingStatusAction);
      if (data.request) {
        setRequest(data.request);
      }
      setStatusSuccessMessage(
        data.message || `Request marked as ${pendingStatusAction}.`
      );
      setPendingStatusAction('');
    } catch (error) {
      setStatusError(
        getApiErrorMessage(error, 'Unable to update blood request status.')
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Link
          to="/patient/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A6192E] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Requests
        </Link>
        <Card className="flex min-h-[260px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading blood request and donor responses..." />
        </Card>
      </div>
    );
  }

  if (loadError || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <Link
          to="/patient/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A6192E] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Requests
        </Link>
        <ErrorMessage
          title="Could not load blood request"
          message={loadError || 'Blood request not found.'}
          onRetry={isNonRetryable ? undefined : handleRetryAll}
        />
      </div>
    );
  }

  const isPending = request.status === 'PENDING';
  const expired = isRequestDeadlinePassed(request);
  const interestedCount = responses.filter((r) => r.status === 'INTERESTED').length;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/patient/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A6192E] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Requests
        </Link>
      </div>

      {statusSuccessMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{statusSuccessMessage}</span>
        </div>
      )}

      {/* Request Summary Card */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#FFF5F3] px-3 py-1 text-sm font-bold text-[#A6192E]">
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

            <h1 className="text-2xl font-bold text-[#202B35]">
              Request for {request.patientName}
            </h1>
            <p className="text-sm text-gray-600">
              {request.unitsRequired} unit{request.unitsRequired === 1 ? '' : 's'} requested • Created {formatDateTime(request.createdAt)}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Hospital &amp; Location
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#202B35]">
              <MapPin className="h-4 w-4 text-[#A6192E]" aria-hidden="true" />
              {request.hospitalName}
            </p>
            <p className="text-sm text-gray-600">
              {request.locality}, {request.city}
            </p>
          </div>

          <div className="space-y-1.5 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Required By
            </p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#202B35]">
              <CalendarClock className="h-4 w-4 text-[#A6192E]" aria-hidden="true" />
              {formatDateTime(request.requiredBy)}
            </p>
            {expired && (
              <p className="text-xs font-medium text-red-700">
                The required-by deadline has passed. Stored status remains {request.status} until you mark it fulfilled or cancelled.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Additional Notes (Private to You &amp; Admins)
          </p>
          <p className="rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-[#202B35]">
            {request.additionalNotes || 'No additional notes provided.'}
          </p>
        </div>

        {/* Status Management */}
        <div className="space-y-3 border-t border-gray-100 pt-4">
          <h2 className="text-sm font-semibold text-[#202B35]">
            Request Status Management
          </h2>

          <ErrorMessage title="Status update failed" message={statusError} />

          {isPending ? (
            <div className="space-y-3">
              <p className="text-xs text-gray-600">
                Close this request once blood needs have been met or are no longer required. Donor interest alone does not automatically mark a request as fulfilled.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    setStatusError('');
                    setPendingStatusAction('FULFILLED');
                  }}
                  disabled={isUpdatingStatus}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Mark as Fulfilled
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setStatusError('');
                    setPendingStatusAction('CANCELLED');
                  }}
                  disabled={isUpdatingStatus}
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Cancel Request
                </Button>
              </div>

              {pendingStatusAction && (
                <div
                  role="alertdialog"
                  aria-labelledby="status-confirm-heading"
                  className="rounded-xl border border-[#A6192E]/30 bg-[#FFF5F3] p-4 space-y-3"
                >
                  <h3
                    id="status-confirm-heading"
                    className="text-sm font-semibold text-[#A6192E]"
                  >
                    Confirm Status Change to {pendingStatusAction}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#202B35]">
                    Once marked as <strong>{pendingStatusAction}</strong>, this blood request is closed and cannot be reopened to PENDING. Are you sure you want to continue?
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleConfirmStatusChange}
                      disabled={isUpdatingStatus}
                    >
                      {isUpdatingStatus ? (
                        <LoadingSpinner
                          size="sm"
                          label="Updating..."
                          className="text-white [&>svg]:text-white"
                        />
                      ) : (
                        `Confirm ${pendingStatusAction}`
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPendingStatusAction('')}
                      disabled={isUpdatingStatus}
                    >
                      Keep Pending
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              This request is closed with status{' '}
              <strong className="font-semibold text-[#202B35]">
                {request.status}
              </strong>{' '}
              and can no longer be modified or reopened.
            </p>
          )}
        </div>
      </Card>

      {/* Donor Responses Section */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[#A6192E]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[#202B35]">
                Donor Responses ({responses.length})
              </h2>
            </div>
            <p className="text-xs text-gray-600">
              {interestedCount} currently interested • Expression of interest does not confirm clinical eligibility or completed donation.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefreshResponses}
            disabled={isRefreshingResponses}
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshingResponses ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh Responses
          </Button>
        </div>

        <ErrorMessage
          title="Could not refresh responses"
          message={responsesError}
        />

        {responses.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No donor responses yet"
            description="When willing donors respond to your request, their non-sensitive coordination details—and phone number if they consent—will appear here."
          />
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2">
            {responses.map((resp) => {
              const isWithdrawn = resp.status === 'WITHDRAWN';
              const hasSharedPhone = Boolean(resp.donor?.phone);
              return (
                <div
                  key={resp._id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    isWithdrawn
                      ? 'border-gray-200 bg-gray-50/70'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#202B35]">
                        {resp.donor?.name || 'Donor'}
                      </span>
                      {resp.donor?.bloodGroup && (
                        <span className="rounded bg-[#FFF5F3] px-2 py-0.5 text-xs font-bold text-[#A6192E]">
                          {resp.donor.bloodGroup}
                        </span>
                      )}
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        RESPONSE_STATUS_BADGE_MAP[resp.status] || ''
                      }`}
                    >
                      {resp.status}
                    </span>
                  </div>

                  {(resp.donor?.preferredLocality || resp.donor?.preferredCity) && (
                    <p className="inline-flex items-center gap-1.5 text-xs text-gray-600">
                      <MapPin className="h-3.5 w-3.5 text-[#A6192E]" aria-hidden="true" />
                      {[resp.donor.preferredLocality, resp.donor.preferredCity]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}

                  {resp.message && (
                    <p className="rounded-lg bg-gray-50 p-2.5 text-xs text-gray-700">
                      &ldquo;{resp.message}&rdquo;
                    </p>
                  )}

                  <div className="border-t border-gray-100 pt-2 text-xs">
                    {hasSharedPhone ? (
                      <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <a
                          href={`tel:${resp.donor.phone}`}
                          className="hover:underline"
                        >
                          {resp.donor.phone}
                        </a>
                        <span className="font-normal text-gray-500">
                          (Shared with consent)
                        </span>
                      </p>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-gray-500">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isWithdrawn
                            ? 'Response withdrawn — contact hidden'
                            : 'Donor has not shared a phone number'}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-[#A6192E]/20 bg-[#FFF5F3]/70 p-3.5 text-xs text-[#202B35]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]"
            aria-hidden="true"
          />
          <p>{disclaimer}</p>
        </div>
      </Card>
    </div>
  );
}
