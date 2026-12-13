import { createRequire } from 'node:module';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const Group = require('../src/models/Group');
const Expense = require('../src/models/Expense');
const Settlement = require('../src/models/Settlement');

describe('RoomieLedger Group, Expense & Settlement API (MongoDB)', () => {
  beforeAll(async () => {
    // Use an isolated test database so seeded demo data is never touched
    await connectDB(undefined, {
      dbName: 'roomie_ledger_test',
      family: 4,
      serverSelectionTimeoutMS: 10000,
    });
    await Promise.all([
      Group.deleteMany({}),
      Expense.deleteMany({}),
      Settlement.deleteMany({}),
    ]);
  }, 30000);

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Group.deleteMany({}),
        Expense.deleteMany({}),
        Settlement.deleteMany({}),
      ]);
      await mongoose.disconnect();
    }
  }, 30000);

  it('runs full roommate workflow: create group -> add member -> log expenses -> balances -> settle -> delete', async () => {
    // 1. Create a room with 2 roommates
    const createRes = await request(app).post('/api/groups').send({
      name: 'Test Room 202',
      currency: 'INR',
      members: ['Aarav', 'Priya'],
    });
    expect(createRes.status).toBe(201);
    const groupId = createRes.body.data._id;

    // 2. Add a 3rd roommate & verify duplicate is rejected with 409
    const addMemberRes = await request(app)
      .post(`/api/groups/${groupId}/members`)
      .send({ name: 'Kabir' });
    expect(addMemberRes.status).toBe(201);
    expect(addMemberRes.body.data.members).toHaveLength(3);

    const dupMemberRes = await request(app)
      .post(`/api/groups/${groupId}/members`)
      .send({ name: 'kabir' });
    expect(dupMemberRes.status).toBe(409);

    const [aarav, priya, kabir] = addMemberRes.body.data.members;

    // 3. Log an EQUAL expense of ₹900 paid by Aarav
    const exp1Res = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .send({
        title: 'Wi-Fi Recharge',
        category: 'Utilities',
        amountInPaise: 90000,
        paidBy: aarav._id,
        splitType: 'EQUAL',
      });
    expect(exp1Res.status).toBe(201);
    expect(exp1Res.body.data.splits).toHaveLength(3);

    // 4. Log an EXACT expense of ₹300 paid by Priya for Aarav only
    const exp2Res = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .send({
        title: 'Midnight Biryani',
        category: 'Food',
        amountInPaise: 30000,
        paidBy: priya._id,
        splitType: 'EXACT',
        splits: [{ memberId: aarav._id, shareInPaise: 30000 }],
      });
    expect(exp2Res.status).toBe(201);

    // 5. Filter expenses by category & search
    const filterRes = await request(app).get(
      `/api/groups/${groupId}/expenses?category=Food&search=biryani`
    );
    expect(filterRes.status).toBe(200);
    expect(filterRes.body.data).toHaveLength(1);
    expect(filterRes.body.data[0].title).toBe('Midnight Biryani');

    // 6. Check balances & simplified transfers
    // Aarav: paid 90000, owed (30000 + 30000) = 60000 -> net +30000
    // Priya: paid 30000, owed 30000 -> net 0
    // Kabir: paid 0, owed 30000 -> net -30000
    const balRes = await request(app).get(`/api/groups/${groupId}/balances`);
    expect(balRes.status).toBe(200);
    expect(balRes.body.data.totalSpentInPaise).toBe(120000);
    expect(balRes.body.data.transfers).toEqual([
      {
        fromMemberId: kabir._id,
        fromName: 'Kabir',
        toMemberId: aarav._id,
        toName: 'Aarav',
        amountInPaise: 30000,
      },
    ]);

    // 7. Kabir settles ₹300 to Aarav -> transfers become empty
    const settleRes = await request(app)
      .post(`/api/groups/${groupId}/settlements`)
      .send({
        fromMemberId: kabir._id,
        toMemberId: aarav._id,
        amountInPaise: 30000,
        note: 'UPI settled',
      });
    expect(settleRes.status).toBe(201);

    const balAfterRes = await request(app).get(`/api/groups/${groupId}/balances`);
    expect(balAfterRes.body.data.transfers).toEqual([]);

    // 8. Delete expense 2 and verify deleting again returns 404
    const delRes = await request(app).delete(
      `/api/groups/${groupId}/expenses/${exp2Res.body.data._id}`
    );
    expect(delRes.status).toBe(200);

    const delAgainRes = await request(app).delete(
      `/api/groups/${groupId}/expenses/${exp2Res.body.data._id}`
    );
    expect(delAgainRes.status).toBe(404);
  }, 30000);

  it('rejects creating an expense when paidBy is not a member of the room', async () => {
    const createRes = await request(app).post('/api/groups').send({
      name: 'Room 404',
      members: ['Aarav', 'Priya'],
    });
    const groupId = createRes.body.data._id;

    const badExpRes = await request(app)
      .post(`/api/groups/${groupId}/expenses`)
      .send({
        title: 'Unknown Payer',
        amountInPaise: 5000,
        paidBy: '507f1f77bcf86cd799439099',
        splitType: 'EQUAL',
      });

    expect(badExpRes.status).toBe(400);
    expect(badExpRes.body.message).toMatch(/must be a member/i);
  }, 20000);
});
