import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getBackendUrl } from '@/shared/api';
import { sharedLocalizationResources } from '@/shared/localization';
import { server } from '@/shared/test';

import { customerDirectoryResources } from '../localization/resources';
import {
  customerList,
  customerPortfolioSummary,
  emptyCustomerList,
  resetCustomerDirectoryTestEnvironment,
} from './customerDirectoryTestData';
import { renderCustomerRoutes } from './renderCustomerRoutes';

const customerDirectoryMessages =
  customerDirectoryResources.en.common.customerDirectory;
const sharedMessages = sharedLocalizationResources.en.common;

describe('CustomersPage list states', () => {
  beforeEach(() => {
    resetCustomerDirectoryTestEnvironment();
    server.use(
      http.get(`${getBackendUrl()}/customers`, () => HttpResponse.json(emptyCustomerList)),
    );
  });

  afterEach(() => {
    cleanup();
  });

  it('renders a customer from the list response', async () => {
    server.use(http.get(`${getBackendUrl()}/customers`, () => HttpResponse.json(customerList)));

    renderCustomerRoutes();

    expect(await screen.findByRole('cell', { name: 'Acme Market' })).toBeInTheDocument();
  });

  it('renders portfolio totals separately for each currency', async () => {
    renderCustomerRoutes(['/customers'], () => customerPortfolioSummary);

    const summary = await screen.findByRole('region', {
      name: customerDirectoryMessages.summary.label,
    });
    await within(summary).findByText('100.00');
    expect(within(summary).getAllByText('USD')).toHaveLength(2);
    expect(within(summary).getByText('EUR')).toBeInTheDocument();
    expect(within(summary).getByText('80.00')).toBeInTheDocument();
    expect(within(summary).getByText('5.00')).toBeInTheDocument();
    expect(within(summary).queryByText('185.00')).not.toBeInTheDocument();
  });

  it('renders the customer table loading state while the list request is pending', async () => {
    let resolveCustomerListRequest!: () => void;
    const pendingCustomerListRequest = new Promise<void>((resolve) => {
      resolveCustomerListRequest = resolve;
    });
    server.use(
      http.get(`${getBackendUrl()}/customers`, async () => {
        await pendingCustomerListRequest;

        return HttpResponse.json(emptyCustomerList);
      }),
    );

    renderCustomerRoutes();

    expect(await screen.findByRole('status')).toHaveTextContent(customerDirectoryMessages.list.loading);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: customerDirectoryMessages.list.columns.name }),
    ).toBeInTheDocument();

    resolveCustomerListRequest();
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });

  it('shows the empty state instead of the table when the customer list has no items', async () => {
    renderCustomerRoutes();

    await waitFor(() =>
      expect(screen.getByText(customerDirectoryMessages.page.empty)).toBeInTheDocument(),
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: customerDirectoryMessages.list.columns.name }),
    ).not.toBeInTheDocument();
  });

  it('keeps search available for no results and clears back to the unfiltered empty state', async () => {
    const user = userEvent.setup();
    renderCustomerRoutes(['/customers?search=missing']);

    const searchInput = await screen.findByRole('searchbox', {
      name: customerDirectoryMessages.search.label,
    });
    expect(searchInput).toHaveValue('missing');
    expect(await screen.findByText(customerDirectoryMessages.list.noResults)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: customerDirectoryMessages.list.clearSearch }),
    );

    await waitFor(() => expect(searchInput).toHaveValue(''));
    await waitFor(() =>
      expect(screen.getByText(customerDirectoryMessages.page.empty)).toBeInTheDocument(),
    );
    expect(screen.getByRole('searchbox', { name: customerDirectoryMessages.search.label })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('router-location')).not.toHaveTextContent('search=missing'),
    );
  });

  it('shows a recoverable error and reloads customers on retry', async () => {
    const user = userEvent.setup();
    let customerListRequestCount = 0;
    server.use(
      http.get(`${getBackendUrl()}/customers`, () => {
        customerListRequestCount += 1;

        if (customerListRequestCount === 1) {
          return HttpResponse.text('Internal server error', { status: 500 });
        }

        return HttpResponse.json(customerList);
      }),
    );

    renderCustomerRoutes();

    const errorState = await screen.findByRole('alert', {
      name: customerDirectoryMessages.list.error.title,
    });
    expect(
      screen.getByRole('searchbox', { name: customerDirectoryMessages.search.label }),
    ).toBeInTheDocument();
    expect(errorState).toHaveTextContent(sharedMessages.errors.genericDescription);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await user.click(
      within(errorState).getByRole('button', { name: 'Try again' }),
    );

    expect(await screen.findByRole('cell', { name: 'North Star Cafe' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'NSC-002' })).toBeInTheDocument();
    expect(
      screen.queryByRole('alert', { name: customerDirectoryMessages.list.error.title }),
    ).not.toBeInTheDocument();
    expect(customerListRequestCount).toBe(2);
  });

  // TODO: Cover same-query list refresh once a visible list action invalidates customers without leaving this page.
});
