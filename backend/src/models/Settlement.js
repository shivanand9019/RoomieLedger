const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    fromMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    toMemberId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: [1, 'Settlement amount must be greater than 0'],
      validate: {
        validator: Number.isInteger,
        message: 'amountInPaise must be an integer',
      },
    },
    note: {
      type: String,
      trim: true,
      maxlength: [140, 'Note cannot exceed 140 characters'],
      default: '',
    },
    settledAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.models.Settlement || mongoose.model('Settlement', settlementSchema);
