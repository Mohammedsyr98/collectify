import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Route, Routes, useNavigate } from 'react-router';

import type { PaymentScheduleListResponse } from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
import { localeStorageKey, sharedLocalizationResources } from '@/shared/localization';
import { server } from '@/shared/test';

import { paymentResources } from '@/features/payments';
import { PaymentSchedulePage } from '../PaymentSchedulePage';
import { renderWithAppProviders, RouterLocationProbe } from './render';

const messages = paymentResources.en.common.payments.schedule;

const dueNowResponse: PaymentScheduleListResponse = {
  period: 'dueNow',
  items: [
    {
      scheduleItemId: 'schedule_1',
      customerId: 'customer_1',
      customerName: 'Acme Market',
      customerCode: 'ACME',
      customerPhoneNumber: '+1 (503) 555-0100',
      debtId: 'debt_1',
      debtDescription: 'Office equipment',
      debtVersion: 1,
      currency: 'USD',
      plan: { type: 'onePayment' },
      amount: '100.00',
      paidAmount: '25.00',
      remainingAmount: '75.00',
      dueDate: '2026-12-01',
      timing: 'dueToday',
      paymentState: 'partiallyPaid',
    },
  ],
  page: 1,
  pageSize: 25,
  totalItems: 1,
  totalPages: 1,
  counts: { dueNow: 1, upcoming: 2 },
};

const dueNowWithAnotherCurrencyResponse: PaymentScheduleListResponse = {
  ...dueNowResponse,
  items: [
    ...dueNowResponse.items,
    {
      ...dueNowResponse.items[0],
      scheduleItemId: 'schedule_2',
      customerId: 'customer_2',
      customerName: 'Mina Atelier',
      customerCode: 'MINA',
      customerPhoneNumber: '+1 (503) 555-0101',
      debtId: 'debt_2',
      debtDescription: 'Workshop supplies',
      currency: 'EUR',
      amount: '50.00',
      paidAmount: '0.00',
      remainingAmount: '50.00',
    },
  ],
  totalItems: 2,
  counts: { dueNow: 2, upcoming: 2 },
};

const upcomingResponse: PaymentScheduleListResponse = {
  ...dueNowResponse,
  period: 'upcoming',
  items: [],
  totalItems: 0,
  totalPages: 0,
};

