import { Plus } from 'lucide-react';
import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { customerListPageSize } from '@collectify/contracts';
import { useCustomerPortfolioSummaryQuery } from '@/entities/customer';
import { useCustomerCreator, useCustomerEditor } from '@/features/customers';
import { useLocalization } from '@/shared/localization';
import { PaginationControls } from '@/shared/ui/pagination';
import { SearchField } from '@/shared/ui/search';

import { CustomerTable } from './list/CustomerTable';
import { formatCustomerAmount } from './formatCustomerAmount';
import { useCustomerListView } from './useCustomerListView';

export function CustomersPage() {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const createCustomerButtonRef = useRef<HTMLButtonElement>(null);
  const { dialog: customerCreatorDialog, open: openCustomerCreator } =
    useCustomerCreator();
  const {
    dialog: customerEditorDialog,
    open: openCustomerEditorSession,
    prefetch: prefetchCustomerEditor,
  } = useCustomerEditor();
  const { customers, pagination, page, search, status, totalItems, totalPages } =
    useCustomerListView();
  const summary = useCustomerPortfolioSummaryQuery();
  const openCustomerEditor = useCallback(
    (customerId: string, returnFocusTarget: HTMLButtonElement | null) => {
      openCustomerEditorSession({ customerId }, returnFocusTarget);
    },
    [openCustomerEditorSession],
  );
  const isTableLoading = status.status === 'loading';
  const showsCustomerTable = isTableLoading || status.status === 'ready';
  const firstVisibleCustomer =
    totalItems === 0 ? 0 : (page - 1) * customerListPageSize + 1;
  const lastVisibleCustomer = Math.min(page * customerListPageSize, totalItems);

  return (
    <main
      aria-label={t('app.workspace.navigation.customers')}
      className="flex h-screen min-h-0 flex-1 flex-col gap-5 overflow-hidden bg-background px-6 py-5 text-foreground lg:px-10 lg:py-7"
    >
      <div className="mx-auto flex h-full min-h-0 w-full max-w-[1270px] flex-col">
        <header className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-4">
          <div className="grid gap-1">
            <p className="m-0 text-[0.65rem] font-black uppercase tracking-[0.14em] text-muted-foreground">
              {t('customerDirectory.page.eyebrow')}
            </p>
            <h1 className="m-0 font-serif text-[2rem] font-medium leading-tight tracking-tight">
              {t('customerDirectory.page.title')}
            </h1>
            <p className="m-0 text-[0.78rem] text-muted-foreground">
              {t('customerDirectory.page.description')}
            </p>
          </div>
          <button
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[5px] border-0 bg-primary px-4 text-[0.78rem] font-bold text-primary-foreground transition duration-150 hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            onClick={() => openCustomerCreator(createCustomerButtonRef.current)}
            ref={createCustomerButtonRef}
            type="button"
          >
            <Plus aria-hidden="true" size={16} strokeWidth={2.5} />
            {t('customerDirectory.actions.create')}
          </button>
        </header>

        <section
          aria-label={t('customerDirectory.summary.label')}
          className="mb-5 grid shrink-0 grid-cols-1 items-center rounded-md border border-border bg-card px-5 py-4 sm:grid-cols-[0.78fr_1.25fr_1fr] sm:px-6 sm:py-5"
        >
          <div className="border-b border-border pb-3 sm:min-h-[84px] sm:border-b-0 sm:border-e sm:pb-0 sm:pe-5">
            <p className="m-0 text-[0.62rem] font-black uppercase tracking-[0.09em] text-muted-foreground">
              {t('customerDirectory.summary.ledger')}
            </p>
            <p className="m-0 mt-2 flex items-baseline gap-2">
              <span className="font-serif text-[2rem] leading-none tabular-nums">
                {summary.data
                  ? new Intl.NumberFormat(locale).format(summary.data.totalCustomerCount)
                  : '—'}
              </span>
              <span className="text-[0.72rem] text-muted-foreground">
                {t('customerDirectory.summary.customers')}
              </span>
            </p>
            <p className="m-0 mt-1 text-[0.65rem] text-muted-foreground">
              {t('customerDirectory.summary.allAccounts')}
            </p>
          </div>
          <SummaryBalances
            balances={summary.data?.balancesByCurrency.map((balance) => ({
              currency: balance.currency,
              amount: balance.remainingAmount,
            })) ?? []}
            isLoading={summary.isPending}
            isUnavailable={summary.isError && !summary.data}
            locale={locale}
            title={t('customerDirectory.summary.remaining')}
          />
          <SummaryBalances
            balances={summary.data?.balancesByCurrency.map((balance) => ({
              currency: balance.currency,
              amount: balance.overdueAmount,
            })) ?? []}
            isLoading={summary.isPending}
            isUnavailable={summary.isError && !summary.data}
            isOverdue
            locale={locale}
            title={t('customerDirectory.summary.pastDue')}
          />
          {summary.isError ? (
            <button
              className="col-span-full mt-2 w-fit cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-muted-foreground underline underline-offset-2"
              onClick={() => void summary.refetch()}
              type="button"
            >
              {t('customerDirectory.summary.retry')}
            </button>
          ) : null}
        </section>

        {status.status === 'loading' ? (
          <p className="sr-only" role="status">
            {t('customerDirectory.list.loading')}
          </p>
        ) : null}

        <section
          aria-label={t('customerDirectory.list.tableLabel')}
          className="flex min-h-0 max-h-[568px] flex-1 flex-col overflow-hidden rounded-md border border-border bg-card"
        >
          <div className="flex min-h-[58px] shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2.5 sm:px-[18px]">
            <SearchField
              ariaLabel={t('customerDirectory.search.label')}
              className="min-w-0 max-w-[360px] flex-1"
              onChange={search.onChange}
              placeholder={t('customerDirectory.search.placeholder')}
              value={search.value}
            />
            <p aria-live="polite" className="m-0 shrink-0 text-[0.65rem] text-muted-foreground">
              {t('customerDirectory.list.range', {
                count: new Intl.NumberFormat(locale).format(totalItems),
                from: new Intl.NumberFormat(locale).format(firstVisibleCustomer),
                to: new Intl.NumberFormat(locale).format(lastVisibleCustomer),
              })}
            </p>
          </div>
          {status.status === 'error' ? (
            <section
              aria-label={t('customerDirectory.list.error.title')}
              className="m-5 grid self-start gap-3 rounded-md border border-border bg-background p-5"
              role="alert"
            >
              <div className="grid gap-1">
                <h2 className="m-0 text-[1rem] font-black tracking-normal">
                  {t('customerDirectory.list.error.title')}
                </h2>
                <p className="m-0 text-[0.86rem] text-muted-foreground">
                  {t('errors.genericDescription')}
                </p>
              </div>
              <button
                className="w-fit rounded-[5px] border border-border bg-card px-3 py-2 text-[0.78rem] font-extrabold text-foreground"
                disabled={status.isRetrying}
                onClick={() => void status.retry()}
                type="button"
              >
                {t('errors.retry')}
              </button>
            </section>
          ) : null}
          {status.status === 'empty' ? (
            <div className="grid min-h-[220px] flex-1 place-content-center justify-items-center gap-2 p-8 text-center">
              <p className="m-0 text-[0.9rem] font-bold text-muted-foreground">
                {search.value.trim()
                  ? t('customerDirectory.list.noResults')
                  : t('customerDirectory.page.empty')}
              </p>
              {search.value.trim() ? (
                <>
                  <p className="m-0 text-[0.78rem] text-muted-foreground">
                    {t('customerDirectory.list.noResultsDescription')}
                  </p>
                  <button
                    className="cursor-pointer border-0 bg-transparent p-1 text-[0.78rem] font-semibold text-primary underline underline-offset-2"
                    onClick={() => search.onChange('')}
                    type="button"
                  >
                    {t('customerDirectory.list.clearSearch')}
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
          {showsCustomerTable ? (
            <div className="min-h-0 flex-1">
              <CustomerTable
                customers={customers}
                isLoading={isTableLoading}
                onEditCustomer={openCustomerEditor}
                onPrefetchEditCustomer={prefetchCustomerEditor}
              />
            </div>
          ) : null}
          {pagination.showsControls ? (
            <footer className="flex min-h-[52px] shrink-0 items-center justify-between gap-3 border-t border-border px-4 py-2.5 sm:px-[18px]">
              <span className="text-[0.68rem] text-muted-foreground">
                {t('customerDirectory.list.pagePosition', { page, totalPages })}
              </span>
              <div className="flex items-center gap-3">
                <PaginationControls
                  ariaLabel={t('customerDirectory.list.pagination.label')}
                  canMoveToNextPage={pagination.canMoveToNextPage}
                  canMoveToPreviousPage={pagination.canMoveToPreviousPage}
                  nextPageLabel={t('customerDirectory.list.pagination.nextPage')}
                  onNextPage={pagination.moveToNextPage}
                  onPreviousPage={pagination.moveToPreviousPage}
                  previousPageLabel={t('customerDirectory.list.pagination.previousPage')}
                />
                <span className="text-[0.68rem] tabular-nums text-muted-foreground">
                  {page} / {totalPages}
                </span>
              </div>
            </footer>
          ) : null}
        </section>
      </div>

      {customerCreatorDialog}
      {customerEditorDialog}
    </main>
  );
}

function SummaryBalances({
  balances,
  isLoading,
  isOverdue = false,
  isUnavailable = false,
  locale,
  title,
}: {
  balances: Array<{ currency: string; amount: string }>;
  isLoading: boolean;
  isOverdue?: boolean;
  isUnavailable?: boolean;
  locale: string;
  title: string;
}) {
  const { t } = useTranslation();
  const visibleBalances = balances.filter((balance) => Number(balance.amount) !== 0);

  return (
    <div className="border-b border-border py-3 sm:min-h-[84px] sm:border-b-0 sm:border-e sm:px-5 sm:py-0 last:sm:border-e-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="m-0 text-[0.62rem] font-black uppercase tracking-[0.09em] text-muted-foreground">
          {title}
        </p>
        <span className="text-[0.58rem] text-muted-foreground">
          {t('customerDirectory.summary.byCurrency')}
        </span>
      </div>
      {isLoading ? (
        <div aria-label={t('customerDirectory.summary.loading')} className="h-5 w-32 animate-pulse rounded bg-muted" />
      ) : isUnavailable ? (
        <span role="status" className="text-[0.75rem] font-semibold text-destructive">
          {t('customerDirectory.summary.unavailable')}
        </span>
      ) : visibleBalances.length > 0 ? (
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          {visibleBalances.map((balance) => (
            <div className="grid gap-0.5" key={balance.currency}>
              <span className="text-[0.6rem] font-bold tracking-[0.08em] text-muted-foreground">
                {balance.currency}
              </span>
              <span className={`text-[0.9rem] font-bold tabular-nums ${isOverdue ? 'text-destructive' : 'text-foreground'}`}>
                {formatCustomerAmount(balance.amount, locale)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <span className="text-[0.75rem] text-muted-foreground">
          {isOverdue
            ? t('customerDirectory.summary.nonePastDue')
            : t('customerDirectory.summary.noBalance')}
        </span>
      )}
    </div>
  );
}
