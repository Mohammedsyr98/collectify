import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocalization } from '../../localization';

type PaginationControlsProps = {
  ariaLabel: string;
  canMoveToNextPage: boolean;
  canMoveToPreviousPage: boolean;
  nextPageLabel: string;
  onNextPage: () => void;
  onPreviousPage: () => void;
  previousPageLabel: string;
  isDisabled?: boolean;
  currentPage?: number;
  totalPages?: number;
  pageLabel?: (page: number) => string;
  onPageChange?: (page: number) => void;
};

export function PaginationControls({
  ariaLabel,
  canMoveToNextPage,
  canMoveToPreviousPage,
  nextPageLabel,
  onNextPage,
  onPreviousPage,
  previousPageLabel,
  isDisabled = false,
  currentPage,
  totalPages,
  pageLabel,
  onPageChange,
}: PaginationControlsProps) {
  const { metadata } = useLocalization();
  const isRtl = metadata.direction === 'rtl';
  const PreviousIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const pageItems = currentPage && totalPages
    ? getPageItems(currentPage, totalPages)
    : [];

  return (
    <nav aria-label={ariaLabel} className="flex items-center justify-end gap-2">
      <button
        aria-label={previousPageLabel}
        aria-disabled={isDisabled || undefined}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-card text-muted-foreground transition duration-150 hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        disabled={!canMoveToPreviousPage}
        onClick={() => {
          if (!isDisabled) onPreviousPage();
        }}
        type="button"
      >
        <PreviousIcon aria-hidden="true" size={17} strokeWidth={2.5} />
      </button>
      {pageItems.map((item) =>
        typeof item === 'number' ? (
          <button
            aria-current={item === currentPage ? 'page' : undefined}
            aria-disabled={isDisabled || undefined}
            aria-label={pageLabel?.(item)}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-card text-[0.75rem] font-extrabold text-muted-foreground transition hover:bg-muted hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
            key={item}
            onClick={() => {
              if (!isDisabled) onPageChange?.(item);
            }}
            type="button"
          >
            {item}
          </button>
        ) : (
          <span aria-hidden="true" className="px-1 text-muted-foreground" key={item}>
            …
          </span>
        ),
      )}
      <button
        aria-label={nextPageLabel}
        aria-disabled={isDisabled || undefined}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[5px] border border-border bg-card text-muted-foreground transition duration-150 hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        disabled={!canMoveToNextPage}
        onClick={() => {
          if (!isDisabled) onNextPage();
        }}
        type="button"
      >
        <NextIcon aria-hidden="true" size={17} strokeWidth={2.5} />
      </button>
    </nav>
  );
}

type PageItem = number | 'start-ellipsis' | 'end-ellipsis';

function getPageItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const visiblePages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);

  if (currentPage <= 4) {
    visiblePages.add(2).add(3).add(4).add(5);
  }

  if (currentPage >= totalPages - 3) {
    visiblePages.add(totalPages - 1).add(totalPages - 2).add(totalPages - 3).add(totalPages - 4);
  }

  const pages = [...visiblePages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);
  const items: PageItem[] = [];

  pages.forEach((page, index) => {
    const previousPage = pages[index - 1];
    if (previousPage && page - previousPage > 1) {
      items.push(previousPage === 1 ? 'start-ellipsis' : 'end-ellipsis');
    }
    items.push(page);
  });

  return items;
}
