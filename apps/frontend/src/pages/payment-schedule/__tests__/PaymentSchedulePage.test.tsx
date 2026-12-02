import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router';

import type { PaymentScheduleListResponse } from '@collectify/contracts';

import { getBackendUrl } from '@/shared/api';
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

  afterEach(() => cleanup());

  it('shows due-now rows and both period counts', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'Acme Market' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Due now \(1\)/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: /Upcoming \(2\)/ })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '$75.00' })).toBeInTheDocument();
    expect(screen.queryByText('1–1 of 1 targets')).not.toBeInTheDocument();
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
    renderPage();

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
    });
  });

  function renderPage(initialEntries: string[] = ['/payment-schedule']) {
    return renderWithAppProviders(
      <>
        <Routes>
          <Route element={<PaymentSchedulePage />} path="/payment-schedule" />
        </Routes>
        <RouterLocationProbe />
      </>,
      { initialEntries, resources: [paymentResources] },
    );
  }
});
