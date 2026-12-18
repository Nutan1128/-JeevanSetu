import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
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
import {
  getAdminOrganisationCounts,
  getAdminOrganisations,
} from '../../services/adminService';
import {
  ORG_STATUS_BADGE_MAP,
  getOrganisationTypeMeta,
} from '../../utils/organisations';
import { formatDateTime } from '../../utils/requests';

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [counts, setCounts] = useState({
    total: 0,
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
  });
  const [pendingPreview, setPendingPreview] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      getAdminOrganisationCounts({ signal: controller.signal }),
      getAdminOrganisations({
        status: 'PENDING',
        page: 1,
        limit: 5,
        signal: controller.signal,
      }),
    ])
      .then(([countsData, pendingData]) => {
        if (!active) {
          return;
        }
        setCounts(countsData);
        setPendingPreview(pendingData.organisations || []);
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load administrator overview data.')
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
  }, [refreshTick]);

  const handleRefresh = () => {
    setIsLoading(true);
    setErrorMessage('');
    setRefreshTick((prev) => prev + 1);
  };

  const statCards = [
    {
      label: 'Total Organisations',
      value: counts.total,
      icon: Building2,
      to: '/admin/organisations',
      accentClass: 'bg-gray-100 text-[#202B35]',
    },
    {
      label: 'Pending Reviews',
      value: counts.PENDING,
      icon: Clock,
      to: '/admin/organisations?status=PENDING',
      accentClass: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Approved',
      value: counts.APPROVED,
      icon: CheckCircle2,
      to: '/admin/organisations?status=APPROVED',
      accentClass: 'bg-emerald-50 text-emerald-800',
    },
    {
      label: 'Rejected',
      value: counts.REJECTED,
      icon: XCircle,
      to: '/admin/organisations?status=REJECTED',
      accentClass: 'bg-red-50 text-[#A6192E]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-[#A6192E] px-3 py-0.5 text-xs font-semibold text-white">
            Administrator Workspace
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35]">
            Welcome back, {user?.name || 'Administrator'}
          </h1>
          <p className="text-sm text-gray-700">
            Review hospital, blood bank, and NGO listings before they appear in the public JeevanSetu Organisation Directory.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/admin/organisations?status=PENDING">
            <Button size="lg">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Review Pending
            </Button>
          </Link>
          <Link to="/admin/organisations">
            <Button variant="outline" size="lg">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              All Organisations
            </Button>
          </Link>
        </div>
      </Card>

      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading organisation metrics and review queue..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load administrator overview"
          message={errorMessage}
          onRetry={handleRefresh}
        />
      ) : (
        <>
          {/* Header actions for overview counts */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#202B35]">
                Organisation Verification Summary
              </h2>
              <p className="text-xs text-gray-600">
                Counts reflect current database totals across all verification statuses.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
          </div>

          {/* Summary Count Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <Link key={stat.label} to={stat.to} className="group block">
                  <Card className="h-full transition-colors group-hover:border-[#A6192E]/40">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-gray-600">{stat.label}</p>
                        <p className="text-3xl font-bold text-[#202B35]">{stat.value}</p>
                      </div>
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${stat.accentClass}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A6192E]">
                      View list
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </p>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Pending Review Queue Preview */}
          <Card className="space-y-4">
            <div className="flex flex-col justify-between gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-[#202B35]">
                  Pending Verification Queue
                </h2>
                <p className="text-xs text-gray-600">
                  Organisations awaiting administrator listing review ({counts.PENDING} pending).
                </p>
              </div>
              <Link to="/admin/organisations?status=PENDING">
                <Button variant="outline" size="sm">
                  Open Review Queue
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Link>
            </div>

            {pendingPreview.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No pending organisation reviews"
                description="All submitted organisation profiles have been reviewed. Check the full directory management view to inspect approved or rejected listings."
                action={
                  <Link to="/admin/organisations">
                    <Button variant="outline" size="sm">
                      Manage All Organisations
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {pendingPreview.map((org) => {
                  const typeMeta = getOrganisationTypeMeta(org.organisationType);
                  return (
                    <div
                      key={org._id}
                      className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#202B35]">
                            {org.organisationName}
                          </p>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              ORG_STATUS_BADGE_MAP[org.verificationStatus] || ''
                            }`}
                          >
                            {org.verificationStatus}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600">
                          {typeMeta?.label} • {org.locality}, {org.city}
                          {org.createdAt ? ` • Submitted ${formatDateTime(org.createdAt)}` : ''}
                        </p>
                      </div>

                      <Link
                        to={`/admin/organisations?status=PENDING&review=${org._id}`}
                        className="shrink-0"
                      >
                        <Button variant="secondary" size="sm">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Review
                        </Button>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Governance Notice */}
          <Card className="border-amber-200 bg-amber-50/70">
            <div className="flex items-start gap-3 text-xs leading-relaxed text-amber-950">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Listing Review Scope</p>
                <p>
                  Administrator approval controls directory visibility within JeevanSetu and verifies submitted profile details for coordination purposes only. It does not certify medical accreditation, government licensing, or clinical blood bank compliance.
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
