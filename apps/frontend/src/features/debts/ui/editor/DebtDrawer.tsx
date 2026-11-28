import * as Dialog from '@radix-ui/react-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleDollarSign, FileText, X } from 'lucide-react';
import { type RefObject, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type {
  DebtResponse,
  CreateDebtRequest,
  ReplaceDebtRequest,
  Currency,
} from '@collectify/contracts';

import { FormInput, FormSelect } from '@/shared/ui/form';
import { useDebtValidationErrorFormatter } from '../../localization/useDebtValidationErrorFormatter';
import { DebtPlanFields } from './DebtPlanFields';
import {
  getDebtDraftDefaultValues,
  createDebtDraftSchema,
  type DebtDraft,
  type PaidScheduleItemConstraint,
} from '../../model/debt-draft';

type DebtDrawerProps = {
  isSubmitting: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
} & (
  | {
      debt?: never;
      mode?: 'create';
      defaultCurrency: Currency;
      onSubmit: (request: CreateDebtRequest) => void;
    }
  | {
      debt: DebtResponse;
      mode: 'edit';
      defaultCurrency?: never;
      onSubmit: (request: ReplaceDebtRequest) => void;
    }
);

export function DebtDrawer(props: DebtDrawerProps) {
  const { isSubmitting, mode = 'create', onClose, returnFocusRef } = props;
  const { t } = useTranslation();
  const formatValidationError = useDebtValidationErrorFormatter();
  const hasPayments = props.mode === 'edit' && props.debt.paymentCount > 0;
  const isFullyPaid = props.mode === 'edit' && props.debt.paymentState === 'paid';
  const installmentPaymentConstraints = useMemo<PaidScheduleItemConstraint[]>(
    () =>
      props.mode === 'edit' && props.debt.paymentPlanType === 'installment'
        ? props.debt.scheduleItems
            .filter(({ paymentCount }) => paymentCount > 0)
            .map(({ id, amount, paidAmount }) => ({ id, amount, paidAmount }))
        : [],
    [props.debt, props.mode],
  );
  const installmentPaymentsById = useMemo(
    () => new Map(installmentPaymentConstraints.map((item) => [item.id, item])),
    [installmentPaymentConstraints],
  );
  const draftSchema = useMemo(
    () => createDebtDraftSchema(installmentPaymentConstraints),
    [installmentPaymentConstraints],
  );
  const descriptionKey =
    props.mode === 'edit'
      ? props.debt.paymentPlanType === 'installment'
        ? 'debts.drawer.editInstallmentDescription'
        : 'debts.drawer.editDescription'
      : 'debts.drawer.description';
  const form = useForm<DebtDraft, unknown, CreateDebtRequest>({
    defaultValues: getDebtDraftDefaultValues(
      props.mode === 'edit'
        ? { debt: props.debt, mode: 'edit' }
        : { defaultCurrency: props.defaultCurrency, mode: 'create' },
    ),
    criteriaMode: 'all',
    resolver: zodResolver(draftSchema),
    shouldUnregister: false,
  });

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (!open && !isSubmitting) {
          onClose();
        }
      }}
      open
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-foreground/25" />
        <Dialog.Content
          aria-describedby={
            hasPayments
              ? 'debt-drawer-description debt-payment-restriction-notice'
              : 'debt-drawer-description'
          }
          className="fixed inset-y-0 end-0 z-10 grid w-full max-w-[460px] content-start gap-4 overflow-y-auto border-s border-border bg-card p-5 shadow-[var(--shadow-md)]"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement)
              .querySelector<HTMLInputElement>('input[name="description"]')
              ?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (!returnFocusRef?.current) {
              return;
            }

            event.preventDefault();
            returnFocusRef.current.focus();
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="m-0 text-[1.15rem] font-black leading-tight tracking-normal">
              {t(
                mode === 'edit'
                  ? 'debts.drawer.editTitle'
                  : 'debts.drawer.createTitle',
              )}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                aria-label={t('debts.drawer.close')}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-background text-muted-foreground transition duration-150 hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-70"
                disabled={isSubmitting}
                type="button"
              >
                <X aria-hidden="true" size={16} strokeWidth={2.5} />
              </button>
            </Dialog.Close>
          </div>
          <Dialog.Description
            className="sr-only"
            id="debt-drawer-description"
          >
            {t(
              descriptionKey,
            )}
          </Dialog.Description>

          {hasPayments ? (
            <p
              className="m-0 rounded-[5px] border border-border bg-background p-3 text-[0.78rem] leading-[1.45] text-muted-foreground"
              id="debt-payment-restriction-notice"
              role="note"
            >
              {t(
                isFullyPaid
                  ? 'debts.drawer.fullyPaidRestrictions'
                  : 'debts.drawer.paymentRestrictions',
              )}
              {installmentPaymentsById.size > 0 ? (
                <span className="block">
                  {t('debts.drawer.installmentsWithPaymentsCannotBeRemoved')}
                </span>
              ) : null}
            </p>
          ) : null}

          <FormProvider {...form}>
            <form
              className="grid gap-[13px]"
              noValidate
              onSubmit={form.handleSubmit((request) => {
                if (props.mode === 'edit') {
                  return props.onSubmit(
                    toReplaceDebtRequest(request, form.getValues(), props.debt),
                  );
                }

                return props.onSubmit(request);
              })}
            >
              <FormInput<DebtDraft>
                autoComplete="off"
                icon={<FileText aria-hidden="true" size={16} strokeWidth={2.2} />}
                label={t('debts.form.descriptionLabel')}
                name="description"
                placeholder={t('debts.form.descriptionPlaceholder')}
                type="text"
                formatError={formatValidationError}
              />
              <FormInput<DebtDraft>
                autoComplete="off"
                icon={
                  <CircleDollarSign
                    aria-hidden="true"
                    size={16}
                    strokeWidth={2.2}
                  />
                }
                label={t('debts.form.totalAmountLabel')}
                name="totalAmount"
                disabled={isSubmitting || isFullyPaid}
                placeholder={t('debts.form.totalAmountPlaceholder')}
                type="text"
                inputMode="decimal"
                formatError={formatValidationError}
              />
              <FormSelect<DebtDraft>
                icon={<CircleDollarSign aria-hidden="true" size={16} strokeWidth={2.2} />}
                label={t('debts.form.currencyLabel')}
                name="currency"
                disabled={isSubmitting || hasPayments}
                options={[
                  { label: 'TRY', value: 'TRY' },
                  { label: 'USD', value: 'USD' },
                  { label: 'EUR', value: 'EUR' },
                ]}
                formatError={formatValidationError}
              />
              <DebtPlanFields
                addInstallmentDisabled={isFullyPaid}
                formatError={formatValidationError}
                isPlanSelectionDisabled={hasPayments}
                isSubmitting={isSubmitting}
                mode={mode}
                installmentPaymentsById={installmentPaymentsById}
              />
              {form.formState.errors.root?.message ? (
                <p
                  className="m-0 text-[0.72rem] font-bold leading-[1.35] text-status-overdue-foreground"
                  role="alert"
                >
                  {formatValidationError(form.formState.errors.root.message)}
                </p>
              ) : null}
              <div className="grid grid-cols-2 gap-3 max-[430px]:grid-cols-1">
                <Dialog.Close asChild>
                  <button
                    className="min-h-11 cursor-pointer rounded-[5px] border border-border bg-background px-[18px] text-[0.84rem] font-extrabold text-foreground transition duration-150 hover:bg-muted"
                    disabled={isSubmitting}
                    type="button"
                  >
                    {t('debts.form.cancel')}
                  </button>
                </Dialog.Close>
                <button
                  className="min-h-11 cursor-pointer rounded-[5px] border-0 bg-primary px-[18px] text-[0.84rem] font-extrabold text-primary-foreground transition duration-150 hover:-translate-y-px hover:brightness-95 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? t('debts.form.saving') : t('debts.form.save')}
                </button>
              </div>
            </form>
          </FormProvider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function toReplaceDebtRequest(
  request: CreateDebtRequest,
  draft: DebtDraft,
  debt: DebtResponse,
): ReplaceDebtRequest {
  const savedScheduleItemIds = getActiveSavedScheduleItemIds(draft);
  const scheduleItems = request.scheduleItems.map((scheduleItem, index) => {
    const savedScheduleItemId = savedScheduleItemIds[index];

    return savedScheduleItemId
      ? { ...scheduleItem, id: savedScheduleItemId }
      : scheduleItem;
  });

  return {
    ...request,
    expectedVersion: debt.version,
    scheduleItems,
  };
}

function getActiveSavedScheduleItemIds(
  draft: DebtDraft,
): ReadonlyArray<string | undefined> {
  if (draft.paymentPlan === 'onePayment') {
    return [draft.onePayment.savedScheduleItemId];
  }

  if (draft.installmentPlan.mode === 'manual') {
    return draft.installmentPlan.manual.scheduleItems.map(
      ({ savedScheduleItemId }) => savedScheduleItemId,
    );
  }

  return [];
}
