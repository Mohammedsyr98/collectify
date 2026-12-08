import '@testing-library/jest-dom/vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';

import { authValidationCode } from '@collectify/contracts';

import { authResources } from '@/features/auth';
import { getBackendUrl } from '@/shared/api';
import { localeStorageKey } from '@/shared/localization';
import { renderWithAppProviders, server } from '@/shared/test';

import { PasswordRecoveryRequestPage } from './PasswordRecoveryRequestPage';

describe('PasswordRecoveryRequestPage', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(localeStorageKey);
    document.documentElement.lang = '';
    document.documentElement.removeAttribute('dir');
  });

  it('shows a generic confirmation and sends the normalized email and reset page URL', async () => {
    const user = userEvent.setup();
    let requestBody: unknown;
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({
          status: true,
          message: 'Provider-specific response text.',
        });
      }),
    );

    renderWithAppProviders(<PasswordRecoveryRequestPage />, {
      resources: [authResources],
    });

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

  it('shows a rate-limit API error in the standard toast', async () => {
    const user = userEvent.setup();
    const auth = authResources.en.common.auth;
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, () =>
        HttpResponse.json({ message: 'Too many requests.' }, { status: 429 }),
      ),
    );

    renderWithAppProviders(<PasswordRecoveryRequestPage />, {
      resources: [authResources],
    });

    await user.type(screen.getByLabelText('Email address'), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(
      await screen.findByRole('alert', {
        name: auth.toast.passwordRecovery.request.rateLimitTitle,
      }),
    ).toHaveTextContent(auth.passwordRecovery.request.rateLimit);
    expect(document.querySelector('form [role="alert"]')).not.toBeInTheDocument();
  });

  it('shows unexpected API errors in the standard toast without exposing response text', async () => {
    const user = userEvent.setup();
    const auth = authResources.en.common.auth;
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, () =>
        HttpResponse.json({ message: 'Internal mail provider diagnostic.' }, { status: 503 }),
      ),
    );

    renderWithAppProviders(<PasswordRecoveryRequestPage />, {
      resources: [authResources],
    });

    await user.type(screen.getByLabelText('Email address'), 'owner@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(
      await screen.findByRole('alert', {
        name: auth.toast.passwordRecovery.request.errorTitle,
      }),
    ).toHaveTextContent(auth.passwordRecovery.request.error);
    expect(screen.queryByText('Internal mail provider diagnostic.')).not.toBeInTheDocument();
  });

  it('shows invalid email input inline without making a request', async () => {
    const user = userEvent.setup();
    let requestCount = 0;
    server.use(
      http.post(`${getBackendUrl()}/auth/request-password-reset`, () => {
        requestCount += 1;
        return HttpResponse.json({ status: true, message: 'Sent.' });
      }),
    );

    renderWithAppProviders(<PasswordRecoveryRequestPage />, {
      resources: [authResources],
    });

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      authResources.en.common.auth.validation[authValidationCode.authEmailInvalid],
    );
    expect(requestCount).toBe(0);
  });

  it('renders the recovery route in Arabic with right-to-left layout', async () => {
    window.localStorage.setItem(localeStorageKey, 'ar');

    renderWithAppProviders(<PasswordRecoveryRequestPage />, {
      resources: [authResources],
    });

    expect(
      await screen.findByRole('heading', {
        name: authResources.ar.common.auth.passwordRecovery.request.title,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(authResources.ar.common.auth.passwordRecovery.request.emailLabel),
    ).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });
});
