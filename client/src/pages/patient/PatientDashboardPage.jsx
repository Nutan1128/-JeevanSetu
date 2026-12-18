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

  // Only compute status breakdowns when all records are present in the response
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

  const recentRequests = requests.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-[#A6192E] px-3 py-0.5 text-xs font-semibold text-white">
            Patient / Requester Workspace
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35]">
            Welcome back, {user?.name || 'Patient'}
          </h1>
          <p className="text-sm text-gray-700">
            Create blood coordination requests, review donor responses, and discover potential donors or approved organisations.
          </p>
        </div>

        <Link to="/patient/requests/new" className="shrink-0">
          <Button size="lg">
            <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
            Create Blood Request
          </Button>
        </Link>
      </Card>

      {/* Request Summary */}
      {isLoading ? (
        <Card className="flex min-h-[140px] items-center justify-center">
          <LoadingSpinner label="Loading your request summary..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load dashboard summary"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : (
        <div className="space-y-2">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total Requests
              </p>
              <p className="mt-2 text-3xl font-bold text-[#202B35]">
                {totalRequests}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                All requests created by your account
              </p>
            </Card>

            <Card padding="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Pending Requests
              </p>
              <p className="mt-2 text-3xl font-bold text-amber-700">
                {pendingCount !== null ? pendingCount : '—'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {pendingCount !== null
                  ? 'Currently open in coordination'
                  : 'Open My Requests to inspect all pages'}
              </p>
            </Card>

            <Card padding="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Fulfilled Requests
              </p>
              <p className="mt-2 text-3xl font-bold text-emerald-700">
                {fulfilledCount !== null ? fulfilledCount : '—'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {fulfilledCount !== null
                  ? 'Marked fulfilled by you or admin'
                  : 'See full paginated history'}
              </p>
            </Card>

            <Card padding="p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Cancelled Requests
              </p>
              <p className="mt-2 text-3xl font-bold text-gray-600">
                {cancelledCount !== null ? cancelledCount : '—'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {cancelledCount !== null
                  ? 'Closed without fulfillment'
                  : 'See full paginated history'}
              </p>
            </Card>
          </div>

          {!isCompleteDataset && (
            <p className="text-xs text-gray-500">
              Your account has {totalRequests} total requests. Status counts are omitted here so partial page data is never shown as a complete total.
            </p>
          )}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#A6192E]">
              <Search className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#202B35]">
                Find Potential Donors
              </h2>
            </div>
            <p className="text-sm text-gray-600">
              Search available voluntary donors by blood group, city, and locality for coordination leads.
            </p>
          </div>
          <div>
            <Link to="/patient/donors">
              <Button variant="secondary">
                Search Potential Donors
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#A6192E]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#202B35]">
                Approved Organisation Directory
              </h2>
            </div>
            <p className="text-sm text-gray-600">
              Explore hospitals, blood banks, and NGOs reviewed by platform administrators across your city.
            </p>
          </div>
          <div>
            <Link to="/organisations">
              <Button variant="outline">
                Explore Organisations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Recent Requests Preview */}
      {!isLoading && !errorMessage && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-[#A6192E]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[#202B35]">
                My Recent Blood Requests
              </h2>
            </div>
            <Link
              to="/patient/requests"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#A6192E] hover:underline"
            >
              View all requests
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {recentRequests.length === 0 ? (
            <EmptyState
              icon={ClipboardPlus}
              title="No blood requests created yet"
              description="Create your first blood request to track status updates and receive responses from willing donors."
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
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#FFF5F3] px-2.5 py-0.5 text-xs font-bold text-[#A6192E]">
                          {reqItem.bloodGroup}
                        </span>
                        <span className="text-sm font-semibold text-[#202B35]">
                          {reqItem.patientName} — {reqItem.unitsRequired} unit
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
                          Required by {formatDateTime(reqItem.requiredBy)}
                        </span>
                      </div>
                    </div>

                    <Link to={`/patient/requests/${reqItem._id}`} className="shrink-0">
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
