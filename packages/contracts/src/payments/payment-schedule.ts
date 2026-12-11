import { z } from 'zod';

import {
  eligiblePaymentStateSchema,
  paymentTargetPlanSchema,
} from './payment-target.js';
import { scheduleItemTimingSchema } from '../debts/debt.js';
import { currencySchema } from '../owner-profile/owner-profile.js';
import { moneySchema } from '../money.js';
import { oneBasedPageSchema } from '../pagination.js';

const dateOnlySyntaxPattern = /^\d{4}-\d{2}-\d{2}$/;
const dateOnlySchema = z.string().regex(dateOnlySyntaxPattern);

export const paymentSchedulePageSize = 25;

export const paymentSchedulePeriodSchema = z.enum(['dueNow', 'upcoming']);

export const paymentScheduleQuerySchema = z
  .object({
    period: paymentSchedulePeriodSchema.optional().default('dueNow'),
    page: oneBasedPageSchema,
    search: z.string().trim().optional(),
    currency: currencySchema.optional(),
  })
  .strict()
  .transform(({ period, page, search, currency }) => ({
    period,
    page,
    ...(search ? { search } : {}),
    ...(currency ? { currency } : {}),
  }));

export const paymentScheduleRowSchema = z
  .object({
    scheduleItemId: z.string().min(1),
    customerId: z.string().min(1),
    customerName: z.string().min(1),
    customerCode: z.string().min(1),
    customerPhoneNumber: z.string().min(1),
    debtId: z.string().min(1),
    debtDescription: z.string().min(1).max(200),
    debtVersion: z.number().int().positive(),
    currency: currencySchema,
    plan: paymentTargetPlanSchema,
    amount: moneySchema,
    paidAmount: moneySchema,
    remainingAmount: moneySchema,
    dueDate: dateOnlySchema,
    timing: scheduleItemTimingSchema,
    paymentState: eligiblePaymentStateSchema,
  })
  .strict();

export const paymentScheduleCountsSchema = z
  .object({
    dueNow: z.number().int().min(0),
    upcoming: z.number().int().min(0),
  })
  .strict();

export const paymentScheduleListResponseSchema = z
  .object({
    period: paymentSchedulePeriodSchema,
    items: z.array(paymentScheduleRowSchema),
    page: z.number().int().min(1),
    pageSize: z.literal(paymentSchedulePageSize),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
    counts: paymentScheduleCountsSchema,
  })
  .strict();

export type PaymentSchedulePeriod = z.infer<typeof paymentSchedulePeriodSchema>;
export type PaymentScheduleQuery = z.infer<typeof paymentScheduleQuerySchema>;
export type PaymentScheduleRow = z.infer<typeof paymentScheduleRowSchema>;
export type PaymentScheduleCounts = z.infer<typeof paymentScheduleCountsSchema>;
export type PaymentScheduleListResponse = z.infer<
  typeof paymentScheduleListResponseSchema
>;
