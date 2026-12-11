import type { PaymentTarget } from '@collectify/contracts';

import { usePaymentTargetListQuery } from '../model/paymentTargetQueries';
import { useRecordPaymentMutation } from '../model/paymentQueries';
import { PaymentDrawer } from './editor/PaymentDrawer';

export function PaymentRecorder({
  customerId,
  customerName,
  customerCode,
  fallbackFocusTarget,
  initialTarget,
  onClose,
  returnFocusTarget,
}: {
  customerId: string;
  customerName?: string;
  customerCode?: string;
  fallbackFocusTarget?: HTMLElement | null;
  initialTarget?: PaymentTarget;
  onClose: () => void;
  returnFocusTarget: HTMLElement | null;
}) {
  const targetAvailability = usePaymentTargetListQuery(customerId, { page: 1 });
  const { recordPayment } = useRecordPaymentMutation({
    customerId,
    onRecorded: onClose,
  });
  const canChangeTarget = targetAvailability.isError
    || (targetAvailability.data?.totalItems ?? 0) > 1;

  return (
    <PaymentDrawer
      canChangeTarget={canChangeTarget}
      customerId={customerId}
      customerName={customerName}
      customerCode={customerCode}
      fallbackFocusTarget={fallbackFocusTarget}
      initialTarget={initialTarget}
      onClose={onClose}
      onSubmit={recordPayment}
      returnFocusTarget={returnFocusTarget}
    />
  );
}
