import api from './api';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

/**
 * Create a new blood request for the authenticated PATIENT.
 * Requester ID is always derived on the server from req.user._id.
 */
export const createBloodRequest = async (payload) => {
  const response = await api.post('/requests', payload);
  return {
    request: response.data?.request || null,
    disclaimer: response.data?.disclaimer || '',
    message: response.data?.message || 'Blood request created successfully',
  };
};

/**
 * Fetch paginated blood requests created by the logged-in PATIENT.
 */
export const getMyBloodRequests = async ({
  page = DEFAULT_PAGE,
  limit = DEFAULT_LIMIT,
  signal,
} = {}) => {
  const response = await api.get('/requests/my', {
    params: { page, limit },
    signal,
  });

  return {
    requests: response.data?.requests || [],
    pagination: response.data?.pagination || {
      page,
      limit,
      total: 0,
      totalPages: 1,
    },
  };
};

/**
 * Fetch a single blood request by ID (owner receives full details).
 */
export const getBloodRequestById = async (id, { signal } = {}) => {
  if (!id || typeof id !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const response = await api.get(`/requests/${encodeURIComponent(id.trim())}`, {
    signal,
  });

  return {
    request: response.data?.request || null,
    disclaimer: response.data?.disclaimer || '',
  };
};

/**
 * Fetch donor responses for a specific blood request (owner or ADMIN).
 */
export const getBloodRequestResponses = async (id, { signal } = {}) => {
  if (!id || typeof id !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const response = await api.get(
    `/requests/${encodeURIComponent(id.trim())}/responses`,
    { signal }
  );

  return {
    responses: response.data?.responses || [],
    count: response.data?.count ?? 0,
    disclaimer: response.data?.disclaimer || '',
  };
};

/**
 * Update a blood request status (FULFILLED or CANCELLED).
 */
export const updateBloodRequestStatus = async (id, status) => {
  if (!id || typeof id !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const response = await api.patch(
    `/requests/${encodeURIComponent(id.trim())}/status`,
    { status }
  );

  return {
    request: response.data?.request || null,
    message: response.data?.message || 'Status updated successfully',
  };
};

/**
 * Browse active, non-expired PENDING blood requests via GET /api/requests.
 * Returns only privacy-safe coordination fields.
 */
export const browsePendingBloodRequests = async ({
  bloodGroup = '',
  city = '',
  locality = '',
  urgency = '',
  page = DEFAULT_PAGE,
  limit = 9,
  signal,
} = {}) => {
  const params = { page, limit };

  if (typeof bloodGroup === 'string' && bloodGroup.trim()) {
    params.bloodGroup = bloodGroup.trim();
  }
  if (typeof city === 'string' && city.trim()) {
    params.city = city.trim();
  }
  if (typeof locality === 'string' && locality.trim()) {
    params.locality = locality.trim();
  }
  if (typeof urgency === 'string' && urgency.trim()) {
    params.urgency = urgency.trim().toUpperCase();
  }

  const response = await api.get('/requests', { params, signal });

  return {
    requests: response.data?.requests || [],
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
 * Submit donor interest for a PENDING blood request via POST /api/requests/:id/respond.
 */
export const respondToBloodRequest = async (
  id,
  { message = '', shareContact = false } = {}
) => {
  if (!id || typeof id !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const payload = {
    shareContact: Boolean(shareContact),
  };

  if (typeof message === 'string' && message.trim()) {
    payload.message = message.trim();
  }

  const response = await api.post(
    `/requests/${encodeURIComponent(id.trim())}/respond`,
    payload
  );

  return {
    response: response.data?.response || null,
    disclaimer: response.data?.disclaimer || '',
    message: response.data?.message || 'Response submitted successfully',
  };
};

/**
 * Update or revoke donor contact-sharing consent without withdrawing interest.
 */
export const updateDonorResponseConsent = async (requestId, shareContact) => {
  if (!requestId || typeof requestId !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const response = await api.patch(
    `/requests/${encodeURIComponent(requestId.trim())}/respond`,
    { shareContact: Boolean(shareContact) }
  );

  return {
    response: response.data?.response || null,
    message: response.data?.message || 'Contact sharing preference updated',
  };
};

/**
 * Withdraw the logged-in donor's response (also revokes contact sharing).
 */
export const withdrawDonorResponse = async (requestId) => {
  if (!requestId || typeof requestId !== 'string') {
    throw new Error('Invalid blood request identifier.');
  }

  const response = await api.patch(
    `/requests/${encodeURIComponent(requestId.trim())}/respond`,
    { status: 'WITHDRAWN' }
  );

  return {
    response: response.data?.response || null,
    message: response.data?.message || 'Response withdrawn successfully',
  };
};
