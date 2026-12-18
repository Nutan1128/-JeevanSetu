import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  ClipboardPlus,
  Droplet,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import heroIllustration from '../assets/hero-coordination.jpg';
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
      'Patients or requesters share essential coordination details such as blood group, units needed, hospital, city, locality, and deadline—while keeping personal names private from public browsing.',
  },
  {
    step: '02',
    icon: Search,
    title: 'Discover potential donors by blood group & locality',
    description:
      'Search available voluntary donors using blood group, city, and locality filters without exposing donor contact numbers in search results.',
  },
  {
    step: '03',
    icon: HeartHandshake,
    title: 'Coordinate with willing donors & organisations',
    description:
      'Donors choose whether to express interest and share phone contact with the request owner, while admin-approved organisations provide local coordination points.',
  },
];

const PLATFORM_SERVICES = [
  {
    icon: Activity,
    title: 'Emergency Blood Request Coordination',
    description:
      'Post structured requests with urgency levels (Standard, Urgent, Critical), track status updates, and receive interest responses from available donors.',
  },
  {
    icon: Droplet,
    title: 'Donor Availability Management',
    description:
      'Voluntary donors control their own profile, preferred coordination locality, availability toggle, and per-request contact sharing consent.',
  },
  {
    icon: MapPin,
    title: 'Locality-Based Donor Discovery',
    description:
      'Case-insensitive city and partial locality filters help connect people nearby for faster coordination leads—subject to clinical screening.',
  },
  {
    icon: Building2,
    title: 'Approved Organisation Directory',
    description:
      'Browse hospitals, blood banks, and NGOs reviewed by platform administrators, with official contact details shown only when published with consent.',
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
    <div className="space-y-16 pb-4">
      {/* A. Hero Section */}
      <section className="overflow-hidden rounded-2xl border border-[#B91C1C]/15 bg-[#FFF1F2]/65 px-6 py-10 sm:px-10 sm:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B91C1C]/20 bg-white px-3.5 py-1 text-xs font-semibold text-[#B91C1C] shadow-xs">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              JeevanSetu Blood Coordination Platform
            </span>

            <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl lg:text-5xl">
              Connecting people.{' '}
              <span className="text-[#B91C1C]">Supporting lives.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
              JeevanSetu helps patients, voluntary blood donors, hospitals, NGOs,
              and blood banks coordinate through locality-based discovery and
              consent-first privacy controls.
            </p>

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

              <Link to="/organisations">
                <Button variant="outline" size="lg">
                  Explore Organisations
                </Button>
              </Link>
            </div>

            <p className="text-xs leading-relaxed text-gray-600">
              Coordination platform only — blood compatibility, donor eligibility,
              and availability must always be verified by an authorised blood
              bank or qualified healthcare professional.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#B91C1C]/15 bg-white p-2 shadow-sm">
              <img
                src={heroIllustration}
                alt="Illustration showing a voluntary donor, a patient, and a hospital connected through blood donation coordination"
                className="h-auto w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* B. How It Works Section */}
      <section aria-labelledby="how-it-works-heading" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
            Coordination Workflow
          </span>
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl"
          >
            How JeevanSetu Works
          </h2>
          <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
            A structured three-step flow built around locality discovery and
            explicit user consent.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#B91C1C]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-bold text-[#B91C1C]/60">
                    Step {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#1F2937]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* C. Platform Services Section */}
      <section aria-labelledby="platform-services-heading" className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
            Core Capabilities
          </span>
          <h2
            id="platform-services-heading"
            className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl"
          >
            Platform Services
          </h2>
          <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
            Designed to keep patient details protected while helping communities
            coordinate quickly.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {PLATFORM_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Card key={service.title} className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#B91C1C]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-[#1F2937]">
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
        className="space-y-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
              Public Directory Preview
            </span>
            <h2
              id="organisation-preview-heading"
              className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl"
            >
              Approved Organisations
            </h2>
            <p className="text-sm leading-relaxed text-gray-600 sm:text-base">
              Hospitals, blood banks, and NGOs appear in the directory only after
              administrator review. Approval confirms platform listing review
              only—not medical accreditation.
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
              description="Approved hospitals, NGOs, and blood banks will appear here once an administrator approves their directory listing."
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
      <section className="rounded-2xl border border-[#B91C1C]/20 bg-[#FFF1F2] px-6 py-10 sm:px-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold text-[#1F2937]">
              Ready to coordinate with JeevanSetu?
            </h2>
            <p className="text-sm leading-relaxed text-gray-700 sm:text-base">
              Register as a patient, voluntary donor, or organisation—or explore
              approved organisations across your city without signing in.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {isAuthenticated && user ? (
              <Link to={getDashboardPathForRole(user.role)}>
                <Button size="lg">
                  Go to My Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <Link to="/register">
                <Button size="lg">
                  Create Account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            )}
            <Link to="/organisations">
              <Button variant="outline" size="lg">
                Explore Organisations
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
