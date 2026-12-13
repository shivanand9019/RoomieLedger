/**
 * Splits an integer amount (in paise) as evenly as possible across memberIds.
 * Any remainder paise are distributed 1-by-1 to the first N members so the sum
 * always equals amountInPaise exactly.
 */
function splitEquallyInPaise(amountInPaise, memberIds) {
  if (!Number.isInteger(amountInPaise) || amountInPaise <= 0) {
    throw new Error('amountInPaise must be a positive integer');
  }
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    throw new Error('memberIds must be a non-empty array');
  }

  const count = memberIds.length;
  const baseShare = Math.floor(amountInPaise / count);
  const remainder = amountInPaise % count;

  return memberIds.map((memberId, index) => ({
    memberId,
    shareInPaise: baseShare + (index < remainder ? 1 : 0),
  }));
}

/**
 * Computes each member's paid, owed, and net balance in paise.
 * Positive net = others owe this member. Negative net = this member owes the group.
 */
function computeNetBalances(members, expenses, settlements) {
  const map = new Map();

  for (const member of members) {
    const id = String(member._id);
    map.set(id, {
      memberId: id,
      name: member.name,
      paidInPaise: 0,
      owedInPaise: 0,
      settlementsSentInPaise: 0,
      settlementsReceivedInPaise: 0,
      netInPaise: 0,
    });
  }

  for (const expense of expenses) {
    const payer = map.get(String(expense.paidBy));
    if (payer) {
      payer.paidInPaise += expense.amountInPaise;
    }

    for (const split of expense.splits || []) {
      const participant = map.get(String(split.memberId));
      if (participant) {
        participant.owedInPaise += split.shareInPaise;
      }
    }
  }

  for (const settlement of settlements) {
    const sender = map.get(String(settlement.fromMemberId));
    const receiver = map.get(String(settlement.toMemberId));
    if (sender) {
      sender.settlementsSentInPaise += settlement.amountInPaise;
    }
    if (receiver) {
      receiver.settlementsReceivedInPaise += settlement.amountInPaise;
    }
  }

  const results = [];
  for (const entry of map.values()) {
    entry.netInPaise =
      entry.paidInPaise -
      entry.owedInPaise +
      entry.settlementsSentInPaise -
      entry.settlementsReceivedInPaise;
    results.push(entry);
  }

  return results;
}

/**
 * Greedily matches largest debtor with largest creditor to minimize the
 * number of transfers needed to settle all group balances.
 */
function simplifyDebts(memberBalances) {
  const creditors = memberBalances
    .filter((m) => m.netInPaise > 0)
    .map((m) => ({ memberId: m.memberId, name: m.name, remaining: m.netInPaise }))
    .sort((a, b) => b.remaining - a.remaining);

  const debtors = memberBalances
    .filter((m) => m.netInPaise < 0)
    .map((m) => ({ memberId: m.memberId, name: m.name, remaining: Math.abs(m.netInPaise) }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmount = Math.min(debtor.remaining, creditor.remaining);

    if (transferAmount > 0) {
      transfers.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        amountInPaise: transferAmount,
      });
    }

    debtor.remaining -= transferAmount;
    creditor.remaining -= transferAmount;

    if (debtor.remaining === 0) i += 1;
    if (creditor.remaining === 0) j += 1;
  }

  return transfers;
}

module.exports = {
  splitEquallyInPaise,
  computeNetBalances,
  simplifyDebts,
};
