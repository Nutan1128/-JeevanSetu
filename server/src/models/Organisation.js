const mongoose = require('mongoose');
const {
  ORGANISATION_STATUS,
  ORGANISATION_STATUS_VALUES,
} = require('../constants/statuses');

const ORGANISATION_TYPES = Object.freeze(['NGO', 'HOSPITAL', 'BLOOD_BANK']);

const organisationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    organisationName: {
      type: String,
      required: [true, 'Organisation name is required'],
      trim: true,
    },
    organisationType: {
      type: String,
      enum: {
        values: ORGANISATION_TYPES,
        message: 'Organisation type must be NGO, HOSPITAL, or BLOOD_BANK',
      },
      required: [true, 'Organisation type is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    locality: {
      type: String,
      required: [true, 'Locality is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    contactEmail: {
      type: String,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => !value || /^\S+@\S+\.\S+$/.test(value),
        message: 'Please provide a valid contact email address',
      },
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    publishContact: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ORGANISATION_STATUS_VALUES,
        message: 'Invalid verification status',
      },
      default: ORGANISATION_STATUS.PENDING,
    },
  },
  {
    timestamps: true,
  }
);

// Support public directory filtering for approved organisations by location
organisationSchema.index({ verificationStatus: 1, city: 1, locality: 1 });

const Organisation = mongoose.model('Organisation', organisationSchema);

module.exports = Organisation;
