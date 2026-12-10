import '@testing-library/jest-dom/vitest';
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithAppProviders } from './render';

import { CustomerTable } from '../list/CustomerTable';
import { customerDirectoryResources } from '../localization/resources';
import {
  customerList,
  financialCustomer,
  resetCustomerDirectoryTestEnvironment,
} from './customerDirectoryTestData';

const customerMessages = customerDirectoryResources.en.common.customerDirectory;
describe('CustomerTable', () => {
  beforeEach(() => {
    resetCustomerDirectoryTestEnvironment();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders customer directory columns and identity cells', () => {
    renderWithAppProviders(
      <CustomerTable
        customers={customerList.items}
        onEditCustomer={vi.fn()}
        onPrefetchEditCustomer={vi.fn()}
      />,
    );

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual([
      customerMessages.list.columns.name,
      customerMessages.list.columns.code,
      customerMessages.list.columns.phone,
      customerMessages.list.columns.remainingDebt,
      customerMessages.list.columns.overdueAmount,
      customerMessages.list.columns.actions,
    ]);

    expect(screen.getByRole('cell', { name: 'Acme Market' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'ACME-001' })).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: '+90 555 123 45 67' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: 'North Star Cafe' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'NSC-002' })).toBeInTheDocument();
    expect(
      screen.getByRole('cell', { name: '+90 555 456 78 90' }),
    ).toBeInTheDocument();
  });

  it('renders all financial currencies inline and a settled state for zero balances', () => {
    renderWithAppProviders(
      <CustomerTable
        customers={[financialCustomer, customerList.items[0]]}
        onEditCustomer={vi.fn()}
        onPrefetchEditCustomer={vi.fn()}
      />,
    );

    const financialRow = screen.getByRole('row', { name: /South Ledger/ });
    expect(within(financialRow).getAllByText('EUR')).toHaveLength(1);
    expect(within(financialRow).getAllByText('TRY')).toHaveLength(2);
    expect(within(financialRow).getByText(/125\.50/)).toBeInTheDocument();
    expect(within(financialRow).getByText(/5\.00/)).toBeInTheDocument();

    const emptyFinancialRow = screen.getByRole('row', { name: /Acme Market/ });
    expect(
      within(emptyFinancialRow).getByText(customerMessages.list.settled),
    ).toBeInTheDocument();
    expect(
      within(emptyFinancialRow).getByText('—'),
    ).toBeInTheDocument();
  });

  it('renders decorative skeleton rows in loading mode', () => {
    renderWithAppProviders(
      <CustomerTable
        customers={customerList.items}
        isLoading
        onEditCustomer={vi.fn()}
        onPrefetchEditCustomer={vi.fn()}
      />,
    );

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByRole('columnheader', { name: customerMessages.list.columns.name }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Acme Market' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('customer-table-skeleton-row')).toHaveLength(6);
  });
});