describe('PaymentSchedulePage', () => {
  beforeEach(() => {
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        return new URL(request.url).searchParams.get('period') === 'upcoming'
          ? HttpResponse.json(upcomingResponse)
          : HttpResponse.json(dueNowResponse);
      }),
    );
  });

  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(localeStorageKey);
  });

  it('shows due-now rows and both period counts', async () => {
    renderPage();

    expect(await screen.findByText(messages.summary.paymentQueue)).toBeInTheDocument();
    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.getByText(messages.summary.scheduledItems)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Due now \(1\)/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: /Upcoming \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /ACME/ })).toHaveTextContent('+1 (503) 555-0100');
    expect(screen.getByText('75.00')).toBeInTheDocument();
    expect(screen.getByText(messages.table.partialPayment.replace('{{paid}}', '25.00').replace('{{target}}', '100.00'))).toBeInTheDocument();
    expect(screen.queryByText('1–1 of 1 targets')).not.toBeInTheDocument();
  });

  it('stores normalized search in the URL, sends it to the API, and resets the page', async () => {
    const user = userEvent.setup();
    const requests: URL[] = [];
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        const url = new URL(request.url);
        requests.push(url);
        const page = Number(url.searchParams.get('page') ?? '1');
        return HttpResponse.json(
          url.searchParams.has('search')
            ? {
                ...dueNowWithAnotherCurrencyResponse,
                items: [dueNowWithAnotherCurrencyResponse.items[1]],
                totalItems: 1,
                totalPages: 1,
              }
            : { ...dueNowWithAnotherCurrencyResponse, page, totalItems: 51, totalPages: 3 },
        );
      }),
    );

    renderPage(['/payment-schedule?page=3']);
    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mina Atelier' })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), '  mina  ');

    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?page=1&search=mina',
      );
      expect(
        requests.some(
          (url) =>
            url.searchParams.get('search') === 'mina' &&
            url.searchParams.get('page') === '1',
        ),
      ).toBe(true);
      expect(screen.getByRole('link', { name: 'Mina Atelier' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Acme Market' })).not.toBeInTheDocument();
    });
  });

  it('stores currency in the URL, resets the page, and restores it with browser navigation', async () => {
    const user = userEvent.setup();
    const requests: URL[] = [];
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        const url = new URL(request.url);
        requests.push(url);
        const page = Number(url.searchParams.get('page') ?? '1');
        return HttpResponse.json(
          url.searchParams.has('currency')
            ? dueNowResponse
            : { ...dueNowWithAnotherCurrencyResponse, page, totalItems: 51, totalPages: 3 },
        );
      }),
    );

    renderPage(['/payment-schedule?page=3']);
    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mina Atelier' })).toBeInTheDocument();
    const currencySelect = screen.getByRole('combobox', { name: 'Currency' });
    await user.selectOptions(currencySelect, 'USD');

    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?page=1&currency=USD',
      );
      expect(
        requests.some(
          (url) =>
            url.searchParams.get('currency') === 'USD' &&
            url.searchParams.get('page') === '1',
        ),
      ).toBe(true);
      expect(screen.queryByRole('link', { name: 'Mina Atelier' })).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Go back' }));
    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?page=3',
      );
      expect(currencySelect).toHaveValue('all');
    });

    await user.click(screen.getByRole('button', { name: 'Go forward' }));
    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?page=1&currency=USD',
      );
      expect(currencySelect).toHaveValue('USD');
    });
  });

  it('normalizes a deep link and removes invalid period and currency values', async () => {
    renderPage([
      '/payment-schedule?period=&page=0&search=%20mina%20&currency=GBP',
    ]);

    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?period=dueNow&page=1&search=mina',
      );
      expect(screen.getByRole('searchbox')).toHaveValue('mina');
      expect(screen.getByRole('combobox', { name: 'Currency' })).toHaveValue('all');
    });
  });

  it('shows loading rows while filters load, then shows a filtered empty state', async () => {
    const user = userEvent.setup();
    let finishSearch: (() => void) | undefined;
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        if (new URL(request.url).searchParams.has('search')) {
          return new Promise((resolve) => {
            finishSearch = () =>
              resolve(
                HttpResponse.json({
                  ...dueNowResponse,
                  items: [],
                  totalItems: 0,
                  totalPages: 0,
                  counts: { dueNow: 0, upcoming: 0 },
                }),
              );
          });
        }
        return HttpResponse.json(dueNowResponse);
      }),
    );

    renderPage();
    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'missing');

    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent('search=missing');
      expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-busy', 'true');
    });
    expect(screen.queryByRole('link', { name: 'Acme Market' })).not.toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByTestId('payment-schedule-skeleton-row')).toHaveLength(6);
    expect(
      screen.queryByText(
        messages.list.range
          .replace('{{from}}', '1')
          .replace('{{to}}', '1')
          .replace('{{count}}', '1'),
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Due now' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Upcoming' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Due now \(1\)/ })).not.toBeInTheDocument();

    await waitFor(() => expect(finishSearch).toBeDefined());
    finishSearch?.();

    expect(await screen.findByText(messages.list.empty.filtered)).toBeInTheDocument();
    expect(screen.queryByText(messages.list.empty.dueNow)).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Due now \(0\)/ })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Upcoming \(0\)/ })).toBeInTheDocument();
  });

  it('shows the filter error without stale rows and supports retry', async () => {
    const user = userEvent.setup();
    let searchRequests = 0;
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        if (new URL(request.url).searchParams.has('search')) {
          searchRequests += 1;
          return searchRequests === 1
            ? HttpResponse.json({ message: 'Temporary failure' }, { status: 500 })
            : HttpResponse.json(dueNowResponse);
        }
        return HttpResponse.json(dueNowResponse);
      }),
    );

    renderPage();
    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox'), 'missing');

    expect(await screen.findByRole('alert')).toHaveAccessibleName(
      messages.list.error.title,
    );
    expect(screen.queryByRole('link', { name: 'Acme Market' })).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', {
        name: sharedLocalizationResources.en.common.errors.retry,
      }),
    );

    await waitFor(() => {
      expect(searchRequests).toBe(2);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
  });

  it('offers upcoming work when due now is empty', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        return new URL(request.url).searchParams.get('period') === 'upcoming'
          ? HttpResponse.json(upcomingResponse)
          : HttpResponse.json({ ...dueNowResponse, items: [], totalItems: 0, totalPages: 0 });
      }),
    );

    renderPage();

    const viewUpcoming = await screen.findByRole('button', {
      name: messages.list.empty.viewUpcoming.replace('{{count}}', '2'),
    });
    await user.click(viewUpcoming);

    await waitFor(() => expect(screen.getByRole('tab', { name: /Upcoming \(2\)/ })).toHaveAttribute('aria-selected', 'true'));
    expect(screen.getByTestId('router-location')).toHaveTextContent('/payment-schedule?period=upcoming&page=1');
  });

  it('shows the period-specific empty message when no filters are selected', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) =>
        HttpResponse.json({
          ...dueNowResponse,
          period:
            new URL(request.url).searchParams.get('period') === 'upcoming'
              ? 'upcoming'
              : 'dueNow',
          items: [],
          totalItems: 0,
          totalPages: 0,
          counts: { dueNow: 0, upcoming: 0 },
        }),
      ),
    );

    renderPage();

    expect(await screen.findByText(messages.list.empty.dueNow)).toBeInTheDocument();
    expect(screen.queryByText(messages.list.empty.filtered)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Upcoming/ }));
    expect(await screen.findByText(messages.list.empty.upcoming)).toBeInTheDocument();
    expect(screen.queryByText(messages.list.empty.dueNow)).not.toBeInTheDocument();
  });

  it('localizes filters and applies right-to-left direction in Arabic', async () => {
    window.localStorage.setItem(localeStorageKey, 'ar');
    renderPage();

    const arabicFilters = paymentResources.ar.common.payments.schedule.filters;
    expect(
      await screen.findByRole('searchbox', { name: arabicFilters.searchLabel }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: arabicFilters.currencyLabel }),
    ).toHaveValue('all');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  it('corrects a page that is beyond the filtered result set', async () => {
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, () =>
        HttpResponse.json({ ...dueNowResponse, totalItems: 1, totalPages: 1 }),
      ),
    );

    renderPage(['/payment-schedule?page=8&currency=USD']);

    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?page=1&currency=USD',
      );
    });
  });

  it('navigates between result pages with the shared Previous and Next controls', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${getBackendUrl()}/payment-schedule`, ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? '1');
        return HttpResponse.json({
          ...dueNowResponse,
          page,
          totalItems: 51,
          totalPages: 3,
        });
      }),
    );

    renderPage();

    const nextPage = await screen.findByRole('button', { name: 'Next page' });
    expect(screen.queryByRole('button', { name: 'Page 2' })).not.toBeInTheDocument();
    await user.click(nextPage);

    await waitFor(() => expect(screen.getByTestId('router-location')).toHaveTextContent(
      '/payment-schedule?page=2',
    ));

    await user.click(screen.getByRole('button', { name: 'Previous page' }));

    await waitFor(() => expect(screen.getByTestId('router-location')).toHaveTextContent(
      '/payment-schedule?page=1',
    ));
  });

  it('moves between the period tabs with the keyboard and exposes their panel', async () => {
    const user = userEvent.setup();
    renderPage(['/payment-schedule?period=dueNow&page=1']);

    const dueNowTab = await screen.findByRole('tab', { name: /Due now/ });
    const upcomingTab = screen.getByRole('tab', { name: /Upcoming/ });
    const dueNowPanel = screen.getByRole('tabpanel');
    expect(dueNowTab).toHaveAttribute('aria-controls', dueNowPanel.id);
    expect(dueNowPanel).toHaveAttribute('aria-labelledby', dueNowTab.id);
    dueNowTab.focus();

    await user.keyboard('{ArrowRight}');

    expect(upcomingTab).toHaveFocus();
    await waitFor(() => {
      expect(upcomingTab).toHaveAttribute('aria-selected', 'true');
      const upcomingPanel = screen.getByRole('tabpanel');
      expect(upcomingTab).toHaveAttribute('aria-controls', upcomingPanel.id);
      expect(upcomingPanel).toHaveAttribute('aria-labelledby', upcomingTab.id);
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?period=upcoming&page=1',
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go back' }));
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Due now/ })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(screen.getByTestId('router-location')).toHaveTextContent(
        '/payment-schedule?period=dueNow&page=1',
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go forward' }));
    await waitFor(() => expect(upcomingTab).toHaveAttribute('aria-selected', 'true'));
  });

  function renderPage(initialEntries: string[] = ['/payment-schedule']) {
    return renderWithAppProviders(
      <>
        <Routes>
          <Route element={<PaymentSchedulePage />} path="/payment-schedule" />
        </Routes>
        <RouterLocationProbe />
        <GoForwardButton />
      </>,
      { initialEntries, resources: [paymentResources] },
    );
  }
});

function GoForwardButton() {
  const navigate = useNavigate();

  return (
    <button aria-label="Go forward" onClick={() => navigate(1)} type="button" />
  );
}
