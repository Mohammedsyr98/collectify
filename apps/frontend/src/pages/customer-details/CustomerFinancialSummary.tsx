import { useTranslation } from 'react-i18next';

import type { CustomerCurrencySummary } from '@collectify/contracts';

import { useLocalization } from '@/shared/localization';
import { formatCustomerDetailsAmount } from './formatCustomerDetailsAmount';

export function CustomerFinancialSummary({ summaries }: { summaries: CustomerCurrencySummary[] }) {
  const { t } = useTranslation();
  const { locale } = useLocalization();

  return (
    <section
      aria-label={t('customers.details.financialSummary')}
      className="customer-summary-band rounded-md border border-border bg-card"
    >
      {summaries.length === 0 ? (
        <p className="m-0 p-4 text-[0.82rem] font-semibold text-muted-foreground">
          {t('customers.details.noFinancialActivity')}
        </p>
      ) : (
        summaries.map((summary) => (
          <div className="customer-currency-summary" key={summary.currency}>
            <span className="customer-currency-heading">{summary.currency}</span>
            <div className="customer-summary-metrics">
              <SummaryMetric
                label={t('customers.details.totalDebt')}
                value={formatCustomerDetailsAmount(
                  summary.totalDebtAmount,
                  summary.currency,
                  locale,
                )}
              />
              <SummaryMetric
                label={t('customers.details.totalPaid')}
                value={formatCustomerDetailsAmount(
                  summary.totalPaidAmount,
                  summary.currency,
                  locale,
                )}
              />
              <SummaryMetric
                emphasized
                label={t('customers.details.balance')}
                value={formatCustomerDetailsAmount(
                  summary.remainingAmount,
                  summary.currency,
                  locale,
                )}
              />
            </div>
          </div>
        ))
      )}
    </section>
  );
}

function SummaryMetric({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div className={`customer-summary-metric${emphasized ? ' is-emphasized' : ''}`}>
      <span>{label}</span>
      <bdi dir="ltr">{value}</bdi>
    </div>
  );
}
