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
14. **Premium UI/UX Visual Redesign & Dashboard Role Differentiation (Step 20 — Completed):**
    - Established refined design system tokens (`#A6192E`, `#D32F3A`, `#FFF5F3`, `#FAFAF7`, `#202B35`), `Plus Jakarta Sans` font loading, reduced-motion support, and unified UI primitives (`Button`, `Card`, `Input`, `ErrorMessage`, `EmptyState`, `LoadingSpinner`).
    - Created cohesive JeevanSetu brand identity (`BrandLogo.jsx` geometric droplet-bridge SVG emblem + updated `client/public/favicon.svg`).
    - Replaced legacy cartoon hero illustration with web-optimized realistic editorial healthcare photography stored locally (`client/src/assets/hero-healthcare.jpg`, `142.95 kB`; `client/src/assets/auth-healthcare.jpg`, `112.42 kB`), documented in `client/src/assets/ASSETS.md`.
    - Redesigned `Navbar`, `Footer`, `PublicLayout`, `HomePage`, `LoginPage` / `RegisterPage` (editorial desktop split layout), and `OrganisationsPage` / `OrganisationDetailsPage` / `OrganisationCard`.
    - Refined shared `DashboardLayout` (`h-14` header, `248px` desktop sidebar, single non-duplicated account block & sign-out control, mobile drawer) and gave each role dashboard a distinct information architecture:
      - **Patient (`PatientDashboardPage`):** Compact action header, 4-metric status strip, primary 8-col Active & Recent Requests feed with blood group badges & `Manage & Responses` links, and 4-col Donor/Organisation discovery rail.
      - **Donor (`DonorDashboardPage`):** 4-col Donor Profile card with prominent Blood Group emblem, preferred location, live `isAvailable` switch, and clinical disclaimer alongside an 8-col open requests CTA & response history with consent indicators.
      - **Organisation (`OrganisationDashboardPage`):** Organisation Name/Type header, central 3-stage Verification Progress indicator (`Profile Submitted` -> `Admin Review` -> `Public Directory Visibility`), and 7/5 operational controls + live private `OrganisationCard` preview split.
      - **Admin (`AdminDashboardPage`):** Compact governance header, 4-count directory metrics, information-dense Pending Verification Queue triage table (`Organisation`, `Type`, `Location`, `Submitted`, `Status`, `Review` link), and audit shortcuts.
15. **Render Single-Service Deployment Preparation (Completed):**
    - Configured `server/src/server.js` for `NODE_ENV=production`: `trust proxy` for Render rate limiting, explicit Helmet CSP directives supporting fonts/styles/local assets/same-origin `/api`, guarded `/api/*` JSON 404 before static serving, `express.static` for `client/dist`, and Express 5 `/{*splat}` SPA fallback.
    - Configured `client/src/services/api.js` (and `client/.env.production` / `.env.example`) to compile relative `/api` in production builds (`0` `localhost:5000` strings in `dist`) while keeping `http://localhost:5000/api` in development.
    - Added Rolldown `manualChunks` in `client/vite.config.js` reducing main app bundle `index-*.js` from `555.27 kB` down to `225.56 kB` (`42.66 kB` gzipped), and removed unused Vite boilerplate/obsolete files (`icons.svg`, `hero.png`, `react.svg`, `vite.svg`, `hero-coordination.jpg`, `App.css`, `DashboardPlaceholderPage.jsx`).
    - Updated `README.md` with full architecture, testing instructions, and Render single-service deployment instructions.

---

## 4. Current Development Stage
- **Completed Stage:** Single-Service Production Packaging, Optimisation, and End-to-End QA.
- **Next Stage:** Manual Git push and Render Web Service deployment + live visual smoke check on deployed URL.
- **Remaining Stages:**
  - Manual Git commit/push & Render deployment configuration.
  - Manual Chrome visual verification across `1440px`, `1024px`, and `390px` viewports.

---

## 5. Verified Test Results
- **Backend Regression Suites (re-verified post deployment prep):**
  - Production Single-Service Smoke Suite (`NODE_ENV=production`, `PORT=5055`): `5/5` passed (`/api/health` + Helmet CSP, `/`, static JS/CSS/favicon assets, React Router deep-link refreshes, unknown `/api/*` JSON 404/401 without stack traces).
  - `server/test_organisations.js`: `21/21` passed.
  - `server/test_blood_requests.js`: `37/37` passed.
- **Frontend Integration & Build Verification (re-verified post deployment prep):**
  - Step 19 Admin Dashboard integration tests (`test_step19_admin.mjs`): `11/11` passed.
  - Step 18 Organisation Dashboard integration tests (`test_step18_organisation.mjs`): `8/8` passed.
  - Step 17 Blood Donor Dashboard integration tests (`test_step17_donor.mjs`): `9/9` passed.
  - Step 16 Patient Dashboard integration tests (`test_step16_patient.mjs`): `10/10` passed.
  - Step 15 Landing Page & Organisation Directory integration tests (`test_step15_directory.mjs`): `8/8` passed.
  - Frontend authentication integration tests (`test_frontend_auth.mjs`): `14/14` passed.
  - Client `vite build` (`7.04s`, main `index-*.js` reduced to `225.56 kB` / `42.66 kB` gzipped; `0` `localhost:5000` occurrences) and `oxlint` (`54` files): passed (`0` warnings, `0` errors).

---

## 6. Remaining Limitations
- Live Chrome DevTools browser visual checks were blocked because Chrome remote debugging (`DevToolsActivePort`) was unavailable on this machine; manual desktop (`1440px`), tablet (`1024px`), and mobile (`390px`) inspection of the compact sidebar, role-differentiated dashboards, typography, imagery, modals, and mobile drawers is recommended after deployment.
- `sessionStorage` JWT persistence is an MVP trade-off documented in `AuthContext.jsx`.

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
