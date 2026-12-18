import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  X,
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
  ADMIN_STATUS_FILTERS,
  getAdminOrganisations,
  verifyAdminOrganisation,
} from '../../services/adminService';
import {
  ORG_STATUS_BADGE_MAP,
  ORG_STATUS_EXPLANATIONS,
  getOrganisationTypeMeta,
} from '../../utils/organisations';
import { formatDateTime } from '../../utils/requests';

const PAGE_LIMIT = 10;

function normalizeStatusParam(rawStatus) {
  const upper = rawStatus ? rawStatus.toUpperCase() : 'ALL';
  return ADMIN_STATUS_FILTERS.includes(upper) ? upper : 'ALL';
}

export default function AdminOrganisationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStatus = normalizeStatusParam(searchParams.get('status'));
  const reviewQueryId = searchParams.get('review');

  const [page, setPage] = useState(1);
  const [organisations, setOrganisations] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [selectedOrg, setSelectedOrg] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // 'APPROVED' | 'REJECTED' | null
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getAdminOrganisations({
      status: activeStatus,
      page,
      limit: PAGE_LIMIT,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) {
          return;
        }
        const list = data.organisations || [];
        setOrganisations(list);
        setPagination(
          data.pagination || {
            page,
            limit: PAGE_LIMIT,
            total: list.length,
            totalPages: 1,
          }
        );
        setErrorMessage('');

        if (reviewQueryId) {
          const matched = list.find((item) => item._id === reviewQueryId);
          if (matched) {
            setSelectedOrg(matched);
          }
        }
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load organisations for review.')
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
  }, [activeStatus, page, refreshTick, reviewQueryId]);

  const handleStatusFilterChange = (nextStatus) => {
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    setPage(1);
    setSelectedOrg(null);
    setPendingAction(null);

    const nextParams = new URLSearchParams();
    if (nextStatus !== 'ALL') {
      nextParams.set('status', nextStatus);
    }
    setSearchParams(nextParams);
  };

  const handlePageChange = (nextPage) => {
    setIsLoading(true);
    setErrorMessage('');
    setPage(nextPage);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setErrorMessage('');
    setRefreshTick((prev) => prev + 1);
  };

  const openReviewModal = (org) => {
    setSelectedOrg(org);
    setPendingAction(null);
    setActionError('');
  };

  const closeReviewModal = () => {
    if (isSubmitting) {
      return;
    }
    setSelectedOrg(null);
    setPendingAction(null);
    setActionError('');

    if (reviewQueryId) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('review');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleConfirmVerification = async () => {
    if (!selectedOrg || !pendingAction || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setActionError('');

    try {
      const data = await verifyAdminOrganisation(selectedOrg._id, pendingAction);
      const updatedStatus = data?.organisation?.verificationStatus || pendingAction;

      setSuccessMessage(
        `${selectedOrg.organisationName} is now ${updatedStatus}.`
      );
      setPendingAction(null);
      setSelectedOrg(null);

      if (reviewQueryId) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('review');
        setSearchParams(nextParams, { replace: true });
      }

      setIsLoading(true);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'Unable to update organisation verification status.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const filterLabels = {
    ALL: 'All Organisations',
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#202B35]">
            Organisation Management
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Review submitted organisation profiles and manage public directory eligibility.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleRefresh}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh List
        </Button>
      </div>

      {/* Status Filter Tabs */}
      <Card padding="p-3" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter organisations by verification status">
          {ADMIN_STATUS_FILTERS.map((statusOption) => {
            const isSelected = activeStatus === statusOption;
            return (
              <button
                key={statusOption}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleStatusFilterChange(statusOption)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] ${
                  isSelected
                    ? 'bg-[#A6192E] text-white'
                    : 'bg-gray-100 text-[#202B35] hover:bg-[#FFF5F3] hover:text-[#A6192E]'
                }`}
              >
                {filterLabels[statusOption]}
              </button>
            );
          })}
        </div>

        <p className="px-2 text-xs text-gray-600">
          Showing <span className="font-semibold text-[#202B35]">{organisations.length}</span> of{' '}
          <span className="font-semibold text-[#202B35]">{pagination.total}</span> total records
        </p>
      </Card>

      {successMessage ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading organisation records..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load organisations"
          message={errorMessage}
          onRetry={handleRefresh}
        />
      ) : organisations.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title={`No ${activeStatus === 'ALL' ? '' : activeStatus.toLowerCase() + ' '}organisations found`}
            description="There are no organisation listings matching the selected verification status filter."
            action={
              activeStatus !== 'ALL' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleStatusFilterChange('ALL')}
                >
                  Show All Organisations
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-5 py-3.5">Organisation</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Location</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Contact Consent</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {organisations.map((org) => {
                  const typeMeta = getOrganisationTypeMeta(org.organisationType);
                  return (
                    <tr key={org._id} className="hover:bg-gray-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#202B35]">{org.organisationName}</p>
                        {org.user?.name ? (
                          <p className="text-xs text-gray-500">Account: {org.user.name}</p>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-gray-700">{typeMeta?.label}</td>
                      <td className="px-5 py-4 text-gray-700">
                        {org.locality}, {org.city}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            ORG_STATUS_BADGE_MAP[org.verificationStatus] || ''
                          }`}
                        >
                          {org.verificationStatus}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-600">
                        {org.publishContact ? 'Opted in' : 'Private'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openReviewModal(org)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Review
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Card List */}
          <div className="divide-y divide-gray-100 md:hidden">
            {organisations.map((org) => {
              const typeMeta = getOrganisationTypeMeta(org.organisationType);
              return (
                <div key={org._id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#202B35]">{org.organisationName}</p>
                      <p className="text-xs text-gray-600">
                        {typeMeta?.label} • {org.locality}, {org.city}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        ORG_STATUS_BADGE_MAP[org.verificationStatus] || ''
                      }`}
                    >
                      {org.verificationStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-500">
                      Contact directory consent: {org.publishContact ? 'Opted in' : 'Private'}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openReviewModal(org)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Review
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50 px-5 py-3 text-xs text-gray-600">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      )}

      {/* Organisation Review Modal */}
      {selectedOrg ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-organisation-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="review-organisation-title"
                    className="text-lg font-bold text-[#202B35]"
                  >
                    {selectedOrg.organisationName}
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      ORG_STATUS_BADGE_MAP[selectedOrg.verificationStatus] || ''
                    }`}
                  >
                    {selectedOrg.verificationStatus}
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  {getOrganisationTypeMeta(selectedOrg.organisationType)?.label}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReviewModal}
                disabled={isSubmitting}
                aria-label="Close review dialog"
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5 text-sm text-[#202B35]">
              {/* Status Explanation */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-xs text-gray-700">
                <p className="font-semibold text-[#202B35]">
                  Current Listing Status:{' '}
                  {ORG_STATUS_EXPLANATIONS[selectedOrg.verificationStatus]?.title ||
                    selectedOrg.verificationStatus}
                </p>
                <p className="mt-1">
                  {ORG_STATUS_EXPLANATIONS[selectedOrg.verificationStatus]?.summary}
                </p>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Description
                </h3>
                <p className="leading-relaxed text-gray-700">
                  {selectedOrg.description || 'No description provided by this organisation.'}
                </p>
              </div>

              {/* Location & Contacts */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-gray-100 p-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Location & Address
                  </h3>
                  <p className="flex items-start gap-2 text-xs text-gray-700">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
                    <span>
                      {selectedOrg.locality}, {selectedOrg.city}
                      {selectedOrg.address ? (
                        <span className="mt-1 block text-gray-600">{selectedOrg.address}</span>
                      ) : null}
                    </span>
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border border-gray-100 p-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Official Contact Details
                  </h3>
                  <p className="flex items-center gap-2 text-xs text-gray-700">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
                    <span>{selectedOrg.contactEmail || 'Not provided'}</span>
                  </p>
                  <p className="flex items-center gap-2 text-xs text-gray-700">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
                    <span>{selectedOrg.contactPhone || 'Not provided'}</span>
                  </p>
                  <p className="flex items-center gap-2 pt-1 text-xs text-gray-600">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-gray-500" aria-hidden="true" />
                    <span>
                      Directory contact publication:{' '}
                      <strong className="text-[#202B35]">
                        {selectedOrg.publishContact ? 'Enabled (consented)' : 'Disabled (hidden)'}
                      </strong>
                    </span>
                  </p>
                </div>
              </div>

              {/* Account Holder Info (permitted admin fields only) */}
              {selectedOrg.user ? (
                <div className="space-y-2 rounded-xl border border-gray-100 p-3.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Registered Account Details
                  </h3>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-gray-700">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
                      {selectedOrg.user.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-gray-500" aria-hidden="true" />
                      {selectedOrg.user.email}
                    </span>
                    <span>
                      Account:{' '}
                      <strong className="text-[#202B35]">
                        {selectedOrg.user.isActive ? 'Active' : 'Inactive'}
                      </strong>
                    </span>
                  </div>
                  {selectedOrg.createdAt ? (
                    <p className="text-xs text-gray-500">
                      Profile created: {formatDateTime(selectedOrg.createdAt)}
                      {selectedOrg.updatedAt
                        ? ` • Last updated: ${formatDateTime(selectedOrg.updatedAt)}`
                        : ''}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Listing Review Disclaimer */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <p>
                  This verification checks listing completeness for the JeevanSetu coordination directory. Approval does not represent medical accreditation, regulatory licensing, or endorsement of clinical services.
                </p>
              </div>

              {actionError ? (
                <ErrorMessage
                  title="Verification update failed"
                  message={actionError}
                />
              ) : null}

              {/* Confirmation Prompt or Verification Action Controls */}
              {pendingAction ? (
                <div className="space-y-3 rounded-xl border border-[#A6192E]/30 bg-[#FFF5F3] p-4">
                  <p className="text-sm font-semibold text-[#202B35]">
                    Confirm status change to {pendingAction}?
                  </p>
                  <p className="text-xs text-gray-700">
                    {pendingAction === 'APPROVED'
                      ? 'Approved organisations with active user accounts can appear in the public JeevanSetu Organisation Directory.'
                      : 'Rejected organisations are immediately hidden from the public JeevanSetu Organisation Directory.'}
                  </p>
                  {pendingAction === 'APPROVED' ? (
                    <p className="text-xs text-gray-600">
                      Official contact details will{' '}
                      {selectedOrg.publishContact
                        ? 'be shown publicly because the organisation opted in.'
                        : 'remain hidden because the organisation has not enabled contact publication.'}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => {
                        setPendingAction(null);
                        setActionError('');
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={isSubmitting}
                      onClick={handleConfirmVerification}
                    >
                      {isSubmitting
                        ? 'Updating...'
                        : pendingAction === 'APPROVED'
                          ? 'Confirm Approval'
                          : 'Confirm Rejection'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={closeReviewModal}
                  >
                    Close
                  </Button>

                  <div className="flex flex-wrap gap-2.5">
                    {selectedOrg.verificationStatus !== 'REJECTED' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActionError('');
                          setPendingAction('REJECTED');
                        }}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        {selectedOrg.verificationStatus === 'APPROVED'
                          ? 'Revoke / Reject'
                          : 'Reject Organisation'}
                      </Button>
                    ) : null}

                    {selectedOrg.verificationStatus !== 'APPROVED' ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setActionError('');
                          setPendingAction('APPROVED');
                        }}
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        {selectedOrg.verificationStatus === 'REJECTED'
                          ? 'Re-approve Organisation'
                          : 'Approve Organisation'}
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
