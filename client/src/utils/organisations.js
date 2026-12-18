import { Building2, Droplets, HeartHandshake } from 'lucide-react';

const TYPE_META = {
  HOSPITAL: {
    label: 'Hospital',
    icon: Building2,
  },
  BLOOD_BANK: {
    label: 'Blood Bank',
    icon: Droplets,
  },
  NGO: {
    label: 'NGO',
    icon: HeartHandshake,
  },
};

export function getOrganisationTypeMeta(type) {
  return (
    TYPE_META[type] || {
      label: type || 'Organisation',
      icon: Building2,
    }
  );
}

export const ORG_STATUS_BADGE_MAP = Object.freeze({
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  REJECTED: 'border-[#DC2626]/30 bg-[#FFF1F2] text-[#B91C1C]',
});

export const ORG_STATUS_EXPLANATIONS = Object.freeze({
  PENDING: {
    title: 'Pending Administrator Review',
    summary:
      'Your organisation profile has been submitted and is awaiting review by a JeevanSetu administrator.',
    directoryVisibility: 'Hidden from the public organisation directory until approved.',
  },
  APPROVED: {
    title: 'Approved for Public Directory',
    summary:
      'Your listing has been reviewed by a platform administrator. Administrator approval confirms directory listing review only and does not imply medical accreditation or guarantee blood availability.',
    directoryVisibility:
      'Visible in the public organisation directory while your account remains active.',
  },
  REJECTED: {
    title: 'Not Approved for Directory Publication',
    summary:
      'Your organisation listing was not approved for public directory publication.',
    directoryVisibility: 'Hidden from the public organisation directory.',
  },
});

export const VERIFICATION_RELEVANT_ORG_FIELDS = Object.freeze([
  'organisationName',
  'organisationType',
  'city',
  'locality',
  'address',
]);
