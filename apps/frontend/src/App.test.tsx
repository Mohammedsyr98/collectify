import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type {
  CustomerDetailsResponse,
  CustomerListResponse,
  SessionResponse,
} from '@collectify/contracts';

import App from './App';
import { createAppI18nInstance } from './app/localization/i18n';
import { renderWithAppProviders } from './app/test/render';
import { getBackendUrl } from './shared/api/http';
import { server } from './shared/test/server';

const unauthenticatedSession: SessionResponse = {
  authenticated: false,
  user: null,
  ownerProfile: null,
};

const ownerSession: SessionResponse = {
  authenticated: true,
  user: {
    id: 'user_123',
    email: 'owner@example.com',
    name: 'Owner',
  },
  ownerProfile: {
    preferredLanguage: 'en',
    defaultCurrency: 'USD',
  },
};

const emptyCustomerList: CustomerListResponse = {
  items: [],
  page: 1,
  pageSize: 25,
  totalItems: 0,
  totalPages: 0,
};

function mockSession(response: SessionResponse) {
  server.use(http.get(`${getBackendUrl()}/session`, () => HttpResponse.json(response)));
}

function mockSessionError() {
  server.use(
    http.get(`${getBackendUrl()}/session`, () =>
      HttpResponse.json({ message: 'Backend unavailable.' }, { status: 503 }),
    ),
  );
}

function mockCustomerList() {
  server.use(
    http.get(`${getBackendUrl()}/customers`, () => HttpResponse.json(emptyCustomerList)),
  );
}

function renderApp(initialEntries: string[] = ['/']) {
  return renderWithAppProviders(<App />, { initialEntries });
}

