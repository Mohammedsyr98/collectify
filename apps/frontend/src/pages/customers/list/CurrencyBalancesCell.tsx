import { useTranslation } from 'react-i18next';

import type { CustomerListItem } from '@collectify/contracts';

import { formatCustomerAmount } from '../formatCustomerAmount';

type CurrencyBalanceVariant = 'overdueAmount' | 'remainingDebt';

export function CurrencyBalancesCell({
  customer,
  locale,
  variant,
}: {
  customer: CustomerListItem;
  locale: string;
  variant: CurrencyBalanceVariant;
}) {
  const { t } = useTranslation();
  const amountKey = variant === 'remainingDebt' ? 'remainingAmount' : 'overdueAmount';
  const balances = customer.financialSummary.balancesByCurrency.filter(
    (balance) => Number(balance[amountKey]) !== 0,
  );

  if (balances.length === 0) {
    return (
      <span className={variant === 'remainingDebt' ? 'text-muted-foreground' : ''}>
        {variant === 'remainingDebt'
          ? t('customerDirectory.list.settled')
          : '—'}
      </span>
    );
  }

  return (
    <span className="inline-grid justify-items-end gap-y-0.5 tabular-nums">
      {balances.map((balance) => (
        <span
          className={`inline-flex items-baseline gap-1.5 ${variant === 'overdueAmount' ? 'font-semibold text-destructive' : 'font-semibold text-foreground'}`}
          key={balance.currency}
        >
          <span className="text-[0.68rem] font-bold text-muted-foreground">
            {balance.currency}
          </span>
          <span>{formatCustomerAmount(balance[amountKey], locale)}</span>
        </span>
      ))}
    </span>
  );
}
