import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import AccessDeniedPage from '../pages/AccessDeniedPage';
import { getSafeRedirectPath } from '../utils/auth';

export default function RoleRoute({ allowedRoles = [] }) {
  const { user, isAuthenticated, isAuthLoading } = useAuth();
  const location = useLocation();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Checking workspace permissions..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const safeFrom = getSafeRedirectPath(location.pathname, '/');
    return <Navigate to="/login" state={{ from: safeFrom }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <AccessDeniedPage requiredRoles={allowedRoles} />;
  }

  return <Outlet />;
}
