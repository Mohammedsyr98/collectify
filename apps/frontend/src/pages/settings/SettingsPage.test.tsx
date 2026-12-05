import '@testing-library/jest-dom/vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { OwnerProfile, SessionResponse } from '@collectify/contracts';

import { sessionCache } from '@/entities/session';
import { createTestQueryClient } from '@/shared/test';
import { getBackendUrl } from '@/shared/api/http';
import { server } from '@/shared/test/server';

import { renderWithAppProviders } from '../../app/test/render';
import { SettingsPage } from './SettingsPage';

const originalProfile: OwnerProfile = {
  preferredLanguage: 'en',
  defaultCurrency: 'USD',
};

const originalSession: SessionResponse = {
  authenticated: true,
  user: {
    id: 'owner_123',
    email: 'owner@example.com',
    name: 'Owner',
  },
  ownerProfile: originalProfile,
};

function renderSettingsPage() {
  const queryClient = createTestQueryClient();
  sessionCache.setCurrent(queryClient, originalSession);

  return renderWithAppProviders(<SettingsPage ownerProfile={originalProfile} />, {
    initialEntries: ['/settings'],
    queryClient,
  });
}

describe('SettingsPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  afterEach(() => {
    cleanup();
  });

  it('saves both preferences together and applies the saved language after success', async () => {
    const user = userEvent.setup();
    let submittedBody: unknown;
    server.use(
      http.patch(`${getBackendUrl()}/owner/profile`, async ({ request }) => {
        submittedBody = await request.json();

        return HttpResponse.json({
          preferredLanguage: 'ar',
          defaultCurrency: 'EUR',
        });
      }),
    );

    const { queryClient } = renderSettingsPage();

    const languageSelect = await screen.findByLabelText('Interface language');
    const currencySelect = screen.getByLabelText('Default currency');
    const saveButton = screen.getByRole('button', { name: 'Save changes' });

    expect(languageSelect).toHaveValue('en');
    expect(currencySelect).toHaveValue('USD');
    expect(saveButton).toBeDisabled();

    await user.selectOptions(languageSelect, 'ar');
    await user.selectOptions(currencySelect, 'EUR');
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);

    expect(await screen.findByText('تم حفظ الإعدادات')).toBeInTheDocument();
    expect(submittedBody).toEqual({
      preferredLanguage: 'ar',
      defaultCurrency: 'EUR',
    });
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(window.localStorage.getItem('collectify.locale')).toBe('ar');
    expect(sessionCache.get(queryClient)).toMatchObject({
      authenticated: true,
      ownerProfile: {
        preferredLanguage: 'ar',
        defaultCurrency: 'EUR',
      },
    });
  });

  it('retains unsaved preferences and the current language when saving fails', async () => {
    const user = userEvent.setup();
    server.use(
      http.patch(`${getBackendUrl()}/owner/profile`, () =>
        HttpResponse.json({ message: 'Backend unavailable.' }, { status: 503 }),
      ),
    );

    renderSettingsPage();

    const languageSelect = await screen.findByLabelText('Interface language');
    const currencySelect = screen.getByLabelText('Default currency');

    await user.selectOptions(languageSelect, 'tr');
    await user.selectOptions(currencySelect, 'TRY');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save your settings. Try again.',
    );
    expect(languageSelect).toHaveValue('tr');
    expect(currencySelect).toHaveValue('TRY');
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
  });
});
