import { Route, Routes } from 'react-router';

import type { CustomerPortfolioSummaryResponse } from '@collectify/contracts';
import { http, HttpResponse } from 'msw';

import { getBackendUrl } from '@/shared/api';
import { server } from '@/shared/test';
import { renderWithAppProviders, RouterLocationProbe } from './render';
import { CustomersPage } from '../CustomersPage';
import { customerPortfolioSummary } from './customerDirectoryTestData';

export function renderCustomerRoutes(
  initialEntries: string[] = ['/customers'],
  getSummary: () => CustomerPortfolioSummaryResponse = () => customerPortfolioSummary,
) {
  server.use(
    http.get(`${getBackendUrl()}/customers/summary`, () =>
      HttpResponse.json(getSummary()),
    ),
  );
  return renderWithAppProviders(
    <>
      <Routes>
        <Route element={<CustomersPage />} path="/customers" />
        <Route
          element={<div data-testid="customer-details-route" />}
          path="/customers/:customerId"
        />
      </Routes>
      <RouterLocationProbe />
    </>,
    { initialEntries },
  );
}
