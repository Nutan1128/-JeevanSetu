import { Link } from 'react-router-dom';
import { Building2, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
import { Button, Card } from '../components/ui';

const coordinationPillars = [
  {
    icon: Users,
    title: 'Patients & Requesters',
    description:
      'Submit structured blood coordination requests with hospital, urgency, and locality details.',
  },
  {
    icon: HeartHandshake,
    title: 'Voluntary Donors',
    description:
      'Manage availability and express interest with explicit opt-in contact consent.',
  },
  {
    icon: Building2,
    title: 'Organisations & Directory',
    description:
      'Hospitals, NGOs, and blood banks reviewed by platform administrators before public listing.',
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-[#B91C1C]/15 bg-[#FFF1F2]/70 px-6 py-10 sm:px-10 sm:py-14">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#B91C1C]/20 bg-white px-3.5 py-1 text-xs font-semibold text-[#B91C1C]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Development Preview — Temporary Home Page
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            Coordinating Voluntary Blood Support with{' '}
            <span className="text-[#B91C1C]">Clarity and Privacy</span>
          </h1>

          <p className="text-base leading-relaxed text-gray-700 sm:text-lg">
            JeevanSetu connects patients, voluntary donors, hospitals, NGOs, and
            blood banks through a role-based coordination workflow.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/register">
              <Button size="lg">Get Started</Button>
            </Link>
            <Link to="/organisations">
              <Button variant="outline" size="lg">
                Browse Organisations
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="ghost" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="platform-roles-heading" className="space-y-4">
        <h2
          id="platform-roles-heading"
          className="text-xl font-semibold text-[#1F2937]"
        >
          Platform Modules in Progress
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {coordinationPillars.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF1F2] text-[#B91C1C]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold text-[#1F2937]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
