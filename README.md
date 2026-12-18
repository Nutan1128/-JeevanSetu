# JeevanSetu

**JeevanSetu** is a full-stack MERN blood donation and emergency coordination platform connecting patients and requesters, voluntary blood donors, hospitals, NGOs, and blood banks through locality-based discovery and consent-first privacy controls.

> **Educational Portfolio Disclaimer:** JeevanSetu is an educational full-stack portfolio and coordination demonstration platform only. It is **not** a live emergency medical service, does **not** perform clinical blood compatibility or donor eligibility testing, does **not** guarantee blood unit availability, and does **not** replace emergency medical care or authorised blood banks.

---

## Problem Statement

During urgent blood requirements, families and hospitals often spend critical time calling scattered contacts without knowing which local donors are currently available or whether organisations are open for coordination—while volunteers hesitate to share personal phone numbers publicly across open directories.

JeevanSetu addresses this gap by structuring coordination around role-specific workflows, locality filtering, administrator-reviewed organisation listings, and strict per-request contact consent.

---

## Key Features

- **Role-Based Access Control (RBAC):** JWT authentication + bcrypt password hashing supporting four distinct roles with protected backend middleware and React route guards.
- **Consent-First Privacy Controls:**
  - General blood request browsing hides `patientName` and `additionalNotes` from non-owners.
  - Donor search never exposes donor emails or phone numbers.
  - Donor phone numbers are shared with a request owner **only** when the donor explicitly sets `shareContact: true` on an active `INTERESTED` response and can be revoked at any time.
  - Organisation contact emails and phone numbers appear in the public directory **only** when `publishContact: true`, the listing is `APPROVED`, and the account is active.
- **Organisation Listing Governance:** Public directory listings start as `PENDING`, require explicit administrator approval, and automatically return to `PENDING` if verification-relevant identity or location fields change.
- **Production Hardening:** Helmet CSP headers, auth endpoint rate limiting (`express-rate-limit`), strict request payload size caps (`100kb`), escaped regex filters, and non-leaky production JSON error responses.

---

## User Roles

| Role | Capabilities |
| :--- | :--- |
| **Patient / Requester** | Create urgent blood requests, track deadlines and statuses (`PENDING`, `FULFILLED`, `CANCELLED`), view consenting donor responses, and search potential donors by blood group & locality. |
| **Blood Donor** | Manage self-reported blood group and preferred locality, toggle availability (`isAvailable`), discover active open requests, express interest or withdraw, and control per-request phone-sharing consent. |
| **Organisation** | Submit Hospital, NGO, or Blood Bank profiles, monitor verification status (`PENDING`, `APPROVED`, `REJECTED`), manage `publishContact` consent, and browse open coordination requests (read-only). |
| **Admin** | Audit global verification counts, inspect submitted organisation profiles, approve or reject directory listings (`PENDING` / `APPROVED` / `REJECTED`), and review directory compliance. *(Admin accounts are seeded locally via CLI, never via public signup.)* |

---

## Technology Stack

- **Frontend:** React 19, Vite 8 (Rolldown manual chunk splitting), React Router DOM 7, Tailwind CSS v4, Axios, Lucide React
- **Backend:** Node.js (`v22.13.1`), Express 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `express-rate-limit`, `cors`
- **Database:** MongoDB Atlas
- **Tooling:** `oxlint`, Git & GitHub

---

## Architecture

JeevanSetu supports **independent development servers** locally and **single-service unified hosting** on Render:

```text
JeevanSetu/
├── client/                     # React + Vite SPA frontend
│   ├── public/favicon.svg      # Custom SVG brand icon
│   ├── src/
│   │   ├── assets/             # Local editorial photography & asset attribution
│   │   ├── components/         # BrandLogo, Navbar, Footer, OrganisationCard, UI primitives
│   │   ├── context/            # AuthContext (sessionStorage MVP token + backend /me check)
│   │   ├── layouts/            # PublicLayout & compact DashboardLayout
│   │   ├── pages/              # Landing, Directory, Auth, Patient/Donor/Organisation/Admin
│   │   ├── routes/             # AppRoutes, ProtectedRoute, RoleRoute, GuestOnlyRoute
│   │   ├── services/           # Axios client (/api in production, :5000 in dev) & domain APIs
│   │   └── utils/              # Role, request, and organisation helpers
│   ├── .env.example
│   └── vite.config.js
├── server/                     # Express 5 API + production SPA static server
│   ├── scripts/seedAdmin.js    # Secure local/SSH admin initializer (no hardcoded passwords)
│   ├── src/
│   │   ├── config/db.js        # MongoDB Atlas connection
│   │   ├── constants/          # Roles, blood groups, workflow statuses
│   │   ├── controllers/        # Auth, Donor, BloodRequest, Organisation, Admin handlers
│   │   ├── middleware/         # protect, authorizeRoles, adminOnly, errorMiddleware
│   │   ├── models/             # User, DonorProfile, BloodRequest, DonorResponse, Organisation
│   │   ├── routes/             # Mounted under /api/*
│   │   └── server.js           # API router, Helmet, rate limits, & production client/dist SPA
│   ├── test_blood_requests.js  # Backend blood request & privacy regression suite (37 tests)
│   ├── test_organisations.js   # Backend organisation & admin verification suite (21 tests)
│   ├── .env.example
│   └── API.md                  # Complete REST API contract reference
├── PROJECT_STATUS.md           # Development milestones, build stats, and QA log
└── README.md
```

