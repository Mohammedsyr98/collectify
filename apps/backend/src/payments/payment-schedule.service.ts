import { Injectable } from '@nestjs/common';
import {
  paymentSchedulePageSize,
  type PaymentScheduleListResponse,
  type PaymentScheduleQuery,
  type PaymentScheduleRow,
} from '@collectify/contracts';
import { and, asc, count, eq, gt, lte, or, sql, type SQL } from 'drizzle-orm';

import type { AuthenticatedOwner } from '../auth';
import { DatabaseService, type Database } from '../database/database.service';
import { customers, debtScheduleItems, debts } from '../database/schema';
import {
  createScheduleItemPaymentSummary,
  getPaymentState,
} from '../receivables';
import { calculatePagination } from '../shared/pagination';
import { getIstanbulBusinessDate } from '../shared/istanbul-business-date';
import { caseInsensitiveLiteralSubstring } from '../shared/literal-search';
import { getScheduleItemTiming } from '../debts';

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

type PaymentScheduleDbRow = {
  scheduleItemId: string;
  customerId: string;
  customerName: string;
  customerCode: string;
  customerPhoneNumber: string;
  debtId: string;
  debtDescription: string;
  debtVersion: number;
  currency: 'TRY' | 'USD' | 'EUR';
  amount: string;
  paidAmount: string;
  remainingAmount: string;
  dueDate: string;
  position: number;
  hasOtherScheduleItems: boolean;
};

@Injectable()
export class PaymentScheduleService {
  constructor(private readonly databaseService: DatabaseService) {}

  async listPaymentSchedule(
    currentOwner: AuthenticatedOwner,
    query: PaymentScheduleQuery,
  ): Promise<PaymentScheduleListResponse> {
    const businessDate = getIstanbulBusinessDate(new Date());

    return this.databaseService.db.transaction(
      async (tx) => {
        const summary = createScheduleItemPaymentSummary(tx);
        const remainingAmount = summary.remainingAmount;
        const matchingScheduleItemFilter = buildMatchingScheduleItemFilter({
          ownerProfileId: currentOwner.ownerProfile.id,
          remainingAmount,
          search: query.search,
          currency: query.currency,
        });
        const selectedPeriodFilter = buildPeriodFilter(query.period, businessDate);

        // Both counts use the same search and currency filters, regardless of the selected period.
        const [{ dueNow, upcoming } = { dueNow: 0, upcoming: 0 }] = await tx
          .select({
            dueNow: sql<number>`cast(count(*) filter (where ${debtScheduleItems.dueDate} <= ${businessDate}) as integer)`,
            upcoming: sql<number>`cast(count(*) filter (where ${debtScheduleItems.dueDate} > ${businessDate}) as integer)`,
          })
          .from(debtScheduleItems)
          .innerJoin(debts, eq(debts.id, debtScheduleItems.debtId))
          .innerJoin(customers, eq(customers.id, debts.customerId))
          .leftJoin(
            summary.paymentTotalsByScheduleItem,
            eq(
              summary.paymentTotalsByScheduleItem.scheduleItemId,
              debtScheduleItems.id,
            ),
          )
          .where(matchingScheduleItemFilter);

        const [{ totalItems } = { totalItems: 0 }] = await tx
          .select({ totalItems: count() })
          .from(debtScheduleItems)
          .innerJoin(debts, eq(debts.id, debtScheduleItems.debtId))
          .innerJoin(customers, eq(customers.id, debts.customerId))
          .leftJoin(
            summary.paymentTotalsByScheduleItem,
            eq(
              summary.paymentTotalsByScheduleItem.scheduleItemId,
              debtScheduleItems.id,
            ),
          )
          .where(and(matchingScheduleItemFilter, selectedPeriodFilter));

        const pagination = calculatePagination({
          page: query.page,
          pageSize: paymentSchedulePageSize,
          totalItems,
        });

        const rows = await buildPaymentScheduleRowsQuery(tx, {
          summary,
          matchingScheduleItemFilter,
          period: query.period,
          businessDate,
          offset: pagination.offset,
        });

        return {
          period: query.period,
          items: rows.map((row) => toPaymentScheduleRow(row, businessDate)),
          page: pagination.page,
          pageSize: pagination.pageSize,
          totalItems: pagination.totalItems,
          totalPages: pagination.totalPages,
          counts: { dueNow, upcoming },
        };
      },
      {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      },
    );
  }
}

