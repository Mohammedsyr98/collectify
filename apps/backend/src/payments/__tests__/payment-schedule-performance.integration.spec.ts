import { sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { DatabaseService } from '../../database/database.service';
import { createScheduleItemPaymentSummary } from '../../receivables';
import {
  createIntegrationDatabase,
  type IntegrationDatabase,
} from '../../test-support/integration-test-support';
import {
  buildMatchingScheduleItemFilter,
  buildPaymentScheduleRowsQuery,
} from '../payment-schedule.service';

type ExplainNode = {
  'Actual Rows'?: number;
  'Node Type': string;
  Plans?: ExplainNode[];
  'Sort Method'?: string;
};

describe('payment schedule query plan', () => {
  let database: IntegrationDatabase | undefined;
  let databaseService: DatabaseService | undefined;

  beforeAll(() => {
    database = createIntegrationDatabase();
    databaseService = new DatabaseService();
  });

  beforeEach(async () => {
    await database!.reset();
  });

  afterAll(async () => {
    await databaseService?.onModuleDestroy();
  });

  it('uses a top-N sort when ordering one page from 10,000 matching schedule rows', async () => {
    await insertPaymentSchedulePlanFixture(database!);
    await database!.query('ANALYZE "customers"');
    await database!.query('ANALYZE "debts"');
    await database!.query('ANALYZE "debt_schedule_items"');

    const explainQuery = await databaseService!.db.transaction(async (tx) => {
      const summary = createScheduleItemPaymentSummary(tx);
      const matchingScheduleItemFilter = buildMatchingScheduleItemFilter({
        ownerProfileId: 'payment_schedule_plan_owner',
        remainingAmount: summary.remainingAmount,
        search: 'Plan Customer',
        currency: 'USD',
      });
      const rowsQuery = buildPaymentScheduleRowsQuery(tx, {
        summary,
        matchingScheduleItemFilter,
        period: 'dueNow',
        businessDate: '2050-01-01',
        offset: 0,
      });

      return new PgDialect().sqlToQuery(sql`
        EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        ${rowsQuery}
      `);
    });
    const [explainRow] = await database!.query<Record<string, unknown>>(
      explainQuery.sql,
      explainQuery.params,
    );

    const plan = readPlan(explainRow);
    const nodes = flattenPlan(plan);
    const sortNodes = nodes.filter((node) => node['Node Type'] === 'Sort');

    expect(plan['Node Type']).toBe('Limit');
    expect(plan['Actual Rows']).toBe(25);
    // This checks bounded plan shape, not elapsed-time performance. PostgreSQL
    // may use an index for the order and skip sorting entirely.
    expect(
      sortNodes.every(
        (node) => node['Sort Method']?.includes('top-N') && node['Actual Rows'] === 25,
      ),
    ).toBe(true);
  });
});

async function insertPaymentSchedulePlanFixture(
  database: IntegrationDatabase,
): Promise<void> {
  await database.query(`
    INSERT INTO "user"
      ("id", "name", "email", "email_verified", "created_at", "updated_at")
    VALUES (
      'payment_schedule_plan_user',
      'Plan Owner',
      'payment-schedule-plan-owner@example.com',
      true,
      '2026-01-01 00:00:00',
      '2026-01-01 00:00:00'
    );

    INSERT INTO "owner_profiles"
      ("id", "user_id", "preferred_language", "default_currency", "created_at", "updated_at")
    VALUES (
      'payment_schedule_plan_owner',
      'payment_schedule_plan_user',
      'en',
      'USD',
      '2026-01-01 00:00:00',
      '2026-01-01 00:00:00'
    );

    INSERT INTO "customers"
      ("id", "owner_profile_id", "name", "code", "phone_number", "created_at", "updated_at")
    VALUES (
      'payment_schedule_plan_customer',
      'payment_schedule_plan_owner',
      'Plan Customer',
      'PLAN-CUSTOMER',
      '+90 555 123 45 67',
      '2026-01-01 00:00:00',
      '2026-01-01 00:00:00'
    );

    INSERT INTO "debts"
      ("id", "customer_id", "description", "total_amount", "currency", "created_at", "updated_at", "version")
    SELECT
      'payment_schedule_plan_debt_' || series,
      'payment_schedule_plan_customer',
      'Plan debt ' || series,
      '100.00',
      'USD',
      '2026-01-01 00:00:00'::timestamp + series * interval '1 second',
      '2026-01-01 00:00:00'::timestamp + series * interval '1 second',
      1
    FROM generate_series(1, 10000) AS series;

    INSERT INTO "debt_schedule_items"
      ("id", "debt_id", "position", "amount", "due_date", "created_at", "updated_at")
    SELECT
      'payment_schedule_plan_item_' || series,
      'payment_schedule_plan_debt_' || series,
      1,
      '100.00',
      ('2026-01-01'::date + series),
      '2026-01-01 00:00:00'::timestamp,
      '2026-01-01 00:00:00'::timestamp
    FROM generate_series(1, 10000) AS series;
  `);
}

function readPlan(row: Record<string, unknown> | undefined): ExplainNode {
  const explain = row?.['QUERY PLAN'];

  if (!Array.isArray(explain)) {
    throw new Error('Expected PostgreSQL JSON EXPLAIN output.');
  }

  const document = explain[0] as { Plan?: ExplainNode } | undefined;
  if (!document?.Plan) {
    throw new Error('Expected PostgreSQL JSON EXPLAIN plan root.');
  }

  return document.Plan;
}

function flattenPlan(plan: ExplainNode): ExplainNode[] {
  return [plan, ...(plan.Plans ?? []).flatMap(flattenPlan)];
}
