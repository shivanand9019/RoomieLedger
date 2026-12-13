const { z } = require('zod');
const Expense = require('../models/Expense');

const createGroupSchema = z.object({
  name: z.string().trim().min(2, 'Room name must be at least 2 characters').max(80),
  currency: z.enum(['INR', 'USD', 'EUR']).optional().default('INR'),
  members: z
    .array(z.string().trim().min(1, 'Member name cannot be empty').max(50))
    .min(2, 'At least 2 roommates are required')
    .superRefine((names, ctx) => {
      const seen = new Set();
      names.forEach((name, idx) => {
        const key = name.toLowerCase();
        if (seen.has(key)) {
          ctx.addIssue({
            code: 'custom',
            path: [idx],
            message: `Duplicate roommate name: "${name}"`,
          });
        }
        seen.add(key);
      });
    }),
});

const addMemberSchema = z.object({
  name: z.string().trim().min(1, 'Member name is required').max(50),
});

const createExpenseSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(100),
    category: z.enum(Expense.CATEGORIES).optional().default('Other'),
    amountInPaise: z
      .number()
      .int('Amount must be a whole number in paise')
      .positive('Amount must be greater than 0'),
    paidBy: z.string().trim().min(1, 'paidBy is required'),
    splitType: z.enum(Expense.SPLIT_TYPES).optional().default('EQUAL'),
    participantIds: z.array(z.string().trim().min(1)).optional(),
    splits: z
      .array(
        z.object({
          memberId: z.string().trim().min(1),
          shareInPaise: z.number().int().min(0, 'Share cannot be negative'),
        })
      )
      .optional(),
    date: z.coerce.date().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.splitType === 'EXACT') {
      if (!data.splits || data.splits.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['splits'],
          message: 'Exact split requires at least one member share',
        });
        return;
      }

      const sum = data.splits.reduce((acc, item) => acc + item.shareInPaise, 0);
      if (sum !== data.amountInPaise) {
        ctx.addIssue({
          code: 'custom',
          path: ['splits'],
          message: `Split total (${sum}) must equal expense amount (${data.amountInPaise})`,
        });
      }
    } else if (data.participantIds && data.participantIds.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['participantIds'],
        message: 'Select at least one roommate to split equally',
      });
    }
  });

const createSettlementSchema = z
  .object({
    fromMemberId: z.string().trim().min(1, 'fromMemberId is required'),
    toMemberId: z.string().trim().min(1, 'toMemberId is required'),
    amountInPaise: z
      .number()
      .int('Amount must be a whole number in paise')
      .positive('Settlement amount must be greater than 0'),
    note: z.string().trim().max(140).optional().default(''),
  })
  .refine((data) => data.fromMemberId !== data.toMemberId, {
    path: ['toMemberId'],
    message: 'Payer and receiver must be different roommates',
  });

module.exports = {
  createGroupSchema,
  addMemberSchema,
  createExpenseSchema,
  createSettlementSchema,
};