export function buildMatchingScheduleItemFilter({
  ownerProfileId,
  remainingAmount,
  search,
  currency,
}: {
  ownerProfileId: string;
  remainingAmount: SQL<string>;
  search: PaymentScheduleQuery['search'];
  currency: PaymentScheduleQuery['currency'];
}): SQL {
  const searchFilter = search
    ? or(
        caseInsensitiveLiteralSubstring(customers.name, search),
        caseInsensitiveLiteralSubstring(customers.code, search),
        caseInsensitiveLiteralSubstring(customers.phoneNumber, search),
        caseInsensitiveLiteralSubstring(debts.description, search),
      )
    : undefined;

  return and(
    eq(customers.ownerProfileId, ownerProfileId),
    gt(remainingAmount, 0),
    currency ? eq(debts.currency, currency) : undefined,
    searchFilter,
  )!;
}

export function buildPaymentScheduleRowsQuery(
  tx: Transaction,
  {
    summary,
    matchingScheduleItemFilter,
    period,
    businessDate,
    offset,
  }: {
    summary: ReturnType<typeof createScheduleItemPaymentSummary>;
    matchingScheduleItemFilter: SQL;
    period: PaymentScheduleQuery['period'];
    businessDate: string;
    offset: number;
  },
) {
  const selectedPeriodFilter = buildPeriodFilter(period, businessDate);

  return tx
    .select({
      scheduleItemId: debtScheduleItems.id,
      customerId: customers.id,
      customerName: customers.name,
      customerCode: customers.code,
      customerPhoneNumber: customers.phoneNumber,
      debtId: debts.id,
      debtDescription: debts.description,
      debtVersion: debts.version,
      currency: debts.currency,
      amount: debtScheduleItems.amount,
      paidAmount: summary.paidAmount,
      remainingAmount: summary.remainingAmount,
      dueDate: debtScheduleItems.dueDate,
      position: debtScheduleItems.position,
      hasOtherScheduleItems: sql<boolean>`exists (
        select 1
        from debt_schedule_items as other_schedule_item
        where other_schedule_item.debt_id = ${debtScheduleItems.debtId}
          and other_schedule_item.id <> ${debtScheduleItems.id}
      )`,
    })
    .from(debtScheduleItems)
    .innerJoin(debts, eq(debts.id, debtScheduleItems.debtId))
    .innerJoin(customers, eq(customers.id, debts.customerId))
    .leftJoin(
      summary.paymentTotalsByScheduleItem,
      eq(
        summary.paymentTotalsByScheduleItem.scheduleItemId,
        debtScheduleItems.id,
      ),
    )
    .where(and(matchingScheduleItemFilter, selectedPeriodFilter))
    .orderBy(
      asc(debtScheduleItems.dueDate),
      asc(debts.createdAt),
      asc(debts.id),
      asc(debtScheduleItems.position),
      asc(debtScheduleItems.id),
    )
    .limit(paymentSchedulePageSize)
    .offset(offset);
}

function buildPeriodFilter(
  period: PaymentScheduleQuery['period'],
  businessDate: string,
): SQL {
  return period === 'upcoming'
    ? gt(debtScheduleItems.dueDate, businessDate)
    : lte(debtScheduleItems.dueDate, businessDate);
}

function toPaymentScheduleRow(
  row: PaymentScheduleDbRow,
  businessDate: string,
): PaymentScheduleRow {
  const paymentState = getPaymentState(row.paidAmount, row.remainingAmount);

  if (paymentState === 'paid') {
    throw new Error(`Paid payment schedule item returned: ${row.scheduleItemId}`);
  }

  return {
    scheduleItemId: row.scheduleItemId,
    customerId: row.customerId,
    customerName: row.customerName,
    customerCode: row.customerCode,
    customerPhoneNumber: row.customerPhoneNumber,
    debtId: row.debtId,
    debtDescription: row.debtDescription,
    debtVersion: row.debtVersion,
    currency: row.currency,
    plan: row.hasOtherScheduleItems
      ? { type: 'installment', position: row.position }
      : { type: 'onePayment' },
    amount: row.amount,
    paidAmount: row.paidAmount,
    remainingAmount: row.remainingAmount,
    dueDate: row.dueDate,
    timing: getScheduleItemTiming(row.dueDate, businessDate),
    paymentState,
  };
}
