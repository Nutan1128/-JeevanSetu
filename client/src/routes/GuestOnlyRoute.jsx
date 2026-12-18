import { Navigate, Outlet } from 'react-router-dom';
import { LoadingSpinner } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathForRole } from '../utils/auth';

export default function GuestOnlyRoute() {
  const { user, isAuthenticated, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" label="Checking session..." />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
