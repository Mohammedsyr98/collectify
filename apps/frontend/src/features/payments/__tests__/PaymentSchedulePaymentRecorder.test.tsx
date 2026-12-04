import '@testing-library/jest-dom/vitest';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PaymentScheduleRow } from '@collectify/contracts';

import { paymentResources } from '../localization/resources';
import type * as PaymentTargetQueries from '../model/paymentTargetQueries';
import { usePaymentTargetListQuery } from '../model/paymentTargetQueries';
import { PaymentSchedulePaymentRecorder } from '../ui/PaymentSchedulePaymentRecorder';
import { createPaymentTargetFixture } from './paymentTestData';
import { renderWithAppProviders } from './render';

vi.mock('../model/paymentTargetQueries', async (importOriginal) => ({
  ...await importOriginal<typeof PaymentTargetQueries>(),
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
  afterEach(() => {
    cleanup();
  });

  it('hides Change target when only the selected target is eligible', () => {
    window.localStorage.clear();
    vi.mocked(usePaymentTargetListQuery).mockReturnValue({
      data: {
        items: [target],
        page: 1,
        pageSize: 10,
        totalItems: 1,
        totalPages: 1,
      },
      isError: false,
    } as ReturnType<typeof usePaymentTargetListQuery>);
    renderWithAppProviders(
      <PaymentSchedulePaymentRecorder
        fallbackFocusTarget={null}
        onClose={() => undefined}
        returnFocusTarget={document.body}
        row={row}
      />,
    );

    expect(usePaymentTargetListQuery).toHaveBeenCalledWith(row.customerId, { page: 1 });
    const dialog = screen.getByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(dialog).queryByRole('button', {
      name: paymentMessages.drawer.changeTarget,
    })).not.toBeInTheDocument();
  });
});
