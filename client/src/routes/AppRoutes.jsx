import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import HomePage from '../pages/HomePage';
import OrganisationsPage from '../pages/OrganisationsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import DashboardPlaceholderPage from '../pages/DashboardPlaceholderPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import GuestOnlyRoute from './GuestOnlyRoute';
import { ROLES } from '../utils/auth';

export default function AppRoutes() {
  return (
    <PublicLayout>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/organisations" element={<OrganisationsPage />} />

        {/* Guest-only routes redirect authenticated users to their dashboard */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Protected role-specific dashboards */}
        <Route element={<ProtectedRoute />}>
          <Route element={<RoleRoute allowedRoles={[ROLES.PATIENT]} />}>
            <Route
              path="/patient/dashboard"
              element={<DashboardPlaceholderPage roleTitle="Patient / Requester" />}
            />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.DONOR]} />}>
            <Route
              path="/donor/dashboard"
              element={<DashboardPlaceholderPage roleTitle="Blood Donor" />}
            />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.ORGANISATION]} />}>
            <Route
              path="/organisation/dashboard"
              element={<DashboardPlaceholderPage roleTitle="Organisation" />}
            />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route
              path="/admin/dashboard"
              element={<DashboardPlaceholderPage roleTitle="Administrator" />}
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </PublicLayout>
  );
}
