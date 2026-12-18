const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const DonorProfile = require('./src/models/DonorProfile');
const Organisation = require('./src/models/Organisation');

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

  const org1Email = `org1_${ts}@example.invalid`;
  const org2Email = `org2_${ts}@example.invalid`;
  const orgRollbackEmail = `org_rollback_${ts}@example.invalid`;
  const patientEmail = `org_patient_${ts}@example.invalid`;
  const donorActiveEmail = `org_donor_active_${ts}@example.invalid`;
  const donorInactiveEmail = `org_donor_inactive_${ts}@example.invalid`;
  const adminEmail = `org_admin_${ts}@example.invalid`;

  const createdEmails = [
    org1Email,
    org2Email,
    orgRollbackEmail,
    patientEmail,
    donorActiveEmail,
    donorInactiveEmail,
    adminEmail,
  ];

  let org1Token;
  let org2Token;
  let patientToken;
  let donorActiveToken;
  let adminToken;
  let org1UserId;
  let org1Id;
  let org2Id;
  let donorActiveProfileId;
  let donorInactiveProfileId;

  await connectDB();

  try {
    // Register Patient
    const regPatient = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Patient',
        email: patientEmail,
        password: tempPassword,
        role: 'PATIENT',
        city: 'Pune',
      }),
    });
    assert.strictEqual(regPatient.status, 201);
    patientToken = regPatient.body.token;

    // Register Active & Inactive Donors for Test 22
    const regDonorActive = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Active Search Donor',
        email: donorActiveEmail,
        password: tempPassword,
        role: 'DONOR',
        city: 'Nagpur',
        locality: 'Dharampeth',
        bloodGroup: 'AB-',
      }),
    });
    assert.strictEqual(regDonorActive.status, 201);
    donorActiveToken = regDonorActive.body.token;
    donorActiveProfileId = regDonorActive.body.donorProfile._id;

    const regDonorInactive = await reqJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Inactive Search Donor',
        email: donorInactiveEmail,
        password: tempPassword,
        role: 'DONOR',
        city: 'Nagpur',
        locality: 'Dharampeth',
        bloodGroup: 'AB-',
      }),
    });
    assert.strictEqual(regDonorInactive.status, 201);
    donorInactiveProfileId = regDonorInactive.body.donorProfile._id;
    await User.updateOne({ email: donorInactiveEmail }, { isActive: false });

    // Create temporary ADMIN directly in DB
    await User.create({
      name: 'Temp Org Admin',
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

    await runTest('1-2. Organisation registration creates linked PENDING profile', async () => {
      const res = await reqJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Sahyadri Blood Bank Rep',
          email: org1Email,
          password: tempPassword,
          role: 'ORGANISATION',
          city: 'Pune',
          locality: 'Deccan Gymkhana',
          organisationName: 'Sahyadri Blood Bank',
          organisationType: 'BLOOD_BANK',
          description: '24/7 voluntary blood bank coordination desk',
          address: 'Plot 30-C, Karve Road',
          contactEmail: 'desk@sahyadri.example.invalid',
          contactPhone: '020-5550101',
        }),
      });
      assert.strictEqual(res.status, 201);
      assert(res.body.organisation);
      assert.strictEqual(res.body.organisation.verificationStatus, 'PENDING');
      org1Token = res.body.token;
      org1UserId = res.body.user._id;
      org1Id = res.body.organisation._id;
    });

    await runTest('0b. Organisation registration rollback leaves no orphan user on profile error', async () => {
      const res = await reqJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Broken Org',
          email: orgRollbackEmail,
          password: tempPassword,
          role: 'ORGANISATION',
          city: 'Pune',
          locality: 'Kothrud',
          organisationName: 'Broken Clinic',
          organisationType: 'CLINIC_INVALID',
        }),
      });
      assert.strictEqual(res.status, 400);
      const orphan = await User.findOne({ email: orgRollbackEmail });
      assert.strictEqual(orphan, null);
    });

    await runTest('3. Organisation can create and update its own profile', async () => {
      // Register Org 2 without initial org details, then create via POST /api/organisations/profile
      const regOrg2 = await reqJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Jeevan NGO Rep',
          email: org2Email,
          password: tempPassword,
          role: 'ORGANISATION',
          city: 'Mumbai',
          locality: 'Bandra West',
        }),
      });
      assert.strictEqual(regOrg2.status, 201);
      assert.strictEqual(regOrg2.body.organisation, undefined);
      org2Token = regOrg2.body.token;

      const created = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org2Token}` },
        body: JSON.stringify({
          organisationName: 'Jeevan Care NGO',
          organisationType: 'NGO',
          city: 'Pune',
          locality: 'Kothrud',
          description: 'Community blood drive coordinators',
          contactEmail: 'contact@jeevancare.example.invalid',
          contactPhone: '9800099999',
        }),
      });
      assert.strictEqual(created.status, 201);
      assert.strictEqual(created.body.organisation.verificationStatus, 'PENDING');
      org2Id = created.body.organisation._id;

      const updated = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org2Token}` },
        body: JSON.stringify({
          description: 'Updated community blood drive coordinators',
        }),
      });
      assert.strictEqual(updated.status, 200);
      assert.strictEqual(
        updated.body.organisation.description,
        'Updated community blood drive coordinators'
      );
    });

    await runTest('4. Organisation can retrieve its own profile and status', async () => {
      const res = await reqJson('/api/organisations/profile', {
        headers: { Authorization: `Bearer ${org1Token}` },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.verificationStatus, 'PENDING');
      assert.strictEqual(res.body.organisation._id, org1Id);
    });

    await runTest('5. Patient cannot create or read organisation profile', async () => {
      const postRes = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${patientToken}` },
        body: JSON.stringify({
          organisationName: 'Fake Org',
          organisationType: 'NGO',
          city: 'Pune',
          locality: 'Kothrud',
        }),
      });
      const getRes = await reqJson('/api/organisations/profile', {
        headers: { Authorization: `Bearer ${patientToken}` },
      });
      assert.strictEqual(postRes.status, 403);
      assert.strictEqual(getRes.status, 403);
    });

    await runTest('6. Organisation cannot modify another organisation profile', async () => {
      const res = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org2Token}` },
        body: JSON.stringify({
          user: org1UserId,
          organisationName: 'Hijacked Name',
        }),
      });
      assert.strictEqual(res.status, 403);

      const checkOrg1 = await reqJson('/api/organisations/profile', {
        headers: { Authorization: `Bearer ${org1Token}` },
      });
      assert.strictEqual(checkOrg1.body.organisation.organisationName, 'Sahyadri Blood Bank');
    });

    await runTest('7. Organisation cannot approve itself', async () => {
      const res = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org1Token}` },
        body: JSON.stringify({
          verificationStatus: 'APPROVED',
        }),
      });
      assert.strictEqual(res.status, 403);
    });

    await runTest('8. Pending organisations do not appear in public directory', async () => {
      const listRes = await reqJson('/api/organisations');
      assert.strictEqual(listRes.status, 200);
      const ids = listRes.body.organisations.map((o) => o._id);
      assert(!ids.includes(org1Id));
      assert(!ids.includes(org2Id));

      const detailRes = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailRes.status, 404);
    });

    await runTest('9. Admin can list pending organisations without exposing passwords', async () => {
      const res = await reqJson('/api/admin/organisations?status=PENDING&limit=50', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(res.status, 200);
      const found = res.body.organisations.find((o) => o._id === org1Id);
      assert(found);
      assert.strictEqual(found.verificationStatus, 'PENDING');
      assert(found.user && !('password' in found.user));
    });

    await runTest('10-11. Admin can approve organisation and it appears in public directory', async () => {
      const approve1 = await reqJson(`/api/admin/organisations/${org1Id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'APPROVED' }),
      });
      assert.strictEqual(approve1.status, 200);
      assert.strictEqual(approve1.body.organisation.verificationStatus, 'APPROVED');

      const approve2 = await reqJson(`/api/admin/organisations/${org2Id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'APPROVED' }),
      });
      assert.strictEqual(approve2.status, 200);

      const listRes = await reqJson('/api/organisations?city=Pune');
      assert.strictEqual(listRes.status, 200);
      const ids = listRes.body.organisations.map((o) => o._id);
      assert(ids.includes(org1Id));
      assert(ids.includes(org2Id));

      const detailRes = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailRes.status, 200);
      assert.strictEqual(detailRes.body.organisation._id, org1Id);
    });

    await runTest('12. City, locality, and organisationType filters work', async () => {
      const res = await reqJson(
        '/api/organisations?city=pUnE&locality=deccan&organisationType=BLOOD_BANK'
      );
      assert.strictEqual(res.status, 200);
      const ids = res.body.organisations.map((o) => o._id);
      assert(ids.includes(org1Id));
      assert(!ids.includes(org2Id));
    });

    await runTest('13. Pagination works on public directory', async () => {
      const p1 = await reqJson('/api/organisations?city=Pune&page=1&limit=1');
      const p2 = await reqJson('/api/organisations?city=Pune&page=2&limit=1');
      assert.strictEqual(p1.status, 200);
      assert.strictEqual(p2.status, 200);
      assert.strictEqual(p1.body.organisations.length, 1);
      assert.strictEqual(p2.body.organisations.length, 1);
      assert(p1.body.pagination.total >= 2);
      assert.notStrictEqual(p1.body.organisations[0]._id, p2.body.organisations[0]._id);
    });

    await runTest('14-15. Admin can reject an organisation and rejected orgs are hidden', async () => {
      const rejectRes = await reqJson(`/api/admin/organisations/${org2Id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'REJECTED' }),
      });
      assert.strictEqual(rejectRes.status, 200);
      assert.strictEqual(rejectRes.body.organisation.verificationStatus, 'REJECTED');

      const listRes = await reqJson('/api/organisations?city=Pune');
      assert(!listRes.body.organisations.some((o) => o._id === org2Id));

      const detailRes = await reqJson(`/api/organisations/${org2Id}`);
      assert.strictEqual(detailRes.status, 404);
    });

    await runTest('16. Non-admin users cannot access admin APIs', async () => {
      for (const token of [patientToken, donorActiveToken, org1Token]) {
        const list = await reqJson('/api/admin/organisations', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const verify = await reqJson(`/api/admin/organisations/${org1Id}/verify`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ verificationStatus: 'APPROVED' }),
        });
        assert.strictEqual(list.status, 403);
        assert.strictEqual(verify.status, 403);
      }
    });

    await runTest('17. Invalid organisationType and verificationStatus are rejected', async () => {
      const badType = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org1Token}` },
        body: JSON.stringify({ organisationType: 'CLINIC' }),
      });
      assert.strictEqual(badType.status, 400);

      const badStatus = await reqJson(`/api/admin/organisations/${org1Id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'PENDING' }),
      });
      assert.strictEqual(badStatus.status, 400);

      const badFilterType = await reqJson('/api/organisations?organisationType=INVALID');
      assert.strictEqual(badFilterType.status, 400);
    });

    await runTest('18. Invalid ObjectIds and missing records return 400 and 404', async () => {
      const badPublic = await reqJson('/api/organisations/not-an-id');
      assert.strictEqual(badPublic.status, 400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const missingPublic = await reqJson(`/api/organisations/${missingId}`);
      assert.strictEqual(missingPublic.status, 404);

      const badAdmin = await reqJson('/api/admin/organisations/not-an-id/verify', {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'APPROVED' }),
      });
      assert.strictEqual(badAdmin.status, 400);

      const missingAdmin = await reqJson(`/api/admin/organisations/${missingId}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'APPROVED' }),
      });
      assert.strictEqual(missingAdmin.status, 404);
    });

    await runTest('19. Verification-relevant edits reset APPROVED org back to PENDING', async () => {
      const editRes = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org1Token}` },
        body: JSON.stringify({ organisationName: 'Sahyadri Blood Bank & Centre' }),
      });
      assert.strictEqual(editRes.status, 200);
      assert.strictEqual(editRes.body.reverificationRequired, true);
      assert.strictEqual(editRes.body.organisation.verificationStatus, 'PENDING');

      // Hidden from public directory until admin re-approves
      const detailWhilePending = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailWhilePending.status, 404);

      // Re-approve for Test 20-21
      const reApprove = await reqJson(`/api/admin/organisations/${org1Id}/verify`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ verificationStatus: 'APPROVED' }),
      });
      assert.strictEqual(reApprove.status, 200);
    });

    await runTest('21. Organisation contact publication disabled by default and private fields never leak', async () => {
      const listRes = await reqJson('/api/organisations?city=Pune');
      const detailRes = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailRes.body.organisation.publishContact, false);
      const orgItems = [...listRes.body.organisations, detailRes.body.organisation];
      const forbiddenKeys = ['user', 'password', 'email', 'phone', 'contactEmail', 'contactPhone'];

      for (const item of orgItems) {
        for (const key of forbiddenKeys) {
          assert(!(key in item), `Leaked field: ${key}`);
        }
      }
    });

    await runTest('23. Approved org with publishContact=true publishes official contacts; rejected/pending remain hidden', async () => {
      const badPublishType = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org1Token}` },
        body: JSON.stringify({ publishContact: 'yes' }),
      });
      assert.strictEqual(badPublishType.status, 400);

      const enableOrg1 = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org1Token}` },
        body: JSON.stringify({ publishContact: true }),
      });
      assert.strictEqual(enableOrg1.status, 200);
      assert.strictEqual(enableOrg1.body.reverificationRequired, false);
      assert.strictEqual(enableOrg1.body.organisation.verificationStatus, 'APPROVED');

      // Rejected org2 tries enabling publishContact - must still remain hidden from directory
      const enableOrg2 = await reqJson('/api/organisations/profile', {
        method: 'POST',
        headers: { Authorization: `Bearer ${org2Token}` },
        body: JSON.stringify({ publishContact: true }),
      });
      assert.strictEqual(enableOrg2.status, 200);

      const listRes = await reqJson('/api/organisations?city=Pune');
      const detailOrg1 = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailOrg1.status, 200);
      assert.strictEqual(detailOrg1.body.organisation.publishContact, true);
      assert.strictEqual(
        detailOrg1.body.organisation.contactEmail,
        'desk@sahyadri.example.invalid'
      );
      assert.strictEqual(detailOrg1.body.organisation.contactPhone, '020-5550101');
      assert(!('user' in detailOrg1.body.organisation));
      assert(!('password' in detailOrg1.body.organisation));

      const listedOrg1 = listRes.body.organisations.find((o) => o._id === org1Id);
      assert(listedOrg1 && listedOrg1.contactEmail === 'desk@sahyadri.example.invalid');

      // Rejected org2 remains hidden even with publishContact=true
      assert(!listRes.body.organisations.some((o) => o._id === org2Id));
      const detailOrg2 = await reqJson(`/api/organisations/${org2Id}`);
      assert.strictEqual(detailOrg2.status, 404);
    });

    await runTest('20. Inactive organisations remain excluded even when publishContact=true', async () => {
      await User.updateOne({ _id: org1UserId }, { isActive: false });

      const listRes = await reqJson('/api/organisations?city=Pune');
      assert.strictEqual(listRes.status, 200);
      assert(!listRes.body.organisations.some((o) => o._id === org1Id));

      const detailRes = await reqJson(`/api/organisations/${org1Id}`);
      assert.strictEqual(detailRes.status, 404);
    });

    await runTest('22. Inactive donor accounts are excluded from donor search', async () => {
      const searchRes = await reqJson(
        `/api/donors/matches?bloodGroup=${encodeURIComponent('AB-')}&city=Nagpur`,
        { headers: { Authorization: `Bearer ${patientToken}` } }
      );
      assert.strictEqual(searchRes.status, 200);
      const ids = searchRes.body.matches.map((m) => m.donorId);
      assert(ids.includes(donorActiveProfileId));
      assert(!ids.includes(donorInactiveProfileId));
      assert.strictEqual(searchRes.body.pagination.total, 1);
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

    const delOrgs = await Organisation.deleteMany({ user: { $in: userIds } });
    const delProfiles = await DonorProfile.deleteMany({ user: { $in: userIds } });
    const delUsers = await User.deleteMany({ _id: { $in: userIds } });

    console.log('Cleanup:', {
      deletedOrganisations: delOrgs.deletedCount,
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
