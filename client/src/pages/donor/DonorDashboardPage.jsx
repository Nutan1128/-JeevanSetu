import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  HeartHandshake,
  Lock,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  UserCheck,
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
  getMyDonorProfile,
  getMyDonorResponses,
  updateMyDonorAvailability,
} from '../../services/donorService';
import {
  REQUEST_STATUS_BADGE_MAP,
  RESPONSE_STATUS_BADGE_MAP,
  formatDateTime,
  isRequestDeadlinePassed,
} from '../../utils/requests';

export default function DonorDashboardPage() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [responses, setResponses] = useState([]);
  const [totalResponses, setTotalResponses] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [availabilitySuccess, setAvailabilitySuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      getMyDonorProfile({ signal: controller.signal }),
      getMyDonorResponses({ page: 1, limit: 5, signal: controller.signal }),
    ])
      .then(([profileData, responsesData]) => {
        if (!active) {
          return;
        }
        setProfile(profileData);
        setResponses(responsesData.responses);
        setTotalResponses(
          responsesData.pagination?.total ?? responsesData.responses.length
        );
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'Unable to load your donor workspace.')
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

  const handleToggleAvailability = async () => {
    if (!profile || isTogglingAvailability) {
      return;
    }

    const previousAvailability = profile.isAvailable;
    const nextAvailability = !previousAvailability;

    setAvailabilityError('');
    setAvailabilitySuccess('');
    setIsTogglingAvailability(true);
    setProfile((prev) => (prev ? { ...prev, isAvailable: nextAvailability } : prev));

    try {
      const result = await updateMyDonorAvailability(nextAvailability);
      if (result.profile) {
        setProfile(result.profile);
      }
      setAvailabilitySuccess(
        nextAvailability
          ? 'Your availability is now marked as Available for coordination.'
          : 'Your availability is now marked as Unavailable.'
      );
    } catch (error) {
      // Restore prior state on API failure
      setProfile((prev) =>
        prev ? { ...prev, isAvailable: previousAvailability } : prev
      );
      setAvailabilityError(
        getApiErrorMessage(error, 'Unable to update availability. Prior status restored.')
      );
    } finally {
      setIsTogglingAvailability(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <span className="inline-block rounded-full bg-[#A6192E] px-3 py-0.5 text-xs font-semibold text-white">
            Blood Donor Workspace
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35]">
            Welcome back, {user?.name || 'Donor'}
          </h1>
          <p className="text-sm text-gray-700">
            Manage your donor profile and self-reported availability, browse open blood requests, and control contact-sharing consent.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/donor/requests">
            <Button size="lg">
              <Search className="h-4 w-4" aria-hidden="true" />
              Find Blood Requests
            </Button>
          </Link>
          <Link to="/donor/profile">
            <Button variant="outline" size="lg">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              {profile ? 'Update Profile' : 'Create Profile'}
            </Button>
          </Link>
        </div>
      </Card>

      {isLoading ? (
        <Card className="flex min-h-[200px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading your donor profile and responses..." />
        </Card>
      ) : errorMessage ? (
        <ErrorMessage
          title="Could not load donor dashboard"
          message={errorMessage}
          onRetry={handleRetry}
        />
      ) : (
        <>
          {/* Donor Profile & Availability Summary */}
          {!profile ? (
            <Card className="space-y-4 border-[#A6192E]/25 bg-[#FFF5F3]/50">
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#202B35]">
                  Complete Your Donor Profile
                </h2>
                <p className="text-sm text-gray-700">
                  You have not set up a donor profile yet. Create your profile with your reported blood group and preferred locality so patients can discover your coordination availability and you can respond to requests.
                </p>
              </div>
              <div>
                <Link to="/donor/profile">
                  <Button>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Create Donor Profile
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="space-y-4">
              <div className="flex flex-col justify-between gap-4 border-b border-gray-100 pb-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-[#202B35]">
                    My Donor Profile Summary
                  </h2>
                  <p className="text-xs text-gray-600">
                    Self-reported profile details used for locality discovery. Clinical eligibility is always confirmed by an authorised blood bank.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.isAvailable}
                    onClick={handleToggleAvailability}
                    disabled={isTogglingAvailability}
                    className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] disabled:cursor-not-allowed disabled:opacity-60 ${
                      profile.isAvailable
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        : 'border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        profile.isAvailable ? 'bg-emerald-600' : 'bg-gray-500'
                      }`}
                    />
                    {isTogglingAvailability
                      ? 'Saving...'
                      : profile.isAvailable
                        ? 'Available (Click to Pause)'
                        : 'Unavailable (Click to Enable)'}
                  </button>

                  <Link to="/donor/profile">
                    <Button variant="outline" size="sm">
                      Edit Profile
                    </Button>
                  </Link>
                </div>
              </div>

              <ErrorMessage
                title="Availability update failed"
                message={availabilityError}
              />

              {availabilitySuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>{availabilitySuccess}</span>
                </div>
              )}

              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                  <dt className="text-xs font-medium text-gray-500">
                    Reported Blood Group
                  </dt>
                  <dd className="mt-1 text-xl font-bold text-[#A6192E]">
                    {profile.bloodGroup}
                  </dd>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                  <dt className="text-xs font-medium text-gray-500">
                    Availability Status
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[#202B35]">
                    {profile.isAvailable ? 'Available' : 'Unavailable'}
                  </dd>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                  <dt className="text-xs font-medium text-gray-500">
                    Preferred Location
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-[#202B35]">
                    {[profile.preferredLocality, profile.preferredCity]
                      .filter(Boolean)
                      .join(', ') || 'Not specified'}
                  </dd>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
                  <dt className="text-xs font-medium text-gray-500">
                    Total Responses Submitted
                  </dt>
                  <dd className="mt-1 text-xl font-bold text-[#202B35]">
                    {totalResponses}
                  </dd>
                </div>
              </dl>

              <div className="flex items-start gap-2.5 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3]/60 p-3 text-xs text-gray-700">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>
                  Availability and blood group are self-reported coordination settings only and do not confirm medical eligibility or compatibility.
                </span>
              </div>
            </Card>
          )}

          {/* Quick Actions */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#A6192E]">
                  <Search className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#202B35]">
                    Browse Open Blood Requests
                  </h2>
                </div>
                <p className="text-sm text-gray-600">
                  Discover active, non-expired blood requests filtered by blood group, city, locality, and urgency.
                </p>
              </div>
              <div>
                <Link to="/donor/requests">
                  <Button variant="secondary">
                    Find Blood Requests
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </Card>

            <Card className="flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#A6192E]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#202B35]">
                    Approved Organisation Directory
                  </h2>
                </div>
                <p className="text-sm text-gray-600">
                  Explore hospitals, blood banks, and NGOs reviewed by platform administrators.
                </p>
              </div>
              <div>
                <Link to="/organisations">
                  <Button variant="outline">
                    Explore Organisations
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </Card>
          </div>

          {/* Recent Responses Preview */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <HeartHandshake className="h-5 w-5 text-[#A6192E]" aria-hidden="true" />
                <h2 className="text-lg font-semibold text-[#202B35]">
                  My Recent Responses
                </h2>
              </div>
              <Link
                to="/donor/responses"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#A6192E] hover:underline"
              >
                Manage all responses
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {responses.length === 0 ? (
              <EmptyState
                icon={HeartHandshake}
                title="No responses submitted yet"
                description="When you express interest in an open blood request, your response and contact-sharing preference will appear here."
                action={
                  <Link to="/donor/requests">
                    <Button>Browse Open Requests</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-gray-100">
                {responses.map((resp) => {
                  const req = resp.request;
                  const expired = req ? isRequestDeadlinePassed(req) : false;
                  return (
                    <div
                      key={resp._id}
                      className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {req && (
                            <span className="rounded-md bg-[#FFF5F3] px-2.5 py-0.5 text-xs font-bold text-[#A6192E]">
                              {req.bloodGroup}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-[#202B35]">
                            {req
                              ? `${req.hospitalName} (${req.unitsRequired} unit${
                                  req.unitsRequired === 1 ? '' : 's'
                                })`
                              : 'Blood Request'}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              RESPONSE_STATUS_BADGE_MAP[resp.status] || ''
                            }`}
                          >
                            {resp.status}
                          </span>
                          {req && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                REQUEST_STATUS_BADGE_MAP[req.status] || ''
                              }`}
                            >
                              Request: {req.status}
                            </span>
                          )}
                          {expired && (
                            <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                              Past Deadline
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                          {req && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#A6192E]" aria-hidden="true" />
                              {req.locality}, {req.city}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                            Responded {formatDateTime(resp.createdAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {resp.shareContact && resp.status === 'INTERESTED' ? (
                              <>
                                <Phone className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                                <span className="text-emerald-800 font-medium">
                                  Phone shared with owner
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                                <span>Phone hidden</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {req?._id && (
                        <Link to={`/donor/requests/${req._id}`} className="shrink-0">
                          <Button variant="outline" size="sm">
                            View Request
                          </Button>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
