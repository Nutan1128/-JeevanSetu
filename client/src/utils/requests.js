export const URGENCY_OPTIONS = Object.freeze([
  { value: 'STANDARD', label: 'Standard' },
  { value: 'URGENT', label: 'Urgent' },
  { value: 'CRITICAL', label: 'Critical' },
]);

export const URGENCY_BADGE_MAP = Object.freeze({
  STANDARD: 'border-gray-200 bg-gray-100 text-gray-700',
  URGENT: 'border-amber-200 bg-amber-50 text-amber-800',
  CRITICAL: 'border-[#DC2626]/30 bg-[#FFF1F2] text-[#B91C1C]',
});

export const REQUEST_STATUS_BADGE_MAP = Object.freeze({
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  FULFILLED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  CANCELLED: 'border-gray-200 bg-gray-100 text-gray-700',
});

export const RESPONSE_STATUS_BADGE_MAP = Object.freeze({
  INTERESTED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  WITHDRAWN: 'border-gray-200 bg-gray-100 text-gray-600',
});

export const isRequestDeadlinePassed = (request, nowMs = Date.now()) => {
  if (!request?.requiredBy) {
    return false;
  }
  const requiredTime = new Date(request.requiredBy).getTime();
  if (Number.isNaN(requiredTime)) {
    return false;
  }
  return request.status === 'PENDING' && requiredTime <= nowMs;
};

export const formatDateTime = (isoDate) => {
  if (!isoDate) {
    return '—';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

export const getMinLocalDateTimeValue = () => {
  const now = new Date(Date.now() + 5 * 60 * 1000);
  const offsetMinutes = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offsetMinutes * 60 * 1000);
  return local.toISOString().slice(0, 16);
};