In production (`NODE_ENV=production`), `server/src/server.js`:
1. Serves all `/api/*` endpoints and forces unmatched `/api/*` paths to return JSON `404` (or `401` on protected prefixes) before any frontend routing.
2. Serves static files from `client/dist` via `express.static`.
3. Routes React Router deep links and browser refreshes through Express 5 wildcard `app.get('/{*splat}', ...)` to `client/dist/index.html`.

---

## Local Installation & Setup

### Prerequisites
- Node.js `v20.19+` or `v22.12+` (verified with `v22.13.1`)
- npm
- A MongoDB Atlas cluster URI

### 1. Clone and install dependencies
```bash
git clone https://github.com/Nutan1128/-JeevanSetu.git
cd JeevanSetu

npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

**Backend (`server/.env`):** copy `server/.env.example` and populate values:
```env
PORT=5000
MONGODB_URI=<your_mongodb_atlas_connection_string>
JWT_SECRET=<your_random_64_char_secret>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

**Frontend (`client/.env`):** copy `client/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Initialize an Administrator Account (Optional Local Setup)
Never register admins via public signup. Use the interactive seed script:
```bash
cd server
node scripts/seedAdmin.js
```

### 4. Start Local Development Servers (Two Terminals)
Terminal 1 (Backend on port `5000`):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend on port `5173`):
```bash
cd client
npm run dev
```

---

## API Documentation Reference

Complete endpoint contracts, query parameters, role guards, error schemas, and consent behavior are documented in [server/API.md](./server/API.md).

Health check endpoint: `GET /api/health`

---

## Testing Instructions

### Automated Backend Regression Suites
With the backend running locally (pointing to a non-destructive development or demo database; temporary `@example.invalid` test records are cleaned up automatically after each suite):
```bash
cd server
node test_organisations.js
node test_blood_requests.js
```

### Frontend Build & Linter
```bash
cd client
npm run build
npm run lint
```

### Local Production Single-Service Verification
```bash
cd client
npm run build
cd ../server
# PowerShell:
$env:NODE_ENV="production"; npm start
```
Then visit `http://localhost:5000`, confirm `GET /api/health` returns `"environment": "production"`, refresh deep routes like `/organisations`, and verify invalid API paths like `/api/unknown` return JSON `404`.

---

## Deployment Instructions (Single-Service on Render)

Deploy JeevanSetu as a **single Node.js Web Service** on Render serving both `client/dist` and `/api/*` from the same origin:

1. **Render Service Settings:**
   - **Repository:** Your GitHub repository (`Nutan1128/-JeevanSetu`)
   - **Branch:** `main`
   - **Root Directory:** *(leave blank / root repository)*
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm --prefix client install --include=dev && npm --prefix client run build && npm --prefix server install --omit=dev
     ```
     *(Notice `--include=dev` on `client` ensures Vite and Tailwind CSS install even when `NODE_ENV=production` is configured on Render.)*
   - **Start Command:**
     ```bash
     npm --prefix server start
     ```
     *(Executes `node src/server.js` from `server/package.json`.)*
   - **Health Check Path:** `/api/health`

2. **Render Environment Variables:**
   - `NODE_ENV` = `production`
   - `NODE_VERSION` = `22.13.1`
   - `MONGODB_URI` = Dedicated demonstration Atlas URI (e.g., database name `jeevansetu_demo` instead of exposing your development database)
   - `JWT_SECRET` = Strong randomly generated secret string (`openssl rand -hex 32`)
   - `CLIENT_URL` = Your public Render service URL (e.g., `https://jeevansetu.onrender.com`)

3. **MongoDB Atlas Network Access:**
   - In MongoDB Atlas **Network Access**, add Render's outbound static IP ranges for your service region (listed under **Outbound IP Addresses** in your Render service **Connect** / settings panel), or restrict to the narrowest supported Atlas access list for your deployment tier.

4. **Initialize the Demonstration Admin Account:**
   - Never expose default admin passwords in code. After deploying, run `node server/scripts/seedAdmin.js` once via the Render Shell (or locally against `MONGODB_URI` pointing to `jeevansetu_demo`) with interactive or temporary `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables, then clear temporary env vars.

5. **Post-Deployment Smoke Checks:**
   - Visit `https://<your-app>.onrender.com/api/health` and verify `200 OK` JSON with `"environment": "production"`.
   - Visit `/` and `/organisations`, then refresh the browser on `/organisations` and `/login` to verify Express SPA routing.
   - Verify unknown `/api/missing` returns JSON `404` without stack traces.
   - Register a temporary Patient or Donor test account, verify dashboard navigation works over `/api/*`, and confirm mobile viewport responsiveness.

---

## Privacy & MVP Limitations

- **Coordination Only:** JeevanSetu does not screen donors medically, confirm ABO/Rh cross-match compatibility, or replace licensed blood banks and emergency medical services.
- **Session Persistence Trade-Off:** JWTs are currently stored in `sessionStorage` per browser tab for this MVP; production systems handling sensitive health workflows at scale should evaluate `HttpOnly` secure cookies and refresh token rotation.
- **No Unconsented Contact Exposure:** Donor search never includes contact info, and organisation contacts remain hidden until administrator approval **and** explicit `publishContact` consent.
- **Image Attribution:** Editorial clinic photographs in `client/src/assets/` are AI-generated illustrative assets documented in [client/src/assets/ASSETS.md](./client/src/assets/ASSETS.md); subjects do not represent real patients or platform users.
