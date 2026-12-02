import { useRef, type KeyboardEvent, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { paymentSchedulePageSize } from '@collectify/contracts';

import { PaginationControls } from '@/shared/ui/pagination';

import { PaymentScheduleTable } from './PaymentScheduleTable';
import { usePaymentScheduleView } from './usePaymentScheduleView';

export function PaymentSchedulePage() {
  const { t } = useTranslation();
  const schedule = usePaymentScheduleView();
  const dueNowTabRef = useRef<HTMLButtonElement>(null);
  const upcomingTabRef = useRef<HTMLButtonElement>(null);
  const dueNowCount = schedule.counts?.dueNow;
  const upcomingCount = schedule.counts?.upcoming;
  const rangeStart = schedule.pagination.totalItems === 0
    ? 0
    : (schedule.pagination.page - 1) * paymentSchedulePageSize + 1;
  const rangeEnd = Math.min(
    schedule.pagination.page * paymentSchedulePageSize,
    schedule.pagination.totalItems,
  );
  const selectedTabId = `payment-schedule-${schedule.period}-tab`;

  const handlePeriodTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentPeriod: 'dueNow' | 'upcoming',
  ) => {
    let nextPeriod: 'dueNow' | 'upcoming' | undefined;

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      nextPeriod = currentPeriod === 'dueNow' ? 'upcoming' : 'dueNow';
    } else if (event.key === 'Home') {
      nextPeriod = 'dueNow';
    } else if (event.key === 'End') {
      nextPeriod = 'upcoming';
    }

    if (!nextPeriod) return;

    event.preventDefault();
    const nextTabRef = nextPeriod === 'dueNow' ? dueNowTabRef : upcomingTabRef;
    nextTabRef.current?.focus();
    schedule.selectPeriod(nextPeriod);
  };

  return (
    <main
      aria-label={t('payments.schedule.page.title')}
      className="h-screen min-h-0 flex-1 overflow-hidden bg-background p-6 text-foreground"
    >
      <div className="mx-auto grid h-full min-h-0 w-full max-w-6xl grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-5">
        <header className="grid gap-1">
          <h1 className="m-0 text-[1.65rem] font-black leading-tight tracking-normal">
            {t('payments.schedule.page.title')}
          </h1>
          <p className="m-0 text-[0.86rem] text-muted-foreground">
            {t('payments.schedule.page.subtitle')}
          </p>
          <p aria-live="polite" className="sr-only" role="status">
            {!schedule.isLoadingRows && schedule.counts
              ? t('payments.schedule.list.resultsAnnouncement', {
                  count: schedule.pagination.totalItems,
                  period: schedule.period === 'dueNow'
                    ? t('payments.schedule.tabs.dueNow')
                    : t('payments.schedule.tabs.upcoming'),
                })
              : ''}
          </p>
        </header>

        <div aria-label={t('payments.schedule.tabs.label')} className="flex gap-2" role="tablist">
          <PeriodTab
            buttonRef={dueNowTabRef}
            count={dueNowCount}
            id="payment-schedule-dueNow-tab"
            isSelected={schedule.period === 'dueNow'}
            label={t('payments.schedule.tabs.dueNow')}
            onClick={() => schedule.selectPeriod('dueNow')}
            onKeyDown={(event) => handlePeriodTabKeyDown(event, 'dueNow')}
          />
          <PeriodTab
            buttonRef={upcomingTabRef}
            count={upcomingCount}
            id="payment-schedule-upcoming-tab"
            isSelected={schedule.period === 'upcoming'}
            label={t('payments.schedule.tabs.upcoming')}
            onClick={() => schedule.selectPeriod('upcoming')}
            onKeyDown={(event) => handlePeriodTabKeyDown(event, 'upcoming')}
          />
        </div>

        <section
          aria-labelledby={selectedTabId}
          className="min-h-0 overflow-hidden"
          id="payment-schedule-panel"
          role="tabpanel"
        >
          {schedule.status.kind === 'error' ? (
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
                disabled={schedule.status.isRetrying}
                onClick={() => {
                  if (schedule.status.kind === 'error') {
                    void schedule.status.retry();
                  }
                }}
                type="button"
              >
                {t('errors.retry')}
              </button>
            </section>
          ) : null}

          {schedule.status.kind === 'empty' ? (
            <section className="self-start rounded-md border border-dashed border-border bg-card p-8 text-center">
              <p className="m-0 text-[0.9rem] font-bold text-muted-foreground">
                {schedule.period === 'dueNow'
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

          {schedule.status.kind !== 'error' || schedule.items.length > 0 ? (
            schedule.status.kind === 'empty' ? null : (
              <div className="h-full min-h-0 transition-opacity">
                {schedule.isLoadingRows ? (
                  <p className="sr-only" role="status">
                    {t('payments.schedule.list.loading')}
                  </p>
                ) : null}
                <PaymentScheduleTable isLoading={schedule.isLoadingRows} items={schedule.items} />
              </div>
            )
          ) : null}
        </section>

        {schedule.pagination.totalItems > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 text-[0.78rem] font-semibold text-muted-foreground">
              {t('payments.schedule.list.pagination.range', {
                start: rangeStart,
                end: rangeEnd,
                total: schedule.pagination.totalItems,
              })}
            </p>
            {schedule.pagination.showsControls ? (
              <PaginationControls
                ariaLabel={t('payments.schedule.list.pagination.label')}
                canMoveToNextPage={schedule.pagination.canMoveToNextPage}
                canMoveToPreviousPage={schedule.pagination.canMoveToPreviousPage}
                currentPage={schedule.pagination.page}
                isDisabled={schedule.isLoadingRows}
                nextPageLabel={t('payments.schedule.list.pagination.nextPage')}
                onNextPage={schedule.pagination.moveToNextPage}
                onPageChange={schedule.pagination.moveToPage}
                onPreviousPage={schedule.pagination.moveToPreviousPage}
                pageLabel={(page) => t('payments.schedule.list.pagination.page', { page })}
                previousPageLabel={t('payments.schedule.list.pagination.previousPage')}
                totalPages={schedule.pagination.totalPages}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </main>
  );
}

function PeriodTab({
  buttonRef,
  count,
  id,
  isSelected,
  label,
  onClick,
  onKeyDown,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  count: number | undefined;
  id: string;
  isSelected: boolean;
  label: string;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      aria-controls="payment-schedule-panel"
      aria-selected={isSelected}
      className={[
        'min-h-10 rounded-[5px] border px-4 text-[0.78rem] font-extrabold transition',
        isSelected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
      ].join(' ')}
      id={id}
      onClick={onClick}
      onKeyDown={onKeyDown}
      ref={buttonRef}
      role="tab"
      tabIndex={isSelected ? 0 : -1}
      type="button"
    >
      {label}
      {count === undefined ? null : ` (${count})`}
    </button>
  );
}
