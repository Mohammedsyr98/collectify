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

  return fetchBackend({
    path: `/payment-schedule?${searchParams.toString()}`,
    method: 'GET',
    responseSchema: paymentScheduleListResponseSchema,
    unexpectedMessage: 'Payment schedule returned an unexpected response.',
  });
}
