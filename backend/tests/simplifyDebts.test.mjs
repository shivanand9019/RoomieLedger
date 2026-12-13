import { describe, expect, it } from 'vitest';
import {
  splitEquallyInPaise,
  computeNetBalances,
  simplifyDebts,
} from '../src/utils/simplifyDebts.js';

describe('splitEquallyInPaise', () => {
  it('splits odd rupee amounts without losing a single paisa (₹100 ÷ 3)', () => {
    const splits = splitEquallyInPaise(10000, ['m1', 'm2', 'm3']);

    expect(splits).toEqual([
      { memberId: 'm1', shareInPaise: 3334 },
      { memberId: 'm2', shareInPaise: 3333 },
      { memberId: 'm3', shareInPaise: 3333 },
    ]);

    const total = splits.reduce((sum, s) => sum + s.shareInPaise, 0);
    expect(total).toBe(10000);
  });

  it('throws when amountInPaise is invalid or memberIds is empty', () => {
    expect(() => splitEquallyInPaise(0, ['m1'])).toThrow();
    expect(() => splitEquallyInPaise(10.5, ['m1'])).toThrow();
    expect(() => splitEquallyInPaise(1000, [])).toThrow();
  });
});

describe('computeNetBalances & simplifyDebts', () => {
  it('handles a single exact-split expense between 2 roommates', () => {
    const members = [
      { _id: 'a', name: 'Aarav' },
      { _id: 'b', name: 'Priya' },
    ];
    const expenses = [
      {
        paidBy: 'a',
        amountInPaise: 10000,
        splits: [
          { memberId: 'a', shareInPaise: 6000 },
          { memberId: 'b', shareInPaise: 4000 },
        ],
      },
    ];

    const balances = computeNetBalances(members, expenses, []);
    const transfers = simplifyDebts(balances);

    expect(transfers).toEqual([
      {
        fromMemberId: 'b',
        fromName: 'Priya',
        toMemberId: 'a',
        toName: 'Aarav',
        amountInPaise: 4000,
      },
    ]);
  });

  it('cancels out circular A -> B -> C -> A debts completely', () => {
    const members = [
      { _id: 'a', name: 'Aarav' },
      { _id: 'b', name: 'Priya' },
      { _id: 'c', name: 'Kabir' },
    ];
    const expenses = [
      {
        paidBy: 'a',
        amountInPaise: 5000,
        splits: [{ memberId: 'b', shareInPaise: 5000 }],
      },
      {
        paidBy: 'b',
        amountInPaise: 5000,
        splits: [{ memberId: 'c', shareInPaise: 5000 }],
      },
      {
        paidBy: 'c',
        amountInPaise: 5000,
        splits: [{ memberId: 'a', shareInPaise: 5000 }],
      },
    ];

    const balances = computeNetBalances(members, expenses, []);
    expect(balances.every((m) => m.netInPaise === 0)).toBe(true);
    expect(simplifyDebts(balances)).toEqual([]);
  });

  it('updates net balance after a partial settlement and emits remaining transfer', () => {
    const members = [
      { _id: 'a', name: 'Aarav' },
      { _id: 'b', name: 'Priya' },
    ];
    const expenses = [
      {
        paidBy: 'b',
        amountInPaise: 5000,
        splits: [{ memberId: 'a', shareInPaise: 5000 }],
      },
    ];
    const settlements = [
      {
        fromMemberId: 'a',
        toMemberId: 'b',
        amountInPaise: 2000,
      },
    ];

    const balances = computeNetBalances(members, expenses, settlements);
    const transfers = simplifyDebts(balances);

    expect(transfers).toEqual([
      {
        fromMemberId: 'a',
        fromName: 'Aarav',
        toMemberId: 'b',
        toName: 'Priya',
        amountInPaise: 3000,
      },
    ]);
  });

  it('excludes a roommate with zero activity from transfers', () => {
    const members = [
      { _id: 'a', name: 'Aarav' },
      { _id: 'b', name: 'Priya' },
      { _id: 'c', name: 'Kabir' }, // inactive
    ];
    const expenses = [
      {
        paidBy: 'a',
        amountInPaise: 4000,
        splits: [
          { memberId: 'a', shareInPaise: 2000 },
          { memberId: 'b', shareInPaise: 2000 },
        ],
      },
    ];

    const balances = computeNetBalances(members, expenses, []);
    const kabir = balances.find((m) => m.memberId === 'c');
    expect(kabir.netInPaise).toBe(0);

    const transfers = simplifyDebts(balances);
    expect(transfers).toHaveLength(1);
    expect(transfers[0].fromMemberId).toBe('b');
    expect(transfers[0].toMemberId).toBe('a');
  });

  it('preserves zero-sum invariant and produces at most N - 1 transfers for 5 members', () => {
    const members = [
      { _id: 'm1', name: 'M1' },
      { _id: 'm2', name: 'M2' },
      { _id: 'm3', name: 'M3' },
      { _id: 'm4', name: 'M4' },
      { _id: 'm5', name: 'M5' },
    ];
    const expenses = [
      {
        paidBy: 'm1',
        amountInPaise: 15000,
        splits: [
          { memberId: 'm1', shareInPaise: 2000 },
          { memberId: 'm2', shareInPaise: 4000 },
          { memberId: 'm3', shareInPaise: 3000 },
          { memberId: 'm4', shareInPaise: 3500 },
          { memberId: 'm5', shareInPaise: 2500 },
        ],
      },
      {
        paidBy: 'm3',
        amountInPaise: 9000,
        splits: [
          { memberId: 'm1', shareInPaise: 3000 },
          { memberId: 'm2', shareInPaise: 3000 },
          { memberId: 'm4', shareInPaise: 3000 },
        ],
      },
    ];

    const balances = computeNetBalances(members, expenses, []);
    const netSum = balances.reduce((sum, m) => sum + m.netInPaise, 0);
    expect(netSum).toBe(0);

    const transfers = simplifyDebts(balances);
    expect(transfers.length).toBeLessThanOrEqual(members.length - 1);

    const totalTransferred = transfers.reduce((sum, t) => sum + t.amountInPaise, 0);
    const totalCredit = balances
      .filter((m) => m.netInPaise > 0)
      .reduce((sum, m) => sum + m.netInPaise, 0);
    expect(totalTransferred).toBe(totalCredit);
  });
});
