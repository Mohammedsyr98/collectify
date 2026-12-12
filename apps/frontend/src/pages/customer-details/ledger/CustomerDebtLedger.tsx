import { ReceiptText } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { DebtResponse } from '@collectify/contracts';

import { useDebtDeleter, useDebtEditor } from '@/features/debts';
import { PaginationControls } from '@/shared/ui/pagination';
import { SearchField } from '@/shared/ui/search';

import { DebtCard } from './DebtCard';
import { useDebtListView } from './useDebtListView';

const debtSkeletonCards = Array.from({ length: 5 }, (_, index) => index);

export function CustomerDebtLedger({
  customerId,
  customerName,
  customerCode,
  addDebtButtonRef: providedAddDebtButtonRef,
  onAddDebt,
  onRecordPayment,
}: {
  customerId: string;
  customerName?: string;
  customerCode?: string;
  addDebtButtonRef?: { current: HTMLButtonElement | null };
  onAddDebt?: (trigger: HTMLButtonElement) => void;
  onRecordPayment: (debt: DebtResponse, scheduleItemId: string, trigger: HTMLButtonElement) => void;
}) {
  const { t } = useTranslation();
  const debtQuery = useDebtListView(customerId);
  const fallbackAddDebtButtonRef = useRef<HTMLButtonElement>(null);
  const addDebtButtonRef = providedAddDebtButtonRef ?? fallbackAddDebtButtonRef;
  const [expandedDebtId, setExpandedDebtId] = useState<string | null>(null);
  const debtEditor = useDebtEditor({ customerId, customerName, customerCode });
  const debtDeleter = useDebtDeleter({ customerId });
  const debtStatus = debtQuery.status;
  const isRetrying = debtStatus.status === 'error' && debtStatus.isRetrying;
  const isSectionBusy = debtQuery.isLoading || isRetrying;

  return (
    <>
      <section
        aria-label={t('debts.section.title')}
        aria-busy={isSectionBusy || undefined}
        className="customer-ledger rounded-md border border-border bg-card"
      >
        <header className="customer-section-heading justify-between">
          <h2>{t('debts.section.title')}</h2>
          {!providedAddDebtButtonRef && onAddDebt ? (
            <button
              className="customer-ledger-add"
              onClick={(event) => onAddDebt(event.currentTarget)}
              ref={addDebtButtonRef}
              type="button"
            >
              {t('customers.actions.addDebt')}
            </button>
          ) : null}
        </header>
        <div className="customer-ledger-toolbar">
          <SearchField
            className="customer-debt-search"
            ariaLabel={t('debts.search.label')}
            onChange={debtQuery.search.onChange}
            placeholder={t('debts.search.placeholder')}
            value={debtQuery.search.value}
          />
          {debtQuery.data && debtStatus.status === 'ready' ? (
            <span className="customer-result-count">
              {debtQuery.data.totalItems > 0
                ? `${(debtQuery.data.page - 1) * debtQuery.data.pageSize + 1}–${Math.min(debtQuery.data.page * debtQuery.data.pageSize, debtQuery.data.totalItems)} / `
                : ''}
              {debtQuery.data.totalItems} {t('debts.section.title').toLowerCase()}
            </span>
          ) : null}
        </div>
        {debtStatus.status === 'error' ? (
          <section
            aria-label={t('debts.list.error.title')}
            className="grid gap-3 self-start rounded-[5px] border border-border bg-background p-4"
            role="alert"
          >
            <div className="grid gap-1">
              <h3 className="m-0 text-[0.95rem] font-black tracking-normal">
                {t('debts.list.error.title')}
              </h3>
              <p className="m-0 text-[0.86rem] text-muted-foreground">
                {t('errors.genericDescription')}
              </p>
            </div>
            <button
              className="w-fit rounded-[5px] border border-border bg-card px-3 py-2 text-[0.78rem] font-extrabold text-foreground"
              disabled={debtStatus.isRetrying}
              onClick={() => {
                void debtStatus.retry();
              }}
              type="button"
            >
              {t('errors.retry')}
            </button>
          </section>
        ) : debtQuery.isLoading ? (
          <>
            <p className="sr-only" role="status">
              {t('debts.list.loading')}
            </p>
            <div aria-hidden="true" className="grid gap-3">
              {debtSkeletonCards.map((cardIndex) => (
                <div
                  className="grid gap-3 rounded-[5px] border border-border bg-background p-3"
                  data-testid="debt-card-skeleton"
                  key={cardIndex}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="block h-4 w-2/3 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                    <span className="block h-4 w-20 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                  </div>
                  <span className="block h-4 w-1/3 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                  <div className="grid gap-3 border-t border-border pt-3">
                    <div className="grid grid-cols-2 gap-3">
                      <span className="block h-4 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                      <span className="block h-4 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                    </div>
                    <span className="block h-1.5 rounded-full bg-muted-foreground/20 motion-safe:animate-pulse" />
                  </div>
                  <span className="block h-4 w-1/2 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse" />
                </div>
              ))}
            </div>
          </>
        ) : debtQuery.data?.items.length === 0 ? (
          <div className="grid place-items-center gap-2 self-stretch rounded-[5px] border border-dashed border-border bg-background p-5 text-center text-muted-foreground">
            <ReceiptText aria-hidden="true" size={22} strokeWidth={2.2} />
            <p className="m-0 text-[0.82rem] font-bold">{t('debts.section.empty')}</p>
          </div>
        ) : (
          <div className="customer-debt-scroll">
            <div className="customer-debt-table" role="table" aria-label={t('debts.section.title')}>
              <div className="customer-debt-table-head" role="row">
                {[
                  t('customers.details.ledgerColumns.debt'),
                  t('customers.details.ledgerColumns.currency'),
                  t('customers.details.ledgerColumns.total'),
                  t('customers.details.ledgerColumns.paid'),
                  t('customers.details.ledgerColumns.due'),
                  t('customers.details.ledgerColumns.remaining'),
                  t('customers.details.ledgerColumns.actions'),
                ].map((label, index) => (
                  <span
                    className={[2, 3, 5, 6].includes(index) ? 'text-end' : ''}
                    key={`${label}-${index}`}
                    role="columnheader"
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div role="rowgroup">
                {(debtQuery.data?.items ?? []).map((debt) => (
                  <DebtCard
                    debt={debt}
                    expanded={expandedDebtId === debt.id}
                    key={debt.id}
                    onToggle={() =>
                      setExpandedDebtId((current) => (current === debt.id ? null : debt.id))
                    }
                    onDelete={(selectedDebt, trigger) => {
                      debtDeleter.open(selectedDebt, {
                        afterDelete: () => addDebtButtonRef.current,
                        returnFocusTarget: trigger ?? addDebtButtonRef.current,
                      });
                    }}
                    onEdit={(selectedDebt, trigger) => {
                      debtEditor.open(selectedDebt, trigger ?? addDebtButtonRef.current);
                    }}
                    onRecordPayment={(selectedDebt, scheduleItemId, trigger) => {
                      const scheduleItem = selectedDebt.scheduleItems.find(
                        ({ id }) => id === scheduleItemId,
                      );

                      if (!scheduleItem || scheduleItem.paymentState === 'paid') {
                        return;
                      }

                      onRecordPayment(selectedDebt, scheduleItem.id, trigger);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
        {debtQuery.pagination.showsControls || (debtQuery.data && debtStatus.status === 'ready') ? (
          <footer className="customer-ledger-footer">
            <span>
              {t('debts.list.pagination.pagePosition', {
                page: debtQuery.data?.page ?? 1,
                totalPages: debtQuery.data?.totalPages ?? 1,
              })}
            </span>
            {debtQuery.pagination.showsControls ? (
              <PaginationControls
                ariaLabel={t('debts.list.pagination.label')}
                canMoveToNextPage={debtQuery.pagination.canMoveToNextPage}
                canMoveToPreviousPage={debtQuery.pagination.canMoveToPreviousPage}
                nextPageLabel={t('debts.list.pagination.nextPage')}
                onNextPage={debtQuery.pagination.moveToNextPage}
                onPreviousPage={debtQuery.pagination.moveToPreviousPage}
                previousPageLabel={t('debts.list.pagination.previousPage')}
              />
            ) : null}
          </footer>
        ) : null}
      </section>

      {debtDeleter.dialog}
      {debtEditor.dialog}
    </>
  );
}
