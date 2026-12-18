import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { Button, Card } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathForRole } from '../utils/auth';

export default function AccessDeniedPage({ requiredRoles = [] }) {
  const { user } = useAuth();
  const ownDashboard = user ? getDashboardPathForRole(user.role) : '/';

  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="space-y-4 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF5F3] text-[#A6192E]">
          <ShieldX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#202B35]">Access Denied</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Your current account role (
          <strong className="font-semibold text-[#202B35]">
            {user?.role || 'Unknown'}
          </strong>
          ) does not have permission to open this workspace
          {requiredRoles.length > 0
            ? ` (requires ${requiredRoles.join(' or ')})`
            : ''}
          .
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {user && (
            <Link to={ownDashboard}>
              <Button>Go to My Dashboard</Button>
            </Link>
          )}
          <Link to="/">
            <Button variant="outline">Return Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
