const mongoose = require('mongoose');
const Organisation = require('../models/Organisation');
const User = require('../models/User');
const { ROLES } = require('../constants/roles');
const { ORGANISATION_STATUS } = require('../constants/statuses');

const ORGANISATION_TYPES = Object.freeze(['NGO', 'HOSPITAL', 'BLOOD_BANK']);
const VERIFICATION_RELEVANT_FIELDS = Object.freeze([
  'organisationName',
  'organisationType',
  'city',
  'locality',
  'address',
]);
const ALLOWED_EDITABLE_FIELDS = Object.freeze([
  'organisationName',
  'organisationType',
  'description',
  'city',
  'locality',
  'address',
  'contactEmail',
  'contactPhone',
  'publishContact',
]);

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_FILTER_LENGTH = 80;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const DIRECTORY_DISCLAIMER =
  'Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.';

const isValidObjectId = (id) =>
  mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatPublicDirectoryOrg = (org) => {
  const canPublishContact =
    org.publishContact === true &&
    org.verificationStatus === ORGANISATION_STATUS.APPROVED;

  return {
    _id: org._id,
    organisationName: org.organisationName,
    organisationType: org.organisationType,
    description: org.description || null,
    city: org.city,
    locality: org.locality,
    address: org.address || null,
    verificationStatus: org.verificationStatus,
    publishContact: Boolean(org.publishContact),
    ...(canPublishContact
      ? {
          contactEmail: org.contactEmail || null,
          contactPhone: org.contactPhone || null,
        }
      : {}),
    updatedAt: org.updatedAt,
  };
};

/**
 * POST /api/organisations/profile
 * Create or update the authenticated ORGANISATION user's own profile.
 */
