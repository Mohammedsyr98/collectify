import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type {
  CustomerDetailsResponse,
  DebtResponse,
  PaymentHistoryItem,
  PaymentHistoryListResponse,
  RecordPaymentRequest,
  RecordPaymentResponse,
} from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
import { server } from '@/shared/test';
import { createDebtFixture, createInstallmentDebtFixture, emptyDebtList } from './debtTestData';
import { createPaymentTargetFixture } from './paymentTestData';
import { customerMessages, debtMessages, paymentMessages } from './customerDetailsTestMessages';
import {
  baseCustomer,
  emptyCustomerList,
  resetCustomerTestEnvironment,
} from './customerDetailsTestData';
import { renderCustomerRoutes } from './renderCustomerRoutes';

const installmentScheduleLabel = (description: string) =>
  debtMessages.card.installmentScheduleLabel.replace('{{description}}', description);
const installmentLabel = (position: number) =>
  paymentMessages.drawer.installmentLabel.replace('{{position}}', String(position));

describe('CustomerDetailsPage payment actions', () => {
  beforeEach(() => {
    resetCustomerTestEnvironment();
    server.use(
      http.get(`${getBackendUrl()}/customers`, () => HttpResponse.json(emptyCustomerList)),
      http.get(`${getBackendUrl()}/customers/:customerId/debts`, () =>
        HttpResponse.json(emptyDebtList),
      ),
    );
  });

  afterEach(() => {
    cleanup();
  });

  it('opens the payment form from the header action through the target workflow', async () => {
    const user = userEvent.setup();
    const customer = {
      ...baseCustomer,
      financialSummary: [
        {
          currency: 'USD' as const,
          totalDebtAmount: '100.00',
          totalPaidAmount: '25.00',
          remainingAmount: '75.00',
        },
      ],
    };
    const target = createPaymentTargetFixture({
      debtDescription: 'Header target',
      availableToPayAmount: '75.00',
    });
    let targetRequestCount = 0;

    server.use(
      http.get(`${getBackendUrl()}/customers/:customerId`, () => HttpResponse.json(customer)),
      http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () => {
        targetRequestCount += 1;

        return HttpResponse.json({
          items: [target],
          page: 1,
          pageSize: 10,
          totalItems: 1,
          totalPages: 1,
        });
      }),
    );

    renderCustomerRoutes([`/customers/${customer.id}`]);

    const headerPaymentButton = await screen.findByRole('button', {
      name: paymentMessages.drawer.title,
    });
    await user.click(headerPaymentButton);

    expect(
      await screen.findByRole('dialog', { name: paymentMessages.drawer.title }),
    ).toBeInTheDocument();
    expect(targetRequestCount).toBe(1);
  });

  it('keeps Add debt visible and disables Record payment after the last eligible payment', async () => {
    const user = userEvent.setup();
    const initialCustomer = {
      ...baseCustomer,
      financialSummary: [
        {
          currency: 'USD' as const,
          totalDebtAmount: '10.00',
          totalPaidAmount: '0.00',
          remainingAmount: '10.00',
        },
      ],
    };
    const updatedCustomer = {
      ...initialCustomer,
      financialSummary: [
        {
          currency: 'USD' as const,
          totalDebtAmount: '10.00',
          totalPaidAmount: '10.00',
          remainingAmount: '0.00',
        },
      ],
    };
    const target = createPaymentTargetFixture({
      amount: '10.00',
      availableToPayAmount: '10.00',
    });
    let recordedRequest: RecordPaymentRequest | undefined;

    server.use(
      http.get(`${getBackendUrl()}/customers/:customerId`, () =>
        HttpResponse.json(recordedRequest ? updatedCustomer : initialCustomer),
      ),
      http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () =>
        HttpResponse.json({
          items: [target],
          page: 1,
          pageSize: 10,
          totalItems: 1,
          totalPages: 1,
        }),
      ),
      http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
        recordedRequest = (await request.json()) as RecordPaymentRequest;
        return HttpResponse.json(createPaymentResponse(recordedRequest), { status: 201 });
      }),
    );

    renderCustomerRoutes([`/customers/${initialCustomer.id}`]);

    const headerPaymentButton = await screen.findByRole('button', {
      name: paymentMessages.drawer.title,
    });
    await user.click(headerPaymentButton);

    const drawer = await screen.findByRole('dialog', { name: paymentMessages.drawer.title });
    await user.type(within(drawer).getByLabelText(paymentMessages.drawer.amountLabel), '10');
    await user.click(within(drawer).getByRole('button', { name: paymentMessages.drawer.submit }));

    await waitFor(() =>
      expect(recordedRequest).toEqual(
        expect.objectContaining({ targetScheduleItemId: target.scheduleItemId }),
      ),
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: customerMessages.actions.addDebt })[0],
      ).toHaveFocus(),
    );
    expect(
      screen.getByRole('button', { name: customerMessages.actions.addDebt }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: paymentMessages.drawer.title })).toBeDisabled();
  });

  it('refreshes the selected installment, debt, and customer balances after recording a payment', async () => {
    const user = userEvent.setup();
    const initialDebt = createInstallmentDebtFixture(baseCustomer.id, {
      version: 7,
      scheduleItems: [
        {
          id: 'schedule_first',
          position: 1,
          amount: '60.00',
          dueDate: '2026-11-30',
          timing: 'upcoming',
        },
        {
          id: 'schedule_second',
          position: 2,
          amount: '40.00',
          dueDate: '2026-12-30',
          timing: 'upcoming',
        },
      ],
    });
    const updatedDebt = createInstallmentDebtFixture(baseCustomer.id, {
      ...initialDebt,
      paidAmount: '25.00',
      remainingAmount: '75.00',
      paymentState: 'partiallyPaid',
      paymentCount: 1,
      version: 8,
      scheduleItems: [
        {
          ...initialDebt.scheduleItems[0],
          paidAmount: '25.00',
          remainingAmount: '35.00',
          paymentState: 'partiallyPaid',
          paymentCount: 1,
        },
        initialDebt.scheduleItems[1],
      ],
    });
    const initialCustomer = {
      ...baseCustomer,
      financialSummary: [
        {
          currency: 'USD' as const,
          totalDebtAmount: '100.00',
          totalPaidAmount: '0.00',
          remainingAmount: '100.00',
        },
      ],
    };
    const updatedCustomer = {
      ...initialCustomer,
      financialSummary: [
        {
          currency: 'USD' as const,
          totalDebtAmount: '100.00',
          totalPaidAmount: '25.00',
          remainingAmount: '75.00',
        },
      ],
    };
    const paymentScenario = servePaymentScenario({
      initialCustomer,
      initialDebt,
      updatedCustomer,
      updatedDebt,
    });

    renderCustomerRoutes([`/customers/${baseCustomer.id}`]);

    const debtCard = await findDebtCard(initialDebt.description);
    await user.click(
      within(debtCard).getByRole('button', { name: debtMessages.card.viewInstallments }),
    );
    const schedule = screen.getByRole('region', {
      name: installmentScheduleLabel(initialDebt.description),
    });
    const firstInstallmentRow = within(schedule)
      .getAllByRole('row')
      .find((row) => row.querySelector('[role="cell"]'))!;
    await user.click(
      within(firstInstallmentRow).getByRole('button', {
        name: paymentMessages.drawer.title,
      }),
    );

    const drawer = await screen.findByRole('dialog', { name: paymentMessages.drawer.title });
    await user.type(within(drawer).getByLabelText(paymentMessages.drawer.amountLabel), '25');
    await user.click(within(drawer).getByRole('button', { name: paymentMessages.drawer.submit }));

    await waitFor(() =>
      expect(paymentScenario.recordedRequest).toEqual(
        expect.objectContaining({
          targetScheduleItemId: 'schedule_first',
        }),
      ),
    );

    const refreshedDebtCard = await findDebtCard(updatedDebt.description);
    expect(within(refreshedDebtCard).getByRole('progressbar')).toHaveAttribute('value', '25');
    const refreshedSchedule = screen.getByRole('region', {
      name: installmentScheduleLabel(updatedDebt.description),
    });
    const refreshedInstallmentRow = within(refreshedSchedule)
      .getAllByRole('row')
      .find((row) => row.querySelector('[role="cell"]'))!;
    expect(refreshedInstallmentRow).toHaveTextContent('USD 25.00');
    expect(refreshedInstallmentRow).toHaveTextContent('USD 35.00');

    const summary = screen.getByRole('region', {
      name: customerMessages.details.financialSummary,
    });
    expect(summary).toHaveTextContent('USD 25.00');
    expect(summary).toHaveTextContent('USD 75.00');
  });

  it('resets loaded history to the newest page after recording a payment', async () => {
    const user = userEvent.setup();
    const scenario = servePaymentHistoryResetScenario();

    renderCustomerRoutes([`/customers/${scenario.customerId}`]);

    const payments = await screen.findByRole('region', { name: customerMessages.details.paymentHistory.title });
    expect(
      await within(payments).findByText(scenario.initialPaymentDescription),
    ).toBeInTheDocument();
    await user.click(within(payments).getByRole('button', { name: 'Load 10 older payments' }));
    expect(await within(payments).findByText(scenario.olderPaymentDescription)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: paymentMessages.drawer.title }));
    const drawer = await screen.findByRole('dialog', {
      name: paymentMessages.drawer.title,
    });
    await user.type(within(drawer).getByLabelText(paymentMessages.drawer.amountLabel), '25');
    await user.click(within(drawer).getByRole('button', { name: paymentMessages.drawer.submit }));

    expect(await within(payments).findByText(scenario.newPaymentDescription)).toBeInTheDocument();
    expect(within(payments).queryByText(scenario.olderPaymentDescription)).not.toBeInTheDocument();
    expect(scenario.requestedCursors).toEqual([null, 'cursor-after-initial', null]);
  });

  it('records an installment payment against the selected schedule row', async () => {
    const user = userEvent.setup();
    const debt = createInstallmentDebtFixture(baseCustomer.id, {
      version: 4,
      scheduleItems: [
        {
          id: 'schedule_first',
          position: 1,
          amount: '60.00',
          dueDate: '2026-11-30',
          timing: 'upcoming',
        },
        {
          id: 'schedule_second',
          position: 2,
          amount: '40.00',
          dueDate: '2026-12-30',
          timing: 'upcoming',
        },
      ],
    });
    const paymentScenario = servePaymentScenario({ initialDebt: debt });

    renderCustomerRoutes([`/customers/${baseCustomer.id}`]);

    const debtCard = await findDebtCard(debt.description);
    await user.click(
      within(debtCard).getByRole('button', { name: debtMessages.card.viewInstallments }),
    );
    const schedule = screen.getByRole('region', {
      name: installmentScheduleLabel(debt.description),
    });
    const rows = within(schedule)
      .getAllByRole('row')
      .filter((row) => row.querySelector('[role="cell"]'));

    await user.click(within(rows[1]!).getByRole('button', { name: paymentMessages.drawer.title }));

    const drawer = await screen.findByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(drawer).getByText(installmentLabel(2))).toBeInTheDocument();
    await user.type(within(drawer).getByLabelText(paymentMessages.drawer.amountLabel), '10');
    await user.click(within(drawer).getByRole('button', { name: paymentMessages.drawer.submit }));

    await waitFor(() =>
      expect(paymentScenario.recordedRequest).toEqual(
        expect.objectContaining({
          targetScheduleItemId: 'schedule_second',
        }),
      ),
    );
  });

  it('returns focus to a payment action that becomes unavailable after full payment', async () => {
    const user = userEvent.setup();
    const initialDebt = createDebtFixture(baseCustomer.id, {
      totalAmount: '10.00',
      scheduleItems: [
        {
          id: 'schedule_full_payment',
          position: 1,
          amount: '10.00',
          dueDate: '2026-11-30',
          timing: 'upcoming',
        },
      ],
    });
    const paidDebt = createDebtFixture(baseCustomer.id, {
      ...initialDebt,
      paidAmount: '10.00',
      remainingAmount: '0.00',
      paymentState: 'paid',
      paymentCount: 1,
      version: 2,
      scheduleItems: [
        {
          ...initialDebt.scheduleItems[0],
          paidAmount: '10.00',
          remainingAmount: '0.00',
          paymentState: 'paid',
          paymentCount: 1,
        },
      ],
    });
    const paymentScenario = servePaymentScenario({
      initialDebt,
      updatedDebt: paidDebt,
    });

    renderCustomerRoutes([`/customers/${baseCustomer.id}`]);

    const debtCard = await findDebtCard(initialDebt.description);
    const paymentAction = within(debtCard).getByRole('button', {
      name: /Record payment/,
    });
    await user.click(paymentAction);

    const drawer = await screen.findByRole('dialog', { name: paymentMessages.drawer.title });
    expect(within(drawer).getByText(paymentMessages.drawer.onePaymentTarget)).toBeInTheDocument();
    const paymentAmount = within(drawer).getByLabelText(paymentMessages.drawer.amountLabel);
    expect(paymentAmount).toHaveFocus();
    await user.type(paymentAmount, '10');
    await user.click(within(drawer).getByRole('button', { name: paymentMessages.drawer.submit }));

    await waitFor(() =>
      expect(paymentScenario.recordedRequest).toEqual(
        expect.objectContaining({
          targetScheduleItemId: 'schedule_full_payment',
        }),
      ),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: paymentMessages.drawer.title }),
      ).not.toBeInTheDocument(),
    );
    expect(paymentAction).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: customerMessages.actions.addDebt })).toHaveFocus();

    expect(
      screen.queryByRole('dialog', { name: paymentMessages.drawer.title }),
    ).not.toBeInTheDocument();
  });
});

