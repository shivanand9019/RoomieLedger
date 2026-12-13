const express = require('express');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');
const {
  createGroupSchema,
  addMemberSchema,
  createExpenseSchema,
  createSettlementSchema,
} = require('../validators/groupValidators');
const groupController = require('../controllers/groupController');
const expenseController = require('../controllers/expenseController');
const balanceController = require('../controllers/balanceController');

const router = express.Router();

// Groups
router.get('/', groupController.listGroups);
router.post('/', validate(createGroupSchema), groupController.createGroup);
router.get('/:groupId', validateObjectId('groupId'), groupController.getGroup);
router.post(
  '/:groupId/members',
  validateObjectId('groupId'),
  validate(addMemberSchema),
  groupController.addMember
);

// Expenses inside a group
router.get('/:groupId/expenses', validateObjectId('groupId'), expenseController.listExpenses);
router.post(
  '/:groupId/expenses',
  validateObjectId('groupId'),
  validate(createExpenseSchema),
  expenseController.createExpense
);
router.delete(
  '/:groupId/expenses/:expenseId',
  validateObjectId('groupId', 'expenseId'),
  expenseController.deleteExpense
);

// Balances, simplified transfers, and settlements
router.get('/:groupId/balances', validateObjectId('groupId'), balanceController.getBalances);
router.get('/:groupId/settlements', validateObjectId('groupId'), balanceController.listSettlements);
router.post(
  '/:groupId/settlements',
  validateObjectId('groupId'),
  validate(createSettlementSchema),
  balanceController.createSettlement
);

module.exports = router;
