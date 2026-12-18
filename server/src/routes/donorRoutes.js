const express = require('express');
const {
  createOrUpdateProfile,
  getMyProfile,
  updateAvailability,
  searchDonors,
  getMyResponses,
} = require('../controllers/donorController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// All donor endpoints require authentication
router.use(protect);

router.post('/profile', authorizeRoles(ROLES.DONOR), createOrUpdateProfile);
router.get('/profile', authorizeRoles(ROLES.DONOR), getMyProfile);
router.patch('/availability', authorizeRoles(ROLES.DONOR), updateAvailability);
router.get('/responses', authorizeRoles(ROLES.DONOR), getMyResponses);
router.get('/matches', searchDonors);

module.exports = router;
