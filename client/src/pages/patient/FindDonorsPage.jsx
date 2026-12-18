import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  Users,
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
import { searchPotentialDonors } from '../../services/donorService';
import { BLOOD_GROUPS } from '../../utils/auth';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = {
  bloodGroup: '',
  city: '',
  locality: '',
};

export default function FindDonorsPage() {
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [matches, setMatches] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [disclaimer, setDisclaimer] = useState(
    'Potential donor matches are coordination leads only and do not replace clinical compatibility testing or authorised blood banks.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const requestSequenceRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const currentSequence = ++requestSequenceRef.current;

    searchPotentialDonors({
      ...activeFilters,
      page,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (currentSequence !== requestSequenceRef.current) {
          return;
        }
        setMatches(data.matches);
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
          getApiErrorMessage(error, 'Unable to search potential donors.')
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
  }, [activeFilters, page, retryCount]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setPage(1);
    setActiveFilters({
      bloodGroup: draftFilters.bloodGroup,
      city: draftFilters.city.trim(),
      locality: draftFilters.locality.trim(),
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
    activeFilters.bloodGroup || activeFilters.city || activeFilters.locality
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#202B35]">
            Find Potential Donors
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Search available donors by exact blood group and locality. To coordinate directly, create a blood request so willing donors can respond and share consent.
          </p>
        </div>

        <Link to="/patient/requests/new" className="shrink-0">
          <Button>
            <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
            Create Blood Request
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card padding="p-5">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
          <div className="w-full space-y-1.5">
            <label
              htmlFor="donor-filter-blood-group"
              className="block text-sm font-medium text-[#202B35]"
            >
              Blood Group
            </label>
            <select
              id="donor-filter-blood-group"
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

          <div className="flex flex-wrap gap-2.5">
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
        <p>
          {disclaimer} Donor phone numbers and email addresses are never exposed in search—create a blood request so interested donors can opt in to contact sharing.
        </p>
      </div>

      {/* Results */}
      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Searching potential donors..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not search donors"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : matches.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No matching potential donors found"
            description="No available donors matched your current blood group and locality filters. Create a blood request so eligible donors nearby can respond when available."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {hasActiveFilters && (
                  <Button variant="outline" onClick={handleClearFilters}>
                    Clear Filters
                  </Button>
                )}
                <Link to="/patient/requests/new">
                  <Button>Create Blood Request</Button>
                </Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <p>
              Showing{' '}
              <span className="font-semibold text-[#202B35]">
                {matches.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#202B35]">
                {pagination.total}
              </span>{' '}
              potential donor match{pagination.total === 1 ? '' : 'es'}
            </p>
            <p className="text-xs text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matches.map((donor) => (
              <Card key={donor.donorId} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#FFF5F3] px-3 py-1 text-base font-bold text-[#A6192E]">
                    {donor.bloodGroup}
                  </span>
                  {donor.isAvailable && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Marked Available
                    </span>
                  )}
                </div>

                <div className="space-y-1 text-sm text-gray-700">
                  <p className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                    <span>
                      {[donor.preferredLocality, donor.preferredCity]
                        .filter(Boolean)
                        .join(', ') || 'Preferred locality not specified'}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500">
                    Donor ID: {String(donor.donorId).slice(-6).toUpperCase()}
                  </p>
                </div>
              </Card>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Donor search pagination"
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
