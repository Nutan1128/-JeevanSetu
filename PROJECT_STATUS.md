# JeevanSetu Project Status

## 1. Project Overview
**JeevanSetu** is a full-stack MERN blood donation and emergency coordination platform connecting patients/requesters, voluntary blood donors, hospitals, NGOs, and blood banks through locality-based discovery and consent-first privacy controls.

> **Platform Scope:** JeevanSetu is a coordination platform only. It does not determine clinical blood compatibility, verify donor medical eligibility, guarantee blood availability, or replace emergency medical services and authorised blood banks.

---

## 2. Technology Stack
- **Frontend:** React.js (`^19.3.1`), Vite (`^8.4.3`), Tailwind CSS (`^4.3.5` with `@tailwindcss/vite`), React Router DOM (`^7.18.8`), Axios (`^1.22.0`), Lucide React (`^1.94.0`)
- **Backend:** Node.js (`v22.13.1`), Express (`^5.3.0`), Helmet (`^9.0.0`), `express-rate-limit` (`^8.7.6`), `express-validator` (`^7.3.2`), CORS, `dotenv`
- **Database:** MongoDB Atlas with Mongoose (`^9.13.6`)
- **Authentication:** JWT (`jsonwebtoken`) and `bcryptjs`

---

## 3. Completed Features
1. **Backend Core & Database:** Express server, MongoDB Atlas connection (`server/src/config/db.js`), domain constants, central error handling (`404` & error middleware), Helmet headers, `100kb` body limits, and auth rate limiting.
2. **Mongoose Data Models:** `User`, `DonorProfile`, `BloodRequest`, `DonorResponse`, and `Organisation` with indexes and schema validation.
3. **Authentication & RBAC:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `protect`, `authorizeRoles`, `adminOnly`, and local `server/scripts/seedAdmin.js`.
4. **Donor APIs:** `POST/GET /api/donors/profile`, `PATCH /api/donors/availability`, `GET /api/donors/responses`, and privacy-safe `GET /api/donors/matches`.
5. **Blood Request & Donor Response APIs:** `POST /api/requests`, `GET /api/requests/my`, `GET /api/requests`, `GET /api/requests/:id`, `PATCH /api/requests/:id/status`, `POST/PATCH /api/requests/:id/respond`, and `GET /api/requests/:id/responses`.
6. **Organisation Directory & Admin Verification APIs:** `POST/GET /api/organisations/profile`, public `GET /api/organisations` and `GET /api/organisations/:id`, `GET /api/admin/organisations`, and `PATCH /api/admin/organisations/:id/verify`.
7. **Backend API Documentation:** Complete contract reference in `server/API.md`.
8. **Frontend Foundation & Auth:** Tailwind design system (`#A6192E`, `#D32F3A`, `#FFF5F3`, `#FAFAF7`, `#202B35`) with Plus Jakarta Sans typography, reusable UI components, `AuthContext`, Axios interceptors, `LoginPage`, `RegisterPage`, `ProtectedRoute`, `RoleRoute`, `GuestOnlyRoute`, and `AccessDeniedPage`.
9. **Landing Page & Public Organisation Directory (Step 15 — Completed):** `HomePage`, `OrganisationsPage`, `OrganisationDetailsPage`, `OrganisationCard`, and updated `Footer`.
10. **Patient Dashboard (Step 16 — Completed):** `DashboardLayout`, `PatientDashboardPage`, `CreateBloodRequestPage`, `MyRequestsPage`, `RequestDetailsPage`, and `FindDonorsPage`.
11. **Blood Donor Dashboard (Step 17 — Completed):** `DonorDashboardPage`, `DonorProfilePage`, `BrowseRequestsPage`, `DonorRequestDetailsPage`, and `MyResponsesPage`.
12. **Organisation Dashboard (Step 18 — Completed):**
    - `DashboardLayout` updated with ORGANISATION navigation (`Overview`, `My Organisation`, `Verification Status`, `Browse Blood Requests`, `Public Directory`).
    - `OrganisationDashboardPage` (`/organisation/dashboard`) showing profile summary, verification status, contact publication preference, missing-profile CTA, and private `OrganisationCard` preview.
    - `OrganisationProfilePage` (`/organisation/profile`) supporting profile creation/editing, `publishContact` toggle with rollback on error, and re-verification warning/confirmation when identity or location fields change on an `APPROVED` listing.
    - `VerificationStatusPage` (`/organisation/verification`) with `PENDING`/`APPROVED`/`REJECTED` workflow guidance, `Refresh Status`, and private vs. live directory preview.
    - `OrganisationBrowseRequestsPage` (`/organisation/requests`) read-only blood request discovery view with privacy-safe coordination fields.
