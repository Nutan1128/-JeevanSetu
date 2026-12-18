import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { getSafeRedirectPath } from '../utils/auth';

export default function ProtectedRoute() {
  const { isAuthenticated, isAuthLoading } = useAuth();
  const location = useLocation();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Verifying your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    const safeFrom = getSafeRedirectPath(location.pathname, '/');
    return <Navigate to="/login" state={{ from: safeFrom }} replace />;
  }

  return <Outlet />;
}
