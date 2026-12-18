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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A6192E] hover:underline"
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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A6192E] hover:underline"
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
          className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-semibold text-[#A6192E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Directory
        </Link>
      </div>

      <Card className="space-y-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5F3] px-3 py-1 text-xs font-semibold text-[#A6192E]">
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

            <h1 className="text-2xl font-extrabold tracking-tight text-[#202B35] sm:text-3xl">
              {organisation.organisationName}
            </h1>

            <p className="inline-flex items-center gap-1.5 text-sm text-gray-600">
              <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
              <span>
                {organisation.locality}, {organisation.city}
              </span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
            About Organisation
          </h2>
          <p className="text-sm leading-relaxed text-[#202B35] sm:text-base">
            {organisation.description ||
              'No additional description has been provided by this organisation.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-gray-200/80 bg-[#FAFAF7] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Location &amp; Address
            </h2>
            <p className="text-sm font-semibold text-[#202B35]">
              {organisation.locality}, {organisation.city}
            </p>
            <p className="text-sm text-gray-600">
              {organisation.address || 'Exact street address not listed.'}
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-gray-200/80 bg-[#FAFAF7] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Official Contact Details
            </h2>
            {hasPublishedContact ? (
              <div className="flex flex-col gap-2.5 text-sm text-[#202B35]">
                {organisation.contactEmail && (
                  <a
                    href={`mailto:${organisation.contactEmail}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-semibold text-[#A6192E] transition-colors hover:border-[#A6192E]/35 hover:bg-[#FFF5F3] break-all"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{organisation.contactEmail}</span>
                  </a>
                )}
                {organisation.contactPhone && (
                  <a
                    href={`tel:${organisation.contactPhone}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-semibold text-[#A6192E] transition-colors hover:border-[#A6192E]/35 hover:bg-[#FFF5F3]"
                  >
                    <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{organisation.contactPhone}</span>
                  </a>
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

        <div className="flex items-start gap-3 rounded-2xl border border-[#A6192E]/18 bg-[#FFF5F3] p-4 text-xs leading-relaxed text-[#202B35] sm:text-sm">
          <ShieldAlert
            className="mt-0.5 h-5 w-5 shrink-0 text-[#A6192E]"
            aria-hidden="true"
          />
          <p>{disclaimer}</p>
        </div>

        <div className="pt-1">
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
