import api from './api';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 9;

/**
 * Search available potential donor matches via GET /api/donors/matches.
 * Returns only non-contact coordination leads (no email, phone, or address).
 */
export const searchPotentialDonors = async ({
  bloodGroup = '',
  city = '',
  locality = '',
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
  const trimmedBloodGroup =
    typeof bloodGroup === 'string' ? bloodGroup.trim() : '';

  if (trimmedBloodGroup) {
    params.bloodGroup = trimmedBloodGroup;
  }
  if (trimmedCity) {
    params.city = trimmedCity;
  }
  if (trimmedLocality) {
    params.locality = trimmedLocality;
  }

  const response = await api.get('/donors/matches', { params, signal });

  return {
    matches: response.data?.matches || [],
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
    disclaimer: response.data?.disclaimer || '',
    message: response.data?.message || '',
  };
};

/**
 * Retrieve the authenticated DONOR user's own profile via GET /api/donors/profile.
 * Returns null if no DonorProfile exists yet (404).
 */
export const getMyDonorProfile = async ({ signal } = {}) => {
  try {
    const response = await api.get('/donors/profile', { signal });
    return response.data?.profile || null;
  } catch (error) {
    if (error?.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

/**
 * Create or update the logged-in DONOR user's own profile via POST /api/donors/profile.
 */
export const saveMyDonorProfile = async (payload) => {
  const response = await api.post('/donors/profile', payload);
  return {
    profile: response.data?.profile || null,
    message: response.data?.message || 'Donor profile saved successfully',
  };
};

/**
 * Toggle only the logged-in DONOR user's self-reported availability via PATCH /api/donors/availability.
 */
export const updateMyDonorAvailability = async (isAvailable) => {
  const response = await api.patch('/donors/availability', {
    isAvailable: Boolean(isAvailable),
  });
  return {
    profile: response.data?.profile || null,
    message: response.data?.message || 'Availability updated successfully',
  };
};

/**
 * Retrieve paginated responses submitted by the authenticated DONOR via GET /api/donors/responses.
 */
export const getMyDonorResponses = async ({
  page = 1,
  limit = 10,
  requestId = '',
  signal,
} = {}) => {
  const params = { page, limit };
  if (requestId && typeof requestId === 'string' && requestId.trim()) {
    params.requestId = requestId.trim();
  }

  const response = await api.get('/donors/responses', { params, signal });

  return {
    responses: response.data?.responses || [],
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
    disclaimer: response.data?.disclaimer || '',
  };
};
