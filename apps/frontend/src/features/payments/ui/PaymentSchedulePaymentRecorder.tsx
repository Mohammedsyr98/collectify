import type { PaymentScheduleRow, PaymentTarget } from '@collectify/contracts';

import { usePaymentTargetListQuery } from '../model/paymentTargetQueries';
import { useRecordPaymentMutation } from '../model/paymentQueries';
import { PaymentDrawer } from './editor/PaymentDrawer';

export function PaymentSchedulePaymentRecorder({
  fallbackFocusTarget,
  onClose,
  returnFocusTarget,
  row,
}: {
  fallbackFocusTarget: HTMLElement | null;
  onClose: () => void;
  returnFocusTarget: HTMLElement;
  row: PaymentScheduleRow;
}) {
  const targetAvailability = usePaymentTargetListQuery(row.customerId, { page: 1 });
  const { recordPayment } = useRecordPaymentMutation({
    customerId: row.customerId,
    onRecorded: onClose,
  });
  const initialTarget = toPaymentTarget(row);
  const canChangeTarget = targetAvailability.isError
    || (targetAvailability.data?.totalItems ?? 0) > 1;

  return (
    <PaymentDrawer
      canChangeTarget={canChangeTarget}
      customerId={row.customerId}
      customerName={row.customerName}
      fallbackFocusTarget={fallbackFocusTarget}
      initialTarget={initialTarget}
      onClose={onClose}
      onSubmit={recordPayment}
      returnFocusTarget={returnFocusTarget}
    />
  );
}

function toPaymentTarget(row: PaymentScheduleRow): PaymentTarget {
  return {
    scheduleItemId: row.scheduleItemId,
    debtId: row.debtId,
    debtDescription: row.debtDescription,
    debtVersion: row.debtVersion,
    currency: row.currency,
    plan: row.plan,
    amount: row.amount,
    availableToPayAmount: row.remainingAmount,
    dueDate: row.dueDate,
    timing: row.timing,
    paymentState: row.paymentState,
  };
}