13. **Admin Dashboard (Step 19 — Completed):**
    - `adminService.js` implementing `getAdminOrganisations`, `getAdminOrganisationCounts` (exact platform totals using backend `limit=1` pagination metadata), and `verifyAdminOrganisation`.
    - `DashboardLayout` updated with ADMIN navigation (`Overview`, `Organisations`, `Pending Reviews`, `Public Directory`) including query-param-aware active link matching (`?status=PENDING`).
    - `AdminDashboardPage` (`/admin/dashboard`) displaying admin welcome banner, accurate platform status totals (`Total`, `Pending`, `Approved`, `Rejected`), recent pending verification queue preview, refresh control, and listing-review scope notice.
    - `AdminOrganisationsPage` (`/admin/organisations` and `/admin/organisations?status=PENDING|APPROVED|REJECTED`) providing URL-synced status filter tabs, responsive table/cards, backend pagination, accessible Review dialog with admin-permitted review details (without passwords/hashes), confirmed `APPROVED`/`REJECTED` transitions across all valid states (`PENDING -> APPROVED`, `PENDING -> REJECTED`, `APPROVED -> REJECTED`, `REJECTED -> APPROVED`), duplicate-submit protection, and automatic refresh.
14. **Premium UI/UX Visual Redesign (Step 20 — Completed):**
    - Established refined design system tokens (`#A6192E`, `#D32F3A`, `#FFF5F3`, `#FAFAF7`, `#202B35`), `Plus Jakarta Sans` font loading, reduced-motion support, and unified UI primitives (`Button`, `Card`, `Input`, `ErrorMessage`, `EmptyState`, `LoadingSpinner`).
    - Created cohesive JeevanSetu brand identity (`BrandLogo.jsx` geometric droplet-bridge SVG emblem + updated `client/public/favicon.svg`).
    - Replaced legacy cartoon hero illustration with web-optimized realistic editorial healthcare photography stored locally (`client/src/assets/hero-healthcare.jpg`, `142.95 kB`; `client/src/assets/auth-healthcare.jpg`, `112.42 kB`), documented in `client/src/assets/ASSETS.md`.
    - Redesigned `Navbar`, `Footer`, `PublicLayout`, `HomePage`, `LoginPage` / `RegisterPage` (editorial desktop split layout), `OrganisationsPage` / `OrganisationDetailsPage` / `OrganisationCard`, and harmonized `DashboardLayout` plus all four role dashboards (`Patient`, `Donor`, `Organisation`, `Admin`).

---

## 4. Current Development Stage
- **Completed Stage:** Step 20 — Premium UI/UX Visual Redesign across public pages, authentication, directory, and all four dashboards.
- **Next Stage:** Final optimisation, production hardening, reproducible test organisation, and end-to-end QA.
- **Remaining Stages:**
  - Final optimisation, production hardening, reproducible test organisation, and end-to-end QA.

---

## 5. Verified Test Results
- **Backend Regression Suites (prior stage):**
  - `server/test_organisations.js`: `21/21` passed.
  - `server/test_blood_requests.js`: `37/37` passed.
  - Auth & Donor regression suites: all checks passed.
- **Frontend Integration & Build Verification (post Step 20 redesign):**
  - Step 19 Admin Dashboard integration tests (`test_step19_admin.mjs`): `11/11` passed.
  - Step 18 Organisation Dashboard integration tests (`test_step18_organisation.mjs`): `8/8` passed.
  - Step 17 Blood Donor Dashboard integration tests (`test_step17_donor.mjs`): `9/9` passed.
  - Step 16 Patient Dashboard integration tests (`test_step16_patient.mjs`): `10/10` passed.
  - Step 15 Landing Page & Organisation Directory integration tests (`test_step15_directory.mjs`): `8/8` passed.
  - Frontend authentication integration tests (`test_frontend_auth.mjs`): `14/14` passed.
  - Client `vite build` (`2.77s`, chunk `553.84 kB`) and `oxlint` (`55` files): passed (`0` warnings, `0` errors).

---

## 6. Remaining Limitations
- Live Chrome DevTools browser visual checks were blocked because Chrome remote debugging (`DevToolsActivePort`) was unavailable on this machine; manual desktop (`1440px`), tablet (`1024px`), and mobile (`390px`) browser inspection of typography, imagery, modals, and mobile drawers is still recommended.
- `sessionStorage` JWT persistence is an MVP trade-off documented in `AuthContext.jsx`.
- Bundle size notice from Vite (`553.84 kB` minified JS chunk) — route-based lazy loading (`React.lazy`) and unused legacy asset cleanup (`hero-coordination.jpg`, `hero.png`, `react.svg`, `vite.svg`) can be completed in the final optimisation stage.

---

## 7. Startup Commands (Independent Terminals)

**Backend (Port 5000):**
```powershell
cd server
npm run dev
```

**Frontend (Port 5173):**
```powershell
cd client
npm run dev
```
