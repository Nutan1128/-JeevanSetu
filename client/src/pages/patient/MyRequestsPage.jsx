import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ClipboardPlus,
  MapPin,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/ui';
import { getApiErrorMessage } from '../../services/api';
import { getMyBloodRequests } from '../../services/requestService';
import {
  REQUEST_STATUS_BADGE_MAP,
  URGENCY_BADGE_MAP,
  formatDateTime,
  isRequestDeadlinePassed,
} from '../../utils/requests';

const PAGE_SIZE = 10;

export default function MyRequestsPage() {
  const [page, setPage] = useState(1);
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyBloodRequests({
      page,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) {
          return;
        }
        setRequests(data.requests);
        setPagination(data.pagination);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#202B35]">
            My Blood Requests
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Track request statuses, deadlines, and responses from willing donors.
          </p>
        </div>

        <Link to="/patient/requests/new" className="shrink-0">
          <Button>
            <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
            Create Blood Request
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your blood requests..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load your requests"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            icon={ClipboardList}
            title="No blood requests found"
            description="You have not created any blood requests yet. Submit a new request whenever you need donor coordination."
            action={
              <Link to="/patient/requests/new">
                <Button>Create Blood Request</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <p>
              Showing{' '}
              <span className="font-semibold text-[#202B35]">
                {requests.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#202B35]">
                {pagination.total}
              </span>{' '}
              request{pagination.total === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <div className="grid gap-4">
            {requests.map((reqItem) => {
              const expired = isRequestDeadlinePassed(reqItem);
              return (
                <Card
                  key={reqItem._id}
                  className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#FFF5F3] px-3 py-1 text-sm font-bold text-[#A6192E]">
                        {reqItem.bloodGroup}
                      </span>
                      <span className="text-base font-semibold text-[#202B35]">
                        {reqItem.patientName}
                      </span>
                      <span className="text-sm text-gray-600">
                        ({reqItem.unitsRequired} unit
                        {reqItem.unitsRequired === 1 ? '' : 's'})
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          REQUEST_STATUS_BADGE_MAP[reqItem.status] || ''
                        }`}
                      >
                        {reqItem.status}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          URGENCY_BADGE_MAP[reqItem.urgency] || ''
                        }`}
                      >
                        {reqItem.urgency}
                      </span>
                      {expired && (
                        <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          Required-By Date Passed
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-[#A6192E]" aria-hidden="true" />
                        {reqItem.hospitalName} — {reqItem.locality}, {reqItem.city}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="h-4 w-4 text-gray-400" aria-hidden="true" />
                        Required by {formatDateTime(reqItem.requiredBy)}
                      </span>
                    </div>
                  </div>

                  <Link to={`/patient/requests/${reqItem._id}`} className="shrink-0">
                    <Button variant="secondary">
                      View Details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </Card>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="My blood requests pagination"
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

              <span className="text-sm font-medium text-[#202B35]">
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
