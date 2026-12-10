import { useTranslation } from 'react-i18next';

type CustomerActionsCellProps = {
  customerId: string;
  customerName: string;
  onEditCustomer: (
    customerId: string,
    returnFocusTarget: HTMLButtonElement | null,
  ) => void;
  onPrefetchEditCustomer: (customerId: string) => void;
};

export function CustomerActionsCell({
  customerId,
  customerName,
  onEditCustomer,
  onPrefetchEditCustomer,
}: CustomerActionsCellProps) {
  const { t } = useTranslation();

  return (
    <button
      aria-label={t('customerDirectory.list.actions.editAriaLabel', { name: customerName })}
      className="cursor-pointer rounded px-2 py-1 text-[0.72rem] font-semibold text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      onClick={(event) => onEditCustomer(customerId, event.currentTarget)}
      onFocus={() => onPrefetchEditCustomer(customerId)}
      onMouseEnter={() => onPrefetchEditCustomer(customerId)}
      type="button"
    >
      {t('customerDirectory.list.actions.edit')}
    </button>
  );
}
