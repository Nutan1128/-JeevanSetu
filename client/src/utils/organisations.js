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
