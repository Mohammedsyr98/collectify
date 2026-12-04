import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { PaymentScheduleRow, PaymentTarget } from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
import { createTestQueryClient, server } from '@/shared/test';
import { paymentResources } from '../localization/resources';
import { paymentTargetListPageQueryKey } from '../model/paymentTargetQueries';
import { PaymentSchedulePaymentRecorder } from '../ui/PaymentSchedulePaymentRecorder';
import { createPaymentTargetFixture } from './paymentTestData';
import { renderWithAppProviders } from './render';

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
  });

  afterEach(() => {
    cleanup();
  });

  it('hides Change target when only the selected target is eligible', () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(paymentTargetListPageQueryKey(row.customerId, { page: 1 }), {
      items: [target],
      page: 1,
      pageSize: 10,
      totalItems: 1,
      totalPages: 1,
    });
    renderRecorderWithTargets([target], queryClient);

    const dialog = screen.getByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(dialog).queryByRole('button', {
      name: paymentMessages.drawer.changeTarget,
    })).not.toBeInTheDocument();
  });

  it('offers Change target when another eligible target belongs to the row customer', async () => {
    const { queryClient } = renderRecorderWithTargets([
      target,
      createPaymentTargetFixture({
        scheduleItemId: 'schedule_2',
        debtId: 'debt_2',
        debtDescription: 'Additional services',
      }),
    ]);

    await waitFor(() => {
      expect(queryClient.getQueryData<{ totalItems: number }>(
        paymentTargetListPageQueryKey(row.customerId, { page: 1 }),
      )?.totalItems).toBe(2);
    });

    const dialog = screen.getByRole('dialog', { name: paymentMessages.drawer.title });
    expect(await within(dialog).findByRole('button', {
      name: paymentMessages.drawer.changeTarget,
    })).toBeInTheDocument();
  });
});

function renderRecorderWithTargets(
  targets: PaymentTarget[],
  queryClient?: ReturnType<typeof createTestQueryClient>,
) {
  server.use(
    http.get(`${getBackendUrl()}/customers/${row.customerId}/payment-targets`, () =>
      HttpResponse.json({
        items: targets,
        page: 1,
        pageSize: 10,
        totalItems: targets.length,
        totalPages: 1,
      }),
    ),
  );

  return renderWithAppProviders(
    <PaymentSchedulePaymentRecorder
      fallbackFocusTarget={null}
      onClose={() => undefined}
      returnFocusTarget={document.body}
      row={row}
    />,
    { queryClient },
  );
}
