import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  ClipboardList,
  ClipboardPlus,
  MapPin,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import { getMyBloodRequests } from '../../services/requestService';
import {
  REQUEST_STATUS_BADGE_MAP,
  URGENCY_BADGE_MAP,
  formatDateTime,
  isRequestDeadlinePassed,
} from '../../utils/requests';

const SUMMARY_FETCH_LIMIT = 50;

export default function PatientDashboardPage() {
  const { user } = useAuth();

  const [requests, setRequests] = useState([]);
  const [totalRequests, setTotalRequests] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyBloodRequests({
      page: 1,
      limit: SUMMARY_FETCH_LIMIT,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) {
          return;
        }
        setRequests(data.requests);
        setTotalRequests(data.pagination?.total ?? data.requests.length);
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load your blood requests.')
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
    setErrorMessage('');
    setRetryCount((prev) => prev + 1);
  };

  const isCompleteDataset = totalRequests <= requests.length;
  const pendingCount = isCompleteDataset
    ? requests.filter((r) => r.status === 'PENDING').length
    : null;
  const fulfilledCount = isCompleteDataset
    ? requests.filter((r) => r.status === 'FULFILLED').length
    : null;
  const cancelledCount = isCompleteDataset
    ? requests.filter((r) => r.status === 'CANCELLED').length
    : null;

  const recentRequests = requests.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Compact Action Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#202B35] sm:text-2xl">
            Blood Request Coordination
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Welcome back, {user?.name || 'Patient'}. Create urgent requests and manage willing donor responses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/patient/requests/new">
            <Button size="md">
              <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
              Create Blood Request
            </Button>
          </Link>
          <Link to="/patient/donors">
            <Button variant="secondary" size="md">
              <Search className="h-4 w-4" aria-hidden="true" />
              Find Donors
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[200px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your blood request summary..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load dashboard summary"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : (
        <>
          {/* Compact 4-Metric Strip */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card padding="p-4">
                <p className="text-xs font-medium text-gray-500">Total Requests</p>
                <p className="mt-1 text-2xl font-extrabold text-[#202B35]">
                  {totalRequests}
                </p>
              </Card>

              <Card padding="p-4" className="border-l-4 border-l-amber-500">
                <p className="text-xs font-medium text-gray-500">Open (Pending)</p>
                <p className="mt-1 text-2xl font-extrabold text-amber-700">
                  {pendingCount !== null ? pendingCount : '—'}
                </p>
              </Card>

              <Card padding="p-4" className="border-l-4 border-l-emerald-500">
                <p className="text-xs font-medium text-gray-500">Fulfilled</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                  {fulfilledCount !== null ? fulfilledCount : '—'}
                </p>
              </Card>

              <Card padding="p-4" className="border-l-4 border-l-gray-400">
                <p className="text-xs font-medium text-gray-500">Cancelled</p>
                <p className="mt-1 text-2xl font-extrabold text-gray-600">
                  {cancelledCount !== null ? cancelledCount : '—'}
                </p>
              </Card>
            </div>

            {!isCompleteDataset && (
              <p className="text-xs text-gray-500">
                Account has {totalRequests} total requests; status breakdown is hidden so partial page data is never treated as a total.
              </p>
            )}
          </div>

          {/* 2-Column Request Priority Layout */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Primary Focus: Active & Recent Requests (8 cols) */}
            <div className="lg:col-span-8">
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-[#A6192E]" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-bold text-[#202B35]">
                        Active &amp; Recent Blood Requests
                      </h2>
                      <p className="text-xs text-gray-500">
                        Select any request to track progress and review donor responses.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/patient/requests"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#A6192E] hover:underline"
                  >
                    View all requests
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {recentRequests.length === 0 ? (
                  <EmptyState
                    icon={ClipboardPlus}
                    title="No blood requests created yet"
                    description="Create a coordination request with hospital, locality, and deadline details to receive responses from willing donors."
                    action={
                      <Link to="/patient/requests/new">
                        <Button>Create Blood Request</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="divide-y divide-gray-100">
                    {recentRequests.map((reqItem) => {
                      const expired = isRequestDeadlinePassed(reqItem);
                      return (
                        <div
                          key={reqItem._id}
                          className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF5F3] text-sm font-extrabold text-[#A6192E]">
                              {reqItem.bloodGroup}
                            </span>
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-[#202B35]">
                                  {reqItem.patientName} · {reqItem.unitsRequired} unit
                                  {reqItem.unitsRequired === 1 ? '' : 's'}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                    REQUEST_STATUS_BADGE_MAP[reqItem.status] || ''
                                  }`}
                                >
                                  {reqItem.status}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                    URGENCY_BADGE_MAP[reqItem.urgency] || ''
                                  }`}
                                >
                                  {reqItem.urgency}
                                </span>
                                {expired && (
                                  <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                                    Past Deadline
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-[#A6192E]" aria-hidden="true" />
                                  {reqItem.hospitalName} ({reqItem.locality}, {reqItem.city})
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <CalendarClock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                                  By {formatDateTime(reqItem.requiredBy)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <Link to={`/patient/requests/${reqItem._id}`} className="shrink-0">
                            <Button variant="outline" size="sm">
                              Manage &amp; Responses
                            </Button>
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Secondary Coordination Tools Rail (4 cols) */}
            <div className="space-y-4 lg:col-span-4">
              <Card highlight className="space-y-3">
                <div className="flex items-center gap-2 text-[#A6192E]">
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-[#202B35]">
                    Discover Potential Donors
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-gray-700">
                  Filter available voluntary donors by blood group, city, and locality. Private donor numbers stay hidden unless consented per request.
                </p>
                <Link to="/patient/donors" className="block">
                  <Button variant="secondary" size="sm" className="w-full">
                    Search Potential Donors
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center gap-2 text-[#202B35]">
                  <Building2 className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-[#202B35]">
                    Approved Organisations
                  </h2>
                </div>
                <p className="text-xs leading-relaxed text-gray-600">
                  Browse hospitals, blood banks, and NGOs whose listings passed administrator review.
                </p>
                <Link to="/organisations" className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    Explore Directory
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </Card>

              <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-white p-3.5 text-[11px] leading-relaxed text-gray-600">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>
                  Patient names and notes stay hidden from public donor browsing and appear only to you and authorised administrators.
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
