import '@testing-library/jest-dom/vitest';
import { cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithAppProviders } from './render';

import { CustomerActionsCell } from '../list/CustomerActionsCell';
import { customerDirectoryResources } from '../localization/resources';
import { resetCustomerDirectoryTestEnvironment } from './customerDirectoryTestData';

const editLabel = customerDirectoryResources.en.common.customerDirectory.list.actions.editAriaLabel;

describe('CustomerActionsCell', () => {
  beforeEach(() => resetCustomerDirectoryTestEnvironment());
  afterEach(() => cleanup());

  it('opens edit from the quiet action and retains its button as the focus target', async () => {
    const user = userEvent.setup();
    const onEditCustomer = vi.fn();
    const onPrefetchEditCustomer = vi.fn();
    renderWithAppProviders(
      <CustomerActionsCell
        customerId="customer_456"
        onEditCustomer={onEditCustomer}
        onPrefetchEditCustomer={onPrefetchEditCustomer}
      />,
    );
    const editButton = screen.getByRole('button', { name: editLabel });
    expect(editButton).toHaveTextContent('Edit');

    await user.click(editButton);

    expect(onEditCustomer).toHaveBeenCalledExactlyOnceWith('customer_456', editButton);
    expect(onPrefetchEditCustomer).toHaveBeenCalledWith('customer_456');
  });
});
