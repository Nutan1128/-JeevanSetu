import { Building2 } from 'lucide-react';
import { Card, EmptyState } from '../components/ui';

export default function OrganisationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
          Development Placeholder
        </span>
        <h1 className="mt-1 text-2xl font-bold text-[#1F2937]">
          Verified Organisation Directory
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          This page will connect to <code className="text-[#B91C1C]">GET /api/organisations</code> in an upcoming stage.
        </p>
      </div>

      <Card>
        <EmptyState
          icon={Building2}
          title="Organisation directory coming soon"
          description="Admin-approved hospitals, NGOs, and blood banks will be listed here once the directory UI stage is implemented."
        />
      </Card>
    </div>
  );
}
