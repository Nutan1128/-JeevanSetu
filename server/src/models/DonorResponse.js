const mongoose = require('mongoose');
const {
  DONOR_RESPONSE_STATUS,
  DONOR_RESPONSE_STATUS_VALUES,
} = require('../constants/statuses');

const donorResponseSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest',
      required: [true, 'Blood request reference is required'],
    },
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Donor reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: DONOR_RESPONSE_STATUS_VALUES,
        message: 'Invalid donor response status',
      },
      default: DONOR_RESPONSE_STATUS.INTERESTED,
    },
    shareContact: {
      type: Boolean,
      default: false,
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent the same donor from submitting duplicate responses to one request
donorResponseSchema.index({ request: 1, donor: 1 }, { unique: true });

const DonorResponse = mongoose.model('DonorResponse', donorResponseSchema);

module.exports = DonorResponse;
