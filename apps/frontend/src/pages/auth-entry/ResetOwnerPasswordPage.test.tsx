import '@testing-library/jest-dom/vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { authValidationCode } from '@collectify/contracts';

import { sessionCache } from '@/entities/session';
import { authResources } from '@/features/auth';
import { getBackendUrl } from '@/shared/api';
import { renderWithAppProviders, RouterLocationProbe, server } from '@/shared/test';

import { AuthEntryPage } from './AuthEntryPage';
import { ResetOwnerPasswordPage } from './ResetOwnerPasswordPage';

const auth = authResources.en.common.auth;

function renderResetRoute() {
  return renderWithAppProviders(
    <>
      <Routes>
        <Route element={<ResetOwnerPasswordPage />} path="/reset-password" />
        <Route element={<AuthEntryPage />} path="/" />
      </Routes>
      <RouterLocationProbe />
    </>,
    {
      initialEntries: ['/reset-password?token=one-time-reset-token'],
      resources: [authResources],
    },
  );
}

describe('ResetOwnerPasswordPage', () => {
  afterEach(() => {
    cleanup();
  });

  it('removes the reset token from the URL after success and navigates to sign-in', async () => {
    const user = userEvent.setup();
    let requestBody: unknown;
    const { queryClient } = renderResetRoute();
    sessionCache.setCurrent(queryClient, {
      authenticated: true,
      user: {
        id: 'owner-123',
        email: 'owner@example.com',
        name: 'Owner',
      },
      ownerProfile: {
        preferredLanguage: 'en',
        defaultCurrency: 'USD',
      },
    });
    server.use(
      http.post(`${getBackendUrl()}/auth/reset-password`, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ status: true });
      }),
    );

    expect(
      await screen.findByRole('heading', { name: auth.passwordRecovery.reset.title }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('router-location')).toHaveTextContent(
      '/reset-password?token=one-time-reset-token',
    );

    await user.type(screen.getByLabelText(auth.passwordRecovery.reset.passwordLabel), 'newpass12');
    await user.type(
      screen.getByLabelText(auth.passwordRecovery.reset.confirmationLabel),
      'newpass12',
    );
    await user.click(screen.getByRole('button', { name: auth.passwordRecovery.reset.submit }));

    expect(
      await screen.findByRole('heading', { name: auth.entry.signIn.title }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('status', {
        name: auth.toast.passwordRecovery.reset.successTitle,
      }),
    ).toHaveTextContent(auth.passwordRecovery.signInNotice);
    expect(screen.getByTestId('router-location')).toHaveTextContent('/');
    expect(requestBody).toEqual({
      token: 'one-time-reset-token',
      newPassword: 'newpass12',
    });
    expect(sessionCache.get(queryClient)).toEqual({
      authenticated: false,
      user: null,
      ownerProfile: null,
    });
  });

  it('rejects mismatched passwords locally without making a request', async () => {
    const user = userEvent.setup();
    let requestCount = 0;
    server.use(
      http.post(`${getBackendUrl()}/auth/reset-password`, () => {
        requestCount += 1;
        return HttpResponse.json({ status: true });
      }),
    );
    renderResetRoute();

    await user.type(screen.getByLabelText(auth.passwordRecovery.reset.passwordLabel), 'newpass12');
    await user.type(
      screen.getByLabelText(auth.passwordRecovery.reset.confirmationLabel),
      'mismatch12',
    );
    await user.click(screen.getByRole('button', { name: auth.passwordRecovery.reset.submit }));

    expect(
      await screen.findByText(auth.validation[authValidationCode.authPasswordConfirmationMismatch]),
    ).toBeInTheDocument();
    expect(screen.getByTestId('router-location')).toHaveTextContent(
      '/reset-password?token=one-time-reset-token',
    );
    expect(requestCount).toBe(0);
  });

  it('shows an invalid-token API error in a toast and offers a new link', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${getBackendUrl()}/auth/reset-password`, () =>
        HttpResponse.json(
          { code: 'INVALID_TOKEN', message: 'Internal token diagnostic.' },
          { status: 400 },
        ),
      ),
    );
    renderResetRoute();

    await user.type(screen.getByLabelText(auth.passwordRecovery.reset.passwordLabel), 'newpass12');
    await user.type(
      screen.getByLabelText(auth.passwordRecovery.reset.confirmationLabel),
      'newpass12',
    );
    await user.click(screen.getByRole('button', { name: auth.passwordRecovery.reset.submit }));

    expect(
      await screen.findByRole('alert', {
        name: auth.toast.passwordRecovery.reset.invalidTitle,
      }),
    ).toHaveTextContent(auth.passwordRecovery.reset.invalidDescription);
    expect(
      screen.getByRole('link', { name: auth.passwordRecovery.reset.requestAnother }),
    ).toHaveAttribute('href', '/forgot-password');
    expect(screen.getByTestId('router-location')).toHaveTextContent(
      '/reset-password?token=one-time-reset-token',
    );
    expect(screen.queryByText('Internal token diagnostic.')).not.toBeInTheDocument();
  });
});
