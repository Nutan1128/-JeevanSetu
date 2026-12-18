import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardPlus,
  Droplet,
  HeartHandshake,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import heroHealthcarePhoto from '../assets/hero-healthcare.jpg';
import OrganisationCard from '../components/OrganisationCard';
import {
  Button,
  Card,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
} from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../services/api';
import { getVerifiedOrganisations } from '../services/organisationService';
import { ROLES, getDashboardPathForRole } from '../utils/auth';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: ClipboardPlus,
    title: 'Create a blood request',
    description:
      'Patients or requesters enter blood group, units needed, hospital, city, locality, and deadline while personal names stay private from open browsing.',
  },
  {
    step: '02',
    icon: Search,
    title: 'Discover potential donors by blood group & locality',
    description:
      'Filter available voluntary donors by blood group, city, and neighbourhood without exposing donor phone numbers in search lists.',
  },
  {
    step: '03',
    icon: HeartHandshake,
    title: 'Coordinate with willing donors & organisations',
    description:
      'Donors respond when available and decide per request whether to share contact details, alongside admin-reviewed hospitals, NGOs, and blood banks.',
  },
];

const PLATFORM_SERVICES = [
  {
    icon: Activity,
    title: 'Blood Request Coordination',
    description:
      'Structured request tracking with urgency levels (Standard, Urgent, Critical), deadline visibility, and live response status updates.',
  },
  {
    icon: Search,
    title: 'Locality-Based Donor Discovery',
    description:
      'Case-insensitive city and partial locality filters help surface nearby voluntary donors—always subject to authorised medical screening.',
  },
  {
    icon: Building2,
    title: 'Approved Organisation Directory',
    description:
      'Search hospitals, blood banks, and NGOs reviewed by platform administrators before public listing, with verified location context.',
  },
  {
    icon: Lock,
    title: 'Privacy-Conscious Contact Sharing',
    description:
      'No public leakage of donor phone numbers or patient names. Contact information is shared strictly upon explicit user consent.',
  },
];

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  const [previewOrgs, setPreviewOrgs] = useState([]);
  const [isPreviewLoading, setIsPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getVerifiedOrganisations({
      page: 1,
      limit: 3,
      signal: controller.signal,
    })
      .then((data) => {
        if (!active) {
          return;
        }
        setPreviewOrgs(data.organisations);
        setPreviewError('');
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        setPreviewError(
          getApiErrorMessage(error, 'Unable to load organisation preview.')
        );
      })
      .finally(() => {
        if (active) {
          setIsPreviewLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryCount]);

  const handleRetryPreview = () => {
    setIsPreviewLoading(true);
    setPreviewError('');
    setRetryCount((prev) => prev + 1);
  };

  const requestBloodHref =
    isAuthenticated && user
      ? user.role === ROLES.PATIENT
        ? '/patient/dashboard'
        : getDashboardPathForRole(user.role)
      : '/register?role=PATIENT';

  const becomeDonorHref =
    isAuthenticated && user
      ? user.role === ROLES.DONOR
        ? '/donor/dashboard'
        : getDashboardPathForRole(user.role)
      : '/register?role=DONOR';

  const requestBloodLabel =
    isAuthenticated && user
      ? user.role === ROLES.PATIENT
        ? 'Request Blood'
        : 'Go to My Dashboard'
      : 'Request Blood';

  const becomeDonorLabel =
    isAuthenticated && user
      ? user.role === ROLES.DONOR
        ? 'Donor Dashboard'
        : 'Browse Organisations'
      : 'Become a Donor';

  const finalBecomeDonorTarget =
    isAuthenticated && user && user.role !== ROLES.DONOR
      ? '/organisations'
      : becomeDonorHref;

  return (
    <div className="space-y-20 pb-6">
      {/* A. Hero Section */}
      <section className="overflow-hidden rounded-3xl border border-gray-200/90 bg-white shadow-sm">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="flex flex-col justify-center space-y-6 p-7 sm:p-10 lg:col-span-6 lg:p-12">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#A6192E]/15 bg-[#FFF5F3] px-3.5 py-1.5 text-xs font-semibold text-[#A6192E]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>JeevanSetu Healthcare Coordination</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#202B35] sm:text-4xl lg:text-[2.85rem] lg:leading-[1.12]">
                Connecting people.{' '}
                <span className="text-[#A6192E]">Supporting lives.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-gray-600 sm:text-[1.0625rem]">
                A structured blood donation and emergency coordination platform
                bringing together patients, voluntary donors, hospitals, NGOs,
                and blood banks through locality-based discovery.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={requestBloodHref}>
                <Button size="lg">
                  {requestBloodLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>

              <Link to={finalBecomeDonorTarget}>
                <Button variant="secondary" size="lg">
                  {becomeDonorLabel}
                </Button>
              </Link>

              <Link
                to="/organisations"
                className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-[#202B35] transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
              >
                Explore Organisations
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-3 border-t border-gray-100 pt-5 text-xs text-gray-600 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>Consent-first contact sharing</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>City &amp; locality filtering</span>
              </div>
              <div className="flex items-center gap-2">
                <Droplet className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>Verified directory listings</span>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-gray-500">
              Coordination platform only — blood compatibility, donor medical
              eligibility, and unit availability must always be verified by an
              authorised blood bank or qualified clinician.
            </p>
          </div>

          <div className="relative min-h-[280px] bg-[#FFF5F3] lg:col-span-6 lg:min-h-[500px]">
            <img
              src={heroHealthcarePhoto}
              alt="Healthcare coordinator speaking with a voluntary blood donor and family member inside a sunlit clinical reception area"
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#202B35]/60 to-transparent lg:hidden" />
            <div className="absolute bottom-4 left-4 right-4 rounded-xl border border-white/25 bg-white/92 px-4 py-2.5 text-xs text-[#202B35] shadow-sm backdrop-blur-xs sm:left-6 sm:right-auto sm:max-w-sm">
              <p className="font-semibold text-[#A6192E]">Human-first coordination</p>
              <p className="mt-0.5 text-gray-600">
                Built to support urgent requests with privacy and clear medical disclaimers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* B. How It Works Section */}
      <section aria-labelledby="how-it-works-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A6192E]">
            Coordination Workflow
          </p>
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold tracking-tight text-[#202B35] sm:text-3xl"
          >
            How JeevanSetu Works
          </h2>
          <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
            Three straightforward steps designed around locality discovery and
            explicit donor consent.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.step}
                className="relative flex flex-col justify-between space-y-5 transition-colors hover:border-[#A6192E]/30"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF5F3] text-[#A6192E]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold tracking-widest text-[#A6192E]/70">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#202B35]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-gray-600">
                    {item.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* C. Platform Services Section */}
      <section aria-labelledby="platform-services-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A6192E]">
            Core Capabilities
          </p>
          <h2
            id="platform-services-heading"
            className="text-2xl font-bold tracking-tight text-[#202B35] sm:text-3xl"
          >
            Platform Services
          </h2>
          <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
            Focused tools for patients, voluntary donors, and verified local
            organisations without compromising personal privacy.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {PLATFORM_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Card
                key={service.title}
                className="flex items-start gap-4 transition-colors hover:border-[#A6192E]/30"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF5F3] text-[#A6192E]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-[#202B35]">
                    {service.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-gray-600">
                    {service.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* D. Organisation Directory Preview */}
      <section
        aria-labelledby="organisation-preview-heading"
        className="space-y-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#A6192E]">
              Public Directory Preview
            </p>
            <h2
              id="organisation-preview-heading"
              className="text-2xl font-bold tracking-tight text-[#202B35] sm:text-3xl"
            >
              Approved Organisations
            </h2>
            <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
              Hospitals, blood banks, and NGOs appear here only after platform
              administrator review. Approval confirms directory review only—not
              medical accreditation.
            </p>
          </div>

          <Link to="/organisations" className="shrink-0">
            <Button variant="outline">
              Explore Organisations
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        {isPreviewLoading ? (
          <Card className="flex min-h-[180px] items-center justify-center">
            <LoadingSpinner label="Loading approved organisations..." />
          </Card>
        ) : previewError ? (
          <ErrorMessage
            title="Could not load directory preview"
            message={previewError}
            onRetry={handleRetryPreview}
          />
        ) : previewOrgs.length === 0 ? (
          <Card>
            <EmptyState
              icon={Building2}
              title="No approved organisations listed yet"
              description="Approved hospitals, NGOs, and blood banks will appear here once an administrator reviews and approves their listing."
              action={
                <Link to="/organisations">
                  <Button variant="secondary">Explore Organisations</Button>
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {previewOrgs.map((org) => (
              <OrganisationCard key={org._id} organisation={org} />
            ))}
          </div>
        )}
      </section>

      {/* E. Final Call to Action */}
      <section className="overflow-hidden rounded-3xl bg-[#A6192E] px-7 py-10 text-white shadow-sm sm:px-12 sm:py-12">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to coordinate with JeevanSetu?
            </h2>
            <p className="text-sm leading-relaxed text-[#FFF5F3]/90 sm:text-base">
              Register as a patient, voluntary donor, or healthcare organisation—or
              explore approved listings in your city right away.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            {isAuthenticated && user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button
                  size="lg"
                  className="!bg-white !text-[#A6192E] hover:!bg-[#FFF5F3]"
                >
                  Go to My Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <Link to="/register">
                <Button
                  size="lg"
                  className="!bg-white !text-[#A6192E] hover:!bg-[#FFF5F3]"
                >
                  Create Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            )}
            <Link to="/organisations">
              <Button
                variant="outline"
                size="lg"
                className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10"
              >
                Explore Organisations
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
