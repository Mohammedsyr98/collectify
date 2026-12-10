import '@testing-library/jest-dom/vitest';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { renderWithAppProviders } from './render';

import { CurrencyBalancesCell } from '../list/CurrencyBalancesCell';
import {
  customerList,
  financialCustomer,
  resetCustomerDirectoryTestEnvironment,
} from './customerDirectoryTestData';

describe('CurrencyBalancesCell', () => {
  beforeEach(() => resetCustomerDirectoryTestEnvironment());
  afterEach(() => cleanup());

  it('shows a settled state when all remaining balances are zero', () => {
    renderWithAppProviders(
      <CurrencyBalancesCell customer={customerList.items[0]} locale="en" variant="remainingDebt" />,
    );

    expect(screen.getByText('Settled')).toBeInTheDocument();
  });

  it('shows nonzero balances inline by currency and omits zero values', () => {
    renderWithAppProviders(
      <CurrencyBalancesCell customer={financialCustomer} locale="en" variant="overdueAmount" />,
    );

    expect(screen.getByText('USD')).toBeInTheDocument();
    expect(screen.getByText(/5\.00/)).toBeInTheDocument();
    expect(screen.getByText('TRY')).toBeInTheDocument();
    expect(screen.getByText(/2\.00/)).toBeInTheDocument();
    expect(screen.queryByText('EUR')).not.toBeInTheDocument();
  });
});
