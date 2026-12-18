import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathForRole } from '../utils/auth';

const currentYear = new Date().getFullYear();

export default function Footer() {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';

  return (
    <footer className="border-t border-gray-200/90 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3.5 md:col-span-4">
            <BrandLogo to="/" size="sm" showSubtitle />
            <p className="text-sm leading-relaxed text-gray-600">
              Connecting patients, voluntary donors, hospitals, NGOs, and blood
              banks through locality-based discovery and consent-first privacy
              controls.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Platform Navigation
            </h2>
            <ul className="space-y-2.5 text-sm font-medium text-[#202B35]">
              <li>
                <Link
                  to="/"
                  className="transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/organisations"
                  className="transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                >
                  Organisation Directory
                </Link>
              </li>
              {isAuthenticated && user ? (
                <li>
                  <Link
                    to={dashboardPath}
                    className="transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                  >
                    My Dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                    >
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="transition-colors hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
                    >
                      Create Account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="md:col-span-5">
            <div className="rounded-2xl border border-[#A6192E]/18 bg-[#FFF5F3] p-5">
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#A6192E]"
                  aria-hidden="true"
                />
                <div className="space-y-1 text-xs leading-relaxed text-[#202B35]">
                  <p className="font-bold text-[#A6192E]">
                    Coordination Platform Notice
                  </p>
                  <p className="text-gray-700">
                    JeevanSetu is for coordination purposes only. It is not a
                    medical service and does not replace emergency medical care,
                    authorised blood banks, or clinical blood compatibility and
                    donor eligibility testing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-gray-100 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>&copy; {currentYear} JeevanSetu. All rights reserved.</p>
          <p>Privacy-first blood donation &amp; emergency coordination.</p>
        </div>
      </div>
    </footer>
  );
}
