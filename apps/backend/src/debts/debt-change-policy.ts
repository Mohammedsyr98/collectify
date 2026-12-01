import { debtApiErrorCode } from '@collectify/contracts';

type DebtChangeConflictCode =
  | typeof debtApiErrorCode.debtHasPayments
  | typeof debtApiErrorCode.debtCurrencyChangeBlocked
  | typeof debtApiErrorCode.debtPaymentPlanChangeBlocked
  | typeof debtApiErrorCode.debtScheduleItemHasPayments
  | typeof debtApiErrorCode.debtScheduleItemAmountBelowPaid
  | typeof debtApiErrorCode.debtScheduleItemAmountLocked
  | typeof debtApiErrorCode.debtTotalAmountBelowPaid
  | typeof debtApiErrorCode.debtFullyPaidReopenBlocked;

type DebtChange =
  | { kind: 'delete' }
  | {
      kind: 'replace';
      replacement: {
        currency: string;
        totalAmount: string;
        scheduleItems: readonly {
          id?: string;
          amount: string;
        }[];
      };
    };

type DebtChangeInput = {
  currentDebt: {
    currency: string;
    totalAmount: string;
  };
  currentScheduleItems: readonly { id: string; amount: string }[];
  paidTotalsByScheduleItemId: ReadonlyMap<string, string>;
  change: DebtChange;
};

export function checkDebtChange(input: DebtChangeInput): DebtChangeConflictCode | null {
  const totalReceivedAmount = sumMinorUnits([
    ...[...input.paidTotalsByScheduleItemId.values()].map(toMinorUnits),
  ]);

  if (input.change.kind === 'delete') {
    return totalReceivedAmount > 0n ? debtApiErrorCode.debtHasPayments : null;
  }

  if (totalReceivedAmount === 0n) {
    return null;
  }

  if (input.change.replacement.currency !== input.currentDebt.currency) {
    return debtApiErrorCode.debtCurrencyChangeBlocked;
  }

  const currentIsOnePayment = input.currentScheduleItems.length === 1;
  const replacementIsOnePayment = input.change.replacement.scheduleItems.length === 1;
  if (currentIsOnePayment !== replacementIsOnePayment) {
    return debtApiErrorCode.debtPaymentPlanChangeBlocked;
  }

  const currentTotalAmount = toMinorUnits(input.currentDebt.totalAmount);
  const isFullyPaid = totalReceivedAmount === currentTotalAmount;
  if (
    isFullyPaid &&
    (toMinorUnits(input.change.replacement.totalAmount) > currentTotalAmount ||
      input.change.replacement.scheduleItems.some(({ id }) => !id))
  ) {
    return debtApiErrorCode.debtFullyPaidReopenBlocked;
  }

  for (const [scheduleItemId, receivedAmount] of input.paidTotalsByScheduleItemId) {
    const currentItem = input.currentScheduleItems.find(({ id }) => id === scheduleItemId);
    const replacementItem = input.change.replacement.scheduleItems.find(
      ({ id }) => id === scheduleItemId,
    );
    if (!replacementItem) {
      return debtApiErrorCode.debtScheduleItemHasPayments;
    }

    if (
      currentItem &&
      toMinorUnits(receivedAmount) === toMinorUnits(currentItem.amount) &&
      toMinorUnits(replacementItem.amount) !== toMinorUnits(currentItem.amount)
    ) {
      return debtApiErrorCode.debtScheduleItemAmountLocked;
    }

    if (toMinorUnits(replacementItem.amount) < toMinorUnits(receivedAmount)) {
      return debtApiErrorCode.debtScheduleItemAmountBelowPaid;
    }
  }

  if (toMinorUnits(input.change.replacement.totalAmount) < totalReceivedAmount) {
    return debtApiErrorCode.debtTotalAmountBelowPaid;
  }

  return null;
}

function sumMinorUnits(amounts: readonly bigint[]): bigint {
  return amounts.reduce((total, amount) => total + amount, 0n);
}

function toMinorUnits(amount: string): bigint {
  const [whole, fraction = ''] = amount.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0').slice(0, 2));
}