const createOrUpdateProfile = async (req, res, next) => {
  try {
    const { user, userId, verificationStatus } = req.body;

    const suppliedUserId = user || userId;
    if (suppliedUserId && String(suppliedUserId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot create or modify another organisation\'s profile',
      });
    }

    if (verificationStatus !== undefined) {
      return res.status(403).json({
        success: false,
        message: 'Organisations cannot set or modify their own verificationStatus',
      });
    }

    const sanitizedPayload = {};

    for (const field of ALLOWED_EDITABLE_FIELDS) {
      const value = req.body[field];
      if (value === undefined) {
        continue;
      }

      if (field === 'publishContact') {
        if (typeof value !== 'boolean') {
          return res.status(400).json({
            success: false,
            message: 'publishContact must be a boolean (true or false)',
          });
        }
        sanitizedPayload.publishContact = value;
        continue;
      }

      if (typeof value !== 'string') {
        return res.status(400).json({
          success: false,
          message: `${field} must be a string`,
        });
      }

      const trimmed = value.trim();

      if (field === 'organisationType') {
        const normalizedType = trimmed.toUpperCase();
        if (!ORGANISATION_TYPES.includes(normalizedType)) {
          return res.status(400).json({
            success: false,
            message: 'organisationType must be NGO, HOSPITAL, or BLOOD_BANK',
          });
        }
        sanitizedPayload.organisationType = normalizedType;
        continue;
      }

      if (field === 'description' && trimmed.length > 1000) {
        return res.status(400).json({
          success: false,
          message: 'description cannot exceed 1000 characters',
        });
      }

      if (field === 'contactEmail') {
        const lowerEmail = trimmed.toLowerCase();
        if (lowerEmail && !EMAIL_REGEX.test(lowerEmail)) {
          return res.status(400).json({
            success: false,
            message: 'Please provide a valid contactEmail address',
          });
        }
        sanitizedPayload.contactEmail = lowerEmail || undefined;
        continue;
      }

      if (['organisationName', 'city', 'locality'].includes(field) && !trimmed) {
        return res.status(400).json({
          success: false,
          message: `${field} cannot be empty`,
        });
      }

      sanitizedPayload[field] = trimmed || undefined;
    }

    let profile = await Organisation.findOne({ user: req.user._id });

    if (!profile) {
      if (
        !sanitizedPayload.organisationName ||
        !sanitizedPayload.organisationType ||
        !sanitizedPayload.city ||
        !sanitizedPayload.locality
      ) {
        return res.status(400).json({
          success: false,
          message:
            'organisationName, organisationType, city, and locality are required when creating an organisation profile',
        });
      }

      profile = await Organisation.create({
        user: req.user._id,
        ...sanitizedPayload,
        verificationStatus: ORGANISATION_STATUS.PENDING,
      });

      return res.status(201).json({
        success: true,
        message: 'Organisation profile created and submitted for admin review',
        organisation: profile,
      });
    }

    const wasApproved = profile.verificationStatus === ORGANISATION_STATUS.APPROVED;
    let verificationRelevantChanged = false;

    for (const [key, nextVal] of Object.entries(sanitizedPayload)) {
      if (VERIFICATION_RELEVANT_FIELDS.includes(key)) {
        const prevVal = profile[key] || '';
        const normalizedNext = nextVal || '';
        if (prevVal !== normalizedNext) {
          verificationRelevantChanged = true;
        }
      }
      profile[key] = nextVal;
    }

    let returnedToPending = false;
    if (wasApproved && verificationRelevantChanged) {
      profile.verificationStatus = ORGANISATION_STATUS.PENDING;
      returnedToPending = true;
    }

    await profile.save();

    return res.status(200).json({
      success: true,
      message: returnedToPending
        ? 'Organisation profile updated. Verification status reset to PENDING for admin re-review.'
        : 'Organisation profile updated successfully',
      reverificationRequired: returnedToPending,
      organisation: profile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/organisations/profile
 * Retrieve the authenticated ORGANISATION user's own profile and verification status.
 */
const getMyProfile = async (req, res, next) => {
  try {
    const profile = await Organisation.findOne({ user: req.user._id }).lean();

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Organisation profile not found',
      });
    }

    return res.status(200).json({
      success: true,
      verificationStatus: profile.verificationStatus,
      organisation: profile,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/organisations
 * Public directory of APPROVED organisations with active User accounts.
 * Excludes passwords, user account references, contactEmail, and contactPhone.
 */
const getVerifiedOrganisations = async (req, res, next) => {
  try {
    const { city, locality, organisationType } = req.query;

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

    let normalizedType;
    if (organisationType !== undefined && organisationType !== '') {
      normalizedType = String(organisationType).trim().toUpperCase();
      if (!ORGANISATION_TYPES.includes(normalizedType)) {
        return res.status(400).json({
          success: false,
          message: 'organisationType filter must be NGO, HOSPITAL, or BLOOD_BANK',
        });
      }
    }

    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);
    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? DEFAULT_PAGE : parsedPage;
    const limit = Math.min(
      MAX_LIMIT,
      Number.isNaN(parsedLimit) || parsedLimit < 1 ? DEFAULT_LIMIT : parsedLimit
    );
    const skip = (page - 1) * limit;

    const activeOrgUserIds = await User.find({
      role: ROLES.ORGANISATION,
      isActive: true,
    }).distinct('_id');

    const filter = {
      verificationStatus: ORGANISATION_STATUS.APPROVED,
      user: { $in: activeOrgUserIds },
    };

    if (normalizedType) {
      filter.organisationType = normalizedType;
    }

    if (city && String(city).trim()) {
      filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, 'i');
    }

    if (locality && String(locality).trim()) {
      filter.locality = new RegExp(escapeRegex(String(locality).trim()), 'i');
    }

    const [orgs, total] = await Promise.all([
      Organisation.find(filter)
        .select(
          '_id organisationName organisationType description city locality address verificationStatus publishContact contactEmail contactPhone updatedAt'
        )
        .sort({ organisationName: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Organisation.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      disclaimer: DIRECTORY_DISCLAIMER,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      organisations: orgs.map(formatPublicDirectoryOrg),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/organisations/:id
 * Public detail endpoint for a single APPROVED, active organisation.
 */
const getOrganisationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid organisation ID',
      });
    }

    const org = await Organisation.findOne({
      _id: id,
      verificationStatus: ORGANISATION_STATUS.APPROVED,
    })
      .select(
        '_id user organisationName organisationType description city locality address verificationStatus publishContact contactEmail contactPhone updatedAt'
      )
      .populate('user', 'isActive role')
      .lean();

    if (!org || !org.user || !org.user.isActive || org.user.role !== ROLES.ORGANISATION) {
      return res.status(404).json({
        success: false,
        message: 'Verified organisation not found',
      });
    }

    return res.status(200).json({
      success: true,
      disclaimer: DIRECTORY_DISCLAIMER,
      organisation: formatPublicDirectoryOrg(org),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createOrUpdateProfile,
  getMyProfile,
  getVerifiedOrganisations,
  getOrganisationById,
};
