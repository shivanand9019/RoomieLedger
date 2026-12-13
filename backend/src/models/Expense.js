const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = ['Food', 'Utilities', 'Rent', 'Supplies', 'Other'];
const SPLIT_TYPES = ['EQUAL', 'EXACT'];

const splitItemSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // Stored as integer paise/cents (e.g., ₹100.50 -> 10050) to prevent float rounding errors.
    shareInPaise: {
      type: Number,
      required: true,
      min: [0, 'Split share cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'shareInPaise must be an integer',
      },
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Other',
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than 0'],
      validate: {
        validator: Number.isInteger,
        message: 'amountInPaise must be an integer',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    splitType: {
      type: String,
      enum: SPLIT_TYPES,
      default: 'EQUAL',
    },
    splits: {
      type: [splitItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one split member is required',
      },
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.statics.CATEGORIES = EXPENSE_CATEGORIES;
expenseSchema.statics.SPLIT_TYPES = SPLIT_TYPES;

module.exports = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
