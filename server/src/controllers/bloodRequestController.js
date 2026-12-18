const mongoose = require('mongoose');
const BloodRequest = require('../models/BloodRequest');
const DonorProfile = require('../models/DonorProfile');
const DonorResponse = require('../models/DonorResponse');
const { ROLES } = require('../constants/roles');
const { BLOOD_GROUPS } = require('../constants/bloodGroups');
const {
  REQUEST_STATUS,
  REQUEST_STATUS_VALUES,
  DONOR_RESPONSE_STATUS,
} = require('../constants/statuses');

const URGENCY_LEVELS = Object.freeze(['STANDARD', 'URGENT', 'CRITICAL']);
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_FILTER_LENGTH = 80;

const COORDINATION_DISCLAIMER =
  'Donor matching is for coordination purposes only. Blood compatibility, donor eligibility and availability must be confirmed by an authorised blood bank or qualified healthcare professional.';

const formatPublicRequest = (reqDoc) => ({
  _id: reqDoc._id,
  bloodGroup: reqDoc.bloodGroup,
  unitsRequired: reqDoc.unitsRequired,
  hospitalName: reqDoc.hospitalName,
  city: reqDoc.city,
  locality: reqDoc.locality,
  requiredBy: reqDoc.requiredBy,
  urgency: reqDoc.urgency,
  status: reqDoc.status,
  createdAt: reqDoc.createdAt,
});

const isValidObjectId = (id) =>
  mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const parsedPage = parseInt(query.page, 10);
  const parsedLimit = parseInt(query.limit, 10);

  const page = Number.isNaN(parsedPage) || parsedPage < 1 ? DEFAULT_PAGE : parsedPage;
  const limit = Math.min(
    MAX_LIMIT,
    Number.isNaN(parsedLimit) || parsedLimit < 1 ? DEFAULT_LIMIT : parsedLimit
  );

  return { page, limit, skip: (page - 1) * limit };
};

/**
 * POST /api/requests
 * Create a new blood request (PATIENT only).
 */
