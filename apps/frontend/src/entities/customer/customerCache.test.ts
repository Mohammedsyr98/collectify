import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CustomerPortfolioSummaryResponse } from '@collectify/contracts';

import { customerCache } from './customerCache';
import { customerQueryKeys } from './customerQueries';

describe('customerCache', () => {
  let queryClient: QueryClient | undefined;

  afterEach(() => {
    queryClient?.clear();
    queryClient = undefined;
  });

  it('refetches an observed portfolio summary when a customer is synchronized', async () => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const summary: CustomerPortfolioSummaryResponse = {
      totalCustomerCount: 1,
      balancesByCurrency: [],
    };
    const getSummary = vi.fn(async () => summary);
    const observer = new QueryObserver(queryClient, {
      queryKey: customerQueryKeys.portfolioSummary(),
      queryFn: getSummary,
    });
    const unsubscribe = observer.subscribe(() => undefined);

    await vi.waitFor(() => expect(getSummary).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(observer.getCurrentResult().isSuccess).toBe(true));
    await customerCache.synchronize(queryClient, {
      id: 'customer_1',
      name: 'Customer One',
      code: 'C-1',
      phoneNumber: '+1 555 0100',
      address: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      financialSummary: [],
    });

    await vi.waitFor(() => expect(getSummary).toHaveBeenCalledTimes(2));
    unsubscribe();
  });
});