async function findDebtCard(description: string): Promise<HTMLElement> {
  await screen.findByRole('heading', { name: description });
  const debtCard = screen.getByRole('heading', { name: description }).closest('article');

  if (!debtCard) {
    throw new Error('Expected the debt heading to belong to a debt card.');
  }

  return debtCard;
}

function servePaymentScenario({
  initialCustomer = baseCustomer,
  initialDebt,
  updatedCustomer = initialCustomer,
  updatedDebt = initialDebt,
}: {
  initialCustomer?: CustomerDetailsResponse;
  initialDebt: DebtResponse;
  updatedCustomer?: CustomerDetailsResponse;
  updatedDebt?: DebtResponse;
}) {
  let recordedRequest: RecordPaymentRequest | undefined;

  server.use(
    http.get(`${getBackendUrl()}/customers/:customerId`, () =>
      HttpResponse.json(recordedRequest ? updatedCustomer : initialCustomer),
    ),
    http.get(`${getBackendUrl()}/customers/:customerId/debts`, () =>
      HttpResponse.json({
        ...emptyDebtList,
        items: [recordedRequest ? updatedDebt : initialDebt],
        totalItems: 1,
        totalPages: 1,
      }),
    ),
    http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () => {
      const scheduleItem = initialDebt.scheduleItems[0];

      if (!scheduleItem || scheduleItem.paymentState === 'paid') {
        throw new Error('Expected the payment scenario debt to have an eligible schedule item.');
      }

      const target = createPaymentTargetFixture({
        scheduleItemId: scheduleItem.id,
        debtId: initialDebt.id,
        debtDescription: initialDebt.description,
        debtVersion: initialDebt.version,
        currency: initialDebt.currency,
        plan:
          initialDebt.paymentPlanType === 'installment'
            ? { type: 'installment', position: scheduleItem.position }
            : { type: 'onePayment' },
        amount: scheduleItem.amount,
        availableToPayAmount: scheduleItem.remainingAmount,
        dueDate: scheduleItem.dueDate,
        timing: scheduleItem.timing,
        paymentState: scheduleItem.paymentState,
      });

      return HttpResponse.json({
        items: [target],
        page: 1,
        pageSize: 10,
        totalItems: 1,
        totalPages: 1,
      });
    }),
    http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
      recordedRequest = (await request.json()) as RecordPaymentRequest;
      return HttpResponse.json(createPaymentResponse(recordedRequest), {
        status: 201,
      });
    }),
  );

  return {
    get recordedRequest() {
      return recordedRequest;
    },
  };
}

