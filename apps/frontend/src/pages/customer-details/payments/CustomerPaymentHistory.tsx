import { CreditCard, Pencil, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import type { PaymentHistoryItem } from '@collectify/contracts';

import { useCustomerPaymentHistoryQuery } from '@/entities/customer';
import { AnchoredMenu } from '@/shared/ui/anchored-menu';
import { formatDateOnly, useLocalization } from '@/shared/localization';
import { formatCustomerDetailsAmount } from '../formatCustomerDetailsAmount';

const paymentSkeletonRows = Array.from({ length: 3 }, (_, index) => index);

export function CustomerPaymentHistory({
  customerId,
  onDeletePayment,
  onEditPayment,
}: {
  customerId: string;
  onDeletePayment: (
    payment: PaymentHistoryItem,
    trigger: HTMLButtonElement,
    historyHeading: HTMLElement | null,
  ) => void;
  onEditPayment: (payment: PaymentHistoryItem, trigger: HTMLButtonElement) => void;
}) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const historyQuery = useCustomerPaymentHistoryQuery(customerId);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const items = historyQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const totalItems = historyQuery.data?.pages[0]?.totalItems ?? 0;
  const isInitialRetry = historyQuery.isError && historyQuery.isFetching;

  return (
    <section
      aria-busy={
        historyQuery.isPending || historyQuery.isFetchingNextPage || isInitialRetry || undefined
      }
      aria-labelledby="customer-payment-history-label"
      className="customer-history rounded-md border border-border bg-card"
    >
      <h2
        className="customer-section-heading"
        ref={headingRef}
        tabIndex={-1}
      >
        <span id="customer-payment-history-label">
          {t('customers.details.paymentHistory.title')}
        </span>
        {historyQuery.data ? (
          <span className="customer-history-count">
            {t('customers.details.paymentHistory.loadedCount', { count: items.length })}
          </span>
        ) : null}
      </h2>

      {historyQuery.isPending ? (
        <>
          <p className="sr-only" role="status">
            {t('customers.details.paymentHistory.loading')}
          </p>
          <div aria-hidden="true" className="grid gap-3">
            {paymentSkeletonRows.map((row) => (
              <div
                className="grid gap-2 rounded-[5px] border border-border bg-background p-3"
                data-testid="payment-history-skeleton"
                key={row}
              >
                <span className="block h-5 w-1/3 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                <span className="block h-4 w-2/3 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </>
      ) : historyQuery.isError && items.length === 0 ? (
        <section
          aria-label={t('customers.details.paymentHistory.errorTitle')}
          className="grid gap-3 self-start rounded-[5px] border border-border bg-background p-4"
          role="alert"
        >
          <div className="grid gap-1">
            <h3 className="m-0 text-[0.9rem] font-black tracking-normal">
              {t('customers.details.paymentHistory.errorTitle')}
            </h3>
            <p className="m-0 text-[0.8rem] text-muted-foreground">
              {t('errors.genericDescription')}
            </p>
          </div>
          <button
            className="w-fit rounded-[5px] border border-border bg-card px-3 py-2 text-[0.78rem] font-extrabold text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isInitialRetry}
            onClick={() => {
              void historyQuery.refetch();
            }}
            type="button"
          >
            {t('errors.retry')}
          </button>
        </section>
      ) : items.length === 0 ? (
        <div className="grid place-items-center gap-2 self-stretch rounded-[5px] border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
          <CreditCard aria-hidden="true" size={22} strokeWidth={2.2} />
          <p className="m-0 text-[0.82rem] font-bold">
            {t('customers.details.paymentHistory.empty')}
          </p>
        </div>
      ) : (
        <>
          <div className="customer-history-scroll">
            <table className="customer-history-table">
              <thead>
                <tr>
                  <th scope="col">{t('customers.details.historyDate')}</th>
                  <th scope="col">{t('customers.details.historyDebt')}</th>
                  <th scope="col">{t('customers.details.historyPayment')}</th>
                  <th scope="col">{t('customers.details.historyNote')}</th>
                  <th className="text-end" scope="col">
                    {t('customers.details.historyAmount')}
                  </th>
                  <th className="text-end" scope="col">
                    {t('customers.details.historyActions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((payment) => (
                  <PaymentHistoryRow
                    key={payment.id}
                    locale={locale}
                    onDeletePayment={(selectedPayment, trigger) =>
                      onDeletePayment(selectedPayment, trigger, headingRef.current)
                    }
                    onEditPayment={onEditPayment}
                    payment={payment}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <footer className="customer-history-footer">
            <p aria-live="polite" className="m-0 text-[0.76rem] font-bold text-muted-foreground">
              {t('customers.details.paymentHistory.showing', {
                shown: items.length,
                total: totalItems,
              })}
              {!historyQuery.hasNextPage ? (
                <span className="sr-only">
                  {`. ${t('customers.details.paymentHistory.allLoaded')}`}
                </span>
              ) : null}
            </p>
            {historyQuery.isFetchNextPageError ? (
              <div className="flex flex-wrap items-center justify-end gap-2" role="alert">
                <span className="text-[0.76rem] font-bold text-destructive">
                  {t('customers.details.paymentHistory.loadOlderError')}
                </span>
                <button
                  className="customer-history-load-more rounded-[5px] border border-border bg-card px-3 py-2 text-[0.68rem] font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={historyQuery.isFetchingNextPage}
                  onClick={() => {
                    void historyQuery.fetchNextPage();
                  }}
                  type="button"
                >
                  {t('errors.retry')}
                </button>
              </div>
            ) : (
              <button
                aria-disabled={historyQuery.isFetchingNextPage || !historyQuery.hasNextPage}
                className="customer-history-load-more rounded-[5px] border border-border bg-card px-3 py-2 text-[0.68rem] font-semibold text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                onClick={() => {
                  if (historyQuery.isFetchingNextPage || !historyQuery.hasNextPage) {
                    return;
                  }

                  void historyQuery.fetchNextPage();
                }}
                type="button"
              >
                {t(
                  historyQuery.isFetchingNextPage
                    ? 'customers.details.paymentHistory.loadingOlder'
                    : historyQuery.hasNextPage
                      ? 'customers.details.paymentHistory.loadOlder'
                      : 'customers.details.paymentHistory.allLoaded',
                )}
              </button>
            )}
          </footer>
        </>
      )}
    </section>
  );
}

function PaymentHistoryRow({
  locale,
  onDeletePayment,
  onEditPayment,
  payment,
}: {
  locale: string;
  onDeletePayment: (payment: PaymentHistoryItem, trigger: HTMLButtonElement) => void;
  onEditPayment: (payment: PaymentHistoryItem, trigger: HTMLButtonElement) => void;
  payment: PaymentHistoryItem;
}) {
  const { t } = useTranslation();

  return (
    <tr className="customer-history-row">
      <td>
        <time dateTime={payment.paymentDate}>{formatDateOnly(payment.paymentDate, locale)}</time>
      </td>
      <td>
        <span className="customer-history-debt" title={payment.debtDescription}>
          {payment.debtDescription}
        </span>
      </td>
      <td>
        <span className="text-muted-foreground">
          {payment.plan.type === 'onePayment'
            ? t('customers.details.paymentHistory.onePayment')
            : t('customers.details.paymentHistory.installment', {
                position: payment.plan.position,
                total: payment.plan.total,
              })}
        </span>
      </td>
      <td className="customer-history-note">{payment.note || '—'}</td>
      <td className="text-end">
        <bdi className="customer-money-cell" dir="ltr">
          {formatCustomerDetailsAmount(payment.amount, payment.currency, locale)}
        </bdi>
      </td>
      <td className="text-end">
        <AnchoredMenu
          items={[
            {
              icon: <Pencil aria-hidden="true" size={14} />,
              id: 'edit-payment',
              label: t('customers.details.paymentHistory.editPayment'),
              onSelect: (trigger) => {
                if (trigger) onEditPayment(payment, trigger);
              },
            },
            {
              icon: <Trash2 aria-hidden="true" size={14} />,
              id: 'delete-payment',
              label: t('customers.details.paymentHistory.deletePayment'),
              onSelect: (trigger) => {
                if (trigger) onDeletePayment(payment, trigger);
              },
            },
          ]}
          menuLabel={t('customers.details.paymentHistory.actionsFor', {
            debtDescription: payment.debtDescription,
          })}
          triggerLabel={t('customers.details.paymentHistory.openActionsFor', {
            debtDescription: payment.debtDescription,
          })}
        />
      </td>
    </tr>
  );
}
