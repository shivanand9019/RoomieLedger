const balanceService = require('../services/balanceService');

async function getBalances(req, res) {
  const summary = await balanceService.getGroupSummary(req.params.groupId);
  res.json({ success: true, data: summary });
}

async function listSettlements(req, res) {
  const settlements = await balanceService.listSettlements(req.params.groupId);
  res.json({ success: true, data: settlements });
}

async function createSettlement(req, res) {
  const settlement = await balanceService.createSettlement(req.params.groupId, req.body);
  res.status(201).json({ success: true, data: settlement });
}

module.exports = {
  getBalances,
  listSettlements,
  createSettlement,
};