const createBloodRequest = async (req, res, next) => {
  try {
    const {
      requester,
      patientName,
      bloodGroup,
      unitsRequired,
      hospitalName,
      city,
      locality,
      requiredBy,
      urgency,
      additionalNotes,
      notes,
    } = req.body;

    if (requester && String(requester) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot create a blood request on behalf of another user',
      });
    }

    if (
      typeof patientName !== 'string' ||
      !patientName.trim() ||
      !bloodGroup ||
      unitsRequired === undefined ||
      unitsRequired === null ||
      typeof hospitalName !== 'string' ||
      !hospitalName.trim() ||
      typeof city !== 'string' ||
      !city.trim() ||
      typeof locality !== 'string' ||
      !locality.trim() ||
      !requiredBy
    ) {
      return res.status(400).json({
        success: false,
        message:
          'patientName, bloodGroup, unitsRequired, hospitalName, city, locality, and requiredBy are required',
      });
    }

    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group',
      });
    }

    const numericUnits = Number(unitsRequired);
    if (!Number.isInteger(numericUnits) || numericUnits < 1 || numericUnits > 10) {
      return res.status(400).json({
        success: false,
        message: 'unitsRequired must be a whole number between 1 and 10',
      });
    }

    let normalizedUrgency = 'STANDARD';
    if (urgency !== undefined && urgency !== '') {
      normalizedUrgency = String(urgency).trim().toUpperCase();
      if (!URGENCY_LEVELS.includes(normalizedUrgency)) {
        return res.status(400).json({
          success: false,
          message: 'urgency must be STANDARD, URGENT, or CRITICAL',
        });
      }
    }

    const parsedDate = new Date(requiredBy);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid requiredBy date',
      });
    }

    if (parsedDate.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'requiredBy date must be in the future',
      });
    }

    if (additionalNotes !== undefined && typeof additionalNotes !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'additionalNotes must be a string',
      });
    }

    if (notes !== undefined && typeof notes !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'notes must be a string',
      });
    }

    const rawNotes = additionalNotes !== undefined ? additionalNotes : notes;
    let sanitizedNotes;
    if (rawNotes !== undefined) {
      const trimmedNotes = rawNotes.trim();
      if (trimmedNotes.length > 500) {
        return res.status(400).json({
          success: false,
          message: 'additionalNotes cannot exceed 500 characters',
        });
      }
      if (trimmedNotes.length > 0) {
        sanitizedNotes = trimmedNotes;
      }
    }

    const bloodRequest = await BloodRequest.create({
      requester: req.user._id,
      patientName: String(patientName).trim(),
      bloodGroup,
      unitsRequired: numericUnits,
      hospitalName: String(hospitalName).trim(),
      city: String(city).trim(),
      locality: String(locality).trim(),
      requiredBy: parsedDate,
      urgency: normalizedUrgency,
      status: REQUEST_STATUS.PENDING,
      ...(sanitizedNotes !== undefined ? { additionalNotes: sanitizedNotes } : {}),
    });

    return res.status(201).json({
      success: true,
      message: 'Blood request created successfully',
      disclaimer: COORDINATION_DISCLAIMER,
      request: bloodRequest,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/requests/my
 * Retrieve paginated blood requests created by the authenticated PATIENT.
 */
const getMyRequests = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { requester: req.user._id };

    const [requests, total] = await Promise.all([
      BloodRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BloodRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/requests
 * Browse PENDING blood requests with optional filters and pagination.
 */
const getPendingRequests = async (req, res, next) => {
  try {
    const { bloodGroup, city, locality, urgency } = req.query;

    if (bloodGroup !== undefined && bloodGroup !== '' && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group filter',
      });
    }

    let normalizedUrgency;
    if (urgency !== undefined && urgency !== '') {
      normalizedUrgency = String(urgency).trim().toUpperCase();
      if (!URGENCY_LEVELS.includes(normalizedUrgency)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid urgency filter',
        });
      }
    }

    if (city && String(city).length > MAX_FILTER_LENGTH) {
      return res.status(400).json({
        success: false,
        message: 'city filter exceeds maximum allowed length',
      });
    }

    if (locality && String(locality).length > MAX_FILTER_LENGTH) {
      return res.status(400).json({
        success: false,
        message: 'locality filter exceeds maximum allowed length',
      });
    }

    const { page, limit, skip } = parsePagination(req.query);
    const filter = {
      status: REQUEST_STATUS.PENDING,
      requiredBy: { $gt: new Date() },
    };

    if (bloodGroup) {
      filter.bloodGroup = bloodGroup;
    }

    if (city && String(city).trim()) {
      filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    }

    if (locality && String(locality).trim()) {
      filter.locality = new RegExp(escapeRegex(String(locality).trim()), 'i');
    }

    if (normalizedUrgency) {
      filter.urgency = normalizedUrgency;
    }

    const safePublicProjection =
      '_id bloodGroup unitsRequired hospitalName city locality requiredBy urgency status createdAt';

    const [requests, total] = await Promise.all([
      BloodRequest.find(filter)
        .select(safePublicProjection)
        .sort({ requiredBy: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BloodRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      disclaimer: COORDINATION_DISCLAIMER,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      requests: requests.map(formatPublicRequest),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/requests/:id
 * Retrieve a single blood request by ID.
 */
const getBloodRequestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood request ID',
      });
    }

    const request = await BloodRequest.findById(id)
      .select(
        '_id requester patientName bloodGroup unitsRequired hospitalName city locality requiredBy urgency status additionalNotes createdAt updatedAt'
      )
      .lean();

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    const isOwnerOrAdmin =
      String(request.requester) === String(req.user._id) ||
      req.user.role === ROLES.ADMIN;

    return res.status(200).json({
      success: true,
      disclaimer: COORDINATION_DISCLAIMER,
      request: isOwnerOrAdmin ? request : formatPublicRequest(request),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/requests/:id/status
 * Update a blood request's status (request owner or ADMIN only).
 */
const updateRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood request ID',
      });
    }

    const normalizedStatus = status ? String(status).trim().toUpperCase() : '';
    if (!REQUEST_STATUS_VALUES.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request status',
      });
    }

    const bloodRequest = await BloodRequest.findById(id);
    if (!bloodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    const isOwner = String(bloodRequest.requester) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this blood request status',
      });
    }

    if (
      bloodRequest.status === REQUEST_STATUS.FULFILLED ||
      bloodRequest.status === REQUEST_STATUS.CANCELLED
    ) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status of a ${bloodRequest.status} blood request`,
      });
    }

    if (bloodRequest.status === normalizedStatus) {
      return res.status(400).json({
        success: false,
        message: `Blood request is already ${normalizedStatus}`,
      });
    }

    bloodRequest.status = normalizedStatus;
    await bloodRequest.save();

    return res.status(200).json({
      success: true,
      message: 'Blood request status updated successfully',
      request: bloodRequest,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/requests/:id/respond
 * Submit donor interest for a PENDING blood request (DONOR only).
 */
const respondToRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { donor, donorId, message, shareContact } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood request ID',
      });
    }

    const suppliedDonor = donor || donorId;
    if (suppliedDonor && String(suppliedDonor) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot submit a response on behalf of another donor',
      });
    }

    if (shareContact !== undefined && typeof shareContact !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'shareContact must be a boolean (true or false)',
      });
    }

    if (message !== undefined && typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'message must be a string',
      });
    }

    if (message !== undefined && message.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'message cannot exceed 500 characters',
      });
    }

    const bloodRequest = await BloodRequest.findById(id);
    if (!bloodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    if (bloodRequest.status !== REQUEST_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        message: 'You can only respond to PENDING blood requests',
      });
    }

    if (bloodRequest.requiredBy.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This blood request has expired',
      });
    }

    if (String(bloodRequest.requester) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot respond to your own blood request',
      });
    }

    const donorProfile = await DonorProfile.findOne({ user: req.user._id }).lean();
    if (!donorProfile) {
      return res.status(400).json({
        success: false,
        message: 'Please create your donor profile before responding to requests',
      });
    }

    if (!donorProfile.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'You must mark yourself as available to respond to requests',
      });
    }

    const response = await DonorResponse.create({
      request: bloodRequest._id,
      donor: req.user._id,
      status: DONOR_RESPONSE_STATUS.INTERESTED,
      shareContact: shareContact === true,
      ...(message !== undefined ? { message: message.trim() } : {}),
    });

    return res.status(201).json({
      success: true,
      message: 'Response submitted successfully',
      disclaimer: COORDINATION_DISCLAIMER,
      response,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already responded to this blood request',
      });
    }
    return next(error);
  }
};

/**
 * PATCH /api/requests/:id/respond
 * Withdraw the logged-in donor's own response to a blood request.
 */
const withdrawResponse = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { responseId, donor, donorId, shareContact, status } = req.body || {};

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood request ID',
      });
    }

    const suppliedDonor = donor || donorId;
    if (suppliedDonor && String(suppliedDonor) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot withdraw another donor\'s response',
      });
    }

    if (responseId !== undefined) {
      if (!isValidObjectId(responseId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid response ID',
        });
      }

      const targetResponse = await DonorResponse.findById(responseId);
      if (!targetResponse || String(targetResponse.request) !== String(id)) {
        return res.status(404).json({
          success: false,
          message: 'Donor response not found for this request',
        });
      }

      if (String(targetResponse.donor) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message: 'You cannot withdraw another donor\'s response',
        });
      }
    }

    const existingResponse = await DonorResponse.findOne({
      request: id,
      donor: req.user._id,
    });

    if (!existingResponse) {
      return res.status(404).json({
        success: false,
        message: 'No response found for this request under your account',
      });
    }

    // Allow toggling or revoking contact-sharing consent without withdrawing interest
    if (shareContact !== undefined && status === undefined) {
      if (typeof shareContact !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'shareContact must be a boolean (true or false)',
        });
      }

      if (existingResponse.status === DONOR_RESPONSE_STATUS.WITHDRAWN) {
        return res.status(400).json({
          success: false,
          message: 'Cannot update contact consent on a withdrawn response',
        });
      }

      existingResponse.shareContact = shareContact;
      await existingResponse.save();

      return res.status(200).json({
        success: true,
        message: 'Contact sharing preference updated successfully',
        response: existingResponse,
      });
    }

    if (
      status !== undefined &&
      String(status).trim().toUpperCase() !== DONOR_RESPONSE_STATUS.WITHDRAWN
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only WITHDRAWN status transition is supported',
      });
    }

    if (existingResponse.status === DONOR_RESPONSE_STATUS.WITHDRAWN) {
      return res.status(400).json({
        success: false,
        message: 'This response has already been withdrawn',
      });
    }

    existingResponse.status = DONOR_RESPONSE_STATUS.WITHDRAWN;
    existingResponse.shareContact = false;
    await existingResponse.save();

    return res.status(200).json({
      success: true,
      message: 'Response withdrawn successfully',
      response: existingResponse,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/requests/:id/responses
 * View donor responses for a blood request (request owner or ADMIN only).
 * Returns only safe donor fields (no email, phone, password, or address).
 */
const getRequestResponses = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood request ID',
      });
    }

    const bloodRequest = await BloodRequest.findById(id)
      .select('_id requester')
      .lean();

    if (!bloodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Blood request not found',
      });
    }

    const isOwner = String(bloodRequest.requester) === String(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view responses for this blood request',
      });
    }

    const rawResponses = await DonorResponse.find({ request: id })
      .populate('donor', 'name phone')
      .sort({ createdAt: -1 })
      .lean();

    const donorUserIds = rawResponses
      .map((resp) => resp.donor?._id)
      .filter(Boolean);

    const donorProfiles = donorUserIds.length
      ? await DonorProfile.find({ user: { $in: donorUserIds } })
          .select('user bloodGroup preferredCity preferredLocality')
          .lean()
      : [];

    const profileByUserId = new Map(
      donorProfiles.map((profile) => [String(profile.user), profile])
    );

    const responses = rawResponses.map((resp) => {
      const donorId = resp.donor?._id ? String(resp.donor._id) : null;
      const profile = donorId ? profileByUserId.get(donorId) : null;
      const canSharePhone =
        isOwner &&
        resp.status === DONOR_RESPONSE_STATUS.INTERESTED &&
        resp.shareContact === true &&
        Boolean(resp.donor?.phone);

      return {
        _id: resp._id,
        status: resp.status,
        shareContact: Boolean(resp.shareContact),
        message: resp.message || null,
        respondedAt: resp.createdAt,
        updatedAt: resp.updatedAt,
        donor: {
          name: resp.donor?.name || 'Donor',
          bloodGroup: profile?.bloodGroup || null,
          preferredCity: profile?.preferredCity || null,
          preferredLocality: profile?.preferredLocality || null,
          ...(canSharePhone ? { phone: resp.donor.phone } : {}),
        },
      };
    });

    return res.status(200).json({
      success: true,
      disclaimer: COORDINATION_DISCLAIMER,
      count: responses.length,
      responses,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBloodRequest,
  getMyRequests,
  getPendingRequests,
  getBloodRequestById,
  updateRequestStatus,
  respondToRequest,
  withdrawResponse,
  getRequestResponses,
};
