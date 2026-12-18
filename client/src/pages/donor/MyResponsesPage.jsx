import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Lock,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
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
import { getMyDonorResponses } from '../../services/donorService';
import {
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

const PAGE_SIZE = 10;

export default function MyResponsesPage() {
  const [page, setPage] = useState(1);
  const [responses, setResponses] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [disclaimer, setDisclaimer] = useState(
    'Donor responses reflect coordination interest only and do not confirm donation or clinical eligibility.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [busyResponseId, setBusyResponseId] = useState('');
  const [confirmWithdrawId, setConfirmWithdrawId] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyDonorResponses({
      page,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) {
          return;
        }
        setResponses(data.responses);
        setPagination(data.pagination);
        if (data.disclaimer) {
          setDisclaimer(data.disclaimer);
        }
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load your donor responses.')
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
  }, [page, retryCount]);

  const handlePageChange = (nextPage) => {
    setIsLoading(true);
    setErrorMessage('');
    setPage(nextPage);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage('');
    setRetryCount((prev) => prev + 1);
  };

  const handleToggleConsent = async (resp) => {
    if (!resp?.request?._id || busyResponseId) {
      return;
    }

    const nextConsent = !resp.shareContact;
    setActionError('');
    setActionSuccess('');
    setBusyResponseId(resp._id);

    try {
      await updateDonorResponseConsent(resp.request._id, nextConsent);
      setActionSuccess(
        nextConsent
          ? 'Contact sharing enabled for this blood request.'
          : 'Contact sharing revoked. Your phone number is now hidden.'
      );
      setRetryCount((prev) => prev + 1);
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to update contact-sharing preference.')
      );
    } finally {
      setBusyResponseId('');
    }
  };

  const handleConfirmWithdraw = async (resp) => {
    if (!resp?.request?._id || busyResponseId) {
      return;
    }

    setActionError('');
    setActionSuccess('');
    setBusyResponseId(resp._id);

    try {
      await withdrawDonorResponse(resp.request._id);
      setConfirmWithdrawId('');
      setActionSuccess(
        'Response withdrawn and contact sharing disabled.'
      );
      setRetryCount((prev) => prev + 1);
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to withdraw your response.')
      );
    } finally {
      setBusyResponseId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">My Responses</h1>
          <p className="mt-1 text-sm text-gray-600">
            Review blood requests you have responded to, manage phone-sharing consent, or withdraw interest.
          </p>
        </div>

        <Link to="/donor/requests" className="shrink-0">
          <Button>
            <Search className="h-4 w-4" aria-hidden="true" />
            Find Blood Requests
          </Button>
        </Link>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2]/70 p-4 text-xs leading-relaxed text-[#1F2937] sm:text-sm">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
          aria-hidden="true"
        />
        <p>{disclaimer}</p>
      </div>

      <ErrorMessage title="Action failed" message={actionError} />

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {isLoading ? (
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your responses..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load your responses"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : responses.length === 0 ? (
        <Card>
          <EmptyState
            icon={HeartHandshake}
            title="You have not responded to any requests yet"
            description="Browse active blood requests to express interest and choose whether to share your phone number with the requester."
            action={
              <Link to="/donor/requests">
                <Button>Find Blood Requests</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <p>
              Showing{' '}
              <span className="font-semibold text-[#1F2937]">
                {responses.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#1F2937]">
                {pagination.total}
              </span>{' '}
              response{pagination.total === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <div className="grid gap-4">
            {responses.map((resp) => {
              const req = resp.request;
              const isBusy = busyResponseId === resp._id;
              const isInterested = resp.status === 'INTERESTED';
              const isExpired = req ? isRequestDeadlinePassed(req) : false;
              const isClosed = req ? req.status !== 'PENDING' : false;

              return (
                <Card key={resp._id} className="space-y-4">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {req && (
                          <span className="rounded-lg bg-[#FFF1F2] px-2.5 py-1 text-sm font-bold text-[#B91C1C]">
                            {req.bloodGroup} • {req.unitsRequired} unit
                            {req.unitsRequired === 1 ? '' : 's'}
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            RESPONSE_STATUS_BADGE_MAP[resp.status] || ''
                          }`}
                        >
                          Response: {resp.status}
                        </span>
                        {req && (
                          <>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                REQUEST_STATUS_BADGE_MAP[req.status] || ''
                              }`}
                            >
                              Request: {req.status}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                URGENCY_BADGE_MAP[req.urgency] || ''
                              }`}
                            >
                              {req.urgency}
                            </span>
                          </>
                        )}
                        {isClosed && (
                          <span className="rounded-full border border-gray-300 bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
                            Closed
                          </span>
                        )}
                        {!isClosed && isExpired && (
                          <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                            Expired
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-semibold text-[#1F2937]">
                        {req ? req.hospitalName : 'Blood Request Unavailable'}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600">
                        {req && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                            {req.locality}, {req.city}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                          Responded {formatDateTime(resp.createdAt)}
                        </span>
                        {req && (
                          <span>
                            Required by {formatDateTime(req.requiredBy)}
                          </span>
                        )}
                      </div>

                      {resp.message && (
                        <p className="rounded-lg bg-gray-50 p-2.5 text-xs text-gray-700">
                          Your message: &ldquo;{resp.message}&rdquo;
                        </p>
                      )}

                      <p className="inline-flex items-center gap-1.5 text-xs">
                        {resp.shareContact && isInterested ? (
                          <>
                            <Phone className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                            <span className="font-semibold text-emerald-800">
                              Contact consent enabled — phone shared with request owner
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                            <span className="text-gray-600">
                              Contact hidden — phone number is not shared
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    {req?._id && (
                      <Link to={`/donor/requests/${req._id}`} className="shrink-0">
                        <Button variant="outline" size="sm">
                          View Request
                        </Button>
                      </Link>
                    )}
                  </div>

                  {isInterested && req?._id && (
                    <div className="space-y-3 border-t border-gray-100 pt-3">
                      <div className="flex flex-wrap gap-2.5">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => handleToggleConsent(resp)}
                          disabled={isBusy}
                        >
                          {isBusy
                            ? 'Updating...'
                            : resp.shareContact
                              ? 'Revoke Contact Sharing'
                              : 'Share Contact With Owner'}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setActionError('');
                            setConfirmWithdrawId(resp._id);
                          }}
                          disabled={isBusy}
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Withdraw Response
                        </Button>
                      </div>

                      {confirmWithdrawId === resp._id && (
                        <div
                          role="alertdialog"
                          aria-labelledby={`withdraw-dialog-${resp._id}`}
                          className="space-y-2.5 rounded-xl border border-[#B91C1C]/30 bg-[#FFF1F2] p-3.5"
                        >
                          <h3
                            id={`withdraw-dialog-${resp._id}`}
                            className="text-xs font-semibold text-[#B91C1C]"
                          >
                            Confirm Response Withdrawal
                          </h3>
                          <p className="text-xs text-[#1F2937]">
                            This marks your response as WITHDRAWN, hides your phone number from the request owner, and cannot be reopened.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleConfirmWithdraw(resp)}
                              disabled={isBusy}
                            >
                              {isBusy ? 'Withdrawing...' : 'Confirm Withdraw'}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmWithdrawId('')}
                              disabled={isBusy}
                            >
                              Keep Response
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="My responses pagination"
              className="flex items-center justify-between border-t border-gray-200 pt-4"
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(Math.max(1, page - 1))}
                disabled={pagination.page <= 1 || isLoading}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>

              <span className="text-sm font-medium text-[#1F2937]">
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handlePageChange(Math.min(pagination.totalPages, page + 1))
                }
                disabled={pagination.page >= pagination.totalPages || isLoading}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
