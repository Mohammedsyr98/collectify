import { useRef, useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useTranslation } from 'react-i18next';
import { paymentSchedulePageSize, type PaymentScheduleRow, type PaymentTarget } from '@collectify/contracts';

import { PaymentRecorder } from '@/features/payments';
import { useLocalization } from '@/shared/localization';
import { PaginationControls } from '@/shared/ui/pagination';
import { SearchField } from '@/shared/ui/search';

import { PaymentScheduleTable } from './PaymentScheduleTable';
import { usePaymentScheduleView } from './usePaymentScheduleView';

export function PaymentSchedulePage() {
  const { t } = useTranslation();
  const { locale, metadata } = useLocalization();
  const schedule = usePaymentScheduleView();
  const [paymentSession, setPaymentSession] = useState<{
    row: PaymentScheduleRow;
    returnFocusTarget: HTMLElement;
  } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const counts = schedule.counts;
  const isSummaryLoading = schedule.isLoadingRows || (!counts && !schedule.error);
  const summaryUnavailable = !counts && Boolean(schedule.error);
  const queueCount = counts ? counts.dueNow + counts.upcoming : undefined;
  const numberFormat = new Intl.NumberFormat(locale);
  const pageStart = schedule.totalItems === 0
    ? 0
    : (schedule.page - 1) * paymentSchedulePageSize + 1;
  const pageEnd = Math.min(schedule.page * paymentSchedulePageSize, schedule.totalItems);

  return (
    <main
      aria-label={t('payments.schedule.page.title')}
      className="flex h-screen min-h-0 flex-1 flex-col overflow-hidden bg-background px-6 py-5 text-foreground lg:px-10 lg:py-7"
    >
      <Tabs.Root
        className="mx-auto flex h-full min-h-0 w-full max-w-[1270px] flex-col"
        dir={metadata.direction}
        onValueChange={(nextPeriod) => {
          if (nextPeriod === 'dueNow' || nextPeriod === 'upcoming') {
            schedule.selectPeriod(nextPeriod);
          }
        }}
        value={schedule.period}
      >
        <header className="mb-5 grid shrink-0 gap-1">
          <p className="m-0 text-[0.65rem] font-black uppercase tracking-[0.14em] text-muted-foreground">
            {t('payments.schedule.page.eyebrow')}
          </p>
          <h1
            className="m-0 font-serif text-[2rem] font-medium leading-tight tracking-tight"
            ref={headingRef}
            tabIndex={-1}
          >
            {t('payments.schedule.page.title')}
          </h1>
          <p className="m-0 text-[0.78rem] text-muted-foreground">
            {t('payments.schedule.page.subtitle')}
          </p>
          <p aria-live="polite" className="sr-only" role="status">
            {!schedule.isLoadingRows && counts
              ? t('payments.schedule.list.resultsAnnouncement', {
                  count: schedule.totalItems,
                  period: schedule.period === 'dueNow'
                    ? t('payments.schedule.tabs.dueNow')
                    : t('payments.schedule.tabs.upcoming'),
                })
              : ''}
          </p>
        </header>

        <section
          aria-label={t('payments.schedule.summary.label')}
          className="mb-5 grid shrink-0 grid-cols-1 items-center rounded-md border border-border bg-card px-5 py-4 sm:grid-cols-[0.78fr_1.25fr_1fr] sm:px-6 sm:py-5"
        >
          <SummaryMetric
            count={queueCount}
            isLoading={isSummaryLoading}
            isUnavailable={summaryUnavailable}
            label={t('payments.schedule.summary.paymentQueue')}
            locale={locale}
            note={t('payments.schedule.summary.queueNote')}
            numberLabel={t('payments.schedule.summary.scheduledItems')}
          />
          <SummaryMetric
            count={counts?.dueNow}
            isLoading={isSummaryLoading}
            isUnavailable={summaryUnavailable}
            label={t('payments.schedule.summary.dueNow')}
            locale={locale}
            note={t('payments.schedule.summary.dueNowNote')}
            numberLabel={t('payments.schedule.summary.items')}
          />
          <SummaryMetric
            count={counts?.upcoming}
            isLoading={isSummaryLoading}
            isUnavailable={summaryUnavailable}
            label={t('payments.schedule.summary.upcoming')}
            locale={locale}
            note={t('payments.schedule.summary.upcomingNote')}
            numberLabel={t('payments.schedule.summary.items')}
          />
        </section>

        <p aria-live="polite" className="sr-only" role="status">
          {schedule.isFetching ? t('payments.schedule.list.loading') : ''}
        </p>
        <section
          aria-label={t('payments.schedule.table.label')}
          className="flex min-h-0 max-h-[568px] flex-1 flex-col overflow-hidden rounded-md border border-border bg-card"
        >
          <div className="grid min-h-[58px] shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-4 py-2.5 sm:px-[18px]">
            <SearchField
              ariaLabel={t('payments.schedule.filters.searchLabel')}
              className="min-w-0 w-full max-w-[360px]"
              onChange={schedule.search.onChange}
              placeholder={t('payments.schedule.filters.searchPlaceholder')}
              value={schedule.search.value}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Tabs.List
                aria-label={t('payments.schedule.tabs.label')}
                className="flex items-center gap-1"
              >
                <Tabs.Trigger className={periodTabClass} value="dueNow">
                  {t('payments.schedule.tabs.dueNow')}
                  {!schedule.isLoadingRows && counts ? ` (${numberFormat.format(counts.dueNow)})` : ''}
                </Tabs.Trigger>
                <Tabs.Trigger className={periodTabClass} value="upcoming">
                  {t('payments.schedule.tabs.upcoming')}
                  {!schedule.isLoadingRows && counts ? ` (${numberFormat.format(counts.upcoming)})` : ''}
                </Tabs.Trigger>
              </Tabs.List>
              <label className="relative inline-flex min-h-9 items-center">
                <span className="sr-only">{t('payments.schedule.filters.currencyLabel')}</span>
                <select
                  aria-label={t('payments.schedule.filters.currencyLabel')}
                  className="min-h-9 min-w-[112px] cursor-pointer appearance-none rounded-[5px] border border-border bg-card ps-3 pe-8 text-[0.72rem] font-semibold text-foreground outline-none transition focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                  onChange={(event) => schedule.selectCurrency(event.currentTarget.value as 'all' | 'TRY' | 'USD' | 'EUR')}
                  value={schedule.currency}
                >
                  <option value="all">{t('payments.schedule.filters.allCurrencies')}</option>
                  <option value="TRY">TRY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
                <span aria-hidden="true" className="pointer-events-none absolute end-3 text-[0.62rem] text-muted-foreground">⌄</span>
              </label>
            </div>
            <p aria-live="polite" className="m-0 justify-self-end text-end text-[0.65rem] text-muted-foreground">
              {!schedule.isLoadingRows && !schedule.error
                ? t('payments.schedule.list.range', {
                    count: numberFormat.format(schedule.totalItems),
                    from: numberFormat.format(pageStart),
                    to: numberFormat.format(pageEnd),
                  })
                : ''}
            </p>
          </div>

          <Tabs.Content
            aria-busy={schedule.isFetching || undefined}
            className="flex min-h-0 flex-1 flex-col overflow-hidden focus-visible:outline-none"
            value={schedule.period}
          >
            {schedule.error ? (
              <section
                aria-label={t('payments.schedule.list.error.title')}
                className="m-5 grid self-start gap-3 rounded-md border border-border bg-background p-5"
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
                  className="w-fit rounded-[5px] border border-border bg-card px-3 py-2 text-[0.78rem] font-extrabold text-foreground"
                  disabled={schedule.error.isRetrying}
                  onClick={() => void schedule.error?.retry()}
                  type="button"
                >
                  {t('errors.retry')}
                </button>
              </section>
            ) : schedule.isEmpty ? (
              <div className="grid min-h-[220px] flex-1 place-content-center justify-items-center gap-2 p-8 text-center">
                <p className="m-0 text-[0.9rem] font-bold text-muted-foreground">
                  {schedule.hasActiveFilters
                    ? t('payments.schedule.list.empty.filtered')
                    : schedule.period === 'dueNow'
                      ? t('payments.schedule.list.empty.dueNow')
                      : t('payments.schedule.list.empty.upcoming')}
                </p>
                {schedule.period === 'dueNow' && counts?.upcoming ? (
                  <button
                    className="mt-2 cursor-pointer border-0 bg-transparent p-1 text-[0.78rem] font-semibold text-primary underline underline-offset-2"
                    onClick={() => schedule.selectPeriod('upcoming')}
                    type="button"
                  >
                    {t('payments.schedule.list.empty.viewUpcoming', { count: counts.upcoming })}
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="min-h-0 flex-1">
                <PaymentScheduleTable
                  isLoading={schedule.isLoadingRows}
                  items={schedule.items}
                  onRecordPayment={(row, returnFocusTarget) =>
                    setPaymentSession({ row, returnFocusTarget })
                  }
                />
              </div>
            )}
          </Tabs.Content>

          {schedule.pagination.showsControls ? (
            <footer className="flex min-h-[52px] shrink-0 items-center justify-between gap-3 border-t border-border px-4 py-2.5 sm:px-[18px]">
              <span className="text-[0.68rem] text-muted-foreground">
                {t('payments.schedule.list.pagePosition', {
                  page: schedule.page,
                  totalPages: schedule.totalPages,
                })}
              </span>
              <div className="flex items-center gap-3">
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
                <span className="text-[0.68rem] tabular-nums text-muted-foreground">
                  {schedule.page} / {schedule.totalPages}
                </span>
              </div>
            </footer>
          ) : null}
        </section>
      </Tabs.Root>
      {paymentSession ? (
        <PaymentRecorder
          customerId={paymentSession.row.customerId}
          customerName={paymentSession.row.customerName}
          customerCode={paymentSession.row.customerCode}
          fallbackFocusTarget={headingRef.current}
          initialTarget={toPaymentTarget(paymentSession.row)}
          onClose={() => setPaymentSession(null)}
          returnFocusTarget={paymentSession.returnFocusTarget}
        />
      ) : null}
    </main>
  );
}

const periodTabClass = 'min-h-9 min-w-[108px] cursor-pointer border-0 border-b-2 border-transparent bg-transparent px-3 text-start text-[0.72rem] font-semibold text-muted-foreground transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 data-[state=active]:border-primary data-[state=active]:text-primary';

function SummaryMetric({
  count,
  isLoading,
  isUnavailable,
  label,
  locale,
  note,
  numberLabel,
}: {
  count: number | undefined;
  isLoading: boolean;
  isUnavailable: boolean;
  label: string;
  locale: string;
  note: string;
  numberLabel: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="border-b border-border py-3 sm:min-h-[84px] sm:border-b-0 sm:border-e sm:px-5 sm:py-0 first:sm:ps-0 last:sm:border-e-0">
      <p className="m-0 text-[0.62rem] font-black uppercase tracking-[0.09em] text-muted-foreground">
        {label}
      </p>
      <p className="m-0 mt-2 flex items-baseline gap-2">
        {isLoading ? (
          <span aria-label={t('payments.schedule.summary.loading')} className="h-8 w-12 animate-pulse rounded bg-muted" />
        ) : isUnavailable ? (
          <span className="text-[0.75rem] font-semibold text-muted-foreground">
            {t('payments.schedule.summary.unavailable')}
          </span>
        ) : (
          <>
            <span className="font-serif text-[2rem] leading-none tabular-nums">
              {new Intl.NumberFormat(locale).format(count ?? 0)}
            </span>
            <span className="text-[0.72rem] text-muted-foreground">{numberLabel}</span>
          </>
        )}
      </p>
      {!isLoading && !isUnavailable ? (
        <p className="m-0 mt-1 text-[0.65rem] text-muted-foreground">{note}</p>
      ) : null}
    </div>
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
