import { describe, expect, it } from 'vitest';

import {
  paymentScheduleListResponseSchema,
  paymentSchedulePageSize,
  paymentScheduleQuerySchema,
  paymentScheduleRowSchema,
} from './payment-schedule.js';

const validRow = {
  scheduleItemId: 'schedule_1',
  customerId: 'customer_1',
  customerName: 'Acme Market',
  customerCode: 'ACME',
  customerPhoneNumber: '+1 (503) 555-0100',
  debtId: 'debt_1',
  debtDescription: 'Office equipment',
  debtVersion: 1,
  currency: 'USD',
  plan: { type: 'onePayment' },
  amount: '100.00',
  paidAmount: '25.00',
  remainingAmount: '75.00',
  dueDate: '2026-12-01',
  timing: 'dueToday',
  paymentState: 'partiallyPaid',
} as const;

describe('payment schedule query contract', () => {
  it('defaults to due now and the first page', () => {
    expect(paymentScheduleQuerySchema.parse({})).toEqual({
      period: 'dueNow',
      page: 1,
    });
  });

  it('normalizes the selected period and page', () => {
    expect(
      paymentScheduleQuerySchema.parse({ period: 'upcoming', page: '2' }),
    ).toEqual({ period: 'upcoming', page: 2 });
  });

  it('normalizes search and accepts a selected currency', () => {
    expect(
      paymentScheduleQuerySchema.parse({
        search: '  acme  ',
        currency: 'USD',
      }),
    ).toEqual({ period: 'dueNow', page: 1, search: 'acme', currency: 'USD' });
  });

  it('omits blank search and rejects unsupported currencies', () => {
    expect(paymentScheduleQuerySchema.parse({ search: '   ' })).toEqual({
      period: 'dueNow',
      page: 1,
    });
    expect(paymentScheduleQuerySchema.safeParse({ currency: 'GBP' }).success).toBe(false);
  });
});

describe('payment schedule response contract', () => {
  it('accepts a schedule row and both period counts', () => {
    expect(
      paymentScheduleListResponseSchema.parse({
        period: 'dueNow',
        items: [validRow],
        page: 1,
        pageSize: paymentSchedulePageSize,
        totalItems: 1,
        totalPages: 1,
        counts: { dueNow: 1, upcoming: 3 },
      }),
    ).toMatchObject({
      pageSize: paymentSchedulePageSize,
      counts: { dueNow: 1, upcoming: 3 },
    });
  });

  it('rejects a paid row', () => {
    expect(
      paymentScheduleRowSchema.safeParse({ ...validRow, paymentState: 'paid' }).success,
    ).toBe(false);
  });
});
