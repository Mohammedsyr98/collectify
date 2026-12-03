import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

import {
  currencySchema,
  paymentSchedulePeriodSchema,
  paymentScheduleQuerySchema,
  type Currency,
  type PaymentScheduleListResponse,
  type PaymentSchedulePeriod,
} from '@collectify/contracts';

import { usePaymentScheduleQuery } from '@/features/payments';
import { useDebouncedSearchQuery } from '@/shared/useDebouncedSearchQuery';
import { usePageQueryParam } from '@/shared/usePageQueryParam';

const emptyItems: never[] = [];

type CurrencySelection = 'all' | Currency;

export function usePaymentScheduleView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const lastSuccessfulResponse = useRef<PaymentScheduleListResponse | undefined>(undefined);
  const { page, setPage } = usePageQueryParam('page');
  const search = useDebouncedSearchQuery({
    pageParamName: 'page',
    searchParamName: 'search',
  });
  const period = parsePeriod(searchParams.get('period'));
  const currency = parseCurrency(searchParams.get('currency'));
  const query = paymentScheduleQuerySchema.parse({
    period,
    page,
    search: search.effectiveValue,
    currency: currency === 'all' ? undefined : currency,
  });
  const scheduleQuery = usePaymentScheduleQuery(query);
  useEffect(() => {
    if (scheduleQuery.data && !scheduleQuery.isPlaceholderData) {
      lastSuccessfulResponse.current = scheduleQuery.data;
    }
  }, [scheduleQuery.data, scheduleQuery.isPlaceholderData]);

  const response = scheduleQuery.data ?? lastSuccessfulResponse.current;
  const items = response?.items ?? emptyItems;
  const totalItems = response?.totalItems ?? 0;
  const totalPages = response?.totalPages ?? 0;
  const lastAvailablePage = totalPages > 0 ? totalPages : 1;
  const isLoadingRows =
    scheduleQuery.isPending || (scheduleQuery.isPlaceholderData && items.length === 0);

  useEffect(() => {
    const nextSearchParams = new URLSearchParams(searchParams);
    let needsReplace = false;
    const normalizedSearch = search.effectiveValue || null;
    const normalizedCurrency = currency === 'all' ? null : currency;
    const rawPeriod = searchParams.get('period');

    if (searchParams.get('search') !== normalizedSearch) {
      if (normalizedSearch) {
        nextSearchParams.set('search', normalizedSearch);
      } else {
        nextSearchParams.delete('search');
      }
      needsReplace = true;
    }

    if (searchParams.get('currency') !== normalizedCurrency) {
      if (normalizedCurrency) {
        nextSearchParams.set('currency', normalizedCurrency);
      } else {
        nextSearchParams.delete('currency');
      }
      needsReplace = true;
    }

    if (rawPeriod !== null && !paymentSchedulePeriodSchema.safeParse(rawPeriod).success) {
      nextSearchParams.set('period', 'dueNow');
      needsReplace = true;
    }

    if (needsReplace) {
      setSearchParams(nextSearchParams, { replace: true });
    }
  }, [currency, search.effectiveValue, searchParams, setSearchParams]);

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

  const selectCurrency = (nextCurrency: CurrencySelection) => {
    const nextSearchParams = new URLSearchParams(searchParams);
    if (nextCurrency === 'all') {
      nextSearchParams.delete('currency');
    } else {
      nextSearchParams.set('currency', nextCurrency);
    }
    nextSearchParams.set('page', '1');
    setSearchParams(nextSearchParams);
  };

  return {
    items,
    period,
    currency,
    search: {
      onChange: search.onChange,
      value: search.value,
    },
    counts: response?.counts,
    isLoadingRows,
    isFetching: scheduleQuery.isFetching,
    error: scheduleQuery.isError
      ? {
          isRetrying: scheduleQuery.isFetching,
          retry: scheduleQuery.refetch,
        }
      : undefined,
    isEmpty: !scheduleQuery.isError
      && scheduleQuery.isSuccess
      && !scheduleQuery.isPlaceholderData
      && !isLoadingRows
      && totalItems === 0,
    hasActiveFilters: Boolean(query.search) || currency !== 'all',
    totalItems,
    pagination: {
      canMoveToNextPage: page < totalPages,
      canMoveToPreviousPage: page > 1,
      moveToNextPage: () => setPage(page + 1),
      moveToPreviousPage: () => setPage(page - 1),
      showsControls: Boolean(response && totalPages > 1),
    },
    selectPeriod,
    selectCurrency,
  };
}

function parsePeriod(value: string | null): PaymentSchedulePeriod {
  const parsed = paymentSchedulePeriodSchema.safeParse(value);
  return parsed.success ? parsed.data : 'dueNow';
}

function parseCurrency(value: string | null): CurrencySelection {
  const parsed = currencySchema.safeParse(value);
  return parsed.success ? parsed.data : 'all';
}
