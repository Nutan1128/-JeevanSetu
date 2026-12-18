# JeevanSetu Backend API Reference

**Base URL (development):** `http://localhost:5000`

> **Coordination Disclaimer:** JeevanSetu is a coordination platform only. It does not determine medical blood compatibility, confirm donor eligibility, guarantee blood availability, or replace emergency medical services and authorised blood banks.

---

## Global Conventions

### Headers
- **JSON payloads:** `Content-Type: application/json` (request body limit: `100kb`)
- **Protected endpoints:** `Authorization: Bearer <jwt_token>`

### Standard Error Response
All errors return JSON in this structure (`stack` is included only when `NODE_ENV !== 'production'`):
```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

### Rate Limiting
- `POST /api/auth/register` and `POST /api/auth/login` are rate-limited to **50 requests per 15 minutes** per IP (`429 Too Many Requests` when exceeded).

### Privacy & Consent Rules
1. **Patient Privacy:** `GET /api/requests` (browsing) and `GET /api/requests/:id` (for non-owner, non-admin callers) hide `patientName`, `additionalNotes`, and `requester`. Only the request owner (`GET /api/requests/my`, `GET /api/requests/:id`) and `ADMIN` (`GET /api/requests/:id`) receive full patient details.
2. **Donor Contact Consent:** Donor `phone` is never exposed in donor search (`GET /api/donors/matches`). In `GET /api/requests/:id/responses`, the donor's `phone` is shared **only with the request owner** when `status === "INTERESTED"` **and** `shareContact === true`. Revoking consent (`shareContact: false`) or withdrawing (`WITHDRAWN`) hides `phone` immediately. Passwords and emails are never exposed.
3. **Organisation Contact Publication:** `publishContact` defaults to `false`. `contactEmail` and `contactPhone` appear in the public directory (`GET /api/organisations` and `GET /api/organisations/:id`) **only when** `publishContact === true`, `verificationStatus === "APPROVED"`, and the linked `User` account has `isActive === true`.

---

## 1. Health Check

### `GET /api/health`
- **Auth:** Public
- **Success (`200`):**
```json
{
  "success": true,
  "message": "JeevanSetu API is running",
  "environment": "development"
}
```

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/register`
- **Auth:** Public (Rate-limited)
- **Allowed public roles:** `PATIENT`, `DONOR`, `ORGANISATION` (`ADMIN` is blocked with `403`).
- **Request Body:**
```json
{
  "name": "Asha Deshmukh",
  "email": "asha@example.com",
  "password": "Password123",
  "role": "DONOR",
  "phone": "9876543210",
  "city": "Pune",
  "locality": "Kothrud",
  "bloodGroup": "O+"
}
```
  - Optional when `role === "DONOR"`: `bloodGroup` (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), `preferredCity`, `preferredLocality`, `lastDonationDate`, `notes`. Creates a linked `DonorProfile` only if `bloodGroup` is provided.
  - Optional when `role === "ORGANISATION"`: `organisationName`, `organisationType` (`NGO`, `HOSPITAL`, `BLOOD_BANK`), `description`, `address`, `contactEmail`, `contactPhone`, `publishContact` (boolean, default `false`). Creates a linked `Organisation` (`PENDING`) when `organisationName`, `organisationType`, `city`, and `locality` are provided.
- **Success (`201`):**
```json
{
  "success": true,
  "message": "Registration successful",
  "token": "<jwt_token>",
  "user": {
    "_id": "6762...",
    "name": "Asha Deshmukh",
    "email": "asha@example.com",
    "role": "DONOR",
    "phone": "9876543210",
    "city": "Pune",
    "locality": "Kothrud",
    "isActive": true,
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  },
  "donorProfile": { "...": "present only if DonorProfile was created" }
}
```
- **Errors:** `400` (validation), `403` (`ADMIN` registration attempted), `409` (email exists), `429` (rate limit).

