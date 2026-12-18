import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import HomePage from '../pages/HomePage';
import OrganisationsPage from '../pages/OrganisationsPage';
import OrganisationDetailsPage from '../pages/OrganisationDetailsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import PatientDashboardPage from '../pages/patient/PatientDashboardPage';
import CreateBloodRequestPage from '../pages/patient/CreateBloodRequestPage';
import MyRequestsPage from '../pages/patient/MyRequestsPage';
import RequestDetailsPage from '../pages/patient/RequestDetailsPage';
import FindDonorsPage from '../pages/patient/FindDonorsPage';
import DonorDashboardPage from '../pages/donor/DonorDashboardPage';
import DonorProfilePage from '../pages/donor/DonorProfilePage';
import BrowseRequestsPage from '../pages/donor/BrowseRequestsPage';
import DonorRequestDetailsPage from '../pages/donor/DonorRequestDetailsPage';
import MyResponsesPage from '../pages/donor/MyResponsesPage';
import OrganisationDashboardPage from '../pages/organisation/OrganisationDashboardPage';
import OrganisationProfilePage from '../pages/organisation/OrganisationProfilePage';
import VerificationStatusPage from '../pages/organisation/VerificationStatusPage';
import OrganisationBrowseRequestsPage from '../pages/organisation/OrganisationBrowseRequestsPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminOrganisationsPage from '../pages/admin/AdminOrganisationsPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import GuestOnlyRoute from './GuestOnlyRoute';
import { ROLES } from '../utils/auth';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public & guest-only routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/organisations" element={<OrganisationsPage />} />
        <Route path="/organisations/:id" element={<OrganisationDetailsPage />} />

        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Protected role-specific workspaces */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route element={<RoleRoute allowedRoles={[ROLES.PATIENT]} />}>
            <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
            <Route
              path="/patient/requests/new"
              element={<CreateBloodRequestPage />}
            />
            <Route path="/patient/requests" element={<MyRequestsPage />} />
            <Route
              path="/patient/requests/:id"
              element={<RequestDetailsPage />}
            />
            <Route path="/patient/donors" element={<FindDonorsPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.DONOR]} />}>
            <Route path="/donor/dashboard" element={<DonorDashboardPage />} />
            <Route path="/donor/profile" element={<DonorProfilePage />} />
            <Route path="/donor/requests" element={<BrowseRequestsPage />} />
            <Route
              path="/donor/requests/:id"
              element={<DonorRequestDetailsPage />}
            />
            <Route path="/donor/responses" element={<MyResponsesPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.ORGANISATION]} />}>
            <Route
              path="/organisation/dashboard"
              element={<OrganisationDashboardPage />}
            />
            <Route
              path="/organisation/profile"
              element={<OrganisationProfilePage />}
            />
            <Route
              path="/organisation/verification"
              element={<VerificationStatusPage />}
            />
            <Route
              path="/organisation/requests"
              element={<OrganisationBrowseRequestsPage />}
            />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/organisations" element={<AdminOrganisationsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
