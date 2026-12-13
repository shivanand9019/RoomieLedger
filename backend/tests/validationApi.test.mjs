import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';

const VALID_OBJECT_ID = '507f1f77bcf86cd799439011';

describe('API validation & error handling (no DB required)', () => {
  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });

  it('returns 400 when URL param groupId is not a valid ObjectId', async () => {
    const res = await request(app).get('/api/groups/not-a-valid-id/balances');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Invalid groupId/i);
  });

  it('rejects creating a group with fewer than 2 members', async () => {
    const res = await request(app).post('/api/groups').send({
      name: 'Solo Room',
      members: ['Aarav'],
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
  });

  it('rejects creating a group with duplicate member names (case-insensitive)', async () => {
    const res = await request(app).post('/api/groups').send({
      name: 'Room 101',
      members: ['Aarav', 'aarav'],
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.details[0].message).toMatch(/Duplicate roommate name/i);
  });

  it('rejects EXACT split expense whose shares do not sum to amountInPaise', async () => {
    const res = await request(app)
      .post(`/api/groups/${VALID_OBJECT_ID}/expenses`)
      .send({
        title: 'Dinner',
        category: 'Food',
        amountInPaise: 10000,
        paidBy: VALID_OBJECT_ID,
        splitType: 'EXACT',
        splits: [
          { memberId: VALID_OBJECT_ID, shareInPaise: 5000 },
          { memberId: '507f1f77bcf86cd799439012', shareInPaise: 4000 },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.details[0].message).toMatch(/must equal expense amount/i);
  });

  it('rejects EQUAL split expense when participantIds is explicitly empty', async () => {
    const res = await request(app)
      .post(`/api/groups/${VALID_OBJECT_ID}/expenses`)
      .send({
        title: 'Groceries',
        amountInPaise: 5000,
        paidBy: VALID_OBJECT_ID,
        splitType: 'EQUAL',
        participantIds: [],
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects settlement where fromMemberId equals toMemberId', async () => {
    const res = await request(app)
      .post(`/api/groups/${VALID_OBJECT_ID}/settlements`)
      .send({
        fromMemberId: VALID_OBJECT_ID,
        toMemberId: VALID_OBJECT_ID,
        amountInPaise: 2500,
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.details[0].message).toMatch(/different roommates/i);
  });

  it('returns 400 on malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/groups')
      .set('Content-Type', 'application/json')
      .send('{bad-json');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Malformed JSON/i);
  });
});
