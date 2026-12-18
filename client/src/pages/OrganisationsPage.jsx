import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import OrganisationCard from '../components/OrganisationCard';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  Input,
  LoadingSpinner,
} from '../components/ui';
import { getApiErrorMessage } from '../services/api';
import { getVerifiedOrganisations } from '../services/organisationService';
import { ORGANISATION_TYPES } from '../utils/auth';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = {
  city: '',
  locality: '',
  organisationType: '',
};

export default function OrganisationsPage() {
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [organisations, setOrganisations] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [disclaimer, setDisclaimer] = useState(
    'Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.'
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const requestSequenceRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const currentSequence = ++requestSequenceRef.current;

    getVerifiedOrganisations({
      ...activeFilters,
      page,
      limit: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((data) => {
        if (currentSequence !== requestSequenceRef.current) {
          return;
        }
        setOrganisations(data.organisations);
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
          getApiErrorMessage(error, 'Unable to load the organisation directory.')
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
    const nextFilters = {
      city: draftFilters.city.trim(),
      locality: draftFilters.locality.trim(),
      organisationType: draftFilters.organisationType,
    };
    setIsLoading(true);
    setErrorMessage('');
    setPage(1);
    setActiveFilters(nextFilters);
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
    activeFilters.city || activeFilters.locality || activeFilters.organisationType
  );

  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="rounded-3xl border border-gray-200/90 bg-white p-6 shadow-xs sm:p-8">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5F3] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#A6192E]">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            Public Coordination Directory
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35] sm:text-3xl">
            Approved Organisation Directory
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-gray-600 sm:text-base">
            Browse hospitals, blood banks, and NGOs whose listings have been
            reviewed by a JeevanSetu administrator. Search by city, locality, or
            organisation type without signing in.
          </p>
        </div>

        {/* Filter Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="mt-6 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2 lg:grid-cols-4 lg:items-end"
        >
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
            placeholder="e.g. Deccan"
            value={draftFilters.locality}
            onChange={(e) =>
              setDraftFilters((prev) => ({ ...prev, locality: e.target.value }))
            }
          />

          <div className="w-full space-y-1.5">
            <label
              htmlFor="filter-organisation-type"
              className="block text-sm font-medium text-[#202B35]"
            >
              Organisation Type
            </label>
            <select
              id="filter-organisation-type"
              name="organisationType"
              value={draftFilters.organisationType}
              onChange={(e) =>
                setDraftFilters((prev) => ({
                  ...prev,
                  organisationType: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-[#202B35] transition-colors focus:border-[#A6192E] focus:outline-none focus:ring-2 focus:ring-[#A6192E]/25"
            >
              <option value="">All Types</option>
              {ORGANISATION_TYPES.map((typeOption) => (
                <option key={typeOption.value} value={typeOption.value}>
                  {typeOption.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" className="flex-1" disabled={isLoading}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleClearFilters}
              disabled={
                isLoading &&
                !hasActiveFilters &&
                !draftFilters.city &&
                !draftFilters.locality &&
                !draftFilters.organisationType
              }
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </form>
      </div>

      {/* Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#A6192E]/18 bg-[#FFF5F3] p-4 text-xs leading-relaxed text-[#202B35] sm:text-sm">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-[#A6192E]"
          aria-hidden="true"
        />
        <p>{disclaimer}</p>
      </div>

      {/* Directory Content */}
      {isLoading ? (
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading approved organisations..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load organisations"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : organisations.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title={
              hasActiveFilters
                ? 'No matching organisations found'
                : 'No approved organisations listed yet'
            }
            description={
              hasActiveFilters
                ? 'No approved, active organisations matched your current city, locality, or type filters. Try broadening or clearing your filters.'
                : 'Approved hospitals, blood banks, and NGOs will appear here once reviewed by a platform administrator.'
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
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
            <p>
              Showing{' '}
              <span className="font-semibold text-[#202B35]">
                {organisations.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#202B35]">
                {pagination.total}
              </span>{' '}
              approved organisation{pagination.total === 1 ? '' : 's'}
            </p>
            <p className="text-xs font-medium text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {organisations.map((org) => (
              <OrganisationCard key={org._id} organisation={org} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Organisation directory pagination"
              className="flex items-center justify-between border-t border-gray-200 pt-5"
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

              <span className="text-sm font-semibold text-[#202B35]">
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
