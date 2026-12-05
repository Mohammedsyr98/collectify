import '@testing-library/jest-dom/vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Route, Routes } from 'react-router';

import type {
  OwnerProfile,
  SessionResponse,
  UpdateOwnerProfileRequest,
} from '@collectify/contracts';

import { customerResources } from '@/features/customers';
import { debtResources } from '@/features/debts';
import { OwnerPreferencesForm, ownerPreferencesResources } from '@/features/owner-preferences';
import { paymentResources } from '@/features/payments';
import { useSessionQuery } from '@/entities/session';
import { getBackendUrl } from '@/shared/api';
import { renderWithAppProviders, server } from '@/shared/test';

import { customerDetailsResources, CustomerDetailsPage } from '..';
import { emptyDebtList } from './debtTestData';
import { customerMessages } from './customerDetailsTestMessages';
import { baseCustomer, resetCustomerTestEnvironment } from './customerDetailsTestData';

const originalProfile: OwnerProfile = {
  preferredLanguage: 'en',
  defaultCurrency: 'EUR',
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

const summaries = {
  EUR: {
    currency: 'EUR' as const,
    totalDebtAmount: '180.25',
    totalPaidAmount: '40.50',
    remainingAmount: '139.75',
  },
  USD: {
    currency: 'USD' as const,
    totalDebtAmount: '75.00',
    totalPaidAmount: '75.00',
    remainingAmount: '0.00',
  },
};
const ownerPreferenceMessages = ownerPreferencesResources.en.common.ownerPreferences;

function getProgressLabels(summary: HTMLElement) {
  return within(summary)
    .getAllByRole('progressbar')
    .map((progressbar) => progressbar.getAttribute('aria-label'));
}

function PreferencesWithCustomerDetails() {
  const { data: session } = useSessionQuery();
  const ownerProfile = session?.authenticated ? session.ownerProfile : null;

  if (!ownerProfile) {
    return null;
  }

  return (
    <>
      <OwnerPreferencesForm ownerProfile={ownerProfile} />
      <Routes>
        <Route
          element={<CustomerDetailsPage defaultCurrency={ownerProfile.defaultCurrency} />}
          path="/customers/:customerId"
        />
      </Routes>
    </>
  );
}

describe('CustomerDetailsPage owner preference refresh', () => {
  beforeEach(() => {
    resetCustomerTestEnvironment();
    server.use(
      http.get(`${getBackendUrl()}/customers/:customerId/debts`, () =>
        HttpResponse.json(emptyDebtList),
      ),
    );
  });

  afterEach(() => {
    cleanup();
  });

  it('shows the new preferred currency first after saving owner preferences', async () => {
    const user = userEvent.setup();
    let savedProfile = originalProfile;
    server.use(
      http.get(`${getBackendUrl()}/session`, () => HttpResponse.json(originalSession)),
      http.get(`${getBackendUrl()}/customers/:customerId`, () =>
        HttpResponse.json({
          ...baseCustomer,
          financialSummary:
            savedProfile.defaultCurrency === 'USD'
              ? [summaries.USD, summaries.EUR]
              : [summaries.EUR, summaries.USD],
        }),
      ),
      http.patch(`${getBackendUrl()}/owner/profile`, async ({ request }) => {
        savedProfile = (await request.json()) as UpdateOwnerProfileRequest;

        return HttpResponse.json(savedProfile);
      }),
    );

    renderWithAppProviders(<PreferencesWithCustomerDetails />, {
      initialEntries: [`/customers/${baseCustomer.id}`],
      resources: [
        customerResources,
        debtResources,
        ownerPreferencesResources,
        paymentResources,
        customerDetailsResources,
      ],
    });

    const summary = await screen.findByRole('region', {
      name: customerMessages.details.financialSummary,
    });
    expect(getProgressLabels(summary)).toEqual([
      customerMessages.details.paymentProgress.replace('{{currency}}', 'EUR'),
      customerMessages.details.paymentProgress.replace('{{currency}}', 'USD'),
    ]);

    await user.selectOptions(
      screen.getByLabelText(ownerPreferenceMessages.currency.label),
      'USD',
    );
    await user.click(
      screen.getByRole('button', { name: ownerPreferenceMessages.save.button }),
    );

    await waitFor(() => {
      expect(getProgressLabels(summary)).toEqual([
        customerMessages.details.paymentProgress.replace('{{currency}}', 'USD'),
        customerMessages.details.paymentProgress.replace('{{currency}}', 'EUR'),
      ]);
    });
  });
});