### `POST /api/auth/login`
- **Auth:** Public (Rate-limited)
- **Request Body:**
```json
{
  "email": "asha@example.com",
  "password": "Password123"
}
```
- **Success (`200`):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "<jwt_token>",
  "user": {
    "_id": "6762...",
    "name": "Asha Deshmukh",
    "email": "asha@example.com",
    "role": "DONOR",
    "phone": "9876543210",
    "city": "Pune",
    "locality": "Kothrud",
    "isActive": true,
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `400` (missing/invalid input), `401` (invalid credentials), `403` (inactive account), `429` (rate limit).

### `GET /api/auth/me`
- **Auth:** Required (`Bearer <token>`)
- **Role:** Any authenticated active user
- **Success (`200`):**
```json
{
  "success": true,
  "user": {
    "_id": "6762...",
    "name": "Asha Deshmukh",
    "email": "asha@example.com",
    "role": "DONOR",
    "phone": "9876543210",
    "city": "Pune",
    "locality": "Kothrud",
    "isActive": true,
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `401` (missing/invalid/expired token), `403` (inactive account).

---

## 3. Donors (`/api/donors`)

### `POST /api/donors/profile`
- **Auth:** Required | **Role:** `DONOR`
- **Request Body:** (`bloodGroup` required on initial create)
```json
{
  "bloodGroup": "O+",
  "isAvailable": true,
  "lastDonationDate": "2026-06-01T00:00:00.000Z",
  "preferredCity": "Pune",
  "preferredLocality": "Kothrud",
  "notes": "Available on weekends"
}
```
- **Success (`201` on create, `200` on update):**
```json
{
  "success": true,
  "message": "Donor profile created successfully",
  "profile": {
    "_id": "6762...",
    "user": "6762...",
    "bloodGroup": "O+",
    "isAvailable": true,
    "preferredCity": "Pune",
    "preferredLocality": "Kothrud",
    "notes": "Available on weekends",
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `400` (validation), `401`, `403` (non-donor or cross-user `user`/`userId` supplied).

### `GET /api/donors/profile`
- **Auth:** Required | **Role:** `DONOR`
- **Success (`200`):** `{ "success": true, "profile": { ... } }`
- **Errors:** `401`, `403`, `404` (profile not created yet).

### `PATCH /api/donors/availability`
- **Auth:** Required | **Role:** `DONOR`
- **Request Body:** `{ "isAvailable": false }` (strict boolean)
- **Success (`200`):** `{ "success": true, "message": "Donor availability updated successfully", "profile": { ... } }`
- **Errors:** `400` (non-boolean), `401`, `403`, `404`.

### `GET /api/donors/matches`
- **Auth:** Required | **Role:** Any authenticated user
- **Query Params:** `bloodGroup` (URL-encode `+` as `%2B`), `city` (case-insensitive exact, max 80 chars), `locality` (case-insensitive partial, max 80 chars), `page` (default `1`), `limit` (default `10`, max `50`).
- **Privacy:** Excludes `req.user._id`, `isAvailable: false`, and inactive `User` accounts (`isActive: false`). Never exposes `email`, `phone`, `password`, or `address`.
- **Success (`200`):**
```json
{
  "success": true,
  "message": "Potential donor matches retrieved. Results reflect self-reported blood group and location only, not medical confirmation of compatibility or availability.",
  "disclaimer": "Potential donor matches are coordination leads only and do not replace clinical compatibility testing or authorised blood banks.",
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 },
  "matches": [
    {
      "donorId": "6762...",
      "bloodGroup": "O+",
      "preferredCity": "Pune",
      "preferredLocality": "Kothrud",
      "isAvailable": true
    }
  ]
}
```
- **Errors:** `400` (invalid `bloodGroup` or overly long filter), `401`.

### `GET /api/donors/responses`
- **Auth:** Required | **Role:** `DONOR`
- **Query Params:** `requestId` (optional MongoDB ObjectId to fetch the donor's response for one request), `page` (default `1`), `limit` (default `10`, max `50`).
- **Privacy:** Queries only responses where `donor === req.user._id`. Populates only safe request coordination fields (`_id`, `bloodGroup`, `unitsRequired`, `hospitalName`, `city`, `locality`, `requiredBy`, `urgency`, `status`, `createdAt`) — never `patientName`, `additionalNotes`, or `requester`.
- **Success (`200`):**
```json
{
  "success": true,
  "disclaimer": "Donor responses reflect coordination interest only and do not confirm donation or clinical eligibility.",
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 },
  "responses": [
    {
      "_id": "6762...",
      "status": "INTERESTED",
      "message": "Available this afternoon",
      "shareContact": false,
      "createdAt": "2026-12-18T08:00:00.000Z",
      "updatedAt": "2026-12-18T08:00:00.000Z",
      "request": {
        "_id": "6762...",
        "bloodGroup": "O+",
        "unitsRequired": 2,
        "hospitalName": "Sahyadri Hospital",
        "city": "Pune",
        "locality": "Kothrud",
        "requiredBy": "2026-12-20T10:00:00.000Z",
        "urgency": "URGENT",
        "status": "PENDING",
        "createdAt": "2026-12-18T07:45:00.000Z"
      }
    }
  ]
}
```
- **Errors:** `400` (invalid `requestId`), `401`, `403` (non-donor).

---

## 4. Blood Requests & Donor Responses (`/api/requests`)

### `POST /api/requests`
- **Auth:** Required | **Role:** `PATIENT`
- **Request Body:** (`additionalNotes` canonical; `notes` accepted as fallback alias, max 500 chars)
```json
{
  "patientName": "Rohan Sharma",
  "bloodGroup": "O+",
  "unitsRequired": 2,
  "hospitalName": "Sahyadri Hospital",
  "city": "Pune",
  "locality": "Kothrud",
  "requiredBy": "2026-12-20T10:00:00.000Z",
  "urgency": "URGENT",
  "additionalNotes": "Contact hospital blood bank desk"
}
```
- **Success (`201`):**
```json
{
  "success": true,
  "message": "Blood request created successfully",
  "disclaimer": "Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.",
  "request": {
    "_id": "6762...",
    "requester": "6762...",
    "patientName": "Rohan Sharma",
    "bloodGroup": "O+",
    "unitsRequired": 2,
    "hospitalName": "Sahyadri Hospital",
    "city": "Pune",
    "locality": "Kothrud",
    "requiredBy": "2026-12-20T10:00:00.000Z",
    "urgency": "URGENT",
    "status": "PENDING",
    "additionalNotes": "Contact hospital blood bank desk",
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `400` (validation/past date/non-string notes), `401`, `403` (non-patient or mismatched `requester`).

### `GET /api/requests/my`
- **Auth:** Required | **Role:** `PATIENT`
- **Query Params:** `page` (default `1`), `limit` (default `10`, max `50`).
- **Success (`200`):** Returns `{ "success": true, "pagination": { ... }, "requests": [ ...full owner records including patientName and additionalNotes... ] }`.

### `GET /api/requests`
- **Auth:** Required | **Role:** Any authenticated user
- **Query Params:** `bloodGroup`, `city`, `locality`, `urgency` (`STANDARD`, `URGENT`, `CRITICAL`), `page`, `limit`.
- **Privacy & Expiration:** Returns only `PENDING` requests whose `requiredBy` is in the future. Omits `patientName`, `additionalNotes`, and `requester`.
- **Success (`200`):**
```json
{
  "success": true,
  "disclaimer": "Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.",
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 },
  "requests": [
    {
      "_id": "6762...",
      "bloodGroup": "O+",
      "unitsRequired": 2,
      "hospitalName": "Sahyadri Hospital",
      "city": "Pune",
      "locality": "Kothrud",
      "requiredBy": "2026-12-20T10:00:00.000Z",
      "urgency": "URGENT",
      "status": "PENDING",
      "createdAt": "2026-12-18T08:00:00.000Z"
    }
  ]
}
```

### `GET /api/requests/:id`
- **Auth:** Required | **Role:** Any authenticated user
- **Privacy:** Returns full details (`patientName`, `additionalNotes`, `requester`) only to the request owner or `ADMIN`; all other authenticated users receive the restricted coordination projection above.
- **Errors:** `400` (invalid ObjectId), `401`, `404`.

### `PATCH /api/requests/:id/status`
- **Auth:** Required | **Role:** Request owner (`PATIENT`) or `ADMIN`
- **Request Body:** `{ "status": "FULFILLED" }` or `{ "status": "CANCELLED" }` (`FULFILLED` and `CANCELLED` requests cannot reopen to `PENDING`).
- **Success (`200`):** `{ "success": true, "message": "Blood request status updated successfully", "request": { ... } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `POST /api/requests/:id/respond`
- **Auth:** Required | **Role:** `DONOR` (must have `DonorProfile` with `isAvailable: true`)
- **Request Body:**
```json
{
  "message": "Available this afternoon",
  "shareContact": false
}
```
  - `shareContact` is an optional strict boolean defaulting to `false`.
- **Success (`201`):**
```json
{
  "success": true,
  "message": "Response submitted successfully",
  "disclaimer": "Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.",
  "response": {
    "_id": "6762...",
    "request": "6762...",
    "donor": "6762...",
    "status": "INTERESTED",
    "shareContact": false,
    "message": "Available this afternoon",
    "createdAt": "2026-12-18T08:00:00.000Z",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `400` (unavailable/no profile/expired/closed/own request), `401`, `403`, `404`, `409` (duplicate response).

### `PATCH /api/requests/:id/respond`
- **Auth:** Required | **Role:** `DONOR` (response owner only)
- **Usage A — Update or revoke contact-sharing consent (without withdrawing):**
  - Request Body: `{ "shareContact": false }` (or `true`)
  - Success (`200`): `{ "success": true, "message": "Contact sharing preference updated successfully", "response": { ... } }`
- **Usage B — Withdraw response:**
  - Request Body: `{}` or `{ "status": "WITHDRAWN" }` (automatically sets `shareContact: false`)
  - Success (`200`): `{ "success": true, "message": "Response withdrawn successfully", "response": { ... } }`
- **Errors:** `400`, `401`, `403`, `404`.

### `GET /api/requests/:id/responses`
- **Auth:** Required | **Role:** Request owner (`PATIENT`) or `ADMIN`
- **Privacy:** `donor.phone` is included **only** when the caller is the request owner, `status === "INTERESTED"`, and `shareContact === true`. Never returns `email` or `password`.
- **Success (`200`):**
```json
{
  "success": true,
  "disclaimer": "Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.",
  "count": 1,
  "responses": [
    {
      "_id": "6762...",
      "status": "INTERESTED",
      "shareContact": true,
      "message": "Available this afternoon",
      "respondedAt": "2026-12-18T08:00:00.000Z",
      "updatedAt": "2026-12-18T08:00:00.000Z",
      "donor": {
        "name": "Asha Deshmukh",
        "bloodGroup": "O+",
        "preferredCity": "Pune",
        "preferredLocality": "Kothrud",
        "phone": "9876543210"
      }
    }
  ]
}
```
- **Errors:** `400`, `401`, `403`, `404`.

---

## 5. Organisations (`/api/organisations`)

### `POST /api/organisations/profile`
- **Auth:** Required | **Role:** `ORGANISATION`
- **Request Body:** (`organisationName`, `organisationType`, `city`, `locality` required on create; `publishContact` optional boolean, default `false`)
```json
{
  "organisationName": "Sahyadri Blood Bank",
  "organisationType": "BLOOD_BANK",
  "description": "24/7 voluntary blood bank coordination desk",
  "city": "Pune",
  "locality": "Deccan Gymkhana",
  "address": "Plot 30-C, Karve Road",
  "contactEmail": "desk@sahyadri.org",
  "contactPhone": "020-5550101",
  "publishContact": true
}
```
- **Note:** Editing `organisationName`, `organisationType`, `city`, `locality`, or `address` on an `APPROVED` organisation resets `verificationStatus` to `PENDING`. Updating `publishContact` alone does not trigger re-verification.
- **Success (`201` on create, `200` on update):** Returns `{ "success": true, "message": "...", "reverificationRequired": false, "organisation": { ... } }`.
- **Errors:** `400`, `401`, `403` (non-org, cross-user attempt, or setting `verificationStatus`).

### `GET /api/organisations/profile`
- **Auth:** Required | **Role:** `ORGANISATION`
- **Success (`200`):** `{ "success": true, "verificationStatus": "PENDING", "organisation": { ... } }`
- **Errors:** `401`, `403`, `404`.

### `GET /api/organisations`
- **Auth:** Public
- **Query Params:** `city`, `locality`, `organisationType` (`NGO`, `HOSPITAL`, `BLOOD_BANK`), `page` (default `1`), `limit` (default `10`, max `50`).
- **Privacy:** Returns only `APPROVED` organisations with `isActive: true` user accounts. `contactEmail` and `contactPhone` are included only when `publishContact === true`.
- **Success (`200`):**
```json
{
  "success": true,
  "disclaimer": "Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.",
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 },
  "organisations": [
    {
      "_id": "6762...",
      "organisationName": "Sahyadri Blood Bank",
      "organisationType": "BLOOD_BANK",
      "description": "24/7 voluntary blood bank coordination desk",
      "city": "Pune",
      "locality": "Deccan Gymkhana",
      "address": "Plot 30-C, Karve Road",
      "verificationStatus": "APPROVED",
      "publishContact": false,
      "updatedAt": "2026-12-18T08:00:00.000Z"
    }
  ]
}
```

### `GET /api/organisations/:id`
- **Auth:** Public
- **Privacy:** Same privacy-safe projection as `GET /api/organisations`. Returns `404` for missing, `PENDING`, `REJECTED`, or inactive organisations.
- **Errors:** `400` (invalid ObjectId), `404`.

---

## 6. Admin (`/api/admin`)

### `GET /api/admin/organisations`
- **Auth:** Required | **Role:** `ADMIN`
- **Query Params:** `status` or `verificationStatus` (`PENDING`, `APPROVED`, `REJECTED`), `page`, `limit`.
- **Success (`200`):** Returns paginated `organisations` with populated safe `user` fields (`name`, `email`, `role`, `isActive`, `createdAt` — never `password`).
- **Errors:** `400`, `401`, `403`.

### `PATCH /api/admin/organisations/:id/verify`
- **Auth:** Required | **Role:** `ADMIN`
- **Request Body:** `{ "verificationStatus": "APPROVED" }` or `{ "verificationStatus": "REJECTED" }`
- **Success (`200`):**
```json
{
  "success": true,
  "message": "Organisation approved successfully",
  "disclaimer": "Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.",
  "organisation": {
    "_id": "6762...",
    "organisationName": "Sahyadri Blood Bank",
    "verificationStatus": "APPROVED",
    "updatedAt": "2026-12-18T08:00:00.000Z"
  }
}
```
- **Errors:** `400` (invalid ID, invalid status, or already in target status), `401`, `403`, `404`.
