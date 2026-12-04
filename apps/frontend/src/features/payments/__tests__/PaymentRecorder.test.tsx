import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { getBackendUrl } from '@/shared/api';
import { server } from '@/shared/test';

import { paymentResources } from '../localization/resources';
import { PaymentRecorder } from '../ui/PaymentRecorder';
import { createPaymentTargetFixture } from './paymentTestData';
import { renderWithAppProviders } from './render';

const paymentMessages = paymentResources.en.common.payments;

describe('PaymentRecorder', () => {
  afterEach(() => {
    cleanup();
  });

  it('offers Change target when another eligible target exists', async () => {
    const user = userEvent.setup();
    const target = createPaymentTargetFixture();
    const alternateTarget = createPaymentTargetFixture({
      scheduleItemId: 'schedule_2',
      debtId: 'debt_2',
      debtDescription: 'Additional services',
    });

    server.use(
      http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () =>
        HttpResponse.json({
          items: [target, alternateTarget],
          page: 1,
          pageSize: 10,
          totalItems: 2,
          totalPages: 1,
        }),
      ),
    );

    renderWithAppProviders(
      <PaymentRecorder
        customerId="customer_123"
        initialTarget={target}
        onClose={() => undefined}
        returnFocusTarget={null}
      />,
    );

    const drawer = await screen.findByRole('dialog', {
      name: paymentMessages.drawer.title,
    });

    await user.click(
      await within(drawer).findByRole('button', {
        name: paymentMessages.drawer.changeTarget,
      }),
    );

    expect(
      await within(drawer).findByRole('button', { name: /Additional services/ }),
    ).toBeInTheDocument();
  });

  it('hides Change target when no alternative target exists', async () => {
    const target = createPaymentTargetFixture();
    let targetRequestReceived = false;

    server.use(
      http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () => {
        targetRequestReceived = true;
        return HttpResponse.json({
          items: [target],
          page: 1,
          pageSize: 10,
          totalItems: 1,
          totalPages: 1,
        });
      }),
    );

    renderWithAppProviders(
      <PaymentRecorder
        customerId="customer_123"
        initialTarget={target}
        onClose={() => undefined}
        returnFocusTarget={null}
      />,
    );

    const drawer = await screen.findByRole('dialog', {
      name: paymentMessages.drawer.title,
    });
    await waitFor(() => expect(targetRequestReceived).toBe(true));
    await waitFor(() =>
      expect(
        within(drawer).queryByRole('button', {
          name: paymentMessages.drawer.changeTarget,
        }),
      ).not.toBeInTheDocument(),
    );
  });
});
