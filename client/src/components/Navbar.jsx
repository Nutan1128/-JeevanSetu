import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Droplet, LayoutDashboard, LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathForRole } from '../utils/auth';

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, isAuthLoading, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  const linkClassName = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] ${
      isActive
        ? 'bg-[#FFF1F2] text-[#B91C1C]'
        : 'text-[#1F2937] hover:bg-[#FFF1F2]/70 hover:text-[#B91C1C]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="inline-flex items-center gap-2.5 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B91C1C] text-white shadow-xs">
            <Droplet className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-[#1F2937]">
            Jeevan<span className="text-[#B91C1C]">Setu</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
          <NavLink to="/" className={linkClassName} end>
            Home
          </NavLink>
          <NavLink to="/organisations" className={linkClassName}>
            Organisations
          </NavLink>

          {!isAuthLoading && isAuthenticated && user ? (
            <>
              <NavLink to={dashboardPath} className={linkClassName}>
                <span className="inline-flex items-center gap-1.5">
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  My Dashboard
                </span>
              </NavLink>

              <div className="ml-2 flex items-center gap-2 border-l border-gray-200 pl-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] px-3 py-1 text-xs font-medium text-[#1F2937]">
                  <User className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
                    {user.role}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-[#1F2937] transition-colors hover:border-[#B91C1C]/40 hover:bg-[#FFF1F2] hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            !isAuthLoading && (
              <>
                <NavLink to="/login" className={linkClassName}>
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="ml-1 rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#991B1B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2"
                >
                  Register
                </NavLink>
              </>
            )
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex items-center justify-center rounded-lg border border-gray-200 p-2 text-[#1F2937] hover:bg-[#FFF1F2] hover:text-[#B91C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] md:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile dropdown navigation */}
      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-gray-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-[#FFF1F2] text-[#B91C1C]'
                    : 'text-[#1F2937] hover:bg-[#FFF1F2]'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/organisations"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-[#FFF1F2] text-[#B91C1C]'
                    : 'text-[#1F2937] hover:bg-[#FFF1F2]'
                }`
              }
            >
              Organisations
            </NavLink>

            {!isAuthLoading && isAuthenticated && user ? (
              <>
                <NavLink
                  to={dashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[#FFF1F2] text-[#B91C1C]'
                        : 'text-[#1F2937] hover:bg-[#FFF1F2]'
                    }`
                  }
                >
                  My Dashboard
                </NavLink>

                <div className="mt-1 flex items-center justify-between rounded-lg border border-gray-200 bg-[#FFF1F2]/60 px-3.5 py-2 text-xs">
                  <span className="font-medium text-[#1F2937]">
                    {user.name}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-semibold text-[#B91C1C]">
                    {user.role}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-[#FFF1F2] hover:text-[#B91C1C]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </>
            ) : (
              !isAuthLoading && (
                <>
                  <NavLink
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-[#FFF1F2] text-[#B91C1C]'
                          : 'text-[#1F2937] hover:bg-[#FFF1F2]'
                      }`
                    }
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-1 rounded-lg bg-[#B91C1C] px-3.5 py-2.5 text-center text-sm font-medium text-white hover:bg-[#991B1B]"
                  >
                    Register
                  </NavLink>
                </>
              )
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
