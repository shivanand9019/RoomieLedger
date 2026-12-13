const Expense = require('../models/Expense');
const AppError = require('../utils/AppError');
const { getGroupById } = require('./groupService');
const { splitEquallyInPaise } = require('../utils/simplifyDebts');

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getMemberIdSet(group) {
  return new Set(group.members.map((m) => String(m._id)));
}

async function createExpense(groupId, payload) {
  const group = await getGroupById(groupId);
  const memberIds = getMemberIdSet(group);

  if (!memberIds.has(payload.paidBy)) {
    throw new AppError('paidBy must be a member of this room', 400);
  }

  let resolvedSplits;

  if (payload.splitType === 'EQUAL') {
    const rawParticipants =
      payload.participantIds && payload.participantIds.length > 0
        ? payload.participantIds
        : group.members.map((m) => String(m._id));

    const uniqueParticipants = [...new Set(rawParticipants)];
    for (const id of uniqueParticipants) {
      if (!memberIds.has(id)) {
        throw new AppError(`Participant ${id} is not a member of this room`, 400);
      }
    }

    resolvedSplits = splitEquallyInPaise(payload.amountInPaise, uniqueParticipants);
  } else {
    const seen = new Set();
    for (const item of payload.splits) {
      if (!memberIds.has(item.memberId)) {
        throw new AppError(`Split member ${item.memberId} is not a member of this room`, 400);
      }
      if (seen.has(item.memberId)) {
        throw new AppError('Duplicate member in exact splits', 400);
      }
      seen.add(item.memberId);
    }

    resolvedSplits = payload.splits;
  }

  const expense = await Expense.create({
    groupId: group._id,
    title: payload.title,
    category: payload.category,
    amountInPaise: payload.amountInPaise,
    paidBy: payload.paidBy,
    splitType: payload.splitType,
    splits: resolvedSplits,
    date: payload.date || new Date(),
  });

  return expense;
}

async function listExpenses(groupId, { category, search } = {}) {
  await getGroupById(groupId);

  const query = { groupId };
  if (category && Expense.CATEGORIES.includes(category)) {
    query.category = category;
  }
  if (search && search.trim()) {
    query.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  return Expense.find(query).sort({ date: -1, createdAt: -1 }).lean();
}

async function deleteExpense(groupId, expenseId) {
  await getGroupById(groupId);

  const deleted = await Expense.findOneAndDelete({ _id: expenseId, groupId });
  if (!deleted) {
    throw new AppError('Expense not found in this room', 404);
  }

  return deleted;
}

module.exports = {
  createExpense,
  listExpenses,
  deleteExpense,
};
