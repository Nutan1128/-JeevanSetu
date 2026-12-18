const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../constants/bloodGroups');
const { REQUEST_STATUS, REQUEST_STATUS_VALUES } = require('../constants/statuses');

const URGENCY_LEVELS = Object.freeze(['STANDARD', 'URGENT', 'CRITICAL']);

const bloodRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requester reference is required'],
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: {
        values: BLOOD_GROUPS,
        message: 'Invalid blood group',
      },
    },
    unitsRequired: {
      type: Number,
      required: [true, 'Units required is required'],
      min: [1, 'At least 1 unit must be requested'],
      max: [10, 'Maximum 10 units can be requested at once'],
    },
    hospitalName: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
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
    requiredBy: {
      type: Date,
      required: [true, 'Required-by date is required'],
    },
    urgency: {
      type: String,
      enum: {
        values: URGENCY_LEVELS,
        message: 'Urgency must be STANDARD, URGENT, or CRITICAL',
      },
      default: 'STANDARD',
    },
    status: {
      type: String,
      enum: {
        values: REQUEST_STATUS_VALUES,
        message: 'Invalid request status',
      },
      default: REQUEST_STATUS.PENDING,
    },
    additionalNotes: {
      type: String,
      trim: true,
      maxlength: [500, 'Additional notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Optimize querying pending requests by blood group, location, and deadline
bloodRequestSchema.index({
  status: 1,
  bloodGroup: 1,
  city: 1,
  locality: 1,
  requiredBy: 1,
});
bloodRequestSchema.index({ requester: 1, createdAt: -1 });

const BloodRequest = mongoose.model('BloodRequest', bloodRequestSchema);

module.exports = BloodRequest;
