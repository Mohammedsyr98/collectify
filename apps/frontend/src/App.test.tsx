import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useLocation } from 'react-router';

import type {
  CustomerListResponse,
  SessionResponse,
} from '@collectify/contracts';

import { sessionCache } from './entities/session';
import App from './App';
import { createAppI18nInstance } from './app/localization/i18n';
import { renderWithAppProviders } from './app/test/render';
import { getBackendUrl } from './shared/api/http';
import { createTestQueryClient, server } from './shared/test';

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

function renderApp(
  initialEntries: string[] = ['/'],
  options: { includeLocation?: boolean; queryClient?: ReturnType<typeof createTestQueryClient> } = {},
) {
  const app = options.includeLocation ? (
    <>
      <App />
      <CurrentLocationProbe />
    </>
  ) : (
    <App />
  );

  return renderWithAppProviders(app, {
    initialEntries,
    queryClient: options.queryClient,
  });
}

function CurrentLocationProbe() {
  const location = useLocation();

  return (
    <p data-testid="current-location">
      {location.pathname}
      {location.search}
    </p>
  );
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

  it('renders the password recovery request route without loading the session', async () => {
    let sessionRequestCount = 0;
    server.use(
      http.get(`${getBackendUrl()}/session`, () => {
        sessionRequestCount += 1;
        return HttpResponse.json(unauthenticatedSession);
      }),
    );

    renderApp(['/forgot-password']);

    expect(await screen.findByRole('heading', { name: 'Forgot password' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(sessionRequestCount).toBe(0);
  });

  it('shows the same generic confirmation after a password recovery request', async () => {
    const user = userEvent.setup();
    let requestBody: unknown;
    server.use(
      http.post(
        `${getBackendUrl()}/auth/request-password-reset`,
        async ({ request }) => {
          requestBody = await request.json();
          return HttpResponse.json({
            status: true,
            message: 'Provider-specific response text.',
          });
        },
      ),
    );

    renderApp(['/forgot-password']);

    await user.type(screen.getByLabelText('Email address'), 'OWNER@EXAMPLE.COM');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for this email, we sent a password reset link.',
    );
    expect(requestBody).toEqual({
      email: 'owner@example.com',
      redirectTo: `${window.location.origin}/reset-password`,
    });
    expect(screen.queryByText('Provider-specific response text.')).not.toBeInTheDocument();
  });

  it('shows the one-minute retry message when recovery is rate limited', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, () =>
        HttpResponse.json({ message: 'Too many requests.' }, { status: 429 }),
      ),
    );

    renderApp(['/forgot-password']);

    await user.type(screen.getByLabelText('Email address'), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests. Please wait one minute before trying again.',
    );
  });

  it('rejects an invalid recovery email locally without making a request', async () => {
    const user = userEvent.setup();
    let requestCount = 0;
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, () => {
        requestCount += 1;
        return HttpResponse.json({ status: true, message: 'Sent.' });
      }),
    );

    renderApp(['/forgot-password']);

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid email address.',
    );
    expect(requestCount).toBe(0);
  });

  it('shows invalid reset-link state and removes query parameters without loading the session', async () => {
    let sessionRequestCount = 0;
    server.use(
      http.get(`${getBackendUrl()}/session`, () => {
        sessionRequestCount += 1;
        return HttpResponse.json(unauthenticatedSession);
      }),
    );

    renderApp(['/reset-password?error=INVALID_TOKEN'], { includeLocation: true });

    expect(
      await screen.findByRole('heading', {
        name: 'Reset link expired or invalid',
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('current-location')).toHaveTextContent('/reset-password');
    expect(screen.getByRole('link', { name: 'Request a new reset link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
    expect(sessionRequestCount).toBe(0);
  });

  it('keeps the reset token out of the URL and returns to sign-in after success', async () => {
    const user = userEvent.setup();
    const queryClient = createTestQueryClient();
    sessionCache.setCurrent(queryClient, ownerSession);
    let requestBody: unknown;
    server.use(
      http.post(`${getBackendUrl()}/auth/reset-password`, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ status: true });
      }),
    );

    renderApp(['/reset-password?token=one-time-reset-token'], {
      includeLocation: true,
      queryClient,
    });

    expect(await screen.findByRole('heading', { name: 'Set a new password' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('current-location')).toHaveTextContent('/reset-password');
      expect(screen.getByTestId('current-location')).not.toHaveTextContent(
        'one-time-reset-token',
      );
    });

    await user.type(screen.getByLabelText('New password'), 'new-password-123');
    await user.type(screen.getByLabelText('Confirm new password'), 'not-the-same');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('The passwords do not match.')).toBeInTheDocument();
    expect(requestBody).toBeUndefined();

    await user.clear(screen.getByLabelText('Confirm new password'));
    await user.type(screen.getByLabelText('Confirm new password'), 'new-password-123');
    await user.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Password reset. Sign in with your new password.',
    );
    expect(screen.getByTestId('current-location')).toHaveTextContent('/');
    expect(sessionCache.get(queryClient)).toEqual(unauthenticatedSession);
    expect(requestBody).toEqual({
      token: 'one-time-reset-token',
      newPassword: 'new-password-123',
    });
  });

  it('renders the recovery form in the saved Arabic locale with RTL layout', async () => {
    setBrowserLanguages(['ar']);

    renderApp(['/forgot-password']);

    expect(
      await screen.findByRole('heading', { name: 'نسيت كلمة المرور' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('البريد الإلكتروني')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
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
