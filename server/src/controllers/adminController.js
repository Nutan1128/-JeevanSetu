const mongoose = require('mongoose');
const Organisation = require('../models/Organisation');
const {
  ORGANISATION_STATUS,
  ORGANISATION_STATUS_VALUES,
} = require('../constants/statuses');

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const VERIFICATION_TRANSITION_STATES = Object.freeze([
  ORGANISATION_STATUS.APPROVED,
  ORGANISATION_STATUS.REJECTED,
]);

const isValidObjectId = (id) =>
  mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * GET /api/admin/organisations
 * List organisation profiles for administrative review (ADMIN only).
 * Supports filtering by verificationStatus (PENDING, APPROVED, REJECTED) and pagination.
 */
const getOrganisations = async (req, res, next) => {
  try {
    const statusQuery = req.query.verificationStatus ?? req.query.status;
    const filter = {};

    if (statusQuery !== undefined && statusQuery !== '') {
      const normalizedStatus = String(statusQuery).trim().toUpperCase();
      if (!ORGANISATION_STATUS_VALUES.includes(normalizedStatus)) {
        return res.status(400).json({
          success: false,
          message: 'status filter must be PENDING, APPROVED, or REJECTED',
        });
      }
      filter.verificationStatus = normalizedStatus;
    }

    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);
    const page = Number.isNaN(parsedPage) || parsedPage < 1 ? DEFAULT_PAGE : parsedPage;
    const limit = Math.min(
      MAX_LIMIT,
      Number.isNaN(parsedLimit) || parsedLimit < 1 ? DEFAULT_LIMIT : parsedLimit
    );
    const skip = (page - 1) * limit;

    const [organisations, total] = await Promise.all([
      Organisation.find(filter)
        .populate('user', 'name email role isActive createdAt')
        .sort({ createdAt: -1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Organisation.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      organisations,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/admin/organisations/:id/verify
 * Approve or reject an organisation's verificationStatus (ADMIN only).
 * Allowed target statuses: APPROVED or REJECTED (never resets to PENDING via verify).
 */
const verifyOrganisation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { verificationStatus } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid organisation ID',
      });
    }

    if (typeof verificationStatus !== 'string' || !verificationStatus.trim()) {
      return res.status(400).json({
        success: false,
        message: 'verificationStatus must be APPROVED or REJECTED',
      });
    }

    const normalizedStatus = verificationStatus.trim().toUpperCase();
    if (!VERIFICATION_TRANSITION_STATES.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: 'verificationStatus must be APPROVED or REJECTED',
      });
    }

    const organisation = await Organisation.findById(id);
    if (!organisation) {
      return res.status(404).json({
        success: false,
        message: 'Organisation not found',
      });
    }

    if (organisation.verificationStatus === normalizedStatus) {
      return res.status(400).json({
        success: false,
        message: `Organisation is already ${normalizedStatus}`,
      });
    }

    organisation.verificationStatus = normalizedStatus;
    await organisation.save();

    return res.status(200).json({
      success: true,
      message: `Organisation ${normalizedStatus.toLowerCase()} successfully`,
      disclaimer:
        'Organisation approval represents an administrator review only, not medical accreditation or confirmation of blood availability.',
      organisation: {
        _id: organisation._id,
        organisationName: organisation.organisationName,
        verificationStatus: organisation.verificationStatus,
        updatedAt: organisation.updatedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getOrganisations,
  verifyOrganisation,
};
