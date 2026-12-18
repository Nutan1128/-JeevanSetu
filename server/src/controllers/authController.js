const User = require('../models/User');
const DonorProfile = require('../models/DonorProfile');
const Organisation = require('../models/Organisation');
const generateToken = require('../utils/generateToken');
const { ROLES } = require('../constants/roles');
const { BLOOD_GROUPS } = require('../constants/bloodGroups');

const PUBLIC_REGISTRATION_ROLES = Object.freeze([
  ROLES.PATIENT,
  ROLES.DONOR,
  ROLES.ORGANISATION,
]);

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

const formatSafeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || null,
  city: user.city || null,
  locality: user.locality || null,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * POST /api/auth/register
 * Public registration for PATIENT, DONOR, and ORGANISATION accounts.
 */
const register = async (req, res, next) => {
  let createdUser = null;
  let createdDonorProfile = null;
  let createdOrganisation = null;

  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      city,
      locality,
      // Optional DonorProfile fields when registering as DONOR
      bloodGroup,
      preferredCity,
      preferredLocality,
      lastDonationDate,
      notes,
      // Optional Organisation fields when registering as ORGANISATION
      organisationName,
      organisationType,
      description,
      address,
      contactEmail,
      contactPhone,
      publishContact,
    } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
      });
    }

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
    }

    if (typeof role !== 'string' || !role.trim()) {
      return res.status(400).json({ success: false, message: 'Role is required' });
    }

    if (publishContact !== undefined && typeof publishContact !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'publishContact must be a boolean (true or false)',
      });
    }

    const normalizedRole = String(role).trim().toUpperCase();

    if (normalizedRole === ROLES.ADMIN) {
      return res.status(403).json({
        success: false,
        message: 'Public registration as ADMIN is not allowed',
      });
    }

    if (!PUBLIC_REGISTRATION_ROLES.includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be PATIENT, DONOR, or ORGANISATION',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    if (
      normalizedRole === ROLES.DONOR &&
      bloodGroup !== undefined &&
      bloodGroup !== '' &&
      !BLOOD_GROUPS.includes(bloodGroup)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blood group',
      });
    }

    createdUser = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: normalizedRole,
      phone: phone ? String(phone).trim() : undefined,
      city: city ? String(city).trim() : undefined,
      locality: locality ? String(locality).trim() : undefined,
    });

    if (normalizedRole === ROLES.DONOR && bloodGroup && BLOOD_GROUPS.includes(bloodGroup)) {
      createdDonorProfile = await DonorProfile.create({
        user: createdUser._id,
        bloodGroup,
        preferredCity: preferredCity || (city ? String(city).trim() : undefined),
        preferredLocality:
          preferredLocality || (locality ? String(locality).trim() : undefined),
        lastDonationDate: lastDonationDate || undefined,
        notes: notes ? String(notes).trim() : undefined,
      });
    }

    const hasRequiredOrgDetails =
      normalizedRole === ROLES.ORGANISATION &&
      organisationName &&
      String(organisationName).trim() &&
      organisationType &&
      city &&
      String(city).trim() &&
      locality &&
      String(locality).trim();

    if (hasRequiredOrgDetails) {
      createdOrganisation = await Organisation.create({
        user: createdUser._id,
        organisationName: String(organisationName).trim(),
        organisationType: String(organisationType).trim().toUpperCase(),
        description: description ? String(description).trim() : undefined,
        city: String(city).trim(),
        locality: String(locality).trim(),
        address: address ? String(address).trim() : undefined,
        contactEmail: contactEmail ? String(contactEmail).trim().toLowerCase() : undefined,
        contactPhone: contactPhone ? String(contactPhone).trim() : undefined,
        publishContact: publishContact === true,
      });
    }

    const token = generateToken(createdUser._id);

    const responseBody = {
      success: true,
      message: 'Registration successful',
      token,
      user: formatSafeUser(createdUser),
    };

    if (createdDonorProfile) {
      responseBody.donorProfile = createdDonorProfile;
    }

    if (createdOrganisation) {
      responseBody.organisation = createdOrganisation;
    }

    return res.status(201).json(responseBody);
  } catch (error) {
    // Roll back created records if profile creation or token signing fails
    if (createdDonorProfile) {
      await DonorProfile.findByIdAndDelete(createdDonorProfile._id).catch(() => {});
    }
    if (createdOrganisation) {
      await Organisation.findByIdAndDelete(createdOrganisation._id).catch(() => {});
    }
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }

    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticate an active user by email and password.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !String(email).trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact support.',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: formatSafeUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 * Return the authenticated user's profile set by protect middleware.
 */
const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatSafeUser(req.user),
  });
};

module.exports = {
  register,
  login,
  getMe,
};
