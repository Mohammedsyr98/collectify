import {
  paymentScheduleListResponseSchema,
  paymentSchedulePageSize,
  recordPaymentResponseSchema,
} from '@collectify/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getSetCookie, toCookieHeader } from '../../test-support/http-cookies';
import {
  createIntegrationDatabase,
  startIntegrationBackend,
  type IntegrationBackend,
  type IntegrationDatabase,
} from '../../test-support/integration-test-support';
import { createOwnerAuthClient } from '../../test-support/owner-auth-client';
import { getIstanbulBusinessDate } from '../../shared/istanbul-business-date';
import {
  createPaymentTestHelpers,
  makePaymentRequest,
  type PaymentTestContext,
} from './payment-integration-test-support';

describe('payment schedule routes', () => {
  let database: IntegrationDatabase | undefined;
  let backend: IntegrationBackend | undefined;
  let ownerAuth: ReturnType<typeof createOwnerAuthClient> | undefined;
  const paymentHelpers = createPaymentTestHelpers((): PaymentTestContext => ({
    database: database!,
    backend: backend!,
    ownerAuth: ownerAuth!,
  }));

  beforeAll(async () => {
    database = createIntegrationDatabase();
    backend = await startIntegrationBackend();
    ownerAuth = createOwnerAuthClient(backend.baseUrl);
  });

  beforeEach(async () => {
    await database!.reset();
  });

  afterAll(async () => {
    await backend?.app.close();
  });

  it('lists remaining due-now and upcoming items, reports counts, and orders by due date', async () => {
    const owner = await signUpOwner('payment-schedule-owner@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_customer');
    await insertDebt({
      id: 'schedule_debt',
      customerId: 'schedule_customer',
      description: 'Office equipment',
      scheduleItems: [
        { id: 'schedule_overdue', position: 2, amount: '100.00', dueDate: shiftIsoDate(businessDate, -1) },
        { id: 'schedule_today', position: 1, amount: '100.00', dueDate: businessDate },
        { id: 'schedule_upcoming', position: 3, amount: '100.00', dueDate: shiftIsoDate(businessDate, 1) },
        { id: 'schedule_paid', position: 4, amount: '100.00', dueDate: shiftIsoDate(businessDate, 2) },
      ],
    });
    await insertPayment({
      id: 'schedule_partial_payment',
      scheduleItemId: 'schedule_today',
      amount: '25.00',
      idempotencyKey: '10000000-0000-4000-8000-000000000201',
    });
    await insertPayment({
      id: 'schedule_full_payment',
      scheduleItemId: 'schedule_paid',
      amount: '100.00',
      idempotencyKey: '10000000-0000-4000-8000-000000000202',
    });

    const dueNowResponse = await fetch(`${backend!.baseUrl}/payment-schedule?page=1`, {
      headers: { cookie: owner.cookieHeader },
    });
    expect(dueNowResponse.status).toBe(200);
    const dueNow = paymentScheduleListResponseSchema.parse(await dueNowResponse.json());

    expect(dueNow.period).toBe('dueNow');
    expect(dueNow.pageSize).toBe(paymentSchedulePageSize);
    expect(dueNow.counts).toEqual({ dueNow: 2, upcoming: 1 });
    expect(dueNow.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_overdue',
      'schedule_today',
    ]);
    expect(dueNow.items[1]).toMatchObject({
      customerId: 'schedule_customer',
      customerName: 'Customer schedule_customer',
      customerCode: 'SCHEDULE_CUSTOMER',
      customerPhoneNumber: expect.any(String),
      debtDescription: 'Office equipment',
      paidAmount: '25.00',
      remainingAmount: '75.00',
      paymentState: 'partiallyPaid',
    });

    const upcomingResponse = await fetch(
      `${backend!.baseUrl}/payment-schedule?period=upcoming`,
      { headers: { cookie: owner.cookieHeader } },
    );
    const upcoming = paymentScheduleListResponseSchema.parse(await upcomingResponse.json());
    expect(upcoming.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_upcoming',
    ]);
  });

  it('does not expose another owner\'s schedule items', async () => {
    const owner = await signUpOwner('payment-schedule-scope-owner@example.com');
    const otherOwner = await signUpOwner('payment-schedule-other-owner@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_scope_customer');
    await insertCustomer(otherOwner.ownerProfileId, 'schedule_other_customer');
    await insertDebt({
      id: 'schedule_scope_debt',
      customerId: 'schedule_scope_customer',
      description: 'Owner debt',
      scheduleItems: [
        { id: 'schedule_scope_item', position: 1, amount: '100.00', dueDate: businessDate },
      ],
    });
    await insertDebt({
      id: 'schedule_other_debt',
      customerId: 'schedule_other_customer',
      description: 'Other owner debt',
      scheduleItems: [
        { id: 'schedule_other_item', position: 1, amount: '100.00', dueDate: businessDate },
      ],
    });

    const response = await fetch(`${backend!.baseUrl}/payment-schedule`, {
      headers: { cookie: owner.cookieHeader },
    });
    const body = paymentScheduleListResponseSchema.parse(await response.json());

    expect(body.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_scope_item',
    ]);
    expect(body.counts).toEqual({ dueNow: 1, upcoming: 0 });
  });

  it('searches by customer name, code, phone, and debt description', async () => {
    const owner = await signUpOwner('payment-schedule-search-owner@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    const searchCases = [
      {
        customerId: 'schedule_search_name',
        debtId: 'schedule_search_name_debt',
        scheduleItemId: 'schedule_search_name_item',
        searchField: 'customer name',
        name: 'Mina Atelier',
        code: 'ATELIER-01',
        phoneNumber: '+90 555 000 0001',
        description: 'Workshop supplies',
        search: 'mina',
      },
      {
        customerId: 'schedule_search_code',
        debtId: 'schedule_search_code_debt',
        scheduleItemId: 'schedule_search_code_item',
        searchField: 'customer code',
        name: 'Code Customer',
        code: 'CARBON-42',
        phoneNumber: '+90 555 000 0002',
        description: 'Workshop supplies',
        search: 'carbon-42',
      },
      {
        customerId: 'schedule_search_phone',
        debtId: 'schedule_search_phone_debt',
        scheduleItemId: 'schedule_search_phone_item',
        searchField: 'phone number',
        name: 'Phone Customer',
        code: 'PHONE-03',
        phoneNumber: '+90 532 444 0088',
        description: 'Workshop supplies',
        search: '444 0088',
      },
      {
        customerId: 'schedule_search_description',
        debtId: 'schedule_search_description_debt',
        scheduleItemId: 'schedule_search_description_item',
        searchField: 'debt description',
        name: 'Description Customer',
        code: 'DESC-04',
        phoneNumber: '+90 555 000 0004',
        description: 'Boiler service',
        search: 'boiler',
      },
    ];

    for (const searchCase of searchCases) {
      await insertCustomer(owner.ownerProfileId, searchCase.customerId, searchCase);
      await insertDebt({
        id: searchCase.debtId,
        customerId: searchCase.customerId,
        description: searchCase.description,
        scheduleItems: [
          {
            id: searchCase.scheduleItemId,
            position: 1,
            amount: '100.00',
            dueDate: businessDate,
          },
        ],
      });
    }

    for (const searchCase of searchCases) {
      const url = new URL(`${backend!.baseUrl}/payment-schedule`);
      url.searchParams.set('search', searchCase.search);
      const response = await fetch(url, { headers: { cookie: owner.cookieHeader } });
      expect(response.status).toBe(200);
      const body = paymentScheduleListResponseSchema.parse(await response.json());

      expect(
        body.items.map(({ scheduleItemId }) => scheduleItemId),
        `Search by ${searchCase.searchField} ("${searchCase.search}")`,
      ).toEqual([searchCase.scheduleItemId]);
    }
  });

  it('filters period rows by search and currency while keeping matching period counts', async () => {
    const owner = await signUpOwner('payment-schedule-filter-counts@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_filter_silver', {
      name: 'Silver Studio',
    });
    await insertCustomer(owner.ownerProfileId, 'schedule_filter_gold', {
      name: 'Gold Studio',
    });
    await insertDebt({
      id: 'schedule_filter_usd_debt',
      customerId: 'schedule_filter_silver',
      description: 'USD items',
      currency: 'USD',
      scheduleItems: [
        { id: 'schedule_filter_usd_due', position: 1, amount: '100.00', dueDate: businessDate },
        {
          id: 'schedule_filter_usd_upcoming',
          position: 2,
          amount: '100.00',
          dueDate: shiftIsoDate(businessDate, 1),
        },
      ],
    });
    await insertDebt({
      id: 'schedule_filter_eur_debt',
      customerId: 'schedule_filter_silver',
      description: 'EUR item',
      currency: 'EUR',
      scheduleItems: [
        { id: 'schedule_filter_eur_due', position: 1, amount: '100.00', dueDate: businessDate },
        {
          id: 'schedule_filter_eur_upcoming',
          position: 2,
          amount: '100.00',
          dueDate: shiftIsoDate(businessDate, 1),
        },
      ],
    });
    await insertDebt({
      id: 'schedule_filter_other_debt',
      customerId: 'schedule_filter_gold',
      description: 'Other customer item',
      currency: 'USD',
      scheduleItems: [
        { id: 'schedule_filter_other_due', position: 1, amount: '100.00', dueDate: businessDate },
        {
          id: 'schedule_filter_other_upcoming',
          position: 2,
          amount: '100.00',
          dueDate: shiftIsoDate(businessDate, 1),
        },
      ],
    });

    const filteredDueNow = await getPaymentSchedule(owner.cookieHeader, {
      search: 'silver',
      currency: 'USD',
    });
    expect(filteredDueNow.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_filter_usd_due',
    ]);
    expect(filteredDueNow.totalItems).toBe(1);
    expect(filteredDueNow.counts).toEqual({ dueNow: 1, upcoming: 1 });

    const filteredUpcoming = await getPaymentSchedule(owner.cookieHeader, {
      period: 'upcoming',
      search: 'silver',
      currency: 'USD',
    });
    expect(filteredUpcoming.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_filter_usd_upcoming',
    ]);
    expect(filteredUpcoming.counts).toEqual({ dueNow: 1, upcoming: 1 });

    const allCurrencies = await getPaymentSchedule(owner.cookieHeader, {
      search: 'silver',
    });
    expect(allCurrencies.counts).toEqual({ dueNow: 2, upcoming: 2 });

    const allCustomersUsd = await getPaymentSchedule(owner.cookieHeader, {
      currency: 'USD',
    });
    expect(allCustomersUsd.counts).toEqual({ dueNow: 2, upcoming: 2 });
  });

  it('returns the globally ordered schedule in pages of 25 rows', async () => {
    const owner = await signUpOwner('payment-schedule-bounded-page@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_bounded_customer');

    for (const debtNumber of [1, 2]) {
      const firstItemNumber = (debtNumber - 1) * 13;
      const scheduleItems = Array.from({ length: 13 }, (_, index) => {
        const itemNumber = firstItemNumber + index;
        return {
          id: `schedule_bounded_item_${String(itemNumber).padStart(2, '0')}`,
          position: index + 1,
          amount: '100.00',
          dueDate: shiftIsoDate(businessDate, itemNumber - 25),
        };
      });
      await insertDebt({
        id: `schedule_bounded_debt_${debtNumber}`,
        customerId: 'schedule_bounded_customer',
        description: `Debt ${debtNumber}`,
        totalAmount: '1300.00',
        scheduleItems,
      });
    }

    const firstPage = await getPaymentSchedule(owner.cookieHeader, { page: '1' });
    expect(firstPage.items).toHaveLength(paymentSchedulePageSize);
    expect(firstPage.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual(
      Array.from({ length: 25 }, (_, index) =>
        `schedule_bounded_item_${String(index).padStart(2, '0')}`,
      ),
    );
    expect(firstPage.items.map(({ dueDate }) => dueDate)).toEqual(
      [...firstPage.items.map(({ dueDate }) => dueDate)].sort(),
    );
    expect(firstPage.totalItems).toBe(26);
    expect(firstPage.totalPages).toBe(2);

    const secondPage = await getPaymentSchedule(owner.cookieHeader, { page: '2' });
    expect(secondPage.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual([
      'schedule_bounded_item_25',
    ]);
    expect(secondPage.page).toBe(2);
  });

  it('fills the due-now page after a full payment and returns refreshed period counts', async () => {
    const owner = await signUpOwner('payment-schedule-payment-refill@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_refill_customer');
    // One extra item proves the page is filled after paying the first row.
    const dueNowItems = Array.from({ length: paymentSchedulePageSize + 1 }, (_, index) => ({
      id: `schedule_refill_due_${index + 1}`,
      position: index + 1,
      amount: '100.00',
      dueDate: businessDate,
    }));
    const upcomingItem = {
      id: 'schedule_refill_upcoming',
      position: dueNowItems.length + 1,
      amount: '100.00',
      dueDate: shiftIsoDate(businessDate, 1),
    };
    await insertDebt({
      id: 'schedule_refill_debt',
      customerId: 'schedule_refill_customer',
      description: 'Schedule refill debt',
      totalAmount: '2700.00',
      scheduleItems: [...dueNowItems, upcomingItem],
    });

    const paymentResponse = await paymentHelpers.recordPayment(
      owner.cookieHeader,
      'schedule_refill_customer',
      makePaymentRequest(dueNowItems[0]!.id, 219, {
        amount: '100.00',
        paymentDate: businessDate,
      }),
    );
    expect(paymentResponse.status).toBe(201);
    expect(recordPaymentResponseSchema.parse(await paymentResponse.json()).payment).toMatchObject({
      scheduleItemId: dueNowItems[0]!.id,
      amount: '100.00',
    });

    const refreshed = await getPaymentSchedule(owner.cookieHeader, { page: '1' });

    expect(refreshed.counts).toEqual({ dueNow: paymentSchedulePageSize, upcoming: 1 });
    expect(refreshed.totalItems).toBe(paymentSchedulePageSize);
    expect(refreshed.totalPages).toBe(1);
    expect(refreshed.items).toHaveLength(paymentSchedulePageSize);
    expect(refreshed.items.map(({ scheduleItemId }) => scheduleItemId)).toEqual(
      dueNowItems.slice(1).map(({ id }) => id),
    );
  });

  async function getPaymentSchedule(
    cookieHeader: string,
    query: {
      period?: 'dueNow' | 'upcoming';
      page?: string;
      search?: string;
      currency?: 'TRY' | 'USD' | 'EUR';
    },
  ) {
    const url = new URL(`${backend!.baseUrl}/payment-schedule`);
    for (const [key, value] of Object.entries(query)) {
      if (value) {
        url.searchParams.set(key, value);
      }
    }
    const response = await fetch(url, { headers: { cookie: cookieHeader } });
    expect(response.status).toBe(200);
    return paymentScheduleListResponseSchema.parse(await response.json());
  }

  async function signUpOwner(email: string): Promise<{ cookieHeader: string; ownerProfileId: string }> {
    const response = await ownerAuth!.signUpOwner({
      name: 'Owner',
      email,
      password: 'password123',
      preferredLanguage: 'en',
      defaultCurrency: 'USD',
    });
    expect(response.status).toBe(200);
    const [profile] = await database!.query<{ id: string }>(
      `SELECT "owner_profiles"."id" FROM "owner_profiles" JOIN "user" ON "user"."id" = "owner_profiles"."user_id" WHERE "user"."email" = $1`,
      [email],
    );
    expect(profile).toBeDefined();
    return {
      ownerProfileId: profile!.id,
      cookieHeader: toCookieHeader(getSetCookie(response.headers)),
    };
  }

  function insertCustomer(
    ownerProfileId: string,
    id: string,
    values?: { name?: string; code?: string; phoneNumber?: string },
  ): Promise<unknown[]> {
    return database!.query(
      `INSERT INTO "customers" ("id", "owner_profile_id", "name", "code", "phone_number", "created_at", "updated_at") VALUES ($1, $2, $3, $4, $5, now(), now())`,
      [
        id,
        ownerProfileId,
        values?.name ?? `Customer ${id}`,
        values?.code ?? id.toUpperCase(),
        values?.phoneNumber ?? '+90 555 123 45 67',
      ],
    );
  }

  async function insertDebt(input: {
    id: string;
    customerId: string;
    description: string;
    totalAmount?: string;
    currency?: 'TRY' | 'USD' | 'EUR';
    scheduleItems: Array<{ id: string; position: number; amount: string; dueDate: string }>;
  }): Promise<void> {
    await database!.query(
      `INSERT INTO "debts" ("id", "customer_id", "description", "total_amount", "currency", "created_at", "updated_at", "version") VALUES ($1, $2, $3, $4, $5, now(), now(), 1)`,
      [
        input.id,
        input.customerId,
        input.description,
        input.totalAmount ?? '400.00',
        input.currency ?? 'USD',
      ],
    );
    for (const item of input.scheduleItems) {
      await database!.query(
        `INSERT INTO "debt_schedule_items" ("id", "debt_id", "position", "amount", "due_date", "created_at", "updated_at") VALUES ($1, $2, $3, $4, $5::date, now(), now())`,
        [item.id, input.id, item.position, item.amount, item.dueDate],
      );
    }
  }

  function insertPayment(input: {
    id: string;
    scheduleItemId: string;
    amount: string;
    idempotencyKey: string;
  }): Promise<unknown[]> {
    return database!.query(
      `INSERT INTO "payments" ("id", "schedule_item_id", "amount", "payment_date", "idempotency_key", "request_fingerprint", "created_at", "updated_at") VALUES ($1, $2, $3, '2026-11-20'::date, $4::uuid, $1, now(), now())`,
      [input.id, input.scheduleItemId, input.amount, input.idempotencyKey],
    );
  }
});

function shiftIsoDate(date: string, days: number): string {
  const shifted = new Date(`${date}T12:00:00.000Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}
