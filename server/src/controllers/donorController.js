const mongoose = require('mongoose');
const DonorProfile = require('../models/DonorProfile');
const DonorResponse = require('../models/DonorResponse');
const User = require('../models/User');
const { ROLES } = require('../constants/roles');
const { BLOOD_GROUPS } = require('../constants/bloodGroups');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_FILTER_LENGTH = 80;

const isValidObjectId = (id) =>
  mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * POST /api/donors/profile
 * Create or update the authenticated DONOR user's own DonorProfile.
 */
const createOrUpdateProfile = async (req, res, next) => {
  try {
    const {
      user,
      userId,
      bloodGroup,
      isAvailable,
      lastDonationDate,
      preferredCity,
      preferredLocality,
      notes,
    } = req.body;

    // Reject explicit attempts to target a different user's profile
    const suppliedUserId = user || userId;
    if (suppliedUserId && String(suppliedUserId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot create or modify another user\'s donor profile',
      });
    }

    if (bloodGroup !== undefined && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group',
      });
    }

    if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean',
      });
    }

    if (
      lastDonationDate !== undefined &&
      lastDonationDate !== null &&
      lastDonationDate !== '' &&
      Number.isNaN(Date.parse(lastDonationDate))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lastDonationDate',
      });
    }

    if (
      (preferredCity !== undefined && typeof preferredCity !== 'string') ||
      (preferredLocality !== undefined && typeof preferredLocality !== 'string') ||
      (notes !== undefined && typeof notes !== 'string')
    ) {
      return res.status(400).json({
        success: false,
        message: 'preferredCity, preferredLocality, and notes must be strings',
      });
    }

    if (typeof notes === 'string' && notes.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'notes cannot exceed 500 characters',
      });
    }

    let profile = await DonorProfile.findOne({ user: req.user._id });

    if (!profile) {
      if (!bloodGroup) {
        return res.status(400).json({
          success: false,
          message: 'bloodGroup is required when creating a donor profile',
        });
      }

      profile = await DonorProfile.create({
        user: req.user._id,
        bloodGroup,
        ...(isAvailable !== undefined ? { isAvailable } : {}),
        ...(lastDonationDate ? { lastDonationDate } : {}),
        ...(preferredCity !== undefined ? { preferredCity } : {}),
        ...(preferredLocality !== undefined ? { preferredLocality } : {}),
        ...(notes !== undefined ? { notes } : {}),
      });

      return res.status(201).json({
        success: true,
        message: 'Donor profile created successfully',
        profile,
      });
    }

    if (bloodGroup !== undefined) {
      profile.bloodGroup = bloodGroup;
    }
    if (isAvailable !== undefined) {
      profile.isAvailable = isAvailable;
    }
    if (lastDonationDate !== undefined) {
      profile.lastDonationDate = lastDonationDate || undefined;
    }
    if (preferredCity !== undefined) {
      profile.preferredCity = preferredCity;
    }
    if (preferredLocality !== undefined) {
      profile.preferredLocality = preferredLocality;
    }
    if (notes !== undefined) {
      profile.notes = notes;
    }

    await profile.save();

    return res.status(200).json({
      success: true,
      message: 'Donor profile updated successfully',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/donors/profile
 * Retrieve the authenticated DONOR user's own profile.
 */
const getMyProfile = async (req, res, next) => {
  try {
    const profile = await DonorProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Donor profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/donors/availability
 * Update only the logged-in DONOR user's availability boolean.
 */
const updateAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean (true or false)',
      });
    }

    const profile = await DonorProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Donor profile not found',
      });
    }

    profile.isAvailable = isAvailable;
    await profile.save();

    return res.status(200).json({
      success: true,
      message: 'Donor availability updated successfully',
      profile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/donors/matches
 * Search available potential donor matches by bloodGroup, city, and locality.
 * Returns only non-contact coordination fields (no email, phone, password, or address).
 */
const searchDonors = async (req, res, next) => {
  try {
    const { bloodGroup, city, locality } = req.query;

    if (bloodGroup !== undefined && bloodGroup !== '' && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group filter',
      });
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

    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);

    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? DEFAULT_PAGE : parsedPage;
    const limit = Math.min(
      MAX_LIMIT,
      Number.isNaN(parsedLimit) || parsedLimit < 1 ? DEFAULT_LIMIT : parsedLimit
    );
    const skip = (page - 1) * limit;

    const activeDonorUserIds = await User.find({
      role: ROLES.DONOR,
      isActive: true,
      _id: { $ne: req.user._id },
    }).distinct('_id');

    const filter = {
      isAvailable: true,
      user: { $in: activeDonorUserIds },
    };

    if (bloodGroup) {
      filter.bloodGroup = bloodGroup;
    }

    if (city && String(city).trim()) {
      filter.preferredCity = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    }

    if (locality && String(locality).trim()) {
      filter.preferredLocality = new RegExp(escapeRegex(String(locality).trim()), 'i');
    }

    const [donors, total] = await Promise.all([
      DonorProfile.find(filter)
        .select('_id bloodGroup preferredCity preferredLocality isAvailable')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      DonorProfile.countDocuments(filter),
    ]);

    const matches = donors.map((donor) => ({
      donorId: donor._id,
      bloodGroup: donor.bloodGroup,
      preferredCity: donor.preferredCity || null,
      preferredLocality: donor.preferredLocality || null,
      isAvailable: donor.isAvailable,
    }));

    return res.status(200).json({
      success: true,
      message:
        'Potential donor matches retrieved. Results reflect self-reported blood group and location only, not medical confirmation of compatibility or availability.',
      disclaimer:
        'Potential donor matches are coordination leads only and do not replace clinical compatibility testing or authorised blood banks.',
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      matches,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/donors/responses
 * Retrieve paginated responses submitted by the authenticated DONOR user.
 * Supports optional requestId filter and populates only safe request coordination fields.
 */
const getMyResponses = async (req, res, next) => {
  try {
    const { requestId } = req.query;

    if (requestId !== undefined && requestId !== '' && !isValidObjectId(requestId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid requestId filter',
      });
    }

    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);

    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? DEFAULT_PAGE : parsedPage;
    const limit = Math.min(
      MAX_LIMIT,
      Number.isNaN(parsedLimit) || parsedLimit < 1 ? DEFAULT_LIMIT : parsedLimit
    );
    const skip = (page - 1) * limit;

    const filter = { donor: req.user._id };
    if (requestId) {
      filter.request = requestId;
    }

    const safeRequestFields =
      '_id bloodGroup unitsRequired hospitalName city locality requiredBy urgency status createdAt';

    const [rawResponses, total] = await Promise.all([
      DonorResponse.find(filter)
        .populate('request', safeRequestFields)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      DonorResponse.countDocuments(filter),
    ]);

    const responses = rawResponses.map((resp) => ({
      _id: resp._id,
      status: resp.status,
      message: resp.message || null,
      shareContact: Boolean(resp.shareContact),
      createdAt: resp.createdAt,
      updatedAt: resp.updatedAt,
      request: resp.request
        ? {
            _id: resp.request._id,
            bloodGroup: resp.request.bloodGroup,
            unitsRequired: resp.request.unitsRequired,
            hospitalName: resp.request.hospitalName,
            city: resp.request.city,
            locality: resp.request.locality,
            requiredBy: resp.request.requiredBy,
            urgency: resp.request.urgency,
            status: resp.request.status,
            createdAt: resp.request.createdAt,
          }
        : null,
    }));

    return res.status(200).json({
      success: true,
      disclaimer:
        'Donor responses reflect coordination interest only and do not confirm donation or clinical eligibility.',
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      responses,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createOrUpdateProfile,
  getMyProfile,
  updateAvailability,
  searchDonors,
  getMyResponses,
};
