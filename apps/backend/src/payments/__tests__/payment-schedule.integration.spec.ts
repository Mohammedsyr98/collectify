import {
  paymentScheduleListResponseSchema,
  paymentSchedulePageSize,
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

describe('payment schedule routes', () => {
  let database: IntegrationDatabase | undefined;
  let backend: IntegrationBackend | undefined;
  let ownerAuth: ReturnType<typeof createOwnerAuthClient> | undefined;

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

  it('returns the selected period, both counts, and only remaining schedule items in order', async () => {
    const owner = await signUpOwner('payment-schedule-owner@example.com');
    const businessDate = getIstanbulBusinessDate(new Date());
    await insertCustomer(owner.ownerProfileId, 'schedule_customer');
    await insertDebt({
      id: 'schedule_debt',
      customerId: 'schedule_customer',
      description: 'Office equipment',
      scheduleItems: [
        { id: 'schedule_overdue', position: 1, amount: '100.00', dueDate: shiftIsoDate(businessDate, -1) },
        { id: 'schedule_today', position: 2, amount: '100.00', dueDate: businessDate },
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

  function insertCustomer(ownerProfileId: string, id: string): Promise<unknown[]> {
    return database!.query(
      `INSERT INTO "customers" ("id", "owner_profile_id", "name", "code", "phone_number", "created_at", "updated_at") VALUES ($1, $2, $3, $4, $5, now(), now())`,
      [id, ownerProfileId, `Customer ${id}`, id.toUpperCase(), '+90 555 123 45 67'],
    );
  }

  async function insertDebt(input: {
    id: string;
    customerId: string;
    description: string;
    scheduleItems: Array<{ id: string; position: number; amount: string; dueDate: string }>;
  }): Promise<void> {
    await database!.query(
      `INSERT INTO "debts" ("id", "customer_id", "description", "total_amount", "currency", "created_at", "updated_at", "version") VALUES ($1, $2, $3, '400.00', 'USD', now(), now(), 1)`,
      [input.id, input.customerId, input.description],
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
