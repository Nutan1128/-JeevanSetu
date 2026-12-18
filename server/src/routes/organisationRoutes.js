const express = require('express');
const {
  createOrUpdateProfile,
  getMyProfile,
  getVerifiedOrganisations,
  getOrganisationById,
} = require('../controllers/organisationController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// Register /profile before /:id so "profile" is never treated as an ID parameter
router.post('/profile', protect, authorizeRoles(ROLES.ORGANISATION), createOrUpdateProfile);
router.get('/profile', protect, authorizeRoles(ROLES.ORGANISATION), getMyProfile);

// Public directory routes for verified, active organisations
router.get('/', getVerifiedOrganisations);
router.get('/:id', getOrganisationById);

module.exports = router;
