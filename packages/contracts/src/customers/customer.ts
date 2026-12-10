import { z } from 'zod';

import { customerApiErrorCodes } from './api-error-codes.js';
import { currencySchema } from '../owner-profile/owner-profile.js';
import { moneySchema } from '../money.js';
import { oneBasedPageSchema } from '../pagination.js';
import { customerValidationCode } from './validation-codes.js';

export const createCustomerRequestSchema = z.object({
  name: z.string().trim().min(1, customerValidationCode.customerNameRequired),
  code: z.string().trim().min(1, customerValidationCode.customerCodeRequired),
  phoneNumber: z
    .string()
    .trim()
    .min(1, customerValidationCode.customerPhoneNumberRequired),
  address: z
    .string()
    .trim()
    .transform((address) => (address ? address : undefined))
    .optional(),
});

export const updateCustomerRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, customerValidationCode.customerNameRequired)
    .optional(),
  code: z
    .string()
    .trim()
    .min(1, customerValidationCode.customerCodeRequired)
    .optional(),
  phoneNumber: z
    .string()
    .trim()
    .min(1, customerValidationCode.customerPhoneNumberRequired)
    .optional(),
  address: z
    .union([z.string().trim(), z.null()])
    .transform((address) =>
      address ? address : null,
    )
    .optional(),
});

export const customerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  phoneNumber: z.string().min(1),
  address: z.string().min(1).nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const customerListPageSize = 25;

export const customerCurrencySummarySchema = z.object({
  currency: currencySchema,
  totalDebtAmount: moneySchema,
  totalPaidAmount: moneySchema,
  remainingAmount: moneySchema,
});

export const customerFinancialSummarySchema = z.array(
  customerCurrencySummarySchema,
);

export const customerListCurrencyBalanceSchema = z.object({
  currency: currencySchema,
  remainingAmount: moneySchema,
  overdueAmount: moneySchema,
});

export const customerListFinancialSummarySchema = z.object({
  balancesByCurrency: z.array(customerListCurrencyBalanceSchema),
});

export const customerDetailsResponseSchema = customerSchema.extend({
  financialSummary: customerFinancialSummarySchema,
});

export const createCustomerResponseSchema = customerDetailsResponseSchema;

export const updateCustomerResponseSchema = customerDetailsResponseSchema;

export const customerListItemSchema = customerSchema
  .extend({
    financialSummary: customerListFinancialSummarySchema,
  });

export const customerPortfolioCurrencySummarySchema = z.object({
  currency: currencySchema,
  remainingAmount: moneySchema,
  overdueAmount: moneySchema,
});

export const customerPortfolioSummaryResponseSchema = z.object({
  totalCustomerCount: z.number().int().min(0),
  balancesByCurrency: z.array(customerPortfolioCurrencySummarySchema),
});

export const customerListResponseSchema = z.object({
  items: z.array(customerListItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export const customerListQuerySchema = z
  .object({
    page: oneBasedPageSchema,
    search: z.string().trim().optional(),
  })
  .transform(({ page, search }) =>
    search ? { page, search } : { page },
  );

export const customerFieldErrorsSchema = z
  .object({
    name: z.array(z.string().min(1)).optional(),
    code: z.array(z.string().min(1)).optional(),
    phoneNumber: z.array(z.string().min(1)).optional(),
    address: z.array(z.string().min(1)).optional(),
    page: z.array(z.string().min(1)).optional(),
  })
  .strict();

export const customerErrorCodeSchema = z.enum(customerApiErrorCodes);

export const customerErrorResponseSchema = z.object({
  code: customerErrorCodeSchema,
  message: z.string().min(1),
  fieldErrors: customerFieldErrorsSchema.optional(),
});

export type CreateCustomerRequest = z.infer<typeof createCustomerRequestSchema>;
export type UpdateCustomerRequest = z.infer<typeof updateCustomerRequestSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type CustomerCurrencySummary = z.infer<
  typeof customerCurrencySummarySchema
>;
export type CustomerFinancialSummary = z.infer<typeof customerFinancialSummarySchema>;
export type CustomerDetailsResponse = z.infer<typeof customerDetailsResponseSchema>;
export type CreateCustomerResponse = z.infer<typeof createCustomerResponseSchema>;
export type UpdateCustomerResponse = z.infer<typeof updateCustomerResponseSchema>;
export type CustomerListCurrencyBalance = z.infer<
  typeof customerListCurrencyBalanceSchema
>;
export type CustomerListFinancialSummary = z.infer<
  typeof customerListFinancialSummarySchema
>;
export type CustomerListItem = z.infer<typeof customerListItemSchema>;
export type CustomerListQuery = z.infer<typeof customerListQuerySchema>;
export type CustomerListResponse = z.infer<typeof customerListResponseSchema>;
export type CustomerPortfolioSummaryResponse = z.infer<
  typeof customerPortfolioSummaryResponseSchema
>;
export type CustomerFieldErrors = z.infer<typeof customerFieldErrorsSchema>;
export type CustomerErrorCode = z.infer<typeof customerErrorCodeSchema>;
export type CustomerErrorResponse = z.infer<typeof customerErrorResponseSchema>;
