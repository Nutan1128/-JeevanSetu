import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Lock,
  Mail,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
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
  getOrganisationTypeMeta,
} from '../../utils/organisations';

export default function OrganisationDashboardPage() {
  const { user } = useAuth();

  const [organisation, setOrganisation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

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
          getApiErrorMessage(error, 'Unable to load your organisation workspace.')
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

  const typeMeta = organisation
    ? getOrganisationTypeMeta(organisation.organisationType)
    : null;
  const statusInfo = organisation
    ? ORG_STATUS_EXPLANATIONS[organisation.verificationStatus] || null
    : null;
  const status = organisation?.verificationStatus;
  const isApproved = status === 'APPROVED';
  const isRejected = status === 'REJECTED';
  const isPubliclyVisible = isApproved && Boolean(user?.isActive);

  return (
    <div className="space-y-6">
      {/* Compact Organisation Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-[#202B35] sm:text-2xl">
              {organisation ? organisation.organisationName : 'Organisation Verification'}
            </h1>
            {typeMeta ? (
              <span className="rounded-full bg-[#FFF5F3] px-2.5 py-0.5 text-xs font-semibold text-[#A6192E]">
                {typeMeta.label}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Welcome back, {user?.name || 'Organisation Representative'}. Track listing review and directory visibility.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/organisation/profile">
            <Button size="md">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {organisation ? 'Manage Profile' : 'Create Profile'}
            </Button>
          </Link>
          <Link to="/organisation/requests">
            <Button variant="outline" size="md">
              <Search className="h-4 w-4" aria-hidden="true" />
              Browse Requests
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[200px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your organisation profile..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load organisation dashboard"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : !organisation ? (
        <Card highlight className="space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#202B35]">
              Create Your Organisation Profile
            </h2>
            <p className="text-sm leading-relaxed text-gray-700">
              Your account does not have an organisation profile yet. Submit your hospital, blood bank, or NGO listing so an administrator can review it for the public JeevanSetu directory.
            </p>
          </div>
          <div>
            <Link to="/organisation/profile">
              <Button>
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Create Profile
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          {/* Central Verification Status & Progress Focal Card */}
          <Card className="space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-base font-bold text-[#202B35]">
                    Listing Verification Progress
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      ORG_STATUS_BADGE_MAP[status] || ''
                    }`}
                  >
                    {status}
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  {statusInfo?.summary ||
                    'Status is controlled exclusively by JeevanSetu administrators.'}
                </p>
              </div>

              <Link to="/organisation/verification" className="shrink-0">
                <Button variant="secondary" size="sm">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Verification Details
                </Button>
              </Link>
            </div>

            {/* 3-Step Status Progress Indicator derived strictly from actual status */}
            <ol className="grid gap-3 md:grid-cols-3">
              <li className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>1. Profile Submitted</span>
                </div>
                <p className="mt-1 text-xs text-emerald-900/80">
                  Organisation details are saved in the coordination platform.
                </p>
              </li>

              <li
                className={`rounded-xl border p-3.5 ${
                  isApproved
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : isRejected
                      ? 'border-red-200 bg-red-50/70'
                      : 'border-amber-200 bg-amber-50/80'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-xs font-bold ${
                    isApproved
                      ? 'text-emerald-900'
                      : isRejected
                        ? 'text-red-900'
                        : 'text-amber-900'
                  }`}
                >
                  {isApproved ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : isRejected ? (
                    <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                  ) : (
                    <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  )}
                  <span>
                    2. Administrator Review:{' '}
                    {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-700">
                  {isApproved
                    ? 'Reviewed for JeevanSetu directory listing (not medical accreditation).'
                    : isRejected
                      ? 'Not currently approved for public directory display.'
                      : 'Awaiting review by an application administrator.'}
                </p>
              </li>

              <li
                className={`rounded-xl border p-3.5 ${
                  isPubliclyVisible
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-gray-200 bg-[#FAFAF7]'
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-xs font-bold ${
                    isPubliclyVisible ? 'text-emerald-900' : 'text-[#202B35]'
                  }`}
                >
                  {isPubliclyVisible ? (
                    <Eye className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-gray-500" aria-hidden="true" />
                  )}
                  <span>
                    3. Public Directory:{' '}
                    {isPubliclyVisible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-600">
                  {isPubliclyVisible
                    ? 'Active and searchable in the public Organisation Directory.'
                    : 'Hidden from public listings until status is Approved and account is active.'}
                </p>
              </li>
            </ol>
          </Card>

          {/* 2-Column Split: Operational Controls + Live Private Preview */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left (7 cols): Profile Settings, Consent & Coordination Links */}
            <div className="space-y-4 lg:col-span-7">
              <Card className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                  <h2 className="text-base font-bold text-[#202B35]">
                    Listing Details &amp; Contact Consent
                  </h2>
                  <Link to="/organisation/profile">
                    <Button variant="outline" size="sm">
                      Edit Organisation Profile
                    </Button>
                  </Link>
                </div>

                <dl className="grid gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF7] p-3.5">
                    <dt className="text-xs font-medium text-gray-500">Location</dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#202B35]">
                      <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                      <span>
                        {organisation.locality}, {organisation.city}
                      </span>
                    </dd>
                  </div>

                  <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF7] p-3.5">
                    <dt className="text-xs font-medium text-gray-500">
                      Contact Publication Preference
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#202B35]">
                      {organisation.publishContact ? (
                        <>
                          <Mail className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          <span>Consent Enabled</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4 text-gray-500" aria-hidden="true" />
                          <span>Private (Not Published)</span>
                        </>
                      )}
                    </dd>
                  </div>
                </dl>

                {statusInfo && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3] p-3.5 text-xs leading-relaxed text-[#202B35]">
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]"
                      aria-hidden="true"
                    />
                    <p>{statusInfo.directoryVisibility}</p>
                  </div>
                )}
              </Card>

              <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-[#202B35]">
                    Open Blood Requests (Read-Only Coordination)
                  </h2>
                  <p className="text-xs leading-relaxed text-gray-600">
                    Search active requests by blood group and locality with private patient identities protected.
                  </p>
                </div>
                <Link to="/organisation/requests" className="shrink-0">
                  <Button variant="secondary" size="sm">
                    Browse Requests
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </Card>
            </div>

            {/* Right (5 cols): Private Directory Listing Preview */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-600">
                  Private Directory Preview
                </h2>
                <Link
                  to="/organisations"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#A6192E] hover:underline"
                >
                  Open Directory
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <OrganisationCard
                organisation={organisation}
                isPreview
                isOwnerAccountActive={Boolean(user?.isActive)}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
