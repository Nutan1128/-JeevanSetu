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
        limit: 8,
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
      accentClass: 'text-[#202B35] bg-gray-100',
    },
    {
      label: 'Pending Reviews',
      value: counts.PENDING,
      icon: Clock,
      to: '/admin/organisations?status=PENDING',
      accentClass: 'text-amber-800 bg-amber-50',
    },
    {
      label: 'Approved',
      value: counts.APPROVED,
      icon: CheckCircle2,
      to: '/admin/organisations?status=APPROVED',
      accentClass: 'text-emerald-800 bg-emerald-50',
    },
    {
      label: 'Rejected',
      value: counts.REJECTED,
      icon: XCircle,
      to: '/admin/organisations?status=REJECTED',
      accentClass: 'text-[#A6192E] bg-[#FFF5F3]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Administrative Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-gray-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#A6192E]">
            Administrator Workspace
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#202B35] sm:text-2xl">
            Directory Verification Queue
          </h1>
          <p className="mt-0.5 text-xs text-gray-600">
            Signed in as {user?.name || 'Administrator'} — manage listing approvals and status transitions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
          <Link to="/admin/organisations">
            <Button size="sm">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              All Organisations
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <Card className="flex min-h-[220px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading organisation counts and review queue..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load administrator overview"
          message={errorMessage}
          onRetry={handleRefresh}
        />
      ) : (
        <>
          {/* Compact 4-Count Administration Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {statCards.map((stat) => {
              const Icon = stat.icon;
              return (
                <Link key={stat.label} to={stat.to} className="group block">
                  <Card padding="p-4" className="h-full transition-colors group-hover:border-[#A6192E]/40">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-gray-500">{stat.label}</p>
                        <p className="mt-1 text-2xl font-extrabold text-[#202B35]">{stat.value}</p>
                      </div>
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${stat.accentClass}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          {/* Information-Dense Pending Verification Queue */}
          <Card padding="p-0" className="overflow-hidden">
            <div className="flex flex-col justify-between gap-3 border-b border-gray-200 bg-gray-50/70 px-5 py-3.5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-[#202B35]">
                  Pending Verification Queue ({counts.PENDING})
                </h2>
                <p className="text-xs text-gray-600">
                  Review details and approve or reject organisations directly from the management view.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to="/admin/organisations?status=PENDING">
                  <Button variant="outline" size="sm">
                    Open Full Queue
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </div>

            {pendingPreview.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ShieldCheck}
                  title="No pending organisation reviews"
                  description="All submitted organisation profiles have been reviewed. Use the directory filters to audit approved or rejected listings."
                  action={
                    <Link to="/admin/organisations">
                      <Button variant="outline" size="sm">
                        Manage All Organisations
                      </Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <>
                {/* Desktop Compact Triage Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead className="border-b border-gray-200 bg-white text-xs font-bold uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="px-5 py-3">Organisation</th>
                        <th className="px-5 py-3">Type</th>
                        <th className="px-5 py-3">Location</th>
                        <th className="px-5 py-3">Submitted</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {pendingPreview.map((org) => {
                        const typeMeta = getOrganisationTypeMeta(org.organisationType);
                        return (
                          <tr key={org._id} className="hover:bg-[#FAFAF7]">
                            <td className="px-5 py-3">
                              <p className="font-semibold text-[#202B35]">
                                {org.organisationName}
                              </p>
                              {org.user?.name ? (
                                <p className="text-xs text-gray-500">Rep: {org.user.name}</p>
                              ) : null}
                            </td>
                            <td className="px-5 py-3 text-xs font-medium text-gray-700">
                              {typeMeta?.label}
                            </td>
                            <td className="px-5 py-3 text-xs text-gray-700">
                              {org.locality}, {org.city}
                            </td>
                            <td className="px-5 py-3 text-xs text-gray-500">
                              {org.createdAt ? formatDateTime(org.createdAt) : '—'}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                  ORG_STATUS_BADGE_MAP[org.verificationStatus] || ''
                                }`}
                              >
                                {org.verificationStatus}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <Link to={`/admin/organisations?status=PENDING&review=${org._id}`}>
                                <Button variant="secondary" size="sm">
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  Review
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile List */}
                <div className="divide-y divide-gray-100 md:hidden">
                  {pendingPreview.map((org) => {
                    const typeMeta = getOrganisationTypeMeta(org.organisationType);
                    return (
                      <div key={org._id} className="flex items-center justify-between gap-3 p-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-[#202B35]">
                              {org.organisationName}
                            </p>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                ORG_STATUS_BADGE_MAP[org.verificationStatus] || ''
                              }`}
                            >
                              {org.verificationStatus}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">
                            {typeMeta?.label} • {org.locality}, {org.city}
                          </p>
                        </div>
                        <Link
                          to={`/admin/organisations?status=PENDING&review=${org._id}`}
                          className="shrink-0"
                        >
                          <Button variant="secondary" size="sm">
                            Review
                          </Button>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          {/* Compact Scope & Audit Shortcuts */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p>
                <strong>Review Scope:</strong> Approval controls directory visibility only and does not verify clinical accreditation or government licensing.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3 font-semibold text-[#A6192E]">
              <Link to="/admin/organisations?status=APPROVED" className="hover:underline">
                Audit Approved ({counts.APPROVED})
              </Link>
              <Link to="/admin/organisations?status=REJECTED" className="hover:underline">
                Audit Rejected ({counts.REJECTED})
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
