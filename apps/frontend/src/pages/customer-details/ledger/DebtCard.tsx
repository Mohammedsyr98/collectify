import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import type { DebtResponse } from '@collectify/contracts';

import { formatDateOnly, useLocalization } from '@/shared/localization';
import { formatCustomerDetailsAmount } from '../formatCustomerDetailsAmount';
import { AnchoredMenu } from '@/shared/ui/anchored-menu';

export function DebtCard({
  debt,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  onRecordPayment,
}: {
  debt: DebtResponse;
  expanded: boolean;
  onToggle: () => void;
  onDelete: (debt: DebtResponse, trigger: HTMLButtonElement | null) => void;
  onEdit: (debt: DebtResponse, trigger: HTMLButtonElement | null) => void;
  onRecordPayment: (debt: DebtResponse, scheduleItemId: string, trigger: HTMLButtonElement) => void;
}) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const contentId = useId();
  const firstUnpaidItem = debt.scheduleItems.find((item) => item.paymentState !== 'paid');
  const openInstallmentCount = debt.scheduleItems.filter(
    (item) => item.paymentState !== 'paid',
  ).length;
  const paidPercentage = percentage(debt.paidAmount, debt.totalAmount);
  const isInstallment = debt.paymentPlanType === 'installment';
  const actionItems = [
    {
      icon: <Pencil aria-hidden="true" size={14} />,
      id: 'edit-debt',
      label: t('debts.card.actions.edit'),
      onSelect: (trigger: HTMLButtonElement | null) => onEdit(debt, trigger),
    },
    {
      icon: <Trash2 aria-hidden="true" size={14} />,
      id: 'delete-debt',
      label: t('debts.card.actions.delete'),
      onSelect: (trigger: HTMLButtonElement | null) => onDelete(debt, trigger),
    },
  ];

  return (
    <>
      <article className="customer-debt-group" data-debt-id={debt.id} role="row">
        <div className="customer-debt-row">
          <div className="customer-debt-name-cell" role="cell">
            {isInstallment ? (
              <button
                aria-controls={contentId}
                aria-expanded={expanded}
                aria-label={t(
                  expanded ? 'debts.card.hideInstallments' : 'debts.card.viewInstallments',
                )}
                className="customer-expand-button"
                onClick={onToggle}
                type="button"
              >
                <ChevronRight aria-hidden="true" size={14} />
              </button>
            ) : (
              <span className="customer-expand-spacer" />
            )}
            <div className="min-w-0">
              <h3 className="customer-debt-name" title={debt.description}>
                {debt.description}
              </h3>
              <span className="customer-debt-plan">
                {isInstallment
                  ? t('debts.card.installmentCount', { count: debt.scheduleItems.length })
                  : t('debts.card.onePayment')}
              </span>
            </div>
          </div>
          <span className="customer-currency-cell" role="cell">
            {debt.currency}
          </span>
          <bdi className="customer-money-cell text-end" dir="ltr" role="cell">
            {formatCustomerDetailsAmount(debt.totalAmount, debt.currency, locale)}
          </bdi>
          <div className="customer-paid-cell" role="cell">
            <bdi className="customer-money-cell" dir="ltr">
              {formatCustomerDetailsAmount(debt.paidAmount, debt.currency, locale)}
            </bdi>
            <progress
              aria-label={t('debts.card.paymentProgress', { description: debt.description })}
              aria-valuetext={`${formatCustomerDetailsAmount(debt.paidAmount, debt.currency, locale)} ${t('customers.details.totalPaid').toLowerCase()} / ${formatCustomerDetailsAmount(debt.totalAmount, debt.currency, locale)} ${t('customers.details.totalDebt').toLowerCase()}`}
              className="customer-debt-progress"
              max="100"
              value={paidPercentage}
            />
          </div>
          <div className="customer-due-cell" role="cell">
            {firstUnpaidItem ? (
              <>
                <time dateTime={firstUnpaidItem.dueDate}>
                  {formatDateOnly(firstUnpaidItem.dueDate, locale)}
                </time>
                <span className={`customer-status customer-status-${firstUnpaidItem.timing}`}>
                  {firstUnpaidItem.timing === 'overdue'
                    ? t('debts.card.overdue')
                    : firstUnpaidItem.timing === 'dueToday'
                      ? t('debts.card.dueToday')
                      : t('debts.card.upcoming')}
                </span>
              </>
            ) : (
              <span>{t('customers.details.paidInFull')}</span>
            )}
          </div>
          <bdi className="customer-money-cell customer-remaining-cell" dir="ltr" role="cell">
            {formatCustomerDetailsAmount(debt.remainingAmount, debt.currency, locale)}
          </bdi>
          <div className="customer-actions-cell" role="cell">
            {!isInstallment && firstUnpaidItem ? (
              <button
                aria-label={t('customers.details.recordPaymentFor', {
                  description: debt.description,
                  plan: t('debts.card.onePayment'),
                })}
                className="customer-record-payment"
                onClick={(event) => onRecordPayment(debt, firstUnpaidItem.id, event.currentTarget)}
                type="button"
              >
                {t('customers.actions.recordPayment')}
              </button>
            ) : null}
            <AnchoredMenu
              items={actionItems}
              menuLabel={t('debts.card.actions.menuLabel', { description: debt.description })}
              triggerLabel={t('debts.card.actions.openMenu', { description: debt.description })}
            />
          </div>
        </div>
      </article>
      {isInstallment && expanded ? (
        <div className="customer-debt-expanded-row" role="row">
          <div aria-colspan={7} className="customer-installment-cell" role="cell">
            <section
              aria-label={t('debts.card.installmentScheduleLabel', {
                description: debt.description,
              })}
              className="customer-installment-schedule"
              id={contentId}
            >
              <p className="customer-installment-intro">
                {t('debts.card.installmentScheduleIntro', { count: openInstallmentCount })}
              </p>
              <div
                aria-label={t('debts.card.installmentScheduleLabel', {
                  description: debt.description,
                })}
                role="table"
              >
                <div className="customer-installment-head" role="row">
                  <span role="columnheader">
                    {t('customers.details.ledgerColumns.installment')}
                  </span>
                  <span role="columnheader">{t('customers.details.ledgerColumns.dueDate')}</span>
                  <span role="columnheader">{t('customers.details.ledgerColumns.amount')}</span>
                  <span role="columnheader">{t('customers.details.ledgerColumns.paidAmount')}</span>
                  <span role="columnheader">{t('customers.details.ledgerColumns.remaining')}</span>
                  <span role="columnheader">{t('customers.details.ledgerColumns.action')}</span>
                </div>
                <div role="rowgroup">
                  {debt.scheduleItems.map((item) => {
                    const paid = item.paymentState === 'paid';
                    return (
                      <div className="customer-installment-row" key={item.id} role="row">
                        <span role="cell">
                          {t('debts.card.installmentNumber', { number: item.position })}
                        </span>
                        <span className="customer-installment-date" role="cell">
                          <time dateTime={item.dueDate}>
                            {formatDateOnly(item.dueDate, locale)}
                          </time>
                          {paid ? (
                            <span className="customer-status">
                              {t('customers.details.paidInFull')}
                            </span>
                          ) : item.timing === 'upcoming' ? null : (
                            <span className={`customer-status customer-status-${item.timing}`}>
                              {item.timing === 'overdue'
                                ? t('debts.card.overdue')
                                : t('debts.card.dueToday')}
                            </span>
                          )}
                        </span>
                        <bdi dir="ltr" role="cell">
                          {formatCustomerDetailsAmount(item.amount, debt.currency, locale)}
                        </bdi>
                        <bdi dir="ltr" role="cell">
                          {formatCustomerDetailsAmount(item.paidAmount, debt.currency, locale)}
                        </bdi>
                        <bdi dir="ltr" role="cell">
                          {formatCustomerDetailsAmount(item.remainingAmount, debt.currency, locale)}
                        </bdi>
                        {paid ? (
                          <span className="text-muted-foreground" role="cell">
                            —
                          </span>
                        ) : (
                          <span role="cell">
                            <button
                              className="customer-record-payment"
                              onClick={(event) =>
                                onRecordPayment(debt, item.id, event.currentTarget)
                              }
                              type="button"
                            >
                              {t('customers.actions.recordPayment')}
                            </button>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}

function percentage(paid: string, total: string) {
  const amount = Number(total);
  return !Number.isFinite(amount) || amount <= 0
    ? 0
    : Math.round(Math.min(1, Math.max(0, Number(paid) / amount)) * 100);
}
