# JeevanSetu — Blood Donation & Emergency Coordination Platform

![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-5.x-202B35?style=flat-square&logo=express&logoColor=white)
![React.js](https://img.shields.io/badge/React-19.x-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Render](https://img.shields.io/badge/Deployed%20on-Render-46E3B7?style=flat-square&logo=render&logoColor=111827)

**JeevanSetu** is a full-stack MERN-stack platform that connects patients and requesters, voluntary blood donors, hospitals, NGOs, and blood banks through locality-based discovery and consent-first coordination.

- **Live Demo:** https://jeevansetu-kue5.onrender.com
- **GitHub Repository:** https://github.com/Nutan1128/-JeevanSetu
- **API Health Check:** https://jeevansetu-kue5.onrender.com/api/health

> **Hosting & Coordination Notice:** JeevanSetu is deployed on Render's free tier, so the first request after a period of inactivity may take additional time while the web service wakes up. Additionally, JeevanSetu is an educational coordination demonstration only—it does not guarantee blood availability, perform medical screening, or replace emergency medical services and authorised blood banks.

---

## Problem Statement and Proposed Solution

### Practical Challenges
- Patients and families often struggle to locate willing blood donors and active coordination centres during urgent situations.
- Informal coordination frequently relies on scattered phone calls, forwarded messages, and personal social networks.
- Current donor availability and neighbourhood-level locality details are rarely structured in one accessible place.
- Publishing personal phone numbers or patient details openly creates avoidable privacy risks for both volunteers and patients.

### How JeevanSetu Addresses Them
- **Structured Coordination Requests:** Patients submit requests with blood group, units, hospital, city, locality, urgency (`STANDARD`, `URGENT`, `CRITICAL`), and required-by deadline while hiding personal patient names and clinical notes from open browsing.
- **Locality-Based Donor Discovery:** Authenticated users can search available voluntary donors by blood group, city, and locality without exposing donor phone numbers or email addresses in search results.
- **Explicit Consent Controls:** Donors decide per request whether to express interest and whether to share their phone number (`shareContact`) with the request owner, and can revoke consent or withdraw at any time.
- **Administrator-Reviewed Organisation Directory:** Hospitals, blood banks, and NGOs start in `PENDING` review status, appear in the public directory only after administrator approval (`APPROVED`), and publish official contact details only when `publishContact` is enabled.

---

## Features and Functionality

### Patient / Requester
- Account registration and JWT authentication (`PATIENT` role).
- Blood request creation (`POST /api/requests`) with validation on blood group, unit count (`1–10`), future deadline, and private notes (`additionalNotes`).
- Blood group, city, and locality-based potential donor discovery (`GET /api/donors/matches`).
- Personal request history with pagination, past-deadline indicators, and status management (`PENDING` -> `FULFILLED` or `CANCELLED`).
- Reviewing donor interest responses (`INTERESTED` / `WITHDRAWN`) and viewing donor phone numbers strictly when consented.

### Donor
- Donor profile creation and editing (`POST /api/donors/profile`, `GET /api/donors/profile`).
- Self-reported blood group, preferred coordination city/locality, last donation date, and optional notes.
- Real-time self-reported availability toggle (`PATCH /api/donors/availability`) with optimistic UI feedback and error rollback.
- Filtering open, non-expired blood requests by blood group, city, locality, and urgency (`GET /api/requests`).
- Expressing interest or withdrawing responses (`POST/PATCH /api/requests/:id/respond`) and reviewing personal response history (`GET /api/donors/responses`).
- Per-request contact-sharing toggle (`shareContact`, defaulting to `false`) that hides the donor's phone immediately when revoked or withdrawn.

### Organisation
- Organisation registration and profile management (`POST/GET /api/organisations/profile`) for `HOSPITAL`, `BLOOD_BANK`, and `NGO` listings.
- Live verification workflow tracking (`PENDING`, `APPROVED`, `REJECTED`), including automatic reset to `PENDING` when verification-relevant identity or location fields change.
- Public directory listing visibility gated strictly by `APPROVED` status and active account status (`isActive: true`).
- Explicit official contact publication preference (`publishContact`, default `false`) plus private vs. live directory card preview.
- Read-only browsing of open blood requests (`GET /api/requests`) with private patient fields protected.

### Admin
- Administrator overview workspace (`/admin/dashboard`) displaying platform-wide database counts (`Total`, `Pending`, `Approved`, `Rejected`) retrieved via backend pagination metadata.
- Pending verification queue and full organisation management view (`/admin/organisations`) with URL-synced status filter tabs (`ALL`, `PENDING`, `APPROVED`, `REJECTED`) and pagination.
- Accessible review modal displaying permitted profile details (never passwords or hashes) and confirmed `APPROVED` / `REJECTED` transitions (`PATCH /api/admin/organisations/:id/verify`).

### Common Platform Capabilities
- JWT authentication (`Bearer` token) with `sessionStorage` tab persistence and backend session restoration (`GET /api/auth/me`).
- Password hashing with `bcryptjs` (`10` salt rounds) and JSON serialization safeguards stripping password hashes.
- Server-enforced role authorization (`protect`, `authorizeRoles`, `adminOnly`) paired with React route guards (`ProtectedRoute`, `RoleRoute`, `GuestOnlyRoute`).
- Request input validation (`express-validator` + Mongoose schema rules), centralized JSON error handling (`404` & error middleware hiding stack traces in production), and consistent loading, empty, and error states across the UI.

---

## Technologies Used

Verified from [client/package.json](client/package.json) and [server/package.json](server/package.json):

| Category | Technology | Purpose in JeevanSetu |
| :--- | :--- | :--- |
| **Frontend** | React.js (`^19.3.1`) | Component-based single-page user interface across public pages and four dashboards |
| | Vite (`^8.4.3`) | Fast local dev server and production bundling with Rolldown manual chunk splitting |
| | Tailwind CSS (`^4.3.5`) | Utility-first responsive styling and healthcare palette tokens |
| | React Router DOM (`^7.18.8`) | Client-side routing, deep links, and role-based route guards |
| | Axios (`^1.22.0`) | HTTP client with request Bearer-token and 401 session-expiry interceptors |
| | Lucide React (`^1.94.0`) | Accessible, consistent vector iconography across layouts and dashboards |
| **Backend** | Node.js (`v22.13.1`) | Server runtime executing Express APIs and production SPA hosting |
| | Express.js (`^5.3.0`) | REST API routing, JSON parsing (`100kb` cap), static file serving, and Express 5 SPA fallback |
| | Mongoose (`^9.13.6`) | MongoDB schema modeling, validation, indexes, and relationship population |
| | `jsonwebtoken` (`^9.0.3`) | Stateless JWT signing and verification for authenticated API calls |
| | `bcryptjs` (`^3.0.3`) | One-way password salting and hashing in `User` pre-save hooks |
| | `express-validator` (`^7.3.2`) | Request body validation rules on authentication routes |
| | Helmet (`^9.0.0`) | Security headers and Content Security Policy (CSP) directives |
| | `express-rate-limit` (`^8.7.6`) | Rate limiting (`50` requests / `15` min) on `/api/auth/register` and `/api/auth/login` |
| **Database** | MongoDB / MongoDB Atlas | Managed cloud NoSQL document store separating `jeevansetu` (dev) and `jeevansetu_demo` (prod) |
| **Dev & Deploy** | Git & GitHub | Source control and deployment branch tracking (`main`) |
| | Render | Single-service Node.js web hosting serving both `/api/*` and `client/dist` |
| | Google Antigravity | Primary AI-assisted full-stack engineering environment |
| | Code0 + GitHub Copilot | Read-only VS Code extension used for architecture exploration, static review, and test planning |
| **Testing** | Node.js test scripts | Repository backend integration & regression suites (`server/test_organisations.js`, `server/test_blood_requests.js`) |
| | `oxlint` (`^1.97.0`) & `vite build` | Static frontend linting (`0` warnings/errors) and production bundle verification |
| | Manual browser QA | End-to-end checks across desktop and mobile viewports on local and deployed Render builds |

---

## Application Architecture

```mermaid
flowchart LR
    Browser["Browser / React 19 SPA"] --> Axios["Axios Service Layer (/api in prod, :5000 in dev)"]
    Axios --> Express["Express 5 REST APIs (/api/*)"]
    Express --> AuthMW["Auth & Role Middleware (protect, authorizeRoles, adminOnly)"]
    AuthMW --> Controllers["Domain Controllers (Auth, Donor, Request, Organisation, Admin)"]
    Controllers --> Models["Mongoose Models & Schemas"]
    Models --> Atlas[("MongoDB Atlas")]
```

### Runtime Architecture Highlights
- **Local Development Mode:** Runs two independent processes—Vite dev server on `http://localhost:5173` (`VITE_API_BASE_URL=http://localhost:5000/api`) and Express API server on `http://localhost:5000` with CORS configured for `CLIENT_URL`.
- **Single-Service Production Deployment (Render):** `client` builds into `client/dist` using relative base URL `/api` (avoiding hardcoded localhost URLs). When `NODE_ENV=production`, `server/src/server.js`:
  1. Enables `app.set('trust proxy', 1)` so `express-rate-limit` inspects forwarded client IPs accurately behind Render's proxy.
  2. Serves all `/api/*` routes and passes unmatched `/api/*` paths through `app.use('/api', notFound)` so invalid API requests always return JSON `404` (or `401` on protected admin prefixes) instead of HTML.
  3. Serves static assets from `client/dist` via `express.static`.
  4. Handles client-side React Router routes and browser refreshes via Express 5 wildcard `app.get('/{*splat}', ...)` returning `client/dist/index.html`.
- **Server-Enforced Authorization:** Route guards on the React frontend only improve UX; every sensitive action and field projection is enforced on the backend using verified JWT payloads and database ownership checks.

### Repository Structure

```text
JeevanSetu/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/                 # Editorial healthcare images & attribution (ASSETS.md)
│   │   ├── components/             # BrandLogo, Navbar, Footer, OrganisationCard, ui/*
│   │   ├── context/                # AuthContext & authContextObject
│   │   ├── hooks/                  # useAuth hook
│   │   ├── layouts/                # PublicLayout, DashboardLayout
│   │   ├── pages/
│   │   │   ├── admin/              # AdminDashboardPage, AdminOrganisationsPage
│   │   │   ├── donor/              # DonorDashboardPage, DonorProfilePage, BrowseRequestsPage, DonorRequestDetailsPage, MyResponsesPage
│   │   │   ├── organisation/       # OrganisationDashboardPage, OrganisationProfilePage, VerificationStatusPage, OrganisationBrowseRequestsPage
│   │   │   ├── patient/            # PatientDashboardPage, CreateBloodRequestPage, MyRequestsPage, RequestDetailsPage, FindDonorsPage
│   │   │   └── ...                 # HomePage, OrganisationsPage, OrganisationDetailsPage, LoginPage, RegisterPage, AccessDeniedPage, NotFoundPage
│   │   ├── routes/                 # AppRoutes, ProtectedRoute, RoleRoute, GuestOnlyRoute
│   │   ├── services/               # api, adminService, donorService, organisationService, requestService
│   │   └── utils/                  # auth, organisations, requests helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── scripts/
│   │   └── seedAdmin.js            # Interactive/env CLI script to initialize ADMIN account
│   ├── src/
│   │   ├── config/db.js            # MongoDB Atlas connection helper with redacted error logging
│   │   ├── constants/              # bloodGroups, roles, statuses
│   │   ├── controllers/            # admin, auth, bloodRequest, donor, organisation controllers
│   │   ├── middleware/             # authMiddleware, errorMiddleware
│   │   ├── models/                 # User, DonorProfile, BloodRequest, DonorResponse, Organisation
│   │   ├── routes/                 # admin, auth, bloodRequest, donor, organisation routes
│   │   ├── utils/generateToken.js  # JWT token generator
│   │   └── server.js               # App entry point, Helmet CSP, API router, & SPA static server
│   ├── .env.example
│   ├── API.md                      # Complete REST API contract reference
│   ├── package.json
│   ├── test_blood_requests.js      # Blood request, notes & consent regression suite (37 tests)
│   └── test_organisations.js       # Organisation directory & admin verification suite (21 tests)
├── screenshots/                    # UI & Code0 visual evidence
├── .gitignore
├── PROJECT_STATUS.md
└── README.md
```

---

## Database Design

JeevanSetu uses five Mongoose models in MongoDB Atlas with timestamps enabled on every schema:

| Model | Purpose | Key Relationships | Important Indexes |
| :--- | :--- | :--- | :--- |
| **`User`** | Stores account identity, bcrypt-hashed password (`select: false`), `role`, location, and `isActive` flag | Referenced by `DonorProfile`, `BloodRequest`, `DonorResponse`, `Organisation` | Unique index on `email` |
| **`DonorProfile`** | Stores donor `bloodGroup`, `isAvailable`, `lastDonationDate`, preferred city/locality, and `notes` | **One-to-One** with `User` (`user`, unique) | Unique on `user`; compound index on `{ bloodGroup, isAvailable, preferredCity, preferredLocality }` |
| **`BloodRequest`** | Stores emergency request details, private `patientName` / `additionalNotes`, `urgency`, `requiredBy`, and `status` | **One-to-Many** from `User` (`requester`) | Compound search index `{ status, bloodGroup, city, locality, requiredBy }`; `{ requester, createdAt: -1 }` |
| **`DonorResponse`** | Records donor `INTERESTED`/`WITHDRAWN` responses, optional `message`, and explicit `shareContact` consent (`false` default) | **Many-to-One** to `BloodRequest` (`request`) and `User` (`donor`) | **Unique compound index** `{ request: 1, donor: 1 }` preventing duplicate responses per donor/request |
| **`Organisation`** | Stores Hospital/NGO/Blood Bank details, `publishContact` (`false` default), and `verificationStatus` (`PENDING` default) | **One-to-One** with `User` (`user`, unique) | Unique on `user`; compound directory index `{ verificationStatus, city, locality }` |

```mermaid
erDiagram
    User ||--o| DonorProfile : "has one"
    User ||--o| Organisation : "owns one"
    User ||--o{ BloodRequest : "creates"
    User ||--o{ DonorResponse : "submits"
    BloodRequest ||--o{ DonorResponse : "receives"
```

---

## Setup and Installation

### 1. Prerequisites
- **Node.js** `v20.19+` or `v22.12+` (verified with `v22.13.1`)
- **npm**
- **MongoDB Atlas** cluster (or compatible MongoDB instance)
- **Git**

### 2. Clone the Repository
```bash
git clone https://github.com/Nutan1128/-JeevanSetu.git
cd -JeevanSetu
```
*(If your cloned folder name differs, `cd` into the repository root.)*

### 3. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 4. Configure Environment Variables

Create `server/.env` from [server/.env.example](server/.env.example):
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/jeevansetu?retryWrites=true&w=majority
JWT_SECRET=<replace_with_a_long_random_secret>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Create `client/.env` from [client/.env.example](client/.env.example):
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

| Variable | File | Description |
| :--- | :--- | :--- |
| `PORT` | `server/.env` | Express listening port (Render provides this automatically in production; defaults to `5000`) |
| `MONGODB_URI` | `server/.env` | MongoDB Atlas connection URI (never committed or exposed to `client/`) |
| `JWT_SECRET` | `server/.env` | Secret key used by `generateToken.js` and `authMiddleware.js` |
| `CLIENT_URL` | `server/.env` | Allowed CORS origin in development (`http://localhost:5173`) or deployed HTTPS origin |
| `NODE_ENV` | `server/.env` | `development` locally, or `production` when serving compiled `client/dist` |
| `VITE_API_BASE_URL` | `client/.env` | Used in Vite dev mode (`http://localhost:5000/api`); defaults to relative `/api` in production builds |

### 5. Initialize the First Administrator Account
Public registration (`POST /api/auth/register`) only permits `PATIENT`, `DONOR`, and `ORGANISATION` roles and rejects `ADMIN` with HTTP `403`. Seed the first `ADMIN` account locally via CLI:
```bash
cd server
node scripts/seedAdmin.js
```
The script prompts for name, email, and masked password (minimum 8 characters), prevents duplicate admins, and refuses to silently promote an existing non-admin account.

---

## Running the Application

### Local Development (Two Separate Terminals)
Terminal 1 — Backend API (`http://localhost:5000`, health check `http://localhost:5000/api/health`):
```bash
cd server
npm run dev
```

Terminal 2 — React Frontend (`http://localhost:5173`):
```bash
cd client
npm run dev
```

### Single-Service Production Mode (Local or Render)
Build the React client into `client/dist`, then start the Express server in production mode:
```bash
npm --prefix client install --include=dev
npm --prefix client run build
npm --prefix server install --omit=dev
```
On Windows PowerShell:
```powershell
$env:NODE_ENV="production"
npm --prefix server start
```

**Verified Render Deployment Configuration:**
- **Build Command:** `npm --prefix client install --include=dev && npm --prefix client run build && npm --prefix server install --omit=dev`
- **Start Command:** `npm --prefix server start`
- **Health Check Path:** `/api/health`

---

## API Overview

Complete request/response schemas, query filters, error codes, and privacy rules are documented in [server/API.md](server/API.md).

| Module | Method | Endpoint | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET` | `/api/health` | Service and environment health status (`200 OK`) |
| **Authentication** | `POST` | `/api/auth/register` | Register `PATIENT`, `DONOR`, or `ORGANISATION` (rate-limited; blocks `ADMIN`) |
| | `POST` | `/api/auth/login` | Authenticate user and return JWT + safe user object (rate-limited) |
| | `GET` | `/api/auth/me` | Restore authenticated user profile from verified Bearer JWT |
| **Donor Profiles & Search** | `POST` | `/api/donors/profile` | Create or update logged-in `DONOR` profile |
| | `GET` | `/api/donors/profile` | Retrieve logged-in `DONOR` profile |
| | `PATCH` | `/api/donors/availability` | Toggle donor `isAvailable` boolean |
| | `GET` | `/api/donors/matches` | Search available donors by `bloodGroup`, `city`, `locality` (no phones/emails) |
| | `GET` | `/api/donors/responses` | Retrieve logged-in donor's responses with safe request projection |
| **Blood Requests** | `POST` | `/api/requests` | Create a `PENDING` blood request (`PATIENT` only) |
| | `GET` | `/api/requests/my` | List requests created by the logged-in `PATIENT` (includes private fields) |
| | `GET` | `/api/requests` | Browse active, non-expired `PENDING` requests (hides `patientName` and `additionalNotes`) |
| | `GET` | `/api/requests/:id` | View request detail (full details for owner/`ADMIN`; restricted view otherwise) |
| | `PATCH` | `/api/requests/:id/status` | Update status to `FULFILLED` or `CANCELLED` (owner/`ADMIN`) |
| **Donor Responses** | `POST` | `/api/requests/:id/respond` | Express `INTERESTED` response with explicit `shareContact` boolean (`DONOR` only) |
| | `PATCH` | `/api/requests/:id/respond` | Update/revoke `shareContact` consent or withdraw (`WITHDRAWN`) |
| | `GET` | `/api/requests/:id/responses` | View donor responses for a request; phone shown to owner only when consented & `INTERESTED` |
| **Organisations** | `POST` | `/api/organisations/profile` | Create/update `ORGANISATION` profile and `publishContact` preference |
| | `GET` | `/api/organisations/profile` | Retrieve own organisation profile and current `verificationStatus` |
| | `GET` | `/api/organisations` | Public directory of active `APPROVED` organisations with optional location/type filters |
| | `GET` | `/api/organisations/:id` | Public single organisation view (`404` if pending, rejected, or inactive) |
| **Administration** | `GET` | `/api/admin/organisations` | List paginated organisations by status for review (`ADMIN` only) |
| | `PATCH` | `/api/admin/organisations/:id/verify` | Approve (`APPROVED`) or reject (`REJECTED`) an organisation listing (`ADMIN` only) |

---

## Project Screenshots and Live Demonstration

Live deployment: **https://jeevansetu-kue5.onrender.com**

### 1. Landing Page
Editorial hero section with healthcare coordination photography, role-aware CTAs (`Request Blood`, `Become a Donor`, `Explore Organisations`), and privacy commitments.

![JeevanSetu Landing Page](screenshots/homepage.png.png)

### 2. Public Approved Organisation Directory (`/organisations`)
Publicly searchable directory filtering admin-approved hospitals, NGOs, and blood banks by city, locality, and type with explicit coordination disclaimers.

![Approved Organisation Directory](screenshots/organisation-directory.png.png)

### 3. Patient Workspace — Create Blood Request (`/patient/requests/new`)
Patient dashboard layout with dedicated request creation controls and clear notice that `patientName` and `additionalNotes` remain hidden from general donor browsing.

![Patient Dashboard Create Blood Request](screenshots/patient-dashboard.png.png)

### 4. Donor Workspace — Find Blood Requests (`/donor/requests`)
Donor dashboard workflow filtering active `PENDING` requests by blood group, city, locality, and urgency without exposing private patient identities.

![Donor Dashboard Find Blood Requests](screenshots/donor-dashboard.png.png)

### 5. Organisation Workspace — Browse Blood Requests (`/organisation/requests`)
Read-only coordination view inside the Organisation sidebar workspace showing active requests with protected patient privacy fields.

![Organisation Dashboard Browse Blood Requests](screenshots/organisation-dashboard.png.png)

### 6. Admin Workspace — Organisation Management (`/admin/organisations`)
Administrator review queue displaying status filter tabs (`All Organisations`, `Pending`, `Approved`, `Rejected`), contact publication consent indicators, and review actions.

![Admin Dashboard Organisation Management](screenshots/admin-dashboard.png.png)

---

## AI Development Experience: Code0

While **Google Antigravity** supported the primary iterative engineering of JeevanSetu, the **Code0 VS Code Extension** (connected to **GitHub Copilot**) was used during the repository-understanding, code-review, and validation-planning phase on the completed codebase.

All five Code0 activities below were performed strictly in **read-only mode**—no source edits, database writes, or production redeployments resulted from them.

### Activity 1 — Repository Understanding and Architecture Analysis
I used Code0 to analyze the existing `JeevanSetu` repository structure across `client/` and `server/` modules. Code0 summarized how role-based dashboards, Mongoose models, Express REST endpoints, JWT authentication, and single-service Render deployment fit together. I independently cross-checked the summary against `PROJECT_STATUS.md`, `server/API.md`, and the live deployed dashboards (`Patient`, `Donor`, `Organisation`, and `Admin`). Outcome: gained a clear map of component responsibilities and documented architecture alignment cleanly.

### Activity 2 — Code Graph Exploration
I used Code0's interactive **Graph** interface in VS Code to visually inspect module-level dependencies between the frontend and backend clusters. The generated graph indexed **96 files**, **25 module nodes**, and **61 dependency edges**, clearly showing `client` (blue cluster) separated from `server` (green cluster) with zero direct cross-cluster imports. I manually explored the graph nodes and edges inside VS Code to inspect how layouts, pages, services, controllers, routes, and models connect. Outcome: visual verification of clean separation between frontend UI layers and backend domain layers.

![Code0 Code Graph](screenshots/code0-codegraph.png.png)

### Activity 3 — Code Quality and Security Review
I used Code0 with GitHub Copilot to perform static review questions over API validation, JWT authentication, bcrypt hashing, role-based middleware, Mongoose schemas, consent-based privacy rules, organisation verification transitions, and centralized error handling. Code0 highlighted existing engineering safeguards alongside static improvement opportunities without modifying any code. Specific source-level security assertions remain AI-assisted static review observations unless backed by prior executed test runs or verified manually on the deployed dashboards. Outcome: a structured qualitative review of authentication and privacy boundaries without exposing actionable details on the live deployment.

### Activity 4 — Engineering Improvement Planning
I used Code0 to examine an existing input-validation limitation and draft a structured engineering improvement plan covering root cause, affected modules, proposed changes, regression risk areas, and rollback steps. Having Code0 organize the change plan clarified which backend validators and frontend checks would interact before touching code. As this was a read-only planning activity, the proposed fix was not independently implemented or verified in runtime. Outcome: a documented future improvement plan preserved without destabilizing the live deployment.

### Activity 5 — Test Coverage and Regression Analysis
I used Code0 to inspect [server/test_organisations.js](server/test_organisations.js) and [server/test_blood_requests.js](server/test_blood_requests.js) and design additional validation edge-case scenarios. Code0 mapped untested boundary conditions and outlined expected HTTP status codes and cleanup assertions to expand regression coverage later. These newly proposed tests remain design artifacts only and were **not** implemented or executed during the Code0 session. Outcome: a documented backlog of additional regression test cases ready for a future test-hardening pass.

---

## Testing and Debugging

### Verification Summary (`123/123` Documented Checks Passed)
As recorded in [PROJECT_STATUS.md](PROJECT_STATUS.md) after the final code edit prior to deployment:
- **Repository-Contained Backend Regression Suites (`58/58` passed):**
  - [server/test_organisations.js](server/test_organisations.js) (`21/21` passed): organisation registration rollback, role protection, cross-user update blocks, admin approval/rejection, public directory visibility, inactive account filtering, `publishContact` gating, and identity-edit re-verification resets.
  - [server/test_blood_requests.js](server/test_blood_requests.js) (`37/37` passed): request validation, `additionalNotes` / `notes` handling, status transition guards, expired request filtering, duplicate response prevention, patient field hiding, and donor `shareContact` consent revocation/withdrawal.
- **Development Integration Suites (`60/60` passed, temporary scripts not committed to repository):** Covered authentication & Axios interceptor behavior (`14/14`), landing page & directory (`8/8`), Patient workflows (`10/10`), Donor responses & consent (`9/9`), Organisation verification (`8/8`), and Admin triage (`11/11`) using ephemeral `@example.invalid` test records that cleaned up after execution.
- **Production Smoke & Build Checks (`5/5` + build/lint passed):** Verified `NODE_ENV=production` serving `GET /api/health` with Helmet CSP headers, static bundle assets, React Router deep-link refreshes (`/{*splat}`), JSON `404` / `401` on invalid `/api/*` paths, `vite build` (`225.56 kB` main chunk, zero `localhost:5000` matches), and `oxlint` (`0` warnings, `0` errors across `54` files).
- **Live Manual Browser Checks:** Verified `https://jeevansetu-kue5.onrender.com/api/health`, public directory, and all four role dashboards (`Patient`, `Donor`, `Organisation`, `Admin`) manually in Chrome/Edge after deployment.

### Debugging Highlights & Safe Test Usage
- Resolved single-service production routing edge cases before deploy (Express 5 named wildcard `/{*splat}`, `trust proxy` for `express-rate-limit` behind Render's proxy, and relative `/api` compilation in `client/dist`).
- Seeded the production `ADMIN` account safely into `jeevansetu_demo` without storing credentials in Git or overwriting local `server/.env`.
- Diagnosed post-deployment Render `502 Bad Gateway` (`x-render-routing: no-deploy`) behavior and verified Atlas connectivity/startup behavior so the live service recovered cleanly.
- **Important:** Always run `server/test_organisations.js` and `server/test_blood_requests.js` only against an isolated development or demo database—never against live user records.

---

## Security, Privacy and Limitations

### Implemented Security & Privacy Controls
- Secrets (`MONGODB_URI`, `JWT_SECRET`) managed exclusively via backend environment variables and ignored by `.gitignore`.
- Passwords hashed with `bcryptjs` (`10` salt rounds) and omitted from JSON responses and schema queries by default.
- Server-side `protect`, `authorizeRoles`, and `adminOnly` middleware enforcing ownership and role boundaries.
- Production Helmet CSP headers, `100kb` payload caps, rate-limited auth endpoints, escaped regex search filters, and redacted MongoDB error logging without production stack traces.
- Privacy-by-default data projections for donor search, non-owner blood requests, consent-gated donor phone sharing, and opt-in `publishContact` organisation listings.

### Known Limitations & Future Enhancements
- **Limitations:**
  - Educational coordination MVP—not a clinical platform, medical lab, or emergency dispatch service.
  - Donor availability and blood group values are self-reported; compatibility and medical eligibility require clinical confirmation.
  - Admin listing review confirms directory completeness only, not medical accreditation.
  - `sessionStorage` JWT persistence is an MVP design choice; free-tier Render services experience cold-start latency after idle periods.
  - Newly proposed validation edge-case tests designed during Code0 analysis are not yet automated.
- **Future Enhancements:**
  - `HttpOnly` secure cookie session handling with refresh token rotation.
  - Expanded automated API edge-case regression suite and CI test workflow.
  - Real-time notifications (SMS/email/push alerts) for matching local donors upon explicit opt-in.
  - Formal institutional verification workflows for hospital and blood bank partnerships.

---

## Developer Information

- **Developer:** Nutan Bhausaheb Andhale
- **Project:** JeevanSetu — Blood Donation & Emergency Coordination Platform
- **Assessment:** Developed for the Software Developer Intern technical assessment at **Frigga Cloud**.
- **Repository:** https://github.com/Nutan1128/-JeevanSetu
- **Live Application:** https://jeevansetu-kue5.onrender.com
