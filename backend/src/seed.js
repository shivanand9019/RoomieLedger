const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const Group = require('./models/Group');
const Expense = require('./models/Expense');
const Settlement = require('./models/Settlement');
const { splitEquallyInPaise } = require('./utils/simplifyDebts');

async function seed() {
  await connectDB();

  await Promise.all([
    Group.deleteMany({}),
    Expense.deleteMany({}),
    Settlement.deleteMany({}),
  ]);

  const group = await Group.create({
    name: 'Hostel Room 304',
    currency: 'INR',
    members: [{ name: 'Aarav' }, { name: 'Priya' }, { name: 'Kabir' }],
  });

  const [aarav, priya, kabir] = group.members;
  const allIds = [aarav._id, priya._id, kabir._id];

  await Expense.create([
    {
      groupId: group._id,
      title: 'Monthly Wi-Fi Bill',
      category: 'Utilities',
      amountInPaise: 90000, // ₹900.00
      paidBy: aarav._id,
      splitType: 'EQUAL',
      splits: splitEquallyInPaise(90000, allIds),
      date: new Date(Date.now() - 3 * 86400000),
    },
    {
      groupId: group._id,
      title: 'Late Night Groceries & Milk',
      category: 'Food',
      amountInPaise: 45000, // ₹450.00
      paidBy: priya._id,
      splitType: 'EXACT',
      splits: [
        { memberId: aarav._id, shareInPaise: 20000 },
        { memberId: priya._id, shareInPaise: 15000 },
        { memberId: kabir._id, shareInPaise: 10000 },
      ],
      date: new Date(Date.now() - 2 * 86400000),
    },
    {
      groupId: group._id,
      title: 'Drinking Water Cans (x5)',
      category: 'Supplies',
      amountInPaise: 10000, // ₹100.00 -> tests 3334 / 3333 / 3333 split
      paidBy: aarav._id,
      splitType: 'EQUAL',
      splits: splitEquallyInPaise(10000, allIds),
      date: new Date(Date.now() - 1 * 86400000),
    },
  ]);

  await Settlement.create({
    groupId: group._id,
    fromMemberId: kabir._id,
    toMemberId: aarav._id,
    amountInPaise: 15000, // ₹150.00
    note: 'UPI partial settle',
  });

  console.log(`Seeded "${group.name}" (id: ${group._id}) with 3 roommates, 3 expenses, and 1 settlement.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
