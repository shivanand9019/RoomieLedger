const expenseService = require('../services/expenseService');

async function listExpenses(req, res) {
  const expenses = await expenseService.listExpenses(req.params.groupId, {
    category: req.query.category,
    search: req.query.search,
  });
  res.json({ success: true, data: expenses });
}

async function createExpense(req, res) {
  const expense = await expenseService.createExpense(req.params.groupId, req.body);
  res.status(201).json({ success: true, data: expense });
}

async function deleteExpense(req, res) {
  await expenseService.deleteExpense(req.params.groupId, req.params.expenseId);
  res.json({ success: true, message: 'Expense deleted' });
}

module.exports = {
  listExpenses,
  createExpense,
  deleteExpense,
};