function setBrowserLanguages(languages: readonly string[]) {
  Object.defineProperty(window.navigator, 'languages', {
    configurable: true,
    value: languages,
  });
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
    document.documentElement.removeAttribute('dir');
    setBrowserLanguages(['en-US']);
    mockSession(unauthenticatedSession);
    mockCustomerList();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the signed-out auth entry without protected content', async () => {
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Create account' })).toBeInTheDocument();
    expect(screen.queryByRole('main', { name: 'Customers' })).not.toBeInTheDocument();
  });

  it('renders the session-unavailable state when session loading fails', async () => {
    mockSessionError();

    renderApp();

    expect(
      await screen.findByRole('heading', {
        name: "We couldn't load Collectify",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Try again in a moment.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Create account' })).not.toBeInTheDocument();
    expect(screen.queryByRole('main', { name: 'Customers' })).not.toBeInTheDocument();
  });

  it('retries session loading from the generic error state', async () => {
    const user = userEvent.setup();
    let sessionProbeCount = 0;
    server.use(
      http.get(`${getBackendUrl()}/session`, () => {
        sessionProbeCount += 1;

        if (sessionProbeCount === 1) {
          return HttpResponse.json({ message: 'Backend unavailable.' }, { status: 503 });
        }

        return HttpResponse.json(unauthenticatedSession);
      }),
    );

    renderApp();

    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Create account' })).toBeInTheDocument();
  });

  it('renders the owner workspace for an authenticated owner profile', async () => {
    mockSession(ownerSession);

    renderApp(['/panel']);

    expect(await screen.findByRole('main', { name: 'Customers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Customers', current: 'page' })).toBeInTheDocument();
    expect(screen.queryByText('Owner session active')).not.toBeInTheDocument();
    expect(screen.queryByText('Protected Collectify workspace')).not.toBeInTheDocument();
  });

  it('redirects authenticated owners from / to /customers', async () => {
    mockSession(ownerSession);

    renderApp(['/']);

    expect(await screen.findByRole('main', { name: 'Customers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Customers', current: 'page' })).toBeInTheDocument();
  });

  it('renders the authenticated customers route with the payment schedule section enabled', async () => {
    mockSession(ownerSession);

    renderApp(['/customers']);

    expect(await screen.findByRole('main', { name: 'Customers' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Customers', current: 'page' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Debts' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Payment schedule' })).toHaveAttribute(
      'href',
      '/payment-schedule',
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );
  });

  it('renders the saved owner preferences on the settings route', async () => {
    mockSession(ownerSession);

    renderApp(['/settings']);

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings', current: 'page' })).toBeInTheDocument();
    expect(screen.getByLabelText('Interface language')).toHaveValue('en');
    expect(screen.getByLabelText('Default currency')).toHaveValue('USD');
  });

  it('syncs the workspace to the language after owner preferences are saved', async () => {
    const user = userEvent.setup();
    mockSession(ownerSession);
    server.use(
      http.patch(`${getBackendUrl()}/owner/profile`, () =>
        HttpResponse.json({
          preferredLanguage: 'ar',
          defaultCurrency: 'EUR',
        }),
      ),
    );

    renderApp(['/settings']);

    await user.selectOptions(
      await screen.findByLabelText('Interface language'),
      'ar',
    );
    await user.selectOptions(screen.getByLabelText('Default currency'), 'EUR');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByRole('heading', { name: 'الإعدادات' }),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(screen.getByLabelText('لغة الواجهة')).toHaveValue('ar');
    expect(screen.getByLabelText('العملة الافتراضية')).toHaveValue('EUR');
  });

  it('refreshes customer summaries after the default currency changes', async () => {
    const user = userEvent.setup();
    let customerListRequestCount = 0;
    mockSession(ownerSession);
    server.use(
      http.get(`${getBackendUrl()}/customers`, () => {
        customerListRequestCount += 1;
        return HttpResponse.json(emptyCustomerList);
      }),
      http.patch(`${getBackendUrl()}/owner/profile`, () =>
        HttpResponse.json({
          preferredLanguage: 'en',
          defaultCurrency: 'EUR',
        }),
      ),
    );

    renderApp(['/customers']);

    expect(
      await screen.findByText('Create your first customer to start tracking debts.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.selectOptions(
      await screen.findByLabelText('Default currency'),
      'EUR',
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Settings saved')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Customers' }));
    await waitFor(() => expect(customerListRequestCount).toBe(2));
  });

  it('refreshes a recently viewed customer after the default currency changes', async () => {
    const user = userEvent.setup();
    const customer: CustomerDetailsResponse = {
      id: 'customer_123',
      name: 'Acme Market',
      code: 'ACME-001',
      phoneNumber: '+90 555 123 45 67',
      address: null,
      createdAt: '2026-08-28T12:00:00.000Z',
      updatedAt: '2026-08-28T12:00:00.000Z',
      financialSummary: [],
    };
    let customerDetailsRequestCount = 0;
    mockSession(ownerSession);
    server.use(
      http.get(`${getBackendUrl()}/customers`, () =>
        HttpResponse.json({
          ...emptyCustomerList,
          items: [{
            id: customer.id,
            name: customer.name,
            code: customer.code,
            phoneNumber: customer.phoneNumber,
            createdAt: customer.createdAt,
            updatedAt: customer.updatedAt,
            financialSummary: { balancesByCurrency: [] },
          }],
          totalItems: 1,
          totalPages: 1,
        }),
      ),
      http.get(`${getBackendUrl()}/customers/:customerId`, () => {
        customerDetailsRequestCount += 1;
        return HttpResponse.json(customer);
      }),
      http.get(`${getBackendUrl()}/customers/:customerId/debts`, () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 5, totalItems: 0, totalPages: 0 }),
      ),
      http.get(`${getBackendUrl()}/customers/:customerId/payments`, () =>
        HttpResponse.json({ items: [], pageSize: 20, totalItems: 0, nextCursor: null }),
      ),
      http.patch(`${getBackendUrl()}/owner/profile`, () =>
        HttpResponse.json({ preferredLanguage: 'en', defaultCurrency: 'EUR' }),
      ),
    );

    renderApp(['/customers/customer_123']);

    expect(await screen.findByRole('heading', { name: 'Acme Market' })).toBeInTheDocument();
    expect(customerDetailsRequestCount).toBe(1);
    await user.click(screen.getByRole('link', { name: 'Settings' }));
    await user.selectOptions(await screen.findByLabelText('Default currency'), 'EUR');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Settings saved')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Customers' }));
    const customerRow = await screen.findByRole('row', { name: /Acme Market/ });
    await user.click(within(customerRow).getByRole('button', {
      name: 'Open actions for Acme Market',
    }));
    await user.click(await screen.findByRole('menuitem', { name: 'Open details' }));
    await waitFor(() => expect(customerDetailsRequestCount).toBe(2));
  });

  it('redirects authenticated owners from unknown routes to /customers', async () => {
    mockSession(ownerSession);

    renderApp(['/unknown']);

    expect(await screen.findByRole('main', { name: 'Customers' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Customers', current: 'page' })).toBeInTheDocument();
  });

  it('applies owner preferred language to the authenticated workspace', async () => {
    const arabicI18n = createAppI18nInstance('ar');
    mockSession({
      authenticated: true,
      user: {
        id: 'user_123',
        email: 'owner@example.com',
        name: 'Owner',
      },
      ownerProfile: {
        preferredLanguage: 'ar',
        defaultCurrency: 'USD',
      },
    });

    renderApp(['/panel']);

    expect(
      await screen.findByRole('main', {
        name: arabicI18n.t('app.workspace.navigation.customers'),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: arabicI18n.t('app.workspace.navigation.customers'),
        current: 'page',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Collectify')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  it('does not show protected UI for an auth session missing owner profile', async () => {
    mockSession({
      authenticated: true,
      user: {
        id: 'user_123',
        email: 'owner@example.com',
        name: 'Owner',
      },
      ownerProfile: null,
    });

    renderApp();

    expect(
      await screen.findByRole('heading', { name: 'Owner setup incomplete' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('main', { name: 'Customers' })).not.toBeInTheDocument();
  });
});
