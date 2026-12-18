import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  Lock,
  Mail,
  Search,
  ShieldAlert,
  ShieldCheck,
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

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-[#A6192E] px-3 py-0.5 text-xs font-semibold text-white">
            Organisation Workspace
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35]">
            Welcome back, {user?.name || 'Organisation Representative'}
          </h1>
          <p className="text-sm text-gray-700">
            Manage your organisation profile, track administrator verification status, control contact publication consent, and browse open blood coordination requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/organisation/profile">
            <Button size="lg">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {organisation ? 'Manage Profile' : 'Create Profile'}
            </Button>
          </Link>
          <Link to="/organisation/requests">
            <Button variant="outline" size="lg">
              <Search className="h-4 w-4" aria-hidden="true" />
              Browse Requests
            </Button>
          </Link>
        </div>
      </Card>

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
        <Card className="space-y-4 border-[#A6192E]/25 bg-[#FFF5F3]/50">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[#202B35]">
              Create Your Organisation Profile
            </h2>
            <p className="text-sm text-gray-700">
              Your account does not have an organisation profile yet. Submit your hospital, blood bank, or NGO profile for administrator review so it can appear in the JeevanSetu directory once approved.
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
          {/* Organisation Summary */}
          <Card className="space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-[#202B35]">
                    {organisation.organisationName}
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      ORG_STATUS_BADGE_MAP[organisation.verificationStatus] || ''
                    }`}
                  >
                    {organisation.verificationStatus}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  {typeMeta?.label} • {organisation.locality}, {organisation.city}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link to="/organisation/profile">
                  <Button variant="secondary" size="sm">
                    Edit Organisation Profile
                  </Button>
                </Link>
                <Link to="/organisation/verification">
                  <Button variant="outline" size="sm">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Verification Details
                  </Button>
                </Link>
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                <dt className="text-xs font-medium text-gray-500">
                  Organisation Type
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#202B35]">
                  {typeMeta?.label}
                </dd>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                <dt className="text-xs font-medium text-gray-500">
                  City &amp; Locality
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#202B35]">
                  {organisation.locality}, {organisation.city}
                </dd>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                <dt className="text-xs font-medium text-gray-500">
                  Verification Status
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#202B35]">
                  {organisation.verificationStatus}
                </dd>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                <dt className="text-xs font-medium text-gray-500">
                  Contact Publication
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
              <div className="flex items-start gap-2.5 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3]/60 p-3.5 text-xs leading-relaxed text-[#202B35]">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#A6192E]">
                    {statusInfo.title}
                  </p>
                  <p className="mt-0.5 text-gray-700">
                    {statusInfo.directoryVisibility}
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Directory Listing Preview */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#202B35]">
                  Private Directory Listing Preview
                </h2>
                <p className="text-xs text-gray-600">
                  {organisation.verificationStatus === 'APPROVED' && user?.isActive
                    ? 'Your organisation is currently approved and active in the public directory.'
                    : 'Private preview only — your listing is currently hidden from the public directory until approved by an administrator.'}
                </p>
              </div>
              <Link to="/organisations">
                <Button variant="outline" size="sm">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  Open Public Directory
                </Button>
              </Link>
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

      {/* Quick Coordination Links */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#A6192E]">
              <Search className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#202B35]">
                Browse Blood Requests
              </h2>
            </div>
            <p className="text-sm text-gray-600">
              View active, non-expired blood coordination requests across cities and localities (read-only view with private patient fields protected).
            </p>
          </div>
          <div>
            <Link to="/organisation/requests">
              <Button variant="secondary">
                Browse Blood Requests
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#A6192E]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#202B35]">
                Verification &amp; Review Workflow
              </h2>
            </div>
            <p className="text-sm text-gray-600">
              Check your current review status and understand which profile updates trigger administrator re-verification.
            </p>
          </div>
          <div>
            <Link to="/organisation/verification">
              <Button variant="outline">
                Check Verification Status
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
