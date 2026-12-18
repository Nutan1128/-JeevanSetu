const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../constants/bloodGroups');

const donorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: BLOOD_GROUPS,
        message: 'Invalid blood group',
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    lastDonationDate: {
      type: Date,
    },
    preferredCity: {
      type: String,
      trim: true,
    },
    preferredLocality: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Speed up searches for available donors matching a blood group and location
donorProfileSchema.index({
  bloodGroup: 1,
  isAvailable: 1,
  preferredCity: 1,
  preferredLocality: 1,
});

const DonorProfile = mongoose.model('DonorProfile', donorProfileSchema);

module.exports = DonorProfile;
