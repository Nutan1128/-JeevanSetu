import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import OrganisationCard from '../../components/OrganisationCard';
import {
  Button,
  Card,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../services/api';
import { getMyOrganisationProfile } from '../../services/organisationService';
import {
  ORG_STATUS_BADGE_MAP,
  ORG_STATUS_EXPLANATIONS,
} from '../../utils/organisations';

const STATUS_ICON_MAP = {
  PENDING: Clock,
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
};

export default function VerificationStatusPage() {
  const { user } = useAuth();

  const [organisation, setOrganisation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMyOrganisationProfile({ signal: controller.signal })
      .then((data) => {
        if (!active) {
          return;
        }
        setOrganisation(data.organisation);
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load verification status.')
        );
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshTick]);

  const handleRefresh = () => {
    if (isRefreshing || isLoading) {
      return;
    }
    setIsRefreshing(true);
    setErrorMessage('');
    setRefreshTick((prev) => prev + 1);
  };

  const status = organisation?.verificationStatus;
  const statusInfo = status ? ORG_STATUS_EXPLANATIONS[status] : null;
  const StatusIcon = status ? STATUS_ICON_MAP[status] || Clock : Clock;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/organisation/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Organisation Overview
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#1F2937]">
            Verification Status
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Track whether your organisation listing is pending review, approved for the public directory, or rejected.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing || isLoading}
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Refresh Status
        </Button>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Checking verification status..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not check verification status"
          message={errorMessage}
          onRetry={handleRefresh}
        />
      ) : !organisation ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-[#1F2937]">
            No Organisation Profile Submitted Yet
          </h2>
          <p className="text-sm text-gray-600">
            Create your organisation profile first so an administrator can review and approve your listing.
          </p>
          <div>
            <Link to="/organisation/profile">
              <Button>
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Create Organisation Profile
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      ORG_STATUS_BADGE_MAP[status] || ''
                    }`}
                  >
                    <StatusIcon className="h-4 w-4" aria-hidden="true" />
                    {status}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-[#1F2937]">
                  {statusInfo?.title || status}
                </h2>
                <p className="text-sm leading-relaxed text-gray-700">
                  {statusInfo?.summary}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Public Directory Visibility
                </p>
                <p className="text-sm font-medium text-[#1F2937]">
                  {statusInfo?.directoryVisibility}
                </p>
                {status === 'APPROVED' && !user?.isActive && (
                  <p className="text-xs font-semibold text-[#B91C1C]">
                    Note: Your user account is currently inactive, so public directory visibility is paused.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Review Workflow
                </p>
                <p className="text-xs leading-relaxed text-gray-700">
                  New organisation profiles begin as <strong>PENDING</strong>. A platform administrator reviews and marks listings as <strong>APPROVED</strong> or <strong>REJECTED</strong>. Updating your organisation name, type, city, locality, or address while <strong>APPROVED</strong> returns your status to <strong>PENDING</strong> for re-review.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2]/70 p-4 text-xs leading-relaxed text-[#1F2937]">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]"
                aria-hidden="true"
              />
              <p>
                Application approval represents a platform administrator&apos;s listing review only. It does not imply medical accreditation, regulatory licensing, or confirmation of blood availability.
              </p>
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-[#1F2937]">
                Directory Listing Preview
              </h2>
              <p className="text-xs text-gray-600">
                {status === 'APPROVED' && user?.isActive
                  ? 'Live preview of how your approved organisation appears in the public directory.'
                  : 'Private preview only — hidden from the public directory while status is ' +
                    status +
                    '.'}
              </p>
            </div>
            <div className="max-w-md">
              <OrganisationCard
                organisation={organisation}
                isPreview
                isOwnerAccountActive={Boolean(user?.isActive)}
              />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
