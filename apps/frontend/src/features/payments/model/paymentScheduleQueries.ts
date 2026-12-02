import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { PaymentScheduleQuery } from '@collectify/contracts';

import { listPaymentSchedule } from '../api/list-payment-schedule';

export const paymentScheduleListQueryKey = () => ['payment-schedule'] as const;

export const paymentSchedulePageQueryKey = (query: PaymentScheduleQuery) =>
  [...paymentScheduleListQueryKey(), query] as const;

export function usePaymentScheduleQuery(query: PaymentScheduleQuery) {
  return useQuery({
    queryKey: paymentSchedulePageQueryKey(query),
    queryFn: () => listPaymentSchedule(query),
    placeholderData: keepPreviousData,
  });
}
