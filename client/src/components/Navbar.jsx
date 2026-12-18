import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, User, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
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
    `rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] ${
      isActive
        ? 'bg-[#FFF5F3] text-[#A6192E]'
        : 'text-[#202B35] hover:bg-[#FFF5F3]/80 hover:text-[#A6192E]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo
          to="/"
          showSubtitle
          onClick={() => setMobileMenuOpen(false)}
        />

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1.5 md:flex">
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
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A6192E]/15 bg-[#FFF5F3] px-3 py-1 text-xs font-medium text-[#202B35]">
                  <User className="h-3.5 w-3.5 text-[#A6192E]" aria-hidden="true" />
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#A6192E]">
                    {user.role}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#202B35] transition-colors hover:border-[#A6192E]/40 hover:bg-[#FFF5F3] hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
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
                  className="ml-1.5 rounded-xl bg-[#A6192E] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#8B1325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] focus-visible:ring-offset-2"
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
          className="inline-flex items-center justify-center rounded-xl border border-gray-200 p-2 text-[#202B35] hover:bg-[#FFF5F3] hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] md:hidden"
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
          className="border-t border-gray-200 bg-white px-4 py-3.5 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  isActive
                    ? 'bg-[#FFF5F3] text-[#A6192E]'
                    : 'text-[#202B35] hover:bg-[#FFF5F3]'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/organisations"
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  isActive
                    ? 'bg-[#FFF5F3] text-[#A6192E]'
                    : 'text-[#202B35] hover:bg-[#FFF5F3]'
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
                    `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive
                        ? 'bg-[#FFF5F3] text-[#A6192E]'
                        : 'text-[#202B35] hover:bg-[#FFF5F3]'
                    }`
                  }
                >
                  My Dashboard
                </NavLink>

                <div className="mt-1 flex items-center justify-between rounded-xl border border-gray-200 bg-[#FFF5F3]/70 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-[#202B35]">
                    {user.name}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-bold text-[#A6192E]">
                    {user.role}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#202B35] hover:bg-[#FFF5F3] hover:text-[#A6192E]"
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
                      `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                        isActive
                          ? 'bg-[#FFF5F3] text-[#A6192E]'
                          : 'text-[#202B35] hover:bg-[#FFF5F3]'
                      }`
                    }
                  >
                    Login
                  </NavLink>
                  <NavLink
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-1 rounded-xl bg-[#A6192E] px-3.5 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#8B1325]"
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
