import {
  paymentScheduleListResponseSchema,
  type PaymentScheduleListResponse,
  type PaymentScheduleQuery,
} from '@collectify/contracts';

import { fetchBackend } from '@/shared/api';

export async function listPaymentSchedule(
  query: PaymentScheduleQuery,
): Promise<PaymentScheduleListResponse> {
  const searchParams = new URLSearchParams({
    page: String(query.page),
    period: query.period,
  });
  if (query.search) {
    searchParams.set('search', query.search);
  }
  if (query.currency) {
    searchParams.set('currency', query.currency);
  }

  return fetchBackend({
    path: `/payment-schedule?${searchParams.toString()}`,
    method: 'GET',
    responseSchema: paymentScheduleListResponseSchema,
    unexpectedMessage: 'Payment schedule returned an unexpected response.',
  });
}
