import '@testing-library/jest-dom/vitest';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router';

import type {
  PaymentScheduleListResponse,
  PaymentTarget,
  RecordPaymentRequest,
  RecordPaymentResponse,
} from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
import { localeStorageKey } from '@/shared/localization';
import { server } from '@/shared/test';

import { paymentResources } from '@/features/payments';
import { PaymentSchedulePage } from '../PaymentSchedulePage';
import { renderWithAppProviders, RouterLocationProbe } from './render';

const scheduleRow: PaymentScheduleListResponse['items'][number] = {
  scheduleItemId: 'schedule_1',
  customerId: 'customer_1',
  customerName: 'Acme Market',
  customerCode: 'ACME',
  debtId: 'debt_1',
  debtDescription: 'Office equipment',
  debtVersion: 3,
  currency: 'USD',
  plan: { type: 'onePayment' },
  amount: '100.00',
  paidAmount: '25.00',
  remainingAmount: '75.00',
  dueDate: '2026-12-01',
  timing: 'dueToday',
  paymentState: 'partiallyPaid',
};

const scheduleResponse: PaymentScheduleListResponse = {
  period: 'dueNow',
  items: [scheduleRow],
  page: 1,
  pageSize: 25,
  totalItems: 1,
  totalPages: 1,
  counts: { dueNow: 1, upcoming: 2 },
};
const rowActionName = getRowActionName('en', scheduleRow);

const replacementRow: PaymentScheduleListResponse['items'][number] = {
  ...scheduleRow,
  scheduleItemId: 'schedule_next',
  customerId: 'customer_2',
  customerName: 'Mina Atelier',
  customerCode: 'MINA',
  debtId: 'debt_2',
  debtDescription: 'Workshop supplies',
  debtVersion: 1,
  amount: '50.00',
  paidAmount: '0.00',
  remainingAmount: '50.00',
  dueDate: '2026-12-02',
  paymentState: 'unpaid',
};

const onlyTarget: PaymentTarget = {
  scheduleItemId: scheduleRow.scheduleItemId,
  debtId: scheduleRow.debtId,
  debtDescription: scheduleRow.debtDescription,
  debtVersion: scheduleRow.debtVersion,
  currency: scheduleRow.currency,
  plan: scheduleRow.plan,
  amount: scheduleRow.amount,
  availableToPayAmount: scheduleRow.remainingAmount,
  dueDate: scheduleRow.dueDate,
  timing: scheduleRow.timing,
  paymentState: scheduleRow.paymentState,
};

