import type { QueryClient } from '@tanstack/react-query';

import type { CustomerDetailsResponse } from '@collectify/contracts';

import { customerQueryKeys } from './customerQueries';
import { customerPaymentHistoryQueryKeys } from './customerPaymentHistoryQueries';

export const customerCache = {
  async synchronize(
    queryClient: QueryClient,
    customer: CustomerDetailsResponse,
  ): Promise<void> {
    queryClient.setQueryData(
      customerQueryKeys.detail(customer.id),
      customer,
    );
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: customerQueryKeys.lists(),
      }),
      queryClient.invalidateQueries({
        queryKey: customerQueryKeys.portfolioSummary(),
      }),
    ]);
  },

  async invalidateAll(queryClient: QueryClient): Promise<void> {
    await queryClient.invalidateQueries({
      queryKey: ['customers'],
    });
  },

  async invalidateCustomer(
    queryClient: QueryClient,
    customerId: string,
  ): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: customerQueryKeys.detail(customerId),
        exact: true,
      }),
      queryClient.invalidateQueries({
        queryKey: customerQueryKeys.lists(),
      }),
      queryClient.invalidateQueries({
        queryKey: customerQueryKeys.portfolioSummary(),
      }),
    ]);
  },

  async invalidatePaymentHistory(
    queryClient: QueryClient,
    customerId: string,
  ): Promise<void> {
    await queryClient.invalidateQueries({
      queryKey: customerPaymentHistoryQueryKeys.customer(customerId),
      exact: true,
    });
  },
};
