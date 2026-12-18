# JeevanSetu

**JeevanSetu** is a full-stack MERN blood donation coordination platform designed to connect patients and requesters, voluntary blood donors, hospitals, NGOs, and blood banks.

> **Disclaimer:** JeevanSetu is a coordination platform only. It is not a replacement for emergency medical services, authorised blood banks, or clinical blood compatibility testing.

---

## Planned Features

- **User Authentication & Role-Based Access:** Support for Patient / Requester, Blood Donor, Organisation, and Admin roles using JWT and bcrypt.
- **Donor Profiles & Availability:** Manage donor blood group, locality, and availability status with consent-aware contact privacy.
- **Blood Group & Locality Matching:** Help locate compatible and nearby voluntary donors.
- **Emergency Blood Requests & Tracking:** Create urgent blood requests, collect donor responses, and track request statuses.
- **Organisation Directory & Admin Verification:** Public directory of hospitals, NGOs, and blood banks approved by platform administrators.

---

## Technology Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose
- **Authentication & Validation:** JWT (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `express-validator`
- **Version Control:** Git & GitHub

---

## Project Structure

```text
JeevanSetu/
├── .gitignore
├── README.md
└── server/                 # Node.js & Express backend API
    ├── .env.example
    ├── package.json
    └── src/
        ├── config/
        ├── constants/
        ├── controllers/
        ├── middleware/
        ├── models/
        ├── routes/
        ├── utils/
        └── server.js
```

---

## Current Development Status

- **Stage 1 (In Progress / Initialized):** Root repository setup and minimal Express backend with `GET /api/health` endpoint.
- **Upcoming:** MongoDB Atlas connection, data models, authentication APIs, and React + Vite frontend setup.
