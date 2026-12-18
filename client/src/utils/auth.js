export const TOKEN_STORAGE_KEY = 'jeevansetu_token';

export const ROLES = Object.freeze({
  PATIENT: 'PATIENT',
  DONOR: 'DONOR',
  ORGANISATION: 'ORGANISATION',
  ADMIN: 'ADMIN',
});

export const PUBLIC_ROLES = Object.freeze([
  {
    value: ROLES.PATIENT,
    label: 'Patient / Requester',
    description: 'Create blood coordination requests and view consenting donor responses.',
  },
  {
    value: ROLES.DONOR,
    label: 'Blood Donor',
    description: 'Manage availability, respond to requests, and control contact consent.',
  },
  {
    value: ROLES.ORGANISATION,
    label: 'Organisation',
    description: 'Register a hospital, NGO, or blood bank for admin verification.',
  },
]);

export const BLOOD_GROUPS = Object.freeze([
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
]);

export const ORGANISATION_TYPES = Object.freeze([
  { value: 'HOSPITAL', label: 'Hospital' },
  { value: 'BLOOD_BANK', label: 'Blood Bank' },
  { value: 'NGO', label: 'NGO / Voluntary Group' },
]);

const ROLE_DASHBOARD_MAP = Object.freeze({
  [ROLES.PATIENT]: '/patient/dashboard',
  [ROLES.DONOR]: '/donor/dashboard',
  [ROLES.ORGANISATION]: '/organisation/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
});

export const getDashboardPathForRole = (role) =>
  ROLE_DASHBOARD_MAP[role] || '/';

/**
 * Prevent open redirects by allowing only internal relative paths starting with "/".
 */
export const getSafeRedirectPath = (candidatePath, fallbackPath = '/') => {
  if (typeof candidatePath !== 'string') {
    return fallbackPath;
  }

  const trimmed = candidatePath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallbackPath;
  }

  // Reject scheme-like patterns such as /http:... or control chars
  if (/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return fallbackPath;
  }

  return trimmed;
};
