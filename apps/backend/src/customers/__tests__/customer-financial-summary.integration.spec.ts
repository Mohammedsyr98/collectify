import {
  createCustomerResponseSchema,
  customerDetailsResponseSchema,
  customerListResponseSchema,
  customerPortfolioSummaryResponseSchema,
} from '@collectify/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  createIntegrationDatabase,
  startIntegrationBackend,
} from '../../test-support/integration-test-support';
import { createOwnerAuthClient } from '../../test-support/owner-auth-client';
import {
  createCustomerTestHelpers,
  type CustomerTestContext,
} from './customer-integration-test-support';

describe('customer financial summaries', () => {
  let context: CustomerTestContext | undefined;
  let backend: CustomerTestContext['backend'] | undefined;

  const { signUpOwner, createCustomer, insertCustomer } = createCustomerTestHelpers(
    () => context!,
  );

  beforeAll(async () => {
    const database = createIntegrationDatabase();
    backend = await startIntegrationBackend();
    context = {
      database,
      backend,
      ownerAuth: createOwnerAuthClient(backend.baseUrl),
    };
  });

  beforeEach(async () => {
    await context!.database.reset();
  });

  afterAll(async () => {
    await backend?.app.close();
  });

  it('projects an unpaid debt into the customer details financial summary', async () => {
    const owner = await signUpOwner('customer-financials-owner@example.com');
    const createResponse = await createCustomer(owner.cookieHeader, {
      name: 'Acme Market',
      code: 'ACME-001',
      phoneNumber: '+90 555 123 45 67',
    });
    const created = createCustomerResponseSchema.parse(
      await createResponse.json(),
    );

    const debtResponse = await fetch(
      `${backend!.baseUrl}/customers/${created.id}/debts`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: owner.cookieHeader,
        },
        body: JSON.stringify({
          description: 'Website redesign',
          totalAmount: '125.50',
          currency: 'USD',
          scheduleItems: [
            {
              amount: '125.50',
              dueDate: '2999-01-01',
            },
          ],
        }),
      },
    );

    expect(debtResponse.status).toBe(201);

    const detailsResponse = await fetch(
      `${backend!.baseUrl}/customers/${created.id}`,
      {
        headers: {
          cookie: owner.cookieHeader,
        },
      },
    );

    expect(detailsResponse.status).toBe(200);
    const details = customerDetailsResponseSchema.parse(
      await detailsResponse.json(),
    );

    expect(details.financialSummary).toEqual([
      {
        currency: 'USD',
        totalDebtAmount: '125.50',
        totalPaidAmount: '0.00',
        remainingAmount: '125.50',
      },
    ]);
  });

  it('exposes receivable balances in customer directory items', async () => {
    const owner = await signUpOwner('customer-directory-financials-owner@example.com');
    const createResponse = await createCustomer(owner.cookieHeader, {
      name: 'Acme Market',
      code: 'ACME-001',
      phoneNumber: '+90 555 123 45 67',
    });
    const created = createCustomerResponseSchema.parse(
      await createResponse.json(),
    );

    const debtResponse = await fetch(
      `${backend!.baseUrl}/customers/${created.id}/debts`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: owner.cookieHeader,
        },
        body: JSON.stringify({
          description: 'Upcoming USD debt',
          totalAmount: '25.50',
          currency: 'USD',
          scheduleItems: [
            {
              amount: '25.50',
              dueDate: '2999-01-01',
            },
          ],
        }),
      },
    );

    expect(debtResponse.status).toBe(201);

    const response = await fetch(`${backend!.baseUrl}/customers`, {
      headers: {
        cookie: owner.cookieHeader,
      },
    });

    expect(response.status).toBe(200);
    const list = customerListResponseSchema.parse(await response.json());

    expect(list.items[0]?.financialSummary).toEqual({
      balancesByCurrency: [
        {
          currency: 'USD',
          remainingAmount: '25.50',
          overdueAmount: '0.00',
        },
      ],
    });
  });

  it('summarizes every owner customer by currency using remaining and overdue receivables', async () => {
    const owner = await signUpOwner('customer-portfolio-owner@example.com');
    const firstResponse = await createCustomer(owner.cookieHeader, {
      name: 'Portfolio USD',
      code: 'PORTFOLIO-USD',
      phoneNumber: '+90 555 123 45 68',
    });
    const firstCustomer = createCustomerResponseSchema.parse(await firstResponse.json());
    const secondResponse = await createCustomer(owner.cookieHeader, {
      name: 'Portfolio EUR',
      code: 'PORTFOLIO-EUR',
      phoneNumber: '+90 555 123 45 69',
    });
    const secondCustomer = createCustomerResponseSchema.parse(await secondResponse.json());
    const otherOwner = await signUpOwner('customer-portfolio-other-owner@example.com');
    const otherOwnerCustomerResponse = await createCustomer(otherOwner.cookieHeader, {
      name: 'Other Owner Customer',
      code: 'OTHER-OWNER',
      phoneNumber: '+90 555 123 45 70',
    });
    const otherOwnerCustomer = createCustomerResponseSchema.parse(await otherOwnerCustomerResponse.json());

    for (let index = 1; index <= 26; index += 1) {
      const suffix = index.toString().padStart(2, '0');
      await insertCustomer({
        ownerProfileId: owner.ownerProfileId,
        id: `portfolio_page_${suffix}`,
        name: `Unsearched Customer ${suffix}`,
        code: `UNSEARCHED-${suffix}`,
        phoneNumber: `+90 555 123 ${suffix} 00`,
        createdAt: '2026-08-29 12:00:00',
      });
    }

    const createDebt = async (
      customerId: string,
      description: string,
      amount: string,
      currency: 'USD' | 'EUR',
      dueDate: string,
    ) => {
      const response = await fetch(`${backend!.baseUrl}/customers/${customerId}/debts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: owner.cookieHeader },
        body: JSON.stringify({
          description,
          totalAmount: amount,
          currency,
          scheduleItems: [{ amount, dueDate }],
        }),
      });
      expect(response.status).toBe(201);
    };

    await createDebt(firstCustomer.id, 'Old USD receivable', '100.00', 'USD', '2000-01-01');
    await createDebt(secondCustomer.id, 'Old EUR receivable', '30.00', 'EUR', '2000-01-01');
    const otherOwnerDebtResponse = await fetch(`${backend!.baseUrl}/customers/${otherOwnerCustomer.id}/debts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: otherOwner.cookieHeader },
      body: JSON.stringify({
        description: 'Other owner receivable',
        totalAmount: '900.00',
        currency: 'USD',
        scheduleItems: [{ amount: '900.00', dueDate: '2000-01-01' }],
      }),
    });
    expect(otherOwnerDebtResponse.status).toBe(201);

    const [{ id: scheduleItemId } = {}] = await context!.database.query<{ id: string }>(
      `
        SELECT "debt_schedule_items"."id"
        FROM "debt_schedule_items"
        JOIN "debts" ON "debts"."id" = "debt_schedule_items"."debt_id"
        WHERE "debts"."customer_id" = $1 AND "debts"."description" = $2
      `,
      [firstCustomer.id, 'Old USD receivable'],
    );
    expect(scheduleItemId).toBeTruthy();
    const { insertPayment } = createCustomerTestHelpers(() => context!);
    await insertPayment({
      id: 'portfolio-payment',
      scheduleItemId: scheduleItemId!,
      amount: '15.25',
      idempotencyKey: '64a5c919-1cd4-4c8f-9e8d-116dc2e79b47',
    });

    const response = await fetch(`${backend!.baseUrl}/customers/summary?search=Portfolio&page=2`, {
      headers: { cookie: owner.cookieHeader },
    });
    expect(response.status).toBe(200);
    const summary = customerPortfolioSummaryResponseSchema.parse(await response.json());

    expect(summary).toEqual({
      totalCustomerCount: 28,
      balancesByCurrency: [
        { currency: 'USD', remainingAmount: '84.75', overdueAmount: '84.75' },
        { currency: 'EUR', remainingAmount: '30.00', overdueAmount: '30.00' },
      ],
    });
  });
});
