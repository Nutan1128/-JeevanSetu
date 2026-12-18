import { Link } from 'react-router-dom';
import { Droplet, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathForRole } from '../utils/auth';

const currentYear = new Date().getFullYear();

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';

  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B91C1C] text-white">
                <Droplet className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight text-[#1F2937]">
                Jeevan<span className="text-[#B91C1C]">Setu</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-gray-600">
              Connecting patients, voluntary donors, hospitals, NGOs, and blood
              banks through locality-based discovery and consent-first coordination.
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Platform Navigation
            </h2>
            <ul className="space-y-2 text-sm text-[#1F2937]">
              <li>
                <Link
                  to="/"
                  className="hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/organisations"
                  className="hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  Organisation Directory
                </Link>
              </li>
              {isAuthenticated && user ? (
                <li>
                  <Link
                    to={dashboardPath}
                    className="hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                  >
                    My Dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                    >
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                    >
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2] p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-[#1F2937]">
                <strong className="font-semibold text-[#B91C1C]">
                  Coordination Platform Notice:
                </strong>{' '}
                JeevanSetu is for coordination purposes only. It is not a medical
                service and does not replace emergency medical care, authorised
                blood banks, or clinical blood compatibility and donor eligibility
                testing.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-gray-100 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>&copy; {currentYear} JeevanSetu. All rights reserved.</p>
          <p>Privacy-first blood donation &amp; emergency coordination.</p>
        </div>
      </div>
    </footer>
  );
}
