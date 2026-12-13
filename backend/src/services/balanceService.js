const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const AppError = require('../utils/AppError');
const { getGroupById } = require('./groupService');
const { computeNetBalances, simplifyDebts } = require('../utils/simplifyDebts');

async function getGroupSummary(groupId) {
  const group = await getGroupById(groupId);

  const [expenses, settlements, categoryStats] = await Promise.all([
    Expense.find({ groupId: group._id }).lean(),
    Settlement.find({ groupId: group._id }).lean(),
    Expense.aggregate([
      { $match: { groupId: group._id } },
      {
        $group: {
          _id: '$category',
          totalInPaise: { $sum: '$amountInPaise' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalInPaise: -1 } },
    ]),
  ]);

  const members = computeNetBalances(group.members, expenses, settlements);
  const transfers = simplifyDebts(members);
  const totalSpentInPaise = categoryStats.reduce((sum, item) => sum + item.totalInPaise, 0);

  return {
    groupId: group._id,
    currency: group.currency,
    totalSpentInPaise,
    members,
    transfers,
    categoryBreakdown: categoryStats.map((item) => ({
      category: item._id,
      totalInPaise: item.totalInPaise,
      count: item.count,
    })),
  };
}

async function createSettlement(groupId, payload) {
  const group = await getGroupById(groupId);
  const memberIds = new Set(group.members.map((m) => String(m._id)));

  if (!memberIds.has(payload.fromMemberId) || !memberIds.has(payload.toMemberId)) {
    throw new AppError('Both roommates must belong to this room', 400);
  }

  const settlement = await Settlement.create({
    groupId: group._id,
    fromMemberId: payload.fromMemberId,
    toMemberId: payload.toMemberId,
    amountInPaise: payload.amountInPaise,
    note: payload.note || '',
  });

  return settlement;
}

async function listSettlements(groupId) {
  await getGroupById(groupId);
  return Settlement.find({ groupId }).sort({ settledAt: -1, createdAt: -1 }).lean();
}

module.exports = {
  getGroupSummary,
  createSettlement,
  listSettlements,
};
