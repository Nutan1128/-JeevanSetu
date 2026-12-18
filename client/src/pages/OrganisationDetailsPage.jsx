import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
} from 'lucide-react';
import { getOrganisationTypeMeta } from '../utils/organisations';
import { Button, Card, ErrorMessage, LoadingSpinner } from '../components/ui';
import { getApiErrorMessage } from '../services/api';
import { getVerifiedOrganisationById } from '../services/organisationService';

export default function OrganisationDetailsPage() {
  const { id } = useParams();

  const [organisation, setOrganisation] = useState(null);
  const [disclaimer, setDisclaimer] = useState(
    'Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notFoundOrInvalid, setNotFoundOrInvalid] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getVerifiedOrganisationById(id, { signal: controller.signal })
      .then((data) => {
        if (!active) {
          return;
        }
        if (!data.organisation) {
          setNotFoundOrInvalid(true);
          setErrorMessage('This organisation could not be found.');
          return;
        }
        setOrganisation(data.organisation);
        setErrorMessage('');
        setNotFoundOrInvalid(false);
        if (data.disclaimer) {
          setDisclaimer(data.disclaimer);
        }
      })
      .catch((error) => {
        if (!active || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return;
        }
        const status = error?.response?.status;
        if (status === 400 || status === 404) {
          setNotFoundOrInvalid(true);
        }
        setErrorMessage(
          getApiErrorMessage(
            error,
            'Unable to load organisation details. Please try again.'
          )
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
  }, [id, retryCount]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage('');
    setNotFoundOrInvalid(false);
    setRetryCount((prev) => prev + 1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Link
          to="/organisations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Directory
        </Link>
        <Card className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner size="lg" label="Loading organisation details..." />
        </Card>
      </div>
    );
  }

  if (errorMessage || !organisation) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-4">
        <Link
          to="/organisations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Directory
        </Link>

        <ErrorMessage
          title={
            notFoundOrInvalid
              ? 'Organisation unavailable'
              : 'Unable to load organisation details'
          }
          message={errorMessage || 'Verified organisation not found.'}
          onRetry={notFoundOrInvalid ? undefined : handleRetry}
        />

        <div>
          <Link to="/organisations">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Approved Directory
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const typeMeta = getOrganisationTypeMeta(organisation.organisationType);
  const TypeIcon = typeMeta.icon;
  const hasPublishedContact =
    organisation.publishContact === true &&
    (organisation.contactEmail || organisation.contactPhone);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/organisations"
          className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-[#B91C1C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Directory
        </Link>
      </div>

      <Card className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] px-3 py-1 text-xs font-semibold text-[#B91C1C]">
                <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {typeMeta.label}
              </span>
              {organisation.verificationStatus === 'APPROVED' && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin Approved Listing
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
              {organisation.organisationName}
            </h1>

            <p className="inline-flex items-center gap-1.5 text-sm text-gray-600">
              <MapPin className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
              <span>
                {organisation.locality}, {organisation.city}
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
            About Organisation
          </h2>
          <p className="text-sm leading-relaxed text-[#1F2937] sm:text-base">
            {organisation.description ||
              'No additional description has been provided by this organisation.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Location &amp; Address
            </h2>
            <p className="text-sm font-medium text-[#1F2937]">
              {organisation.locality}, {organisation.city}
            </p>
            <p className="text-sm text-gray-600">
              {organisation.address || 'Exact street address not listed.'}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Official Contact Details
            </h2>
            {hasPublishedContact ? (
              <div className="space-y-2 text-sm text-[#1F2937]">
                {organisation.contactEmail && (
                  <p className="flex items-center gap-2 break-all">
                    <Mail className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                    <a
                      href={`mailto:${organisation.contactEmail}`}
                      className="font-medium text-[#B91C1C] hover:underline"
                    >
                      {organisation.contactEmail}
                    </a>
                  </p>
                )}
                {organisation.contactPhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                    <a
                      href={`tel:${organisation.contactPhone}`}
                      className="font-medium text-[#B91C1C] hover:underline"
                    >
                      {organisation.contactPhone}
                    </a>
                  </p>
                )}
              </div>
            ) : (
              <p className="flex items-start gap-2 text-sm text-gray-600">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
                <span>
                  {organisation.publishContact
                    ? 'No official email or phone number has been published yet.'
                    : 'This organisation has chosen not to publish direct contact details in the public directory.'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2] p-4 text-xs leading-relaxed text-[#1F2937] sm:text-sm">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
            aria-hidden="true"
          />
          <p>{disclaimer}</p>
        </div>

        <div className="pt-2">
          <Link to="/organisations">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Directory
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
