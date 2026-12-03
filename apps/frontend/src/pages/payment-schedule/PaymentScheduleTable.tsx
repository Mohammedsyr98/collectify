import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

import type { PaymentScheduleRow } from '@collectify/contracts';

import {
  formatCurrencyAmount,
  formatDateOnly,
  useLocalization,
} from '@/shared/localization';

type PaymentScheduleTableProps = {
  isLoading: boolean;
  items: readonly PaymentScheduleRow[];
  onRecordPayment: (row: PaymentScheduleRow, returnFocusTarget: HTMLButtonElement) => void;
};

const skeletonRows = Array.from({ length: 6 }, (_, index) => index);
const skeletonCellWidths = ['w-36', 'w-32', 'w-24', 'w-28', 'w-24', 'w-24', 'w-24', 'w-28'];

export function PaymentScheduleTable({
  isLoading,
  items,
  onRecordPayment,
}: PaymentScheduleTableProps) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const headers = [
    t('payments.schedule.table.columns.customer'),
    t('payments.schedule.table.columns.debt'),
    t('payments.schedule.table.columns.plan'),
    t('payments.schedule.table.columns.dueDate'),
    t('payments.schedule.table.columns.amount'),
    t('payments.schedule.table.columns.paid'),
    t('payments.schedule.table.columns.remaining'),
    t('payments.schedule.table.columns.actions'),
  ];

  return (
    <section className="h-full min-h-0 overflow-hidden rounded-md border border-border bg-card">
      <div className="h-full overflow-auto">
        <table
          aria-busy={isLoading ? true : undefined}
          aria-label={t('payments.schedule.table.label')}
          className="min-w-full border-collapse text-start text-[0.84rem]"
        >
          <thead className="sticky top-0 z-10 bg-muted text-muted-foreground">
            <tr>
              {headers.map((header) => (
                <th
                  className="whitespace-nowrap border-b border-border px-4 py-3 text-start text-[0.68rem] font-black uppercase"
                  key={header}
                  scope="col"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? skeletonRows.map((rowIndex) => (
                  <tr
                    aria-hidden="true"
                    className="border-b border-border last:border-b-0"
                    data-testid="payment-schedule-skeleton-row"
                    key={rowIndex}
                  >
                    {skeletonCellWidths.map((widthClass, cellIndex) => (
                      <td className="whitespace-nowrap px-4 py-3" key={cellIndex}>
                        <span
                          className={`block h-4 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse ${widthClass}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : items.map((item) => (
                  <tr className="border-b border-border last:border-b-0" key={item.scheduleItemId}>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      <Link
                        className="text-primary underline-offset-2 hover:underline"
                        to={`/customers/${encodeURIComponent(item.customerId)}`}
                      >
                        {item.customerName}
                      </Link>
                      <span className="ms-2 text-xs font-semibold text-muted-foreground">
                        {item.customerCode}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      {item.debtDescription}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      {paymentPlanLabel(item.plan, t)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      <span>{formatDateOnly(item.dueDate, locale)}</span>
                      <span className="ms-2 text-xs font-semibold text-muted-foreground">
                        {timingLabel(item.timing, t)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      {formatCurrencyAmount(item.amount, item.currency, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold">
                      {formatCurrencyAmount(item.paidAmount, item.currency, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-black">
                      {formatCurrencyAmount(item.remainingAmount, item.currency, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <button
                        aria-label={t('payments.schedule.table.actions.recordPaymentFor', {
                          customerName: item.customerName,
                          debtDescription: item.debtDescription,
                          plan: paymentPlanLabel(item.plan, t),
                        })}
                        className="cursor-pointer rounded-[5px] border border-border bg-background px-3 py-2 text-[0.76rem] font-extrabold text-foreground transition hover:bg-muted"
                        onClick={(event) => onRecordPayment(item, event.currentTarget)}
                        type="button"
                      >
                        {t('payments.schedule.table.actions.recordPayment')}
                      </button>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function timingLabel(
  timing: PaymentScheduleRow['timing'],
  t: ReturnType<typeof useTranslation>['t'],
) {
  switch (timing) {
    case 'overdue':
      return t('payments.schedule.table.timing.overdue');
    case 'dueToday':
      return t('payments.schedule.table.timing.dueToday');
    default:
      return t('payments.schedule.table.timing.upcoming');
  }
}

function paymentPlanLabel(
  plan: PaymentScheduleRow['plan'],
  t: ReturnType<typeof useTranslation>['t'],
) {
  return plan.type === 'onePayment'
    ? t('payments.schedule.table.plan.onePayment')
    : t('payments.schedule.table.plan.installment', { position: plan.position });
}
