import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

import type { PaymentScheduleRow } from '@collectify/contracts';

import { formatDateOnly, useLocalization } from '@/shared/localization';

type PaymentScheduleTableProps = {
  isLoading: boolean;
  items: readonly PaymentScheduleRow[];
  onRecordPayment: (row: PaymentScheduleRow, returnFocusTarget: HTMLButtonElement) => void;
};

const skeletonRows = Array.from({ length: 6 }, (_, index) => index);
const skeletonCellWidths = ['w-36', 'w-40', 'w-24', 'w-28', 'w-24'];

export function PaymentScheduleTable({
  isLoading,
  items,
  onRecordPayment,
}: PaymentScheduleTableProps) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const columns = [
    t('payments.schedule.table.columns.customer'),
    t('payments.schedule.table.columns.debt'),
    t('payments.schedule.table.columns.dueDate'),
    t('payments.schedule.table.columns.remaining'),
    t('payments.schedule.table.columns.actions'),
  ];

  return (
    <div className="h-full min-h-0 overflow-auto">
      <table
        aria-busy={isLoading ? true : undefined}
        aria-label={t('payments.schedule.table.label')}
        className="min-w-[880px] w-full table-fixed border-collapse text-start text-[0.78rem]"
      >
        <colgroup>
          <col className="w-[22%]" />
          <col className="w-[27%]" />
          <col className="w-[18%]" />
          <col className="w-[19%]" />
          <col className="w-[14%]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-muted text-muted-foreground">
          <tr>
            {columns.map((column, index) => (
              <th
                className={`whitespace-nowrap border-b border-border px-4 py-3 text-[0.68rem] font-black uppercase tracking-[0.08em] ${index > 2 ? 'text-end' : 'text-start'}`}
                key={column}
                scope="col"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading
            ? skeletonRows.map((rowIndex) => (
                <tr
                  aria-hidden="true"
                  className="h-[68px] border-b border-border/70 last:border-b-0"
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
                <tr className="h-[68px] border-b border-border/70 transition-colors hover:bg-muted/40 last:border-b-0" key={item.scheduleItemId}>
                  <td className="px-4 py-3 font-medium text-muted-foreground">
                    <div className="grid min-w-0 gap-0.5">
                      <Link
                        className="w-fit max-w-full truncate text-[0.82rem] font-bold text-foreground no-underline hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                        to={`/customers/${encodeURIComponent(item.customerId)}`}
                      >
                        {item.customerName}
                      </Link>
                      <span className="max-w-full truncate text-[0.7rem] font-normal text-muted-foreground">
                        {item.customerCode} <span aria-hidden="true">·</span> {item.customerPhoneNumber}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-muted-foreground">
                    <div className="grid min-w-0 gap-0.5">
                      <span className="max-w-full truncate text-[0.78rem] font-semibold text-foreground">
                        {item.debtDescription}
                      </span>
                      <span className="text-[0.7rem] text-muted-foreground">
                        {paymentPlanLabel(item.plan, t)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-muted-foreground">
                    <div className="grid gap-0.5">
                      <time className="text-foreground" dateTime={item.dueDate}>
                        {formatDateOnly(item.dueDate, locale)}
                      </time>
                      <span className={`text-[0.7rem] font-semibold ${timingClass(item.timing)}`}>
                        {timingLabel(item.timing, t)}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <div className="grid justify-items-end gap-0.5">
                      <span className="whitespace-nowrap text-[0.82rem] font-bold tabular-nums text-foreground">
                        <span className="me-1.5 text-[0.65rem] font-semibold text-muted-foreground">
                          {item.currency}
                        </span>
                        {formatAmount(item.remainingAmount, locale)}
                      </span>
                      {item.paymentState === 'partiallyPaid' ? (
                        <span className="whitespace-nowrap text-[0.66rem] text-muted-foreground">
                          {t('payments.schedule.table.partialPayment', {
                            paid: formatAmount(item.paidAmount, locale),
                            target: formatAmount(item.amount, locale),
                          })}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      aria-label={t('payments.schedule.table.actions.recordPaymentFor', {
                        customerName: item.customerName,
                        debtDescription: item.debtDescription,
                        plan: paymentPlanLabel(item.plan, t),
                      })}
                      className="cursor-pointer rounded-sm border-0 bg-transparent px-1 py-1 text-[0.76rem] font-bold text-primary transition hover:font-extrabold hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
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
  );
}

function timingClass(timing: PaymentScheduleRow['timing']) {
  if (timing === 'overdue') return 'text-destructive';
  if (timing === 'dueToday') return 'text-foreground';
  return 'text-muted-foreground';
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

function formatAmount(value: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value as unknown as number);
}