describe('PaymentSchedulePage payment action', () => {
  beforeEach(() => {
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, () =>
        HttpResponse.json(scheduleResponse),
      ),
      http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () =>
        HttpResponse.json({
          items: [onlyTarget],
          page: 1,
          pageSize: 10,
          totalItems: 1,
          totalPages: 1,
        }),
      ),
    );
  });

  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(localeStorageKey);
  });

  it('records a payment for the selected schedule row', async () => {
    const user = userEvent.setup();
    let recordedPayment: { customerId: string; targetScheduleItemId: string } | undefined;
    server.use(
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ params, request }) => {
        const requestBody = await request.json() as RecordPaymentRequest;
        recordedPayment = {
          customerId: String(params.customerId),
          targetScheduleItemId: requestBody.targetScheduleItemId,
        };
        return HttpResponse.json(createPaymentResponse(requestBody), { status: 201 });
      }),
    );
    renderPage();

    await screen.findByRole('link', { name: 'Acme Market' });
    expect(screen.getByRole('button', { name: rowActionName })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: rowActionName }));

    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    expect(within(dialog).getByRole('heading', { name: 'Office equipment' })).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Payment amount')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Payment amount'), '20.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));
    await waitFor(() => {
      expect(recordedPayment).toEqual({
        customerId: 'customer_1',
        targetScheduleItemId: 'schedule_1',
      });
    });
  });

  it('offers another eligible target for the selected row customer', async () => {
    const user = userEvent.setup();
    const alternateTarget: PaymentTarget = {
      ...onlyTarget,
      scheduleItemId: 'schedule_2',
      debtId: 'debt_2',
      debtDescription: 'Additional services',
    };
    server.use(
      http.get(`${getBackendUrl()}/customers/${scheduleRow.customerId}/payment-targets`, () =>
        HttpResponse.json({
          items: [onlyTarget, alternateTarget],
          page: 1,
          pageSize: 10,
          totalItems: 2,
          totalPages: 1,
        }),
      ),
    );
    renderPage();

    await user.click(await screen.findByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', {
      name: paymentResources.en.common.payments.drawer.title,
    });
    await user.click(await within(dialog).findByRole('button', {
      name: paymentResources.en.common.payments.drawer.changeTarget,
    }));
    expect(await within(dialog).findByRole('button', {
      name: /Additional services/,
    })).toBeInTheDocument();
  });

  it('hides Change target when the selected row has no alternative', async () => {
    const user = userEvent.setup();
    let targetRequestReceived = false;
    server.use(
      http.get(`${getBackendUrl()}/customers/${scheduleRow.customerId}/payment-targets`, () => {
        targetRequestReceived = true;
        return HttpResponse.json({
          items: [onlyTarget],
          page: 1,
          pageSize: 10,
          totalItems: 1,
          totalPages: 1,
        });
      }),
    );
    const { queryClient } = renderPage();

    await user.click(await screen.findByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', {
      name: paymentResources.en.common.payments.drawer.title,
    });
    await act(async () => {
      await waitFor(() => expect(targetRequestReceived).toBe(true));
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    });

    expect(within(dialog).queryByRole('button', {
      name: paymentResources.en.common.payments.drawer.changeTarget,
    })).not.toBeInTheDocument();
  });

  it('distinguishes installment actions for the same debt by position', async () => {
    const firstInstallment = {
      ...scheduleRow,
      plan: { type: 'installment' as const, position: 1 },
    };
    const secondInstallment = {
      ...scheduleRow,
      scheduleItemId: 'schedule_2',
      plan: { type: 'installment' as const, position: 2 },
    };
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, () =>
        HttpResponse.json({
          ...scheduleResponse,
          items: [firstInstallment, secondInstallment],
          totalItems: 2,
        }),
      ),
    );
    renderPage();

    expect(
      await screen.findByRole('button', {
        name: getRowActionName('en', firstInstallment),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: getRowActionName('en', secondInstallment),
      }),
    ).toBeInTheDocument();
  });

  it('refreshes partial-payment amounts and announces success while returning focus to the row action', async () => {
    const user = userEvent.setup();
    let currentResponse = scheduleResponse;
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, () =>
        HttpResponse.json(currentResponse),
      ),
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
        currentResponse = {
          ...scheduleResponse,
          items: [{ ...scheduleRow, paidAmount: '50.00', remainingAmount: '50.00' }],
        };
        const requestBody = await request.json() as RecordPaymentRequest;
        return HttpResponse.json(createPaymentResponse(requestBody), { status: 201 });
      }),
    );
    renderPage();

    await screen.findByRole('link', { name: 'Acme Market' });
    const recordButton = screen.getByRole('button', { name: rowActionName });
    await user.click(recordButton);
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    const amountInput = within(dialog).getByLabelText('Payment amount');
    await user.type(amountInput, '25.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    expect(await screen.findAllByRole('cell', { name: '$50.00' })).toHaveLength(2);
    expect(await screen.findByRole('status', { name: 'Payment recorded' })).toHaveTextContent(
      'The payment was recorded and balances were updated.',
    );
    expect(recordButton).toHaveFocus();
  }, 10_000);

  it('removes a fully paid row, fills the visible vacancy, updates counts, and focuses the page heading', async () => {
    const user = userEvent.setup();
    let currentResponse: PaymentScheduleListResponse = {
      ...scheduleResponse,
      totalItems: 2,
      counts: { dueNow: 2, upcoming: 2 },
    };
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, () =>
        HttpResponse.json(currentResponse),
      ),
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
        currentResponse = {
          ...scheduleResponse,
          items: [replacementRow],
          counts: { dueNow: 1, upcoming: 2 },
        };
        const requestBody = await request.json() as RecordPaymentRequest;
        return HttpResponse.json(createPaymentResponse(requestBody), { status: 201 });
      }),
    );
    renderPage();

    await screen.findByRole('link', { name: 'Acme Market' });
    await user.click(screen.getByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    await user.type(within(dialog).getByLabelText('Payment amount'), '75.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    expect(await screen.findByRole('link', { name: 'Mina Atelier' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Acme Market' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Due now (1)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Upcoming (2)' })).toBeInTheDocument();
    expect(await screen.findByRole('status', { name: 'Payment recorded' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Payment schedule' })).toHaveFocus();
  });

  it('moves back from an invalid final page after payment while preserving schedule filters', async () => {
    const user = userEvent.setup();
    const lastPageRow = { ...scheduleRow, timing: 'upcoming' as const };
    const replacementUpcomingRow = {
      ...replacementRow,
      customerId: scheduleRow.customerId,
      customerName: scheduleRow.customerName,
      customerCode: scheduleRow.customerCode,
      timing: 'upcoming' as const,
    };
    const lastPageBeforePayment: PaymentScheduleListResponse = {
      ...scheduleResponse,
      period: 'upcoming',
      items: [lastPageRow],
      page: 2,
      totalItems: 26,
      totalPages: 2,
      counts: { dueNow: 4, upcoming: 26 },
    };
    const invalidatedLastPage: PaymentScheduleListResponse = {
      ...scheduleResponse,
      period: 'upcoming',
      items: [],
      page: 2,
      totalItems: 25,
      totalPages: 1,
      counts: { dueNow: 4, upcoming: 25 },
    };
    const correctedFirstPage: PaymentScheduleListResponse = {
      ...scheduleResponse,
      period: 'upcoming',
      items: [replacementUpcomingRow],
      page: 1,
      totalItems: 25,
      totalPages: 1,
      counts: { dueNow: 4, upcoming: 25 },
    };
    const requestedFiltersAfterPayment: Array<{
      period: string | null;
      page: string | null;
      search: string | null;
      currency: string | null;
    }> = [];
    let paymentRecorded = false;
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get('page') ?? '1');

        if (paymentRecorded) {
          requestedFiltersAfterPayment.push({
            period: url.searchParams.get('period'),
            page: url.searchParams.get('page'),
            search: url.searchParams.get('search'),
            currency: url.searchParams.get('currency'),
          });
        }

        if (!paymentRecorded) {
          return HttpResponse.json(lastPageBeforePayment);
        }

        if (page === 2) {
          return HttpResponse.json(invalidatedLastPage);
        }

        return HttpResponse.json(correctedFirstPage);
      }),
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
        paymentRecorded = true;
        const requestBody = await request.json() as RecordPaymentRequest;
        return HttpResponse.json(createPaymentResponse(requestBody), { status: 201 });
      }),
    );
    renderPage(['/payment-schedule?period=upcoming&page=2&search=acme&currency=USD']);

    await screen.findByRole('link', { name: 'Acme Market' });
    await user.click(screen.getByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    await user.type(within(dialog).getByLabelText('Payment amount'), '75.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    expect(await screen.findByText('Workshop supplies')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?period=upcoming&page=1&search=acme&currency=USD',
      );
    });
    expect(screen.getByRole('tab', { name: 'Due now (4)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Upcoming (25)' })).toBeInTheDocument();
    expect(requestedFiltersAfterPayment).toContainEqual({
      period: 'upcoming',
      page: '1',
      search: 'acme',
      currency: 'USD',
    });
    expect(screen.getByRole('heading', { name: 'Payment schedule' })).toHaveFocus();
  });

  it('keeps the draft and schedule visible after a network failure', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, () =>
        HttpResponse.error(),
      ),
    );
    renderPage();

    await screen.findByRole('link', { name: 'Acme Market' });
    await user.click(screen.getByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    const amountInput = within(dialog).getByLabelText('Payment amount');
    await user.type(amountInput, '20.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    await screen.findByRole('alert', { name: 'Payment could not be recorded' });
    const currentDialog = screen.getByRole('dialog', { name: 'Record payment' });
    expect(within(currentDialog).getByLabelText('Payment amount')).toHaveValue('20.00');
    expect(screen.getByRole('link', { name: 'Acme Market', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '$75.00', hidden: true })).toBeInTheDocument();
  });

  it('keeps the draft and schedule visible after a payment conflict', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, () =>
        HttpResponse.json(
          { code: 'PAYMENT_DEBT_VERSION_CONFLICT', message: 'Debt changed' },
          { status: 409 },
        ),
      ),
    );
    renderPage();

    await screen.findByRole('link', { name: 'Acme Market' });
    await user.click(screen.getByRole('button', { name: rowActionName }));
    const dialog = await screen.findByRole('dialog', { name: 'Record payment' });
    await user.type(within(dialog).getByLabelText('Payment amount'), '20.00');
    await user.click(within(dialog).getByRole('button', { name: 'Record payment' }));

    expect(await screen.findByRole('alert', { name: 'Payment could not be recorded' })).toBeInTheDocument();
    const currentDialog = screen.getByRole('dialog', { name: 'Record payment' });
    expect(within(currentDialog).getByLabelText('Payment amount')).toHaveValue('20.00');
    expect(screen.getByRole('link', { name: 'Acme Market', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '$75.00', hidden: true })).toBeInTheDocument();
  });

  it('localizes the row action and page direction in Arabic', async () => {
    window.localStorage.setItem(localeStorageKey, 'ar');
    renderPage();

    const recordButton = await screen.findByRole('button', {
      name: getRowActionName('ar', scheduleRow),
    });
    expect(recordButton).toBeInTheDocument();
    expect(recordButton.getAttribute('aria-label')).toContain(
      paymentResources.ar.common.payments.schedule.table.actions.recordPayment,
    );
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  function renderPage(initialEntries = ['/payment-schedule']) {
    return renderWithAppProviders(
      <>
        <Routes>
          <Route element={<PaymentSchedulePage />} path="/payment-schedule" />
        </Routes>
        <RouterLocationProbe />
      </>,
      { initialEntries, resources: [paymentResources] },
    );
  }
});

function getRowActionName(
  locale: 'ar' | 'en',
  row: PaymentScheduleListResponse['items'][number],
): string {
  const translations = paymentResources[locale].common.payments.schedule.table;
  const plan =
    row.plan.type === 'onePayment'
      ? translations.plan.onePayment
      : translations.plan.installment.replace('{{position}}', String(row.plan.position));

  return translations.actions.recordPaymentFor
    .replace('{{customerName}}', row.customerName)
    .replace('{{debtDescription}}', row.debtDescription)
    .replace('{{plan}}', plan);
}

function createPaymentResponse(request: RecordPaymentRequest): RecordPaymentResponse {
  return {
    payment: {
      id: 'payment_recorded',
      scheduleItemId: request.targetScheduleItemId,
      amount: request.amount,
      paymentDate: request.paymentDate,
      note: request.note,
      idempotencyKey: request.idempotencyKey,
      createdAt: '2026-12-03T00:00:00.000Z',
      updatedAt: '2026-12-03T00:00:00.000Z',
    },
  };
}
