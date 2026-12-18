const express = require('express');
const {
  getOrganisations,
  verifyOrganisation,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Every admin route requires authentication and verified ADMIN role
router.use(protect, adminOnly);

router.get('/organisations', getOrganisations);
router.patch('/organisations/:id/verify', verifyOrganisation);

module.exports = router;
