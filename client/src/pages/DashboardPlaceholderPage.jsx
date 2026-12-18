import { Link, useNavigate } from 'react-router-dom';
import { Building2, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';

export default function DashboardPlaceholderPage({ roleTitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="space-y-6">
      <Card highlight className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B91C1C] px-3 py-0.5 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Role: {user?.role}
            </span>
            <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Development Placeholder
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#1F2937]">
            Welcome, {user?.name || 'User'}
          </h1>
          <p className="text-sm text-gray-700">
            You are signed in to the{' '}
            <strong className="font-semibold text-[#1F2937]">
              {roleTitle} Dashboard
            </strong>
            {user?.city ? ` (${user.city})` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/organisations">
            <Button variant="outline">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Organisation Directory
            </Button>
          </Link>
          <Button variant="secondary" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2.5 text-[#B91C1C]">
          <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#1F2937]">
            Workspace Status
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-gray-600">
          Your authentication session and role-based route protection are active. Role-specific coordination features for the {roleTitle} workspace will be built in the upcoming stages.
        </p>
        <dl className="grid gap-3 pt-2 text-xs text-gray-600 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <dt className="font-medium text-gray-500">Registered Email</dt>
            <dd className="mt-1 font-semibold text-[#1F2937]">{user?.email}</dd>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <dt className="font-medium text-gray-500">Authenticated Role</dt>
            <dd className="mt-1 font-semibold text-[#B91C1C]">{user?.role}</dd>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <dt className="font-medium text-gray-500">Account Status</dt>
            <dd className="mt-1 font-semibold text-[#1F2937]">
              {user?.isActive ? 'Active' : 'Inactive'}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
