import {
  customerPortfolioSummaryResponseSchema,
  type CustomerPortfolioSummaryResponse,
} from '@collectify/contracts';

import { fetchBackend } from '@/shared/api';

export async function getCustomerPortfolioSummary(): Promise<CustomerPortfolioSummaryResponse> {
  return fetchBackend({
    path: '/customers/summary',
    method: 'GET',
    responseSchema: customerPortfolioSummaryResponseSchema,
    unexpectedMessage: 'Customer portfolio summary returned an unexpected response.',
  });
}
