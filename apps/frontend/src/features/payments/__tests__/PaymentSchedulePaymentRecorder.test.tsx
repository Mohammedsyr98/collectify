import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { PaymentScheduleRow, PaymentTarget } from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
import { server } from '@/shared/test';
import { paymentTargetListPageQueryKey } from '../model/paymentTargetQueries';
import { PaymentSchedulePaymentRecorder } from '../ui/PaymentSchedulePaymentRecorder';
import { createPaymentTargetFixture } from './paymentTestData';
import { renderWithAppProviders } from './render';

const target = createPaymentTargetFixture();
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

  it('hides Change target when only the selected target is eligible', async () => {
    const { queryClient } = renderRecorderWithTargets([target]);
    await waitFor(() => {
      expect(queryClient.getQueryState(
        paymentTargetListPageQueryKey(row.customerId, { page: 1 }),
      )?.status).toBe('success');
    });

    const dialog = screen.getByRole('dialog', { name: 'Record payment' });
    expect(within(dialog).queryByRole('button', { name: 'Change target' })).not.toBeInTheDocument();
  });

  it('offers Change target when another eligible target belongs to the row customer', async () => {
    renderRecorderWithTargets([
      target,
      createPaymentTargetFixture({
        scheduleItemId: 'schedule_2',
        debtId: 'debt_2',
        debtDescription: 'Additional services',
      }),
    ]);

    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    expect(await within(dialog).findByRole('button', { name: 'Change target' })).toBeInTheDocument();
  });
});

function renderRecorderWithTargets(targets: PaymentTarget[]) {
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
  );
}
