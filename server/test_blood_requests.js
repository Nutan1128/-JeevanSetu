const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const DonorProfile = require('./src/models/DonorProfile');
const BloodRequest = require('./src/models/BloodRequest');
const DonorResponse = require('./src/models/DonorResponse');

const BASE_URL = `http://localhost:${process.env.PORT || 5000}`;

const reqJson = async (endpoint, options = {}) => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
};

const results = [];
const runTest = async (name, fn) => {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, passed: false, error: err.message });
    console.error(`FAIL: ${name} -> ${err.message}`);
  }
};

const main = async () => {
  const ts = Date.now();
  const tempPassword = crypto.randomBytes(12).toString('hex');

  const p1Email = `br_patient1_${ts}@example.invalid`;
  const p2Email = `br_patient2_${ts}@example.invalid`;
  const d1Email = `br_donor1_${ts}@example.invalid`;
  const d2Email = `br_donor2_${ts}@example.invalid`;
  const adminEmail = `br_admin_${ts}@example.invalid`;
  const createdEmails = [p1Email, p2Email, d1Email, d2Email, adminEmail];

  const createdRequestIds = [];
  let p1Token;
  let p2Token;
  let d1Token;
  let d2Token;
  let adminToken;
  let req1Id;
  let req2Id;
  let req3Id;
  let d1ResponseId;

  await connectDB();

  try {
    // Ensure DonorResponse unique index exists before duplicate-response test
    await DonorResponse.init();

    // Register temporary Patient 1, Patient 2, Donor 1, Donor 2 via API
    const regP1 = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Patient One',
        email: p1Email,
        password: tempPassword,
        role: 'PATIENT',
        phone: '9800011111',
        city: 'Pune',
        locality: 'Kothrud',
      }),
    });
    assert.strictEqual(regP1.status, 201);
    p1Token = regP1.body.token;

    const regP2 = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Patient Two',
        email: p2Email,
        password: tempPassword,
        role: 'PATIENT',
        phone: '9800022222',
        city: 'Mumbai',
        locality: 'Andheri',
      }),
    });
    assert.strictEqual(regP2.status, 201);
    p2Token = regP2.body.token;

    const regD1 = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Donor Available',
        email: d1Email,
        password: tempPassword,
        role: 'DONOR',
        phone: '9800033333',
        city: 'Pune',
        locality: 'Kothrud',
        bloodGroup: 'O+',
      }),
    });
    assert.strictEqual(regD1.status, 201);
    d1Token = regD1.body.token;

    const regD2 = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Donor Unavailable',
        email: d2Email,
        password: tempPassword,
        role: 'DONOR',
        phone: '9800044444',
        city: 'Pune',
        locality: 'Deccan',
        bloodGroup: 'O+',
      }),
    });
    assert.strictEqual(regD2.status, 201);
    d2Token = regD2.body.token;

    // Mark Donor 2 unavailable
    const d2Off = await reqJson('/api/donors/availability', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${d2Token}` },
      body: JSON.stringify({ isAvailable: false }),
    });
    assert.strictEqual(d2Off.status, 200);

    // Create temporary ADMIN directly in DB (public ADMIN registration is blocked)
    await User.create({
      name: 'Temp Admin',
      email: adminEmail,
      password: tempPassword,
      role: 'ADMIN',
      city: 'Pune',
    });
    const loginAdmin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: tempPassword }),
    });
    assert.strictEqual(loginAdmin.status, 200);
    adminToken = loginAdmin.body.token;

    const futureDate = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const futureDate2 = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    await runTest('1. Patient creates a valid blood request', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Rohan Sharma',
          bloodGroup: 'O+',
          unitsRequired: 2,
          hospitalName: 'Sahyadri Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          urgency: 'URGENT',
          notes: 'Please contact reception desk',
        }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.request.status, 'PENDING');
      assert.strictEqual(res.body.request.additionalNotes, 'Please contact reception desk');
      assert(res.body.disclaimer && res.body.disclaimer.includes('coordination purposes only'));
      req1Id = res.body.request._id;
      createdRequestIds.push(req1Id);
    });

    await runTest('2. Invalid blood group is rejected', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Test',
          bloodGroup: 'X+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('3. Missing mandatory fields are rejected', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Incomplete Request',
          bloodGroup: 'A+',
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('4. Invalid units and urgency are rejected', async () => {
      const badUnits = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Test',
          bloodGroup: 'A+',
          unitsRequired: 15,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
        }),
      });
      assert.strictEqual(badUnits.status, 400);

      const badUrgency = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Test',
          bloodGroup: 'A+',
          unitsRequired: 2,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          urgency: 'LOW',
        }),
      });
      assert.strictEqual(badUrgency.status, 400);
    });

    await runTest('5. Past required-by date is rejected', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Test',
          bloodGroup: 'A+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: pastDate,
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    // Create additional requests for /my, filters, and pagination
    const r2 = await reqJson('/api/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${p1Token}` },
      body: JSON.stringify({
        patientName: 'Meera Kulkarni',
        bloodGroup: 'A+',
        unitsRequired: 1,
        hospitalName: 'Deenanath Hospital',
        city: 'Pune',
        locality: 'Erandwane',
        requiredBy: futureDate2,
        urgency: 'STANDARD',
      }),
    });
    assert.strictEqual(r2.status, 201);
    req2Id = r2.body.request._id;
    createdRequestIds.push(req2Id);

    const r3 = await reqJson('/api/requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${p2Token}` },
      body: JSON.stringify({
        patientName: 'Kabir Verma',
        bloodGroup: 'O+',
        unitsRequired: 3,
        hospitalName: 'Kokilaben Hospital',
        city: 'Mumbai',
        locality: 'Andheri West',
        requiredBy: futureDate,
        urgency: 'CRITICAL',
      }),
    });
    assert.strictEqual(r3.status, 201);
    req3Id = r3.body.request._id;
    createdRequestIds.push(req3Id);

    await runTest('6. Patient views only their own requests (/api/requests/my)', async () => {
      const res = await reqJson('/api/requests/my', {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(res.status, 200);
      const ids = res.body.requests.map((r) => r._id);
      assert(ids.includes(req1Id));
      assert(ids.includes(req2Id));
      assert(!ids.includes(req3Id));
    });

    await runTest('7. Pagination and filters work on GET /api/requests', async () => {
      const filtered = await reqJson(
        `/api/requests?bloodGroup=${encodeURIComponent('O+')}&city=pUnE&locality=koth&urgency=URGENT`,
        { headers: { Authorization: `Bearer ${d1Token}` } }
      );
      assert.strictEqual(filtered.status, 200);
      assert(filtered.body.requests.some((r) => r._id === req1Id));
      assert(!filtered.body.requests.some((r) => r._id === req3Id));

      const page1 = await reqJson('/api/requests/my?page=1&limit=1', {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      const page2 = await reqJson('/api/requests/my?page=2&limit=1', {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(page1.body.requests.length, 1);
      assert.strictEqual(page2.body.requests.length, 1);
      assert.notStrictEqual(page1.body.requests[0]._id, page2.body.requests[0]._id);
    });

    await runTest('8. Authenticated users can browse PENDING requests', async () => {
      const res = await reqJson('/api/requests', {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(res.status, 200);
      assert(res.body.requests.every((r) => r.status === 'PENDING'));
      assert(res.body.disclaimer);
    });

    await runTest('9. Unauthenticated users are blocked', async () => {
      const rA = await reqJson('/api/requests');
      const rB = await reqJson('/api/requests/my');
      assert.strictEqual(rA.status, 401);
      assert.strictEqual(rB.status, 401);
    });

    await runTest('10. Donor can respond to a PENDING request', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'I can reach within 45 minutes.' }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.response.status, 'INTERESTED');
      assert(res.body.disclaimer);
      d1ResponseId = res.body.response._id;
    });

    await runTest('11. Unavailable donor cannot respond', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d2Token}` },
        body: JSON.stringify({ message: 'Trying while unavailable' }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('12. Patient cannot respond as a donor', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${p2Token}` },
        body: JSON.stringify({ message: 'Patient trying to respond' }),
      });
      assert.strictEqual(res.status, 403);
    });

    await runTest('13. Duplicate donor response is prevented', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Duplicate attempt' }),
      });
      assert.strictEqual(res.status, 409);
    });

    await runTest('14. Request owner can view responses with safe donor fields only', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/responses`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.responses.length, 1);
      const item = res.body.responses[0];
      assert.strictEqual(item.status, 'INTERESTED');
      assert.strictEqual(item.donor.name, 'Donor Available');
      assert.strictEqual(item.donor.bloodGroup, 'O+');
      assert(!('email' in item.donor));
      assert(!('phone' in item.donor));
      assert(!('password' in item.donor));
      assert(!('address' in item.donor));
    });

    await runTest('15. Unrelated patient cannot view private responses', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/responses`, {
        headers: { Authorization: `Bearer ${p2Token}` },
      });
      assert.strictEqual(res.status, 403);
    });

    await runTest('16. Donor cannot withdraw another donor response', async () => {
      const resNoId = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d2Token}` },
      });
      assert.strictEqual(resNoId.status, 404);

      const resCrossId = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d2Token}` },
        body: JSON.stringify({ responseId: d1ResponseId }),
      });
      assert.strictEqual(resCrossId.status, 403);
    });

    await runTest('17. Donor can withdraw own response and repeated withdraw is blocked', async () => {
      const first = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(first.status, 200);
      assert.strictEqual(first.body.response.status, 'WITHDRAWN');

      const second = await reqJson(`/api/requests/${req1Id}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(second.status, 400);
    });

    await runTest('18. Non-owner cannot update request status', async () => {
      const res = await reqJson(`/api/requests/${req1Id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${p2Token}` },
        body: JSON.stringify({ status: 'FULFILLED' }),
      });
      assert.strictEqual(res.status, 403);
    });

    await runTest('19. Admin can update request status & fulfilled cannot reopen', async () => {
      const fulfill = await reqJson(`/api/requests/${req1Id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ status: 'FULFILLED' }),
      });
      assert.strictEqual(fulfill.status, 200);
      assert.strictEqual(fulfill.body.request.status, 'FULFILLED');

      const reopen = await reqJson(`/api/requests/${req1Id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({ status: 'PENDING' }),
      });
      assert.strictEqual(reopen.status, 400);
    });

    await runTest('20. Cancelled request cannot be reopened & donor cannot respond to closed request', async () => {
      const cancel = await reqJson(`/api/requests/${req3Id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${p2Token}` },
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      assert.strictEqual(cancel.status, 200);

      const reopen = await reqJson(`/api/requests/${req3Id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${p2Token}` },
        body: JSON.stringify({ status: 'PENDING' }),
      });
      assert.strictEqual(reopen.status, 400);

      const respondClosed = await reqJson(`/api/requests/${req3Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Too late' }),
      });
      assert.strictEqual(respondClosed.status, 400);
    });

    await runTest('21. Invalid ObjectIds and missing requests return 400 and 404', async () => {
      const badId = await reqJson('/api/requests/not-an-id', {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(badId.status, 400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const notFoundRes = await reqJson(`/api/requests/${missingId}`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(notFoundRes.status, 404);
    });

    await runTest('22. No sensitive fields leak in request listings or detail responses', async () => {
      const list = await reqJson('/api/requests', {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      const detail = await reqJson(`/api/requests/${req2Id}`, {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      for (const record of [...list.body.requests, detail.body.request]) {
        assert(!('email' in record));
        assert(!('phone' in record));
        assert(!('password' in record));
      }
    });

    let notesCanonicalReqId;
    await runTest('23. Creating a request using additionalNotes directly', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Canonical Notes Patient',
          bloodGroup: 'B+',
          unitsRequired: 1,
          hospitalName: 'Jehangir Hospital',
          city: 'Pune',
          locality: 'Bund Garden',
          requiredBy: futureDate,
          additionalNotes: 'Direct additionalNotes value',
        }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.request.additionalNotes, 'Direct additionalNotes value');
      notesCanonicalReqId = res.body.request._id;
      createdRequestIds.push(notesCanonicalReqId);
    });

    await runTest('24. Creating a request using the legacy notes alias', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Legacy Notes Patient',
          bloodGroup: 'AB+',
          unitsRequired: 1,
          hospitalName: 'Ruby Hall Clinic',
          city: 'Pune',
          locality: 'Sangamwadi',
          requiredBy: futureDate,
          notes: 'Legacy notes alias value',
        }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.request.additionalNotes, 'Legacy notes alias value');
      createdRequestIds.push(res.body.request._id);
    });

    await runTest('25. additionalNotes takes precedence when both additionalNotes and notes are provided', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Precedence Patient',
          bloodGroup: 'O-',
          unitsRequired: 1,
          hospitalName: 'KEM Hospital',
          city: 'Pune',
          locality: 'Rasta Peth',
          requiredBy: futureDate,
          additionalNotes: 'Preferred additionalNotes',
          notes: 'Ignored alias notes',
        }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.request.additionalNotes, 'Preferred additionalNotes');
      createdRequestIds.push(res.body.request._id);
    });

    await runTest('26. GET /api/requests/my returns the saved additionalNotes', async () => {
      const res = await reqJson('/api/requests/my', {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(res.status, 200);
      const saved = res.body.requests.find((r) => r._id === notesCanonicalReqId);
      assert(saved);
      assert.strictEqual(saved.additionalNotes, 'Direct additionalNotes value');
    });

    await runTest('27. GET /api/requests hides patientName and additionalNotes from general browsing', async () => {
      const res = await reqJson(`/api/requests?bloodGroup=${encodeURIComponent('B+')}&city=Pune`, {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(res.status, 200);
      const saved = res.body.requests.find((r) => r._id === notesCanonicalReqId);
      assert(saved);
      assert(!('patientName' in saved));
      assert(!('additionalNotes' in saved));
      assert(!('requester' in saved));
      assert.strictEqual(saved.hospitalName, 'Jehangir Hospital');
    });

    await runTest('28. GET /api/requests/:id hides private fields from unrelated users and shows them to owner/ADMIN', async () => {
      const donorView = await reqJson(`/api/requests/${notesCanonicalReqId}`, {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(donorView.status, 200);
      assert(!('patientName' in donorView.body.request));
      assert(!('additionalNotes' in donorView.body.request));
      assert(!('requester' in donorView.body.request));

      const ownerView = await reqJson(`/api/requests/${notesCanonicalReqId}`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(ownerView.status, 200);
      assert.strictEqual(ownerView.body.request.patientName, 'Canonical Notes Patient');
      assert.strictEqual(ownerView.body.request.additionalNotes, 'Direct additionalNotes value');

      const adminView = await reqJson(`/api/requests/${notesCanonicalReqId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(adminView.status, 200);
      assert.strictEqual(adminView.body.request.patientName, 'Canonical Notes Patient');
      assert.strictEqual(adminView.body.request.additionalNotes, 'Direct additionalNotes value');
    });

    await runTest('29. Numeric additionalNotes is rejected with HTTP 400', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Numeric Notes',
          bloodGroup: 'A+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          additionalNotes: 12345,
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('30. Object additionalNotes is rejected with HTTP 400', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Object Notes',
          bloodGroup: 'A+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          additionalNotes: { text: 'object not allowed' },
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('31. additionalNotes exceeding 500 characters is rejected with HTTP 400', async () => {
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Long Notes',
          bloodGroup: 'A+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          additionalNotes: 'A'.repeat(501),
        }),
      });
      assert.strictEqual(res.status, 400);
    });

    await runTest('32. Valid 500-character additionalNotes value is accepted', async () => {
      const exact500 = 'B'.repeat(500);
      const res = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Exact 500 Notes',
          bloodGroup: 'A+',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
          additionalNotes: exact500,
        }),
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.request.additionalNotes, exact500);
      assert.strictEqual(res.body.request.additionalNotes.length, 500);
      createdRequestIds.push(res.body.request._id);
    });

    await runTest('33. Donor contact sharing disabled by default and non-boolean rejected', async () => {
      const badConsent = await reqJson(`/api/requests/${req2Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Testing invalid consent', shareContact: 'yes' }),
      });
      assert.strictEqual(badConsent.status, 400);

      const defaultResp = await reqJson(`/api/requests/${req2Id}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Default no phone sharing' }),
      });
      assert.strictEqual(defaultResp.status, 201);
      assert.strictEqual(defaultResp.body.response.shareContact, false);

      const ownerView = await reqJson(`/api/requests/${req2Id}/responses`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(ownerView.status, 200);
      const item = ownerView.body.responses[0];
      assert.strictEqual(item.shareContact, false);
      assert(!('phone' in item.donor));
      assert(!('email' in item.donor));
      assert(!('password' in item.donor));
    });

    await runTest('34. Explicit donor contact consent shares phone only with request owner', async () => {
      const consentRes = await reqJson(`/api/requests/${notesCanonicalReqId}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Happy to coordinate by phone', shareContact: true }),
      });
      assert.strictEqual(consentRes.status, 201);
      assert.strictEqual(consentRes.body.response.shareContact, true);

      const ownerView = await reqJson(`/api/requests/${notesCanonicalReqId}/responses`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(ownerView.status, 200);
      assert.strictEqual(ownerView.body.responses[0].donor.phone, '9800033333');
      assert(!('email' in ownerView.body.responses[0].donor));
      assert(!('password' in ownerView.body.responses[0].donor));

      // Unauthorized patient cannot access shared contacts
      const unauthView = await reqJson(`/api/requests/${notesCanonicalReqId}/responses`, {
        headers: { Authorization: `Bearer ${p2Token}` },
      });
      assert.strictEqual(unauthView.status, 403);

      // General donor search never exposes phone
      const donorSearch = await reqJson(
        `/api/donors/matches?bloodGroup=${encodeURIComponent('O+')}&city=Pune`,
        { headers: { Authorization: `Bearer ${p1Token}` } }
      );
      assert.strictEqual(donorSearch.status, 200);
      for (const m of donorSearch.body.matches) {
        assert(!('phone' in m));
        assert(!('email' in m));
      }
    });

    await runTest('35. Revoking contact consent hides phone while keeping INTERESTED status', async () => {
      const revokeRes = await reqJson(`/api/requests/${notesCanonicalReqId}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ shareContact: false }),
      });
      assert.strictEqual(revokeRes.status, 200);
      assert.strictEqual(revokeRes.body.response.status, 'INTERESTED');
      assert.strictEqual(revokeRes.body.response.shareContact, false);

      const ownerView = await reqJson(`/api/requests/${notesCanonicalReqId}/responses`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(ownerView.status, 200);
      assert(!('phone' in ownerView.body.responses[0].donor));
    });

    await runTest('36. Withdrawing a consented response revokes consent and hides phone', async () => {
      const reConsent = await reqJson(`/api/requests/${notesCanonicalReqId}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ shareContact: true }),
      });
      assert.strictEqual(reConsent.status, 200);

      const withdraw = await reqJson(`/api/requests/${notesCanonicalReqId}/respond`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(withdraw.status, 200);
      assert.strictEqual(withdraw.body.response.status, 'WITHDRAWN');
      assert.strictEqual(withdraw.body.response.shareContact, false);

      const ownerView = await reqJson(`/api/requests/${notesCanonicalReqId}/responses`, {
        headers: { Authorization: `Bearer ${p1Token}` },
      });
      assert.strictEqual(ownerView.status, 200);
      assert(!('phone' in ownerView.body.responses[0].donor));
    });

    await runTest('37. Expired PENDING requests are excluded from browsing and cannot be responded to', async () => {
      const expCreate = await reqJson('/api/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${p1Token}` },
        body: JSON.stringify({
          patientName: 'Expired Check',
          bloodGroup: 'A-',
          unitsRequired: 1,
          hospitalName: 'City Hospital',
          city: 'Pune',
          locality: 'Kothrud',
          requiredBy: futureDate,
        }),
      });
      assert.strictEqual(expCreate.status, 201);
      const expId = expCreate.body.request._id;
      createdRequestIds.push(expId);

      // Simulate time passing past requiredBy
      await BloodRequest.updateOne(
        { _id: expId },
        { requiredBy: new Date(Date.now() - 60 * 60 * 1000) }
      );

      const browse = await reqJson(`/api/requests?bloodGroup=${encodeURIComponent('A-')}&city=Pune`, {
        headers: { Authorization: `Bearer ${d1Token}` },
      });
      assert.strictEqual(browse.status, 200);
      assert(!browse.body.requests.some((r) => r._id === expId));

      const respondExpired = await reqJson(`/api/requests/${expId}/respond`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${d1Token}` },
        body: JSON.stringify({ message: 'Late response' }),
      });
      assert.strictEqual(respondExpired.status, 400);
    });

    const passedCount = results.filter((r) => r.passed).length;
    const failedCount = results.length - passedCount;
    console.log(`\nSummary: ${passedCount}/${results.length} passed, ${failedCount} failed`);
    if (failedCount > 0) {
      process.exitCode = 1;
    }
  } finally {
    const users = await User.find({ email: { $in: createdEmails } }).select('_id');
    const userIds = users.map((u) => u._id);

    const delResponses = await DonorResponse.deleteMany({
      $or: [{ request: { $in: createdRequestIds } }, { donor: { $in: userIds } }],
    });
    const delRequests = await BloodRequest.deleteMany({
      $or: [{ _id: { $in: createdRequestIds } }, { requester: { $in: userIds } }],
    });
    const delProfiles = await DonorProfile.deleteMany({ user: { $in: userIds } });
    const delUsers = await User.deleteMany({ _id: { $in: userIds } });

    console.log('Cleanup:', {
      deletedResponses: delResponses.deletedCount,
      deletedRequests: delRequests.deletedCount,
      deletedDonorProfiles: delProfiles.deletedCount,
      deletedUsers: delUsers.deletedCount,
    });

    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
