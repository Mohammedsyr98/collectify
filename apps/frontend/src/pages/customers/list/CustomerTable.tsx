import { createColumnHelper, tableFeatures, useTable } from '@tanstack/react-table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { CustomerListItem } from '@collectify/contracts';
import { useLocalization } from '@/shared/localization';

import { CustomerActionsCell } from './CustomerActionsCell';
import { CurrencyBalancesCell } from './CurrencyBalancesCell';

const customerTableFeatures = tableFeatures({});
const customerColumnHelper = createColumnHelper<
  typeof customerTableFeatures,
  CustomerListItem
>();

type CustomerTableProps = {
  customers: CustomerListItem[];
  isLoading?: boolean;
  onEditCustomer: (
    customerId: string,
    returnFocusTarget: HTMLButtonElement | null,
  ) => void;
  onPrefetchEditCustomer: (customerId: string) => void;
};

const skeletonRows = Array.from({ length: 6 }, (_, index) => index);
const skeletonCellWidths = ['w-36', 'w-24', 'w-36', 'w-28', 'w-28', 'w-16'];

export function CustomerTable({
  customers,
  isLoading = false,
  onEditCustomer,
  onPrefetchEditCustomer,
}: CustomerTableProps) {
  const { t } = useTranslation();
  const { locale } = useLocalization();
  const customerColumns = useMemo(
    () =>
      customerColumnHelper.columns([
        customerColumnHelper.accessor('name', {
          header: t('customerDirectory.list.columns.name'),
          cell: ({ row }) => (
            <div className="grid min-w-0 gap-0.5">
              <Link
                className="w-fit max-w-full truncate text-[0.82rem] font-bold text-foreground no-underline hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                to={`/customers/${row.original.id}`}
              >
                {row.original.name}
              </Link>
              {row.original.address ? (
                <span className="max-w-full truncate text-[0.7rem] font-normal text-muted-foreground">
                  {row.original.address}
                </span>
              ) : null}
            </div>
          ),
        }),
        customerColumnHelper.accessor('code', {
          header: t('customerDirectory.list.columns.code'),
        }),
        customerColumnHelper.accessor('phoneNumber', {
          header: t('customerDirectory.list.columns.phone'),
        }),
        customerColumnHelper.display({
          id: 'remainingDebt',
          header: t('customerDirectory.list.columns.remainingDebt'),
          cell: ({ row }) => <CurrencyBalancesCell customer={row.original} locale={locale} variant="remainingDebt" />,
        }),
        customerColumnHelper.display({
          id: 'overdueAmount',
          header: t('customerDirectory.list.columns.overdueAmount'),
          cell: ({ row }) => <CurrencyBalancesCell customer={row.original} locale={locale} variant="overdueAmount" />,
        }),
        customerColumnHelper.display({
          id: 'actions',
          header: t('customerDirectory.list.columns.actions'),
          cell: ({ row }) => (
            <CustomerActionsCell
              customerId={row.original.id}
              customerName={row.original.name}
              onEditCustomer={onEditCustomer}
              onPrefetchEditCustomer={onPrefetchEditCustomer}
            />
          ),
        }),
      ]),
    [locale, onEditCustomer, onPrefetchEditCustomer, t],
  );
  const customerTable = useTable({
    features: customerTableFeatures,
    columns: customerColumns,
    data: isLoading ? [] : customers,
    getRowId: (customer) => customer.id,
  });

  return (
    <section className="h-full min-h-0 overflow-hidden rounded-md border border-border bg-card">
      <div className="h-full overflow-auto">
        <table
          aria-busy={isLoading ? true : undefined}
          className="min-w-[880px] w-full table-fixed border-collapse text-start text-[0.78rem]"
        >
          <colgroup>
            <col className="w-[23%]" /><col className="w-[12%]" /><col className="w-[18%]" />
            <col className="w-[22%]" /><col className="w-[16%]" /><col className="w-[9%]" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-muted text-muted-foreground">
            {customerTable.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    className={`whitespace-nowrap border-b border-border px-4 py-3 text-[0.68rem] font-black uppercase tracking-[0.08em] ${header.id === 'remainingDebt' || header.id === 'overdueAmount' || header.id === 'actions' ? 'text-end' : 'text-start'}`}
                    key={header.id}
                    scope="col"
                  >
                    {header.isPlaceholder ? null : (
                      <customerTable.FlexRender header={header} />
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {isLoading
              ? skeletonRows.map((rowIndex) => (
                  <tr
                    aria-hidden="true"
                    className="border-b border-border last:border-b-0"
                    data-testid="customer-table-skeleton-row"
                    key={rowIndex}
                  >
                    {skeletonCellWidths.map((widthClass, cellIndex) => (
                      <td className="h-[68px] whitespace-nowrap px-4 py-3" key={cellIndex}>
                        <span
                          className={`block h-4 rounded-[4px] bg-muted-foreground/20 motion-safe:animate-pulse ${widthClass}`}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : customerTable.getRowModel().rows.map((row) => (
                  <tr className="h-[68px] border-b border-border/70 transition-colors hover:bg-muted/40 last:border-b-0" key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <td className={`whitespace-nowrap px-4 py-3 font-medium text-muted-foreground ${cell.column.id === 'remainingDebt' || cell.column.id === 'overdueAmount' ? 'text-end' : ''} ${cell.column.id === 'actions' ? 'text-end' : ''}`} key={cell.id}>
                        <customerTable.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
