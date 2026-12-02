import { useEffect } from 'react';
import { useSearchParams } from 'react-router';

import {
  paymentSchedulePeriodSchema,
  paymentScheduleQuerySchema,
  type PaymentSchedulePeriod,
} from '@collectify/contracts';

import { usePaymentScheduleQuery } from '@/features/payments';
import { usePageQueryParam } from '@/shared/usePageQueryParam';

const emptyItems: never[] = [];

export function usePaymentScheduleView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, setPage } = usePageQueryParam('page');
  const period = parsePeriod(searchParams.get('period'));
  const query = paymentScheduleQuerySchema.parse({ period, page });
  const scheduleQuery = usePaymentScheduleQuery(query);
  const response = scheduleQuery.data;
  const items = response?.items ?? emptyItems;
  const totalItems = response?.totalItems ?? 0;
  const totalPages = response?.totalPages ?? 0;
  const lastAvailablePage = totalPages > 0 ? totalPages : 1;
  const isLoadingRows = scheduleQuery.isPending || scheduleQuery.isPlaceholderData;

  useEffect(() => {
    if (!scheduleQuery.isSuccess || scheduleQuery.isPlaceholderData) {
      return;
    }

    if (query.page > lastAvailablePage) {
      setPage(lastAvailablePage, { replace: true });
    }
  }, [
    lastAvailablePage,
    query.page,
    scheduleQuery.isPlaceholderData,
    scheduleQuery.isSuccess,
    setPage,
  ]);

  const selectPeriod = (nextPeriod: PaymentSchedulePeriod) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set('period', nextPeriod);
    nextSearchParams.set('page', '1');
    setSearchParams(nextSearchParams);
  };

  return {
    items,
    period,
    counts: response?.counts,
    isLoadingRows,
    status: scheduleQuery.isError
      ? {
          kind: 'error' as const,
          isRetrying: scheduleQuery.isFetching,
          retry: scheduleQuery.refetch,
        }
      : scheduleQuery.isSuccess && !isLoadingRows && totalItems === 0
        ? { kind: 'empty' as const }
        : { kind: 'ready' as const },
    pagination: {
      canMoveToNextPage: page < totalPages,
      canMoveToPreviousPage: page > 1,
      moveToNextPage: () => setPage(page + 1),
      moveToPage: (nextPage: number) => setPage(nextPage),
      moveToPreviousPage: () => setPage(page - 1),
      page,
      totalItems,
      totalPages,
      showsControls: Boolean(response && totalPages > 1),
    },
    selectPeriod,
  };
}

function parsePeriod(value: string | null): PaymentSchedulePeriod {
  const parsed = paymentSchedulePeriodSchema.safeParse(value);
  return parsed.success ? parsed.data : 'dueNow';
}
