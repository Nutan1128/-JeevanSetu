const express = require('express');
const {
  createBloodRequest,
  getMyRequests,
  getPendingRequests,
  getBloodRequestById,
  updateRequestStatus,
  respondToRequest,
  withdrawResponse,
  getRequestResponses,
} = require('../controllers/bloodRequestController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

// All blood request endpoints require authentication
router.use(protect);

router.post('/', authorizeRoles(ROLES.PATIENT), createBloodRequest);
router.get('/my', authorizeRoles(ROLES.PATIENT), getMyRequests);
router.get('/', getPendingRequests);
router.get('/:id', getBloodRequestById);
router.patch('/:id/status', updateRequestStatus);
router.post('/:id/respond', authorizeRoles(ROLES.DONOR), respondToRequest);
router.patch('/:id/respond', authorizeRoles(ROLES.DONOR), withdrawResponse);
router.get('/:id/responses', getRequestResponses);

module.exports = router;
