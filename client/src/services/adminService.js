import api from './api';

export const ADMIN_STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

/**
 * Fetches paginated organisations for administrator review.
 * @param {{ status?: string, page?: number, limit?: number, signal?: AbortSignal }} params
 */
export async function getAdminOrganisations({
  status,
  page = 1,
  limit = 10,
  signal,
} = {}) {
  const params = {
    page,
    limit,
  };

  if (status && status !== 'ALL') {
    params.status = status;
  }

  const response = await api.get('/admin/organisations', {
    params,
    signal,
  });

  return response.data;
}

/**
 * Fetches exact platform-wide organisation counts using backend pagination totals.
 * @param {{ signal?: AbortSignal }} params
 */
export async function getAdminOrganisationCounts({ signal } = {}) {
  const [allRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
    getAdminOrganisations({ page: 1, limit: 1, signal }),
    getAdminOrganisations({ status: 'PENDING', page: 1, limit: 1, signal }),
    getAdminOrganisations({ status: 'APPROVED', page: 1, limit: 1, signal }),
    getAdminOrganisations({ status: 'REJECTED', page: 1, limit: 1, signal }),
  ]);

  return {
    total: allRes?.pagination?.total ?? 0,
    PENDING: pendingRes?.pagination?.total ?? 0,
    APPROVED: approvedRes?.pagination?.total ?? 0,
    REJECTED: rejectedRes?.pagination?.total ?? 0,
  };
}

/**
 * Updates an organisation's verification status (APPROVED or REJECTED).
 * @param {string} organisationId
 * @param {'APPROVED' | 'REJECTED'} verificationStatus
 */
export async function verifyAdminOrganisation(organisationId, verificationStatus) {
  const response = await api.patch(`/admin/organisations/${organisationId}/verify`, {
    verificationStatus,
  });

  return response.data;
}
