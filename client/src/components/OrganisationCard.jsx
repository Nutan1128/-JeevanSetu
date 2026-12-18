import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { getOrganisationTypeMeta } from '../utils/organisations';
import { Card } from './ui';

export default function OrganisationCard({
  organisation,
  isPreview = false,
  isOwnerAccountActive = true,
}) {
  const typeMeta = getOrganisationTypeMeta(organisation.organisationType);
  const TypeIcon = typeMeta.icon;

  const hasPublishedContact =
    organisation.publishContact === true &&
    (organisation.contactEmail || organisation.contactPhone);

  const isPubliclyAccessible =
    organisation.verificationStatus === 'APPROVED' && isOwnerAccountActive;

  return (
    <Card className="flex h-full flex-col justify-between gap-4 transition-all duration-150 hover:border-[#A6192E]/30 hover:shadow-md">
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5F3] px-3 py-1 text-xs font-semibold text-[#A6192E]">
            <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {typeMeta.label}
          </span>

          {organisation.verificationStatus === 'APPROVED' && (
            <span
              title="Approved by platform administrator for directory listing (not medical accreditation)"
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Approved
            </span>
          )}
        </div>

        <div>
          <h3 className="text-lg font-bold text-[#202B35] break-words">
            {organisation.organisationName}
          </h3>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-gray-600">
            <MapPin className="h-4 w-4 shrink-0 text-[#A6192E]" aria-hidden="true" />
            <span>
              {organisation.locality}, {organisation.city}
            </span>
          </p>
        </div>

        {organisation.description && (
          <p className="line-clamp-3 text-sm leading-relaxed text-gray-600">
            {organisation.description}
          </p>
        )}

        {hasPublishedContact && (
          <div className="space-y-1.5 rounded-xl border border-gray-200/80 bg-[#FAFAF7] p-3.5 text-xs text-gray-700">
            <p className="font-semibold text-[#202B35]">Published Official Contact</p>
            {organisation.contactEmail && (
              <p className="flex items-center gap-2 break-all">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>{organisation.contactEmail}</span>
              </p>
            )}
            {organisation.contactPhone && (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#A6192E]" aria-hidden="true" />
                <span>{organisation.contactPhone}</span>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-gray-100 pt-3.5">
        {!isPreview || isPubliclyAccessible ? (
          <Link
            to={`/organisations/${organisation._id}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#A6192E]/25 bg-[#FFF5F3] px-4 py-2.5 text-sm font-semibold text-[#A6192E] transition-colors hover:bg-[#FFE6E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
          >
            {isPreview ? 'View Live Directory Listing' : 'View Details'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <p className="rounded-xl border border-gray-200 bg-[#FAFAF7] px-3 py-2.5 text-center text-xs font-medium text-gray-600">
            Private preview — public listing link available only while Approved and Active
          </p>
        )}
      </div>
    </Card>
  );
}
