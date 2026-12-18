import api from './api';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 9;

/**
 * Fetch paginated admin-approved, active organisations from GET /api/organisations.
 * Supports AbortController signal to prevent stale responses from overwriting newer filters.
 */
export const getVerifiedOrganisations = async ({
  city = '',
  locality = '',
  organisationType = '',
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  signal,
} = {}) => {
  const params = {
    page,
    limit,
  };

  const trimmedCity = typeof city === 'string' ? city.trim() : '';
  const trimmedLocality = typeof locality === 'string' ? locality.trim() : '';
  const trimmedType =
    typeof organisationType === 'string' ? organisationType.trim().toUpperCase() : '';

  if (trimmedCity) {
    params.city = trimmedCity;
  }
  if (trimmedLocality) {
    params.locality = trimmedLocality;
  }
  if (trimmedType) {
    params.organisationType = trimmedType;
  }

  const response = await api.get('/organisations', { params, signal });
  return {
    organisations: response.data?.organisations || [],
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
    disclaimer: response.data?.disclaimer || '',
  };
};

/**
 * Fetch a single approved, active organisation from GET /api/organisations/:id.
 */
export const getVerifiedOrganisationById = async (id, { signal } = {}) => {
  if (!id || typeof id !== 'string') {
    throw new Error('Invalid organisation identifier.');
  }

  const response = await api.get(`/organisations/${encodeURIComponent(id.trim())}`, {
    signal,
  });

  return {
    organisation: response.data?.organisation || null,
    disclaimer: response.data?.disclaimer || '',
  };
};

/**
 * Retrieve the authenticated ORGANISATION user's own profile via GET /api/organisations/profile.
 * Returns null organisation if no profile has been created yet (404).
 */
export const getMyOrganisationProfile = async ({ signal } = {}) => {
  try {
    const response = await api.get('/organisations/profile', { signal });
    const organisation = response.data?.organisation || null;
    return {
      organisation,
      verificationStatus:
        response.data?.verificationStatus ||
        organisation?.verificationStatus ||
        null,
    };
  } catch (error) {
    if (error?.response?.status === 404) {
      return {
        organisation: null,
        verificationStatus: null,
      };
    }
    throw error;
  }
};

/**
 * Create or update the authenticated ORGANISATION user's own profile via POST /api/organisations/profile.
 * Never sends verificationStatus or user ownership fields.
 */
export const saveMyOrganisationProfile = async (payload) => {
  const response = await api.post('/organisations/profile', payload);
  const organisation = response.data?.organisation || null;
  return {
    organisation,
    verificationStatus: organisation?.verificationStatus || null,
    reverificationRequired: Boolean(response.data?.reverificationRequired),
    message: response.data?.message || 'Organisation profile saved successfully',
  };
};
