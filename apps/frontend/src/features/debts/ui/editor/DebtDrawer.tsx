import * as Dialog from '@radix-ui/react-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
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
  customerName?: string;
  customerCode?: string;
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
  const { isSubmitting, mode = 'create', onClose, returnFocusRef, customerName, customerCode } = props;
  const { t } = useTranslation();
  const formatValidationError = useDebtValidationErrorFormatter();
  const hasPayments = props.mode === 'edit' && props.debt.paymentCount > 0;
  const isFullyPaid = props.mode === 'edit' && props.debt.paymentState === 'paid';
  const installmentPaymentsById = useMemo<
    ReadonlyMap<string, PaidScheduleItemConstraint>
  >(
    () =>
      props.mode === 'edit' && props.debt.paymentPlanType === 'installment'
        ? new Map(
            props.debt.scheduleItems
              .filter(({ paymentCount }) => paymentCount > 0)
              .map(({ id, amount, paidAmount, paymentState }) => [
                id,
                { id, amount, paidAmount, paymentState },
              ]),
          )
        : new Map(),
    [props.debt, props.mode],
  );
  const draftSchema = useMemo(
    () => createDebtDraftSchema(installmentPaymentsById),
    [installmentPaymentsById],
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
          className="fixed inset-y-0 end-0 z-10 grid w-full max-w-[580px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden border-s border-border bg-card shadow-[var(--shadow-md)]"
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
          <header className="flex min-h-[104px] items-center justify-between gap-3 border-b border-border px-[25px] py-4 max-[520px]:px-[17px]">
            <Dialog.Description className="sr-only" id="debt-drawer-description">
              {t(descriptionKey)}
            </Dialog.Description>
            <div>
              <p className="mb-1 mt-0 text-[0.58rem] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
                {t(mode === 'edit' ? 'debts.drawer.editEyebrow' : 'debts.drawer.createEyebrow')}
              </p>
              <Dialog.Title className="m-0 font-serif text-[1.55rem] font-medium leading-tight tracking-tight">
                {t(mode === 'edit' ? 'debts.drawer.editTitle' : 'debts.drawer.createTitle')}
              </Dialog.Title>
              {customerName || customerCode ? (
                <p className="mb-0 mt-1 text-[0.68rem] text-muted-foreground">
                  {customerName}
                  {customerName && customerCode ? ' · ' : null}
                  {customerCode ? <bdi dir="ltr">{customerCode}</bdi> : null}
                </p>
              ) : null}
            </div>
            <Dialog.Close asChild>
              <button
                aria-label={t('debts.drawer.close')}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-card text-muted-foreground transition duration-150 hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-70"
                disabled={isSubmitting}
                type="button"
              >
                <X aria-hidden="true" size={16} strokeWidth={2.5} />
              </button>
            </Dialog.Close>
          </header>

          <FormProvider {...form}>
            <form
              className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto]"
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
              <div className="min-h-0 overflow-y-auto px-[25px] max-[520px]:px-[17px]">
                <div className="grid gap-6 py-5">
                  {hasPayments ? (
                    <p
                      className="sr-only"
                      id="debt-payment-restriction-notice"
                      role="note"
                    >
                      {t(isFullyPaid ? 'debts.drawer.fullyPaidRestrictions' : 'debts.drawer.paymentRestrictions')}
                      {installmentPaymentsById.size > 0 ? (
                        <span className="block">{t('debts.drawer.installmentsWithPaymentsCannotBeRemoved')}</span>
                      ) : null}
                    </p>
                  ) : null}
                  <section aria-labelledby="debt-details-heading" className="grid gap-3">
                    <h2 className="m-0 text-[0.82rem] font-extrabold text-foreground" id="debt-details-heading">
                      {t('debts.drawer.detailsHeading')}
                    </h2>
                    <FormInput<DebtDraft>
                      autoComplete="off"
                      frameClassName="bg-card"
                      label={t('debts.form.descriptionLabel')}
                      name="description"
                      placeholder={t('debts.form.descriptionPlaceholder')}
                      type="text"
                      formatError={formatValidationError}
                    />
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(110px,0.36fr)] items-start gap-3 max-[430px]:grid-cols-1">
                      <FormInput<DebtDraft>
                        autoComplete="off"
                        frameClassName={isFullyPaid ? 'bg-muted/70' : 'bg-card'}
                        label={t('debts.form.totalAmountLabel')}
                        name="totalAmount"
                        disabled={isSubmitting || isFullyPaid}
                        placeholder={t('debts.form.totalAmountPlaceholder')}
                        type="text"
                        inputMode="decimal"
                        formatError={formatValidationError}
                      />
                      <FormSelect<DebtDraft>
                        frameClassName={hasPayments ? 'bg-muted/70' : 'bg-card'}
                        label={t('debts.form.currencyLabel')}
                        name="currency"
                        disabled={isSubmitting || hasPayments}
                        showChevron
                        options={[
                          { label: 'TRY', value: 'TRY' },
                          { label: 'USD', value: 'USD' },
                          { label: 'EUR', value: 'EUR' },
                        ]}
                        formatError={formatValidationError}
                      />
                    </div>
                  </section>
                  <div className="border-t border-border pt-4">
                    <DebtPlanFields
                      addInstallmentDisabled={isFullyPaid}
                      formatError={formatValidationError}
                      isPlanSelectionDisabled={hasPayments}
                      isSubmitting={isSubmitting}
                      mode={mode}
                      installmentPaymentsById={installmentPaymentsById}
                      savedScheduleItems={props.mode === 'edit' ? props.debt.scheduleItems : []}
                      lockedSummary={hasPayments ? t('debts.drawer.paymentRestrictionsSummary') : undefined}
                    />
                  </div>
                  {form.formState.errors.root?.message ? (
                    <p className="m-0 text-[0.72rem] font-bold leading-[1.35] text-status-overdue-foreground" role="alert">
                      {formatValidationError(form.formState.errors.root.message)}
                    </p>
                  ) : null}
                </div>
              </div>
              <footer className="grid grid-cols-2 gap-3 border-t border-border bg-background px-[25px] py-4 max-[520px]:px-[17px] max-[430px]:grid-cols-1">
                <Dialog.Close asChild>
                  <button
                    className="min-h-11 cursor-pointer rounded-[5px] border border-border bg-card px-[18px] text-[0.72rem] font-semibold text-foreground transition duration-150 hover:bg-muted"
                    disabled={isSubmitting}
                    type="button"
                  >
                    {t('debts.form.cancel')}
                  </button>
                </Dialog.Close>
                <button
                  className="min-h-11 cursor-pointer rounded-[5px] border-0 bg-primary px-[18px] text-[0.72rem] font-semibold text-primary-foreground transition duration-150 hover:-translate-y-px hover:brightness-95 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? t('debts.form.saving') : t('debts.form.save')}
                </button>
              </footer>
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
