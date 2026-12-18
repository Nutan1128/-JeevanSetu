import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Droplet,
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
      {/* Compact Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#202B35] sm:text-2xl">
            Donor Coordination Hub
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Welcome back, {user?.name || 'Donor'}. Control your self-reported availability and respond to open requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/donor/requests">
            <Button size="md">
              <Search className="h-4 w-4" aria-hidden="true" />
              Find Blood Requests
            </Button>
          </Link>
          <Link to="/donor/profile">
            <Button variant="outline" size="md">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              {profile ? 'Edit Profile' : 'Create Profile'}
            </Button>
          </Link>
        </div>
      </div>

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
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column (4 cols): Donor Profile Card + Availability Switch */}
          <div className="space-y-4 lg:col-span-4">
            {!profile ? (
              <Card highlight className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#A6192E] text-white">
                  <Droplet className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-[#202B35]">
                    Complete Your Donor Profile
                  </h2>
                  <p className="text-xs leading-relaxed text-gray-700">
                    Add your reported blood group and preferred coordination locality so you can respond to open requests.
                  </p>
                </div>
                <Link to="/donor/profile" className="block">
                  <Button className="w-full" size="sm">
                    Create Donor Profile
                  </Button>
                </Link>
              </Card>
            ) : (
              <Card className="space-y-5">
                {/* Distinctive Compact Blood Group + Location Header */}
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#A6192E]/20 bg-[#FFF5F3]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Group
                    </span>
                    <span className="text-2xl font-extrabold leading-tight text-[#A6192E]">
                      {profile.bloodGroup}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Preferred Location
                    </p>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-[#202B35]">
                      <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                      <span className="truncate">
                        {[profile.preferredLocality, profile.preferredCity]
                          .filter(Boolean)
                          .join(', ') || 'Not specified'}
                      </span>
                    </p>
                    <p className="text-xs text-gray-500">
                      Submitted responses: <strong className="text-[#202B35]">{totalResponses}</strong>
                    </p>
                  </div>
                </div>

                {/* Prominent Availability Control */}
                <div className="space-y-2.5 rounded-2xl border border-gray-200 bg-[#FAFAF7] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Coordination Availability
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        profile.isAvailable
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {profile.isAvailable ? 'Available' : 'Paused'}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.isAvailable}
                    onClick={handleToggleAvailability}
                    disabled={isTogglingAvailability}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] disabled:cursor-not-allowed disabled:opacity-60 ${
                      profile.isAvailable
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        : 'border-gray-300 bg-white text-[#202B35] hover:bg-gray-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          profile.isAvailable ? 'bg-emerald-600' : 'bg-gray-400'
                        }`}
                      />
                      {isTogglingAvailability
                        ? 'Saving...'
                        : profile.isAvailable
                          ? 'Available for Requests'
                          : 'Currently Unavailable'}
                    </span>
                    <span className="text-xs underline">
                      {profile.isAvailable ? 'Pause' : 'Enable'}
                    </span>
                  </button>

                  <ErrorMessage
                    title="Availability update failed"
                    message={availabilityError}
                  />

                  {availabilitySuccess && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <span>{availabilitySuccess}</span>
                    </div>
                  )}
                </div>

                <Link to="/donor/profile" className="block">
                  <Button variant="outline" size="sm" className="w-full">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Update Donor Profile
                  </Button>
                </Link>

                {/* Clinical Eligibility Disclaimer */}
                <div className="flex items-start gap-2 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3] p-3 text-[11px] leading-relaxed text-gray-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                  <span>
                    Availability and blood group are self-reported coordination settings only and do not confirm medical eligibility or clinical compatibility.
                  </span>
                </div>
              </Card>
            )}
          </div>

          {/* Right Column (8 cols): Find Open Requests Priority + Recent Responses */}
          <div className="space-y-5 lg:col-span-8">
            <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#202B35]">
                  Open Blood Requests Near You
                </h2>
                <p className="text-xs leading-relaxed text-gray-700">
                  Browse active requests by blood group, city, locality, and urgency. Choose per request whether to share your phone number.
                </p>
              </div>
              <Link to="/donor/requests" className="shrink-0">
                <Button size="md">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Browse Requests
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </Card>

            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <HeartHandshake className="h-5 w-5 text-[#A6192E]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#202B35]">
                    My Recent Responses
                  </h2>
                </div>
                <Link
                  to="/donor/responses"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#A6192E] hover:underline"
                >
                  Manage all responses
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {responses.length === 0 ? (
                <EmptyState
                  icon={HeartHandshake}
                  title="No responses submitted yet"
                  description="When you express interest in an open blood request, your response and contact-sharing preference will appear here."
                  action={
                    <Link to="/donor/requests">
                      <Button variant="secondary" size="sm">
                        Find Open Requests
                      </Button>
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
                              <span className="rounded-md bg-[#FFF5F3] px-2.5 py-0.5 text-xs font-extrabold text-[#A6192E]">
                                {req.bloodGroup}
                              </span>
                            )}
                            <span className="text-sm font-bold text-[#202B35]">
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
                              {formatDateTime(resp.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {resp.shareContact && resp.status === 'INTERESTED' ? (
                                <>
                                  <Phone className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                                  <span className="font-medium text-emerald-800">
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
          </div>
        </div>
      )}
    </div>
  );
}