function servePaymentHistoryResetScenario() {
  const customer = {
    ...baseCustomer,
    financialSummary: [
      {
        currency: 'USD' as const,
        totalDebtAmount: '100.00',
        totalPaidAmount: '0.00',
        remainingAmount: '100.00',
      },
    ],
  };
  const target = createPaymentTargetFixture({ availableToPayAmount: '100.00' });
  const initialPayment = createHistoryItem({
    debtDescription: 'Initial newest payment',
    id: 'initial_history_payment',
  });
  const olderPayment = createHistoryItem({
    debtDescription: 'Previously loaded older payment',
    id: 'older_history_payment',
  });
  const newPayment = createHistoryItem({
    debtDescription: 'Newly recorded payment',
    id: 'new_history_payment',
  });
  const requestedCursors: Array<string | null> = [];
  let recordedRequest: RecordPaymentRequest | undefined;

  server.use(
    http.get(`${getBackendUrl()}/customers/:customerId`, () => HttpResponse.json(customer)),
    http.get(`${getBackendUrl()}/customers/:customerId/payment-targets`, () =>
      HttpResponse.json({
        items: [target],
        page: 1,
        pageSize: 10,
        totalItems: 1,
        totalPages: 1,
      }),
    ),
    http.get(`${getBackendUrl()}/customers/:customerId/payments`, ({ request }) => {
      const cursor = new URL(request.url).searchParams.get('cursor');
      requestedCursors.push(cursor);

      if (recordedRequest) {
        return HttpResponse.json({
          items: [newPayment],
          pageSize: 10,
          totalItems: 3,
          nextCursor: null,
        } satisfies PaymentHistoryListResponse);
      }

      return HttpResponse.json(
        cursor
          ? ({
              items: [olderPayment],
              pageSize: 10,
              totalItems: 2,
              nextCursor: null,
            } satisfies PaymentHistoryListResponse)
          : ({
              items: [initialPayment],
              pageSize: 10,
              totalItems: 2,
              nextCursor: 'cursor-after-initial',
            } satisfies PaymentHistoryListResponse),
      );
    }),
    http.post(`${getBackendUrl()}/customers/:customerId/payments`, async ({ request }) => {
      recordedRequest = (await request.json()) as RecordPaymentRequest;
      return HttpResponse.json(createPaymentResponse(recordedRequest), { status: 201 });
    }),
  );

  return {
    customerId: customer.id,
    initialPaymentDescription: initialPayment.debtDescription,
    newPaymentDescription: newPayment.debtDescription,
    olderPaymentDescription: olderPayment.debtDescription,
    requestedCursors,
  };
}

function createPaymentResponse(request: RecordPaymentRequest): RecordPaymentResponse {
  return {
    payment: {
      id: 'payment_123',
      scheduleItemId: request.targetScheduleItemId,
      amount: request.amount,
      paymentDate: request.paymentDate,
      note: request.note,
      idempotencyKey: request.idempotencyKey,
      createdAt: '2026-10-23T10:00:00.000Z',
      updatedAt: '2026-10-23T10:00:00.000Z',
    },
  };
}

function createHistoryItem(
  overrides: Pick<PaymentHistoryItem, 'debtDescription' | 'id'>,
): PaymentHistoryItem {
  return {
    id: overrides.id,
    scheduleItemId: 'history_schedule',
    debtId: 'history_debt',
    debtDescription: overrides.debtDescription,
    debtVersion: 1,
    amount: '25.00',
    maximumReplacementAmount: '100.00',
    deletionPreview: { remainingAmount: '100.00', targetPaymentState: 'unpaid' },
    currency: 'USD',
    paymentDate: '2026-10-20',
    note: null,
    plan: { type: 'onePayment' },
  };
}
