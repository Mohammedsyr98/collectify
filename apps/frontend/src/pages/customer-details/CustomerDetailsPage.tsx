import { ArrowLeft, ArrowRight, CreditCard, Pencil, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';

import {
  customerApiErrorCode,
  type CustomerDetailsResponse,
  type Currency,
  type DebtResponse,
  type PaymentHistoryItem,
} from '@collectify/contracts';
import { parseMoney } from '@collectify/domain/money';

import { useCustomerDetailsQuery } from '@/entities/customer';
import { isApiError } from '@/shared/api';
import { useDebtCreator } from '@/features/debts';
import { useCustomerEditor } from '@/features/customers';
import { usePaymentDeleter, usePaymentDialog } from '@/features/payments';
import { ErrorStatePage } from '@/shared/ui/error';
import { LoadingScreen } from '@/shared/ui/loading';
import { useLocalization } from '@/shared/localization';

import { CustomerDebtLedger } from './ledger/CustomerDebtLedger';
import { CustomerPaymentHistory } from './payments/CustomerPaymentHistory';
import { CustomerFinancialSummary } from './CustomerFinancialSummary';
import './customerDetails.css';

export function CustomerDetailsPage({ defaultCurrency }: { defaultCurrency: Currency }) {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const customerQuery = useCustomerDetailsQuery(customerId);
  const customerEditor = useCustomerEditor();

  if (customerQuery.isLoading) {
    return <LoadingScreen ariaLabel={t('app.loading.ariaLabel')} />;
  }

  if (
    isApiError(customerQuery.error) &&
    customerQuery.error.code === customerApiErrorCode.customerNotFound
  ) {
    return (
      <ErrorStatePage
        actionLabel={t('customers.notFound.action')}
        detail={t('customers.notFound.detail')}
        onAction={() => navigate('/customers')}
        title={t('customers.notFound.title')}
      />
    );
  }

  if (customerQuery.isError || !customerQuery.data) {
    return (
      <ErrorStatePage
        actionLabel={t('errors.retry')}
        detail={t('errors.genericDescription')}
        isActionPending={customerQuery.isFetching}
        onAction={() => {
          void customerQuery.refetch();
        }}
        title={t('app.error.sessionUnavailable.title')}
      />
    );
  }

  const customer = customerQuery.data;

  return (
    <>
      <CustomerDetailsContent
        customer={customer}
        defaultCurrency={defaultCurrency}
        onEditCustomer={(trigger) => customerEditor.open({ customer }, trigger)}
      />
      {customerEditor.dialog}
    </>
  );
}

function CustomerDetailsContent({
  customer,
  defaultCurrency,
  onEditCustomer,
}: {
  customer: CustomerDetailsResponse;
  defaultCurrency: Currency;
  onEditCustomer: (trigger: HTMLButtonElement) => void;
}) {
  const { t } = useTranslation();
  const { metadata } = useLocalization();
  const BackIcon = metadata.direction === 'rtl' ? ArrowRight : ArrowLeft;
  const debtCreator = useDebtCreator({
    customerId: customer.id,
    customerName: customer.name,
    customerCode: customer.code,
    defaultCurrency,
  });
  const addDebtButtonRef = useRef<HTMLButtonElement>(null);
  const paymentDialog = usePaymentDialog({
    customerId: customer.id,
    customerName: customer.name,
    fallbackFocusTargetRef: addDebtButtonRef,
  });
  const paymentDeleter = usePaymentDeleter({ customerId: customer.id });
  const hasEligiblePayment = customer.financialSummary.some(
    ({ remainingAmount }) => parseMoney(remainingAmount) > 0,
  );
  const paymentDialogWasOpenRef = useRef(false);

  useEffect(() => {
    const paymentDialogIsOpen = Boolean(paymentDialog.dialog);

    if (paymentDialogWasOpenRef.current && !paymentDialogIsOpen && !hasEligiblePayment) {
      addDebtButtonRef.current?.focus();
    }

    paymentDialogWasOpenRef.current = paymentDialogIsOpen;
  }, [hasEligiblePayment, paymentDialog.dialog]);

  const openPaymentRecording = (trigger: HTMLElement) => {
    paymentDialog.openForRecord(undefined, trigger);
  };

  const openDebtCreation = (trigger: HTMLButtonElement) => {
    debtCreator.open(trigger);
  };

  const openPaymentRecordingForScheduleItem = (
    debt: DebtResponse,
    scheduleItemId: string,
    trigger: HTMLButtonElement,
  ) => {
    paymentDialog.openForRecord({ debt, scheduleItemId }, trigger);
  };

  const openPaymentCorrection = (payment: PaymentHistoryItem, trigger: HTMLButtonElement) => {
    paymentDialog.openForEdit(payment, trigger);
  };

  return (
    <>
      <main
        aria-label={customer.name}
        className="customer-details-page min-h-screen flex-1 bg-background text-foreground"
      >
        <div className="customer-details-content mx-auto grid w-full max-w-[1270px] gap-3">
          <Link className="customer-back-link" to="/customers">
            <BackIcon aria-hidden="true" size={12} />
            <span>{t('customers.details.backToCustomers')}</span>
          </Link>
          <header className="customer-details-header flex flex-wrap items-center justify-between gap-4">
            <div className="customer-details-identity min-w-0">
              <h1 className="m-0 font-serif text-[2.25rem] font-medium leading-tight tracking-tight">
                {customer.name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-muted-foreground">
                <span className="rounded-[3px] bg-muted px-2 py-1 text-[0.62rem] font-bold">
                  <bdi dir="ltr">{customer.code}</bdi>
                </span>
                <a className="no-underline hover:underline" href={`tel:${customer.phoneNumber}`}>
                  <bdi dir="ltr">{customer.phoneNumber}</bdi>
                </a>
                <span>{customer.address ?? t('customers.details.noAddress')}</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                className="customer-quiet-button inline-flex min-h-9 items-center justify-center gap-2 rounded-[5px] border border-border bg-card px-3 text-[0.78rem] font-semibold text-foreground transition duration-150 hover:bg-muted"
                onClick={(event) => onEditCustomer(event.currentTarget)}
                type="button"
              >
                <Pencil aria-hidden="true" size={16} strokeWidth={2.6} />
                {t('customers.actions.edit')}
              </button>
              <button
                className="customer-quiet-button inline-flex min-h-9 items-center justify-center gap-2 rounded-[5px] border border-border bg-card px-3 text-[0.78rem] font-semibold text-foreground transition duration-150 hover:bg-muted"
                onClick={(event) => openDebtCreation(event.currentTarget)}
                ref={addDebtButtonRef}
                type="button"
              >
                <Plus aria-hidden="true" size={16} strokeWidth={2.6} />
                {t('customers.actions.addDebt')}
              </button>
              <button
                className="customer-primary-action inline-flex min-h-9 items-center justify-center gap-2 rounded-[5px] border border-primary bg-primary px-3 text-[0.78rem] font-semibold text-primary-foreground transition duration-150 hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!hasEligiblePayment}
                onClick={(event) => {
                  openPaymentRecording(event.currentTarget);
                }}
                type="button"
              >
                <CreditCard aria-hidden="true" size={16} strokeWidth={2.6} />
                {t('customers.actions.recordPayment')}
              </button>
            </div>
          </header>

          <CustomerFinancialSummary summaries={customer.financialSummary} />
          <CustomerDebtLedger
            customerId={customer.id}
            customerName={customer.name}
            customerCode={customer.code}
            addDebtButtonRef={addDebtButtonRef}
            onRecordPayment={openPaymentRecordingForScheduleItem}
          />
          <CustomerPaymentHistory
            customerId={customer.id}
            onDeletePayment={(payment, trigger, historyHeading) =>
              paymentDeleter.open(payment, {
                returnFocusTarget: trigger,
                afterDelete: historyHeading,
              })
            }
            onEditPayment={openPaymentCorrection}
          />
        </div>
      </main>

      {paymentDialog.dialog}
      {paymentDeleter.dialog}
      {debtCreator.dialog}
    </>
  );
}
