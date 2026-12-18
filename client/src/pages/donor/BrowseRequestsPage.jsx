import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Droplets,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Input,
  LoadingSpinner,
} from '../../components/ui';
import { getApiErrorMessage } from '../../services/api';
import { getMyDonorProfile } from '../../services/donorService';
import { browsePendingBloodRequests } from '../../services/requestService';
import { BLOOD_GROUPS } from '../../utils/auth';
import {
  REQUEST_STATUS_BADGE_MAP,
  URGENCY_BADGE_MAP,
  URGENCY_OPTIONS,
  formatDateTime,
} from '../../utils/requests';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = {
  bloodGroup: '',
  city: '',
  locality: '',
  urgency: '',
};

export default function BrowseRequestsPage() {
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [filtersReady, setFiltersReady] = useState(false);
  const [page, setPage] = useState(1);

  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [disclaimer, setDisclaimer] = useState(
    'Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const requestSequenceRef = useRef(0);

  // Prefill filters once from donor profile preferences if present
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyDonorProfile({ signal: controller.signal })
      .then((profile) => {
        if (!active || !profile) {
          return;
        }
        const prefilled = {
          bloodGroup: profile.bloodGroup || '',
          city: profile.preferredCity || '',
          locality: profile.preferredLocality || '',
          urgency: '',
        };
        setDraftFilters(prefilled);
        setActiveFilters(prefilled);
      })
      .catch(() => {
        // Proceed with empty filters if profile lookup fails or does not exist
      })
      .finally(() => {
        if (active) {
          setFiltersReady(true);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!filtersReady) {
      return undefined;
    }

    const controller = new AbortController();
    const currentSequence = ++requestSequenceRef.current;

    browsePendingBloodRequests({
      ...activeFilters,
      page,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (currentSequence !== requestSequenceRef.current) {
          return;
        }
        setRequests(data.requests);
        setPagination(data.pagination);
        if (data.disclaimer) {
          setDisclaimer(data.disclaimer);
        }
        setErrorMessage('');
      })
      .catch((error) => {
        if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        if (currentSequence !== requestSequenceRef.current) {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load open blood requests.')
        );
      })
      .finally(() => {
        if (currentSequence === requestSequenceRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [filtersReady, activeFilters, page, retryCount]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setPage(1);
    setActiveFilters({
      bloodGroup: draftFilters.bloodGroup,
      city: draftFilters.city.trim(),
      locality: draftFilters.locality.trim(),
      urgency: draftFilters.urgency,
    });
    setRetryCount((prev) => prev + 1);
  };

  const handleClearFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setIsLoading(true);
    setErrorMessage('');
    setPage(1);
    setActiveFilters(EMPTY_FILTERS);
    setRetryCount((prev) => prev + 1);
  };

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

  const hasActiveFilters = Boolean(
    activeFilters.bloodGroup ||
      activeFilters.city ||
      activeFilters.locality ||
      activeFilters.urgency
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#202B35]">
          Find Blood Requests
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Browse active, non-expired pending requests. Patient names and private notes are protected and excluded from discovery listings.
        </p>
      </div>

      {/* Filters */}
      <Card padding="p-5">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div className="w-full space-y-1.5">
            <label
              htmlFor="browse-req-blood-group"
              className="block text-sm font-medium text-[#202B35]"
            >
              Blood Group
            </label>
            <select
              id="browse-req-blood-group"
              name="bloodGroup"
              value={draftFilters.bloodGroup}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  bloodGroup: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#202B35] focus:border-[#A6192E] focus:outline-none focus:ring-2 focus:ring-[#A6192E]/30"
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="City"
            name="city"
            type="text"
            maxLength={80}
            placeholder="e.g. Pune"
            value={draftFilters.city}
            onChange={(e) =>
              setDraftFilters((prev) => ({ ...prev, city: e.target.value }))
            }
          />

          <Input
            label="Locality"
            name="locality"
            type="text"
            maxLength={80}
            placeholder="e.g. Kothrud"
            value={draftFilters.locality}
            onChange={(e) =>
              setDraftFilters((prev) => ({ ...prev, locality: e.target.value }))
            }
          />

          <div className="w-full space-y-1.5">
            <label
              htmlFor="browse-req-urgency"
              className="block text-sm font-medium text-[#202B35]"
            >
              Urgency
            </label>
            <select
              id="browse-req-urgency"
              name="urgency"
              value={draftFilters.urgency}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  urgency: e.target.value,
                }))
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#202B35] focus:border-[#A6192E] focus:outline-none focus:ring-2 focus:ring-[#A6192E]/30"
            >
              <option value="">All Urgencies</option>
              {URGENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="flex-1" disabled={isLoading}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleClearFilters}
              disabled={isLoading && !hasActiveFilters}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </form>
      </Card>

      {/* Coordination Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-[#A6192E]/20 bg-[#FFF5F3]/70 p-4 text-xs leading-relaxed text-[#202B35] sm:text-sm">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-[#A6192E]"
          aria-hidden="true"
        />
        <p>{disclaimer}</p>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Searching open blood requests..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load blood requests"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            icon={Droplets}
            title="No active blood requests found"
            description={
              hasActiveFilters
                ? 'No pending, non-expired requests matched your current filters. Try clearing or broadening your search.'
                : 'There are currently no active pending blood requests available.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="secondary" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              ) : null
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
              active request{pagination.total === 1 ? '' : 's'}
            </p>
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((reqItem) => (
              <Card
                key={reqItem._id}
                className="flex h-full flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#FFF5F3] px-3 py-1 text-sm font-bold text-[#A6192E]">
                      {reqItem.bloodGroup} • {reqItem.unitsRequired} unit
                      {reqItem.unitsRequired === 1 ? '' : 's'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          URGENCY_BADGE_MAP[reqItem.urgency] || ''
                        }`}
                      >
                        {reqItem.urgency}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          REQUEST_STATUS_BADGE_MAP[reqItem.status] || ''
                        }`}
                      >
                        {reqItem.status}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-base font-semibold text-[#202B35]">
                      {reqItem.hospitalName}
                    </h2>
                    <p className="inline-flex items-center gap-1.5 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                      <span>
                        {reqItem.locality}, {reqItem.city}
                      </span>
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Required by {formatDateTime(reqItem.requiredBy)}</span>
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-3">
                  <Link
                    to={`/donor/requests/${reqItem._id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#A6192E]/30 bg-[#FFF5F3] px-4 py-2 text-sm font-medium text-[#A6192E] transition-colors hover:bg-[#FFE4E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                  >
                    View &amp; Respond
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Blood requests pagination"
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
