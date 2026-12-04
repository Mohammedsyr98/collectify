import '@testing-library/jest-dom/vitest';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PaymentScheduleRow, PaymentTarget } from '@collectify/contracts';

import { paymentResources } from '../localization/resources';
import { usePaymentTargetListQuery } from '../model/paymentTargetQueries';
import { PaymentSchedulePaymentRecorder } from '../ui/PaymentSchedulePaymentRecorder';
import { createPaymentTargetFixture } from './paymentTestData';
import { renderWithAppProviders } from './render';

vi.mock('../model/paymentTargetQueries', () => ({
  usePaymentTargetListQuery: vi.fn(),
}));

const target = createPaymentTargetFixture();
const paymentMessages = paymentResources.en.common.payments;
const { availableToPayAmount, ...targetFields } = target;
const row: PaymentScheduleRow = {
  ...targetFields,
  customerId: 'customer_1',
  customerName: 'Acme Market',
  customerCode: 'ACME',
  paidAmount: '25.00',
  remainingAmount: availableToPayAmount,
};

describe('PaymentSchedulePaymentRecorder target availability', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(usePaymentTargetListQuery).mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('hides Change target when only the selected target is eligible', () => {
    renderRecorderWithTargets([target]);

    const dialog = screen.getByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(dialog).queryByRole('button', {
      name: paymentMessages.drawer.changeTarget,
    })).not.toBeInTheDocument();
  });

  it('offers Change target when another eligible target belongs to the row customer', () => {
    renderRecorderWithTargets([
      target,
      createPaymentTargetFixture({
        scheduleItemId: 'schedule_2',
        debtId: 'debt_2',
        debtDescription: 'Additional services',
      }),
    ]);

    expect(usePaymentTargetListQuery).toHaveBeenCalledWith(row.customerId, { page: 1 });
    const dialog = screen.getByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(dialog).getByRole('button', {
      name: paymentMessages.drawer.changeTarget,
    })).toBeInTheDocument();
  });
});

function renderRecorderWithTargets(targets: PaymentTarget[]) {
  vi.mocked(usePaymentTargetListQuery).mockReturnValue({
    data: {
      items: targets,
      page: 1,
      pageSize: 10,
      totalItems: targets.length,
      totalPages: 1,
    },
    isError: false,
  } as ReturnType<typeof usePaymentTargetListQuery>);

  return renderWithAppProviders(
    <PaymentSchedulePaymentRecorder
      fallbackFocusTarget={null}
      onClose={() => undefined}
      returnFocusTarget={document.body}
      row={row}
    />,
  );
}
