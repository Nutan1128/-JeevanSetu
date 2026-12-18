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
4. **Donor APIs:** `POST/GET /api/donors/profile`, `PATCH /api/donors/availability`, `GET /api/donors/responses` (DONOR-only own responses with safe request coordination fields, pagination, and optional `requestId` filter), and privacy-safe `GET /api/donors/matches`.
5. **Blood Request & Donor Response APIs:** `POST /api/requests`, `GET /api/requests/my`, `GET /api/requests`, `GET /api/requests/:id`, `PATCH /api/requests/:id/status`, `POST/PATCH /api/requests/:id/respond` (with opt-in `shareContact` consent), and `GET /api/requests/:id/responses`.
6. **Organisation Directory & Admin Verification APIs:** `POST/GET /api/organisations/profile`, public `GET /api/organisations` and `GET /api/organisations/:id` (with `publishContact` consent), `GET /api/admin/organisations`, and `PATCH /api/admin/organisations/:id/verify`.
7. **Backend API Documentation:** Complete contract reference in `server/API.md` (updated with `GET /api/donors/responses`).
8. **Frontend Foundation & Auth:** Tailwind design system (`#B91C1C`, `#DC2626`, `#FFF1F2`, `#1F2937`), reusable UI components, `AuthContext` (`sessionStorage` + `/api/auth/me` restoration), Axios interceptors, `LoginPage`, `RegisterPage`, `ProtectedRoute`, `RoleRoute`, `GuestOnlyRoute`, and `AccessDeniedPage`.
9. **Landing Page & Public Organisation Directory (Step 15 — Completed):** `HomePage`, `OrganisationsPage`, `OrganisationDetailsPage` (`/organisations/:id`), `OrganisationCard`, and updated `Footer`.
10. **Patient Dashboard (Step 16 — Completed):** Reusable `DashboardLayout` and complete Patient workflow (`PatientDashboardPage`, `CreateBloodRequestPage`, `MyRequestsPage`, `RequestDetailsPage`, `FindDonorsPage`) with `requestService.js`, `donorService.js`, and `utils/requests.js`.
11. **Blood Donor Dashboard (Step 17 — Completed):**
    - `DashboardLayout` updated with DONOR navigation (`Overview`, `My Profile`, `Find Blood Requests`, `My Responses`, `Organisation Directory`).
    - `DonorDashboardPage` (`/donor/dashboard`) with profile summary, live availability switch with failure rollback, and recent responses preview.
    - `DonorProfilePage` (`/donor/profile`) supporting profile creation/editing and quick availability control.
    - `BrowseRequestsPage` (`/donor/requests`) with profile-prefilled filters, `bloodGroup`/`city`/`locality`/`urgency` search, pagination, and privacy-safe request cards.
    - `DonorRequestDetailsPage` (`/donor/requests/:id`) with Express Interest form, default-unchecked `shareContact` consent checkbox, consent toggle/revocation, and withdrawal confirmation.
    - `MyResponsesPage` (`/donor/responses`) with paginated response list, consent toggles, and withdrawal confirmation.

---

## 4. Current Development Stage
- **Completed Stage:** Step 17 — Blood Donor Dashboard & Donor Coordination Workflows.
- **Next Stage:** Step 18 — Organisation Dashboard.
- **Remaining Stages:**
  - Step 18: Organisation Dashboard (create/edit organisation profile, track `PENDING`/`APPROVED`/`REJECTED` status, toggle `publishContact`).
  - Step 19: Admin Dashboard (list organisations by status, approve/reject listings).
  - Final cleanup, production hardening review, and end-to-end QA.

---

## 5. Verified Test Results
- **Backend Regression Suites (prior stage):**
  - `server/test_organisations.js`: `21/21` passed.
  - `server/test_blood_requests.js`: `37/37` passed.
  - Auth & Donor regression suites: all checks passed.
- **Frontend Integration & Build Verification (current):**
  - Step 17 Blood Donor Dashboard integration tests (`test_step17_donor.mjs`): `9/9` passed.
  - Step 16 Patient Dashboard integration tests (`test_step16_patient.mjs`): `10/10` passed.
  - Step 15 Landing Page & Organisation Directory integration tests (`test_step15_directory.mjs`): `8/8` passed.
  - Frontend authentication integration tests (`test_frontend_auth.mjs`): `14/14` passed.
  - Client `vite build` (`2.59s`) and `oxlint` (`47` files): passed (`0` warnings, `0` errors).

---

## 6. Remaining Limitations
- Interactive browser UI actions (mouse clicks on switches/dialogs, mobile hamburger drawer toggles, and visual layout checks in Chrome) were not run via browser automation because Chrome DevTools remote debugging was unavailable in this environment; manual spot-checks are recommended.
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
