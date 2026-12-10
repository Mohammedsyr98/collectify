import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';

import { customerCache } from './customerCache';

describe('customerCache', () => {
  let queryClient: QueryClient | undefined;

  afterEach(() => {
    queryClient?.clear();
    queryClient = undefined;
  });

  it('invalidates the portfolio summary when a customer is synchronized', async () => {
    queryClient = new QueryClient();
    queryClient.setQueryData(['customers', 'portfolio-summary'], { totalCustomerCount: 1 });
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

    expect(queryClient.getQueryState(['customers', 'portfolio-summary'])?.isInvalidated).toBe(true);
  });
});
