import { useRef, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useTranslation } from 'react-i18next';
import type { PaymentScheduleRow, PaymentTarget } from '@collectify/contracts';

import { PaymentRecorder } from '@/features/payments';
import { useLocalization } from '@/shared/localization';
import { PaginationControls } from '@/shared/ui/pagination';
import { SearchField } from '@/shared/ui/search';
import { SegmentedControl } from '@/shared/ui/segmented-control';

import { PaymentScheduleTable } from './PaymentScheduleTable';
import { usePaymentScheduleView } from './usePaymentScheduleView';

export function PaymentSchedulePage() {
  const { t } = useTranslation();
  const { metadata } = useLocalization();
  const schedule = usePaymentScheduleView();
  const [paymentSession, setPaymentSession] = useState<{
    row: PaymentScheduleRow;
    returnFocusTarget: HTMLElement;
  } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dueNowCount = schedule.counts?.dueNow;
  const upcomingCount = schedule.counts?.upcoming;

  return (
    <main
      aria-label={t('payments.schedule.page.title')}
      className="h-screen min-h-0 flex-1 overflow-hidden bg-background p-6 text-foreground"
    >
      <Tabs.Root
        className="contents"
        dir={metadata.direction}
        onValueChange={(nextPeriod) => {
          if (nextPeriod === 'dueNow' || nextPeriod === 'upcoming') {
            schedule.selectPeriod(nextPeriod);
          }
        }}
        value={schedule.period}
      >
        <div className="mx-auto grid h-full min-h-0 w-full max-w-6xl grid-rows-[auto_auto_auto_minmax(0,1fr)_auto] gap-5">
          <header className="grid gap-1">
            <h1
              className="m-0 text-[1.65rem] font-black leading-tight tracking-normal"
              ref={headingRef}
              tabIndex={-1}
            >
              {t('payments.schedule.page.title')}
            </h1>
            <p className="m-0 text-[0.86rem] text-muted-foreground">
              {t('payments.schedule.page.subtitle')}
            </p>
            <p aria-live="polite" className="sr-only" role="status">
              {!schedule.isLoadingRows && schedule.counts
                ? t('payments.schedule.list.resultsAnnouncement', {
                    count: schedule.totalItems,
                    period: schedule.period === 'dueNow'
                      ? t('payments.schedule.tabs.dueNow')
                      : t('payments.schedule.tabs.upcoming'),
                  })
                : ''}
            </p>
          </header>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(18rem,auto)] sm:items-end">
            <SearchField
              ariaLabel={t('payments.schedule.filters.searchLabel')}
              className="max-w-2xl"
              onChange={schedule.search.onChange}
              placeholder={t('payments.schedule.filters.searchPlaceholder')}
              value={schedule.search.value}
            />
            <div className="grid gap-1.5">
              <span className="text-[0.72rem] font-bold text-muted-foreground">
                {t('payments.schedule.filters.currencyLabel')}
              </span>
              <SegmentedControl
                ariaLabel={t('payments.schedule.filters.currencyLabel')}
                onChange={schedule.selectCurrency}
                options={[
                  { label: t('payments.schedule.filters.allCurrencies'), value: 'all' },
                  { label: 'TRY', value: 'TRY' },
                  { label: 'USD', value: 'USD' },
                  { label: 'EUR', value: 'EUR' },
                ]}
                value={schedule.currency}
              />
            </div>
          </div>

          <Tabs.List aria-label={t('payments.schedule.tabs.label')} className="flex gap-2">
            <Tabs.Trigger
              className="min-h-10 rounded-[5px] border px-4 text-[0.78rem] font-extrabold transition data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:border-border data-[state=inactive]:bg-card data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted data-[state=inactive]:hover:text-foreground"
              value="dueNow"
            >
              {t('payments.schedule.tabs.dueNow')}
              {dueNowCount === undefined ? null : ` (${dueNowCount})`}
            </Tabs.Trigger>
            <Tabs.Trigger
              className="min-h-10 rounded-[5px] border px-4 text-[0.78rem] font-extrabold transition data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:border-border data-[state=inactive]:bg-card data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted data-[state=inactive]:hover:text-foreground"
              value="upcoming"
            >
              {t('payments.schedule.tabs.upcoming')}
              {upcomingCount === undefined ? null : ` (${upcomingCount})`}
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content
            aria-busy={schedule.isFetching || undefined}
            className="min-h-0 overflow-hidden"
            value={schedule.period}
          >
            {schedule.error ? (
              <section
                aria-label={t('payments.schedule.list.error.title')}
                className="grid self-start gap-3 rounded-md border border-border bg-card p-5"
                role="alert"
              >
                <div className="grid gap-1">
                  <h2 className="m-0 text-[1rem] font-black tracking-normal">
                    {t('payments.schedule.list.error.title')}
                  </h2>
                  <p className="m-0 text-[0.86rem] text-muted-foreground">
                    {t('errors.genericDescription')}
                  </p>
                </div>
                <button
                  className="w-fit rounded-[5px] border border-border bg-background px-3 py-2 text-[0.78rem] font-extrabold text-foreground"
                  disabled={schedule.error.isRetrying}
                  onClick={() => {
                    void schedule.error?.retry();
                  }}
                  type="button"
                >
                  {t('errors.retry')}
                </button>
              </section>
            ) : null}

            {schedule.isEmpty ? (
              <section className="self-start rounded-md border border-dashed border-border bg-card p-8 text-center">
                <p className="m-0 text-[0.9rem] font-bold text-muted-foreground">
                  {schedule.hasActiveFilters
                    ? t('payments.schedule.list.empty.filtered')
                    : schedule.period === 'dueNow'
                      ? t('payments.schedule.list.empty.dueNow')
                      : t('payments.schedule.list.empty.upcoming')}
                </p>
                {schedule.period === 'dueNow' && upcomingCount ? (
                  <button
                    className="mt-4 rounded-[5px] border border-border bg-background px-3 py-2 text-[0.78rem] font-extrabold text-foreground"
                    onClick={() => schedule.selectPeriod('upcoming')}
                    type="button"
                  >
                    {t('payments.schedule.list.empty.viewUpcoming', { count: upcomingCount })}
                  </button>
                ) : null}
              </section>
            ) : null}

            {!schedule.isEmpty && !schedule.error ? (
              <div className="h-full min-h-0 transition-opacity">
                {schedule.isFetching ? (
                  <p className="sr-only" role="status">
                    {t('payments.schedule.list.loading')}
                  </p>
                ) : null}
                <PaymentScheduleTable
                  isLoading={schedule.isLoadingRows}
                  items={schedule.items}
                  onRecordPayment={(row, returnFocusTarget) =>
                    setPaymentSession({ row, returnFocusTarget })
                  }
                />
              </div>
            ) : null}
          </Tabs.Content>

          {schedule.pagination.showsControls ? (
            <PaginationControls
              ariaLabel={t('payments.schedule.list.pagination.label')}
              canMoveToNextPage={schedule.pagination.canMoveToNextPage}
              canMoveToPreviousPage={schedule.pagination.canMoveToPreviousPage}
              isDisabled={schedule.isFetching}
              nextPageLabel={t('payments.schedule.list.pagination.nextPage')}
              onNextPage={schedule.pagination.moveToNextPage}
              onPreviousPage={schedule.pagination.moveToPreviousPage}
              previousPageLabel={t('payments.schedule.list.pagination.previousPage')}
            />
          ) : null}
        </div>
      </Tabs.Root>
      {paymentSession ? (
        <PaymentRecorder
          customerId={paymentSession.row.customerId}
          customerName={paymentSession.row.customerName}
          fallbackFocusTarget={headingRef.current}
          initialTarget={toPaymentTarget(paymentSession.row)}
          onClose={() => setPaymentSession(null)}
          returnFocusTarget={paymentSession.returnFocusTarget}
        />
      ) : null}
    </main>
  );
}

function toPaymentTarget(row: PaymentScheduleRow): PaymentTarget {
  return {
    scheduleItemId: row.scheduleItemId,
    debtId: row.debtId,
    debtDescription: row.debtDescription,
    debtVersion: row.debtVersion,
    currency: row.currency,
    plan: row.plan,
    amount: row.amount,
    availableToPayAmount: row.remainingAmount,
    dueDate: row.dueDate,
    timing: row.timing,
    paymentState: row.paymentState,
  };
}
