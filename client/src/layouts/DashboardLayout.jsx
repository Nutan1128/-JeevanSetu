import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  ClipboardPlus,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/auth';

const ROLE_NAV_ITEMS = {
  [ROLES.PATIENT]: [
    { to: '/patient/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/patient/requests/new', label: 'Create Blood Request', icon: ClipboardPlus, end: true },
    { to: '/patient/requests', label: 'My Requests', icon: ClipboardList, exactMatchExcludeNew: true },
    { to: '/patient/donors', label: 'Find Donors', icon: Search },
    { to: '/organisations', label: 'Organisation Directory', icon: Building2 },
  ],
  [ROLES.DONOR]: [
    { to: '/donor/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/donor/profile', label: 'My Profile', icon: UserCheck, end: true },
    { to: '/donor/requests', label: 'Find Blood Requests', icon: Search },
    { to: '/donor/responses', label: 'My Responses', icon: HeartHandshake, end: true },
    { to: '/organisations', label: 'Organisation Directory', icon: Building2 },
  ],
  [ROLES.ORGANISATION]: [
    { to: '/organisation/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/organisation/profile', label: 'My Organisation', icon: Building2, end: true },
    { to: '/organisation/verification', label: 'Verification Status', icon: ShieldCheck, end: true },
    { to: '/organisation/requests', label: 'Browse Blood Requests', icon: Search },
    { to: '/organisations', label: 'Public Directory', icon: ClipboardList },
  ],
  [ROLES.ADMIN]: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/organisations', label: 'Organisations', icon: Building2, exactNoStatus: true },
    { to: '/admin/organisations?status=PENDING', label: 'Pending Reviews', icon: ShieldAlert },
    { to: '/organisations', label: 'Public Directory', icon: Search },
  ],
};

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = ROLE_NAV_ITEMS[user?.role] || [];

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  };

  const renderNavLink = (item, onItemClick) => {
    const Icon = item.icon;
    const currentStatusParam = new URLSearchParams(location.search).get('status');

    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={onItemClick}
        className={({ isActive }) => {
          let active = isActive;

          if (
            item.exactMatchExcludeNew &&
            location.pathname === '/patient/requests/new'
          ) {
            active = false;
          } else if (item.exactNoStatus) {
            active =
              location.pathname === '/admin/organisations' &&
              (!currentStatusParam || currentStatusParam.toUpperCase() === 'ALL');
          } else if (item.to.includes('?status=')) {
            const targetStatus = new URLSearchParams(item.to.split('?')[1]).get('status');
            active =
              location.pathname === '/admin/organisations' &&
              currentStatusParam?.toUpperCase() === targetStatus?.toUpperCase();
          }

          return `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] ${
            active
              ? 'bg-[#FFF5F3] text-[#A6192E] shadow-2xs ring-1 ring-[#A6192E]/15'
              : 'text-[#202B35] hover:bg-gray-100/80 hover:text-[#A6192E]'
          }`;
        }}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF7] text-[#202B35]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="dashboard-mobile-nav"
              aria-label={mobileMenuOpen ? 'Close workspace menu' : 'Open workspace menu'}
              className="inline-flex items-center justify-center rounded-xl border border-gray-200 p-2 text-[#202B35] hover:bg-[#FFF5F3] hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <BrandLogo to="/" showSubtitle />
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2 rounded-full border border-[#A6192E]/15 bg-[#FFF5F3] px-3 py-1 text-xs sm:inline-flex">
                <User className="h-3.5 w-3.5 text-[#A6192E]" aria-hidden="true" />
                <span className="max-w-[160px] truncate font-semibold text-[#202B35]">
                  {user.name}
                </span>
                <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#A6192E]">
                  {user.role}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#202B35] transition-colors hover:border-[#A6192E]/40 hover:bg-[#FFF5F3] hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav
            id="dashboard-mobile-nav"
            aria-label="Mobile workspace navigation"
            className="border-t border-gray-200 bg-white px-4 py-4 lg:hidden"
          >
            {user && (
              <div className="mb-3 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3] p-3 text-xs">
                <p className="font-bold text-[#202B35]">{user.name}</p>
                <p className="truncate text-gray-600">{user.email}</p>
                <span className="mt-1.5 inline-block rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#A6192E]">
                  {user.role}
                </span>
              </div>
            )}
            <div className="space-y-1">
              {navItems.map((item) =>
                renderNavLink(item, () => setMobileMenuOpen(false))
              )}
            </div>
          </nav>
        )}
      </header>

      {/* Main Workspace Shell */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-22 space-y-5 rounded-2xl border border-gray-200/90 bg-white p-4 shadow-xs">
            {user && (
              <div className="space-y-1 rounded-xl border border-[#A6192E]/15 bg-[#FFF5F3] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#A6192E]">
                  Signed In Account
                </p>
                <p className="truncate text-sm font-bold text-[#202B35]">
                  {user.name}
                </p>
                <p className="truncate text-xs text-gray-600">{user.email}</p>
                <div className="pt-1">
                  <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#A6192E]">
                    {user.role}
                  </span>
                </div>
              </div>
            )}

            <nav aria-label="Dashboard sidebar navigation" className="space-y-1">
              {navItems.map((item) => renderNavLink(item))}
            </nav>

            <div className="border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-[#FFF5F3] hover:text-[#A6192E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6192E]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Page Content */}
        <main className="min-w-0 flex-1">
          {children || <Outlet />}
        </main>
      </div>

      {/* Coordination Notice Footer */}
      <footer className="border-t border-gray-200/90 bg-white">
        <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-4 text-xs leading-relaxed text-gray-600 sm:px-6 lg:px-8">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#A6192E]"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-[#A6192E]">
              Coordination Notice:
            </strong>{' '}
            JeevanSetu is a blood donation coordination platform only. It does
            not confirm clinical compatibility, donor medical eligibility, or
            blood availability, and does not replace emergency medical care or
            authorised blood banks.
          </p>
        </div>
      </footer>
    </div>
  );
}
