import { debtApiErrorCode } from '@collectify/contracts';
import { describe, expect, it } from 'vitest';

import { checkDebtChange } from '../debt-change-policy';

const currentDebt = { currency: 'USD', totalAmount: '100.00' };
const onePaymentSchedule = [{ id: 'schedule_one', amount: '100.00' }];

function facts(
  entries: ReadonlyArray<readonly [string, string]>,
) {
  return new Map(entries);
}

describe('checkDebtChange', () => {
  it('allows a replacement when no payment has been recorded', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'EUR',
            totalAmount: '100.00',
            scheduleItems: [{ id: 'schedule_one', amount: '100.00' }],
          },
        },
      }),
    ).toBeNull();
  });

  it('rejects deleting a debt with recorded payments', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([['schedule_one', '25.00']]),
        change: { kind: 'delete' },
      }),
    ).toBe(debtApiErrorCode.debtHasPayments);
  });

  it('rejects changing currency after a payment is recorded', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([['schedule_one', '25.00']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'EUR',
            totalAmount: '100.00',
            scheduleItems: [{ id: 'schedule_one', amount: '100.00' }],
          },
        },
      }),
    ).toBe(debtApiErrorCode.debtCurrencyChangeBlocked);
  });

  it('rejects changing between one payment and installments after a payment', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([['schedule_one', '25.00']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '100.00',
            scheduleItems: [
              { id: 'schedule_one', amount: '60.00' },
              { amount: '40.00' },
            ],
          },
        },
      }),
    ).toBe(debtApiErrorCode.debtPaymentPlanChangeBlocked);
  });

  it('rejects increasing a fully paid debt total', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([['schedule_one', '100.00']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '125.00',
            scheduleItems: [{ id: 'schedule_one', amount: '125.00' }],
          },
        },
      }),
    ).toBe('DEBT_FULLY_PAID_REOPEN_BLOCKED');
  });

  it('rejects removing a schedule item with recorded payments', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: [
          { id: 'schedule_one', amount: '50.00' },
          { id: 'schedule_two', amount: '50.00' },
        ],
        paidTotalsByScheduleItemId: facts([['schedule_one', '25.00']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '100.00',
            scheduleItems: [
              { amount: '25.00' },
              { id: 'schedule_two', amount: '75.00' },
            ],
          },
        },
      }),
    ).toBe(debtApiErrorCode.debtScheduleItemHasPayments);
  });

  it('rejects reducing a schedule item below its recorded payments', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: onePaymentSchedule,
        paidTotalsByScheduleItemId: facts([['schedule_one', '25.30']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '20.00',
            scheduleItems: [{ id: 'schedule_one', amount: '20.00' }],
          },
        },
      }),
    ).toBe(debtApiErrorCode.debtScheduleItemAmountBelowPaid);
  });

  it('rejects changing a fully paid schedule item amount while the debt is still partially unpaid', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: [
          { id: 'schedule_paid', amount: '40.00' },
          { id: 'schedule_unpaid', amount: '60.00' },
        ],
        paidTotalsByScheduleItemId: facts([['schedule_paid', '40.00']]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '100.00',
            scheduleItems: [
              { id: 'schedule_paid', amount: '45.00' },
              { id: 'schedule_unpaid', amount: '55.00' },
            ],
          },
        },
      }),
    ).toBe('DEBT_SCHEDULE_ITEM_AMOUNT_LOCKED');
  });

  it('rejects reducing the debt total below all recorded payments', () => {
    expect(
      checkDebtChange({
        currentDebt,
        currentScheduleItems: [
          { id: 'schedule_one', amount: '30.00' },
          { id: 'schedule_two', amount: '30.00' },
        ],
        paidTotalsByScheduleItemId: facts([
          ['schedule_one', '30.00'],
          ['schedule_two', '30.00'],
        ]),
        change: {
          kind: 'replace',
          replacement: {
            currency: 'USD',
            totalAmount: '50.00',
            scheduleItems: [
              { id: 'schedule_one', amount: '30.00' },
              { id: 'schedule_two', amount: '30.00' },
            ],
          },
        },
      }),
    ).toBe(debtApiErrorCode.debtTotalAmountBelowPaid);
  });
});
