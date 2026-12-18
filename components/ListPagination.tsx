import React from 'react';
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';

interface ListPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const ListPagination: React.FC<ListPaginationProps> = ({
  currentPage,
  totalItems,
  pageSize = 20,
  onPageChange,
  className = '',
}) => {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  return (
    <div
      className={`mt-3.5 sm:mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-card ${className}`}
    >
      <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 tabular-nums">
        Showing{' '}
        <span className="font-semibold text-velaza-900 dark:text-white">
          {startItem}–{endItem}
        </span>{' '}
        of{' '}
        <span className="font-semibold text-velaza-900 dark:text-white">
          {totalItems}
        </span>{' '}
        items
      </span>

      <div className="flex items-center gap-1.5 ml-auto">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safePage <= 1}
          title="First page"
          aria-label="First page"
          className="w-8 h-8 rounded-xl flex items-center justify-center bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:border-velaza-300 dark:hover:border-neutral-600 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation cursor-pointer"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          title="Previous page"
          aria-label="Previous page"
          className="w-8 h-8 rounded-xl flex items-center justify-center bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:border-velaza-300 dark:hover:border-neutral-600 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <span className="h-8 px-2.5 rounded-xl bg-velaza-100/80 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white inline-flex items-center justify-center text-xs font-mono font-semibold tabular-nums">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          title="Next page"
          aria-label="Next page"
          className="w-8 h-8 rounded-xl flex items-center justify-center bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:border-velaza-300 dark:hover:border-neutral-600 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation cursor-pointer"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={safePage >= totalPages}
          title="Last page"
          aria-label="Last page"
          className="w-8 h-8 rounded-xl flex items-center justify-center bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:border-velaza-300 dark:hover:border-neutral-600 disabled:opacity-35 disabled:pointer-events-none transition-colors touch-manipulation cursor-pointer"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default ListPagination;
