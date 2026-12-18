import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Filter as FilterIcon, RotateCcw, X, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CustomSelect, { SelectOption } from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';

export interface ExtraFilterField {
  label: string;
  value: string;
  defaultValue?: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

export interface FilterProps {
  year: string;
  onYearChange: (year: string) => void;
  yearOptions?: SelectOption[];
  defaultYear?: string;
  allowAllYears?: boolean;
  month?: string;
  onMonthChange?: (month: string) => void;
  monthOptions?: SelectOption[];
  defaultMonth?: string;
  startDate?: string;
  onStartDateChange?: (date: string) => void;
  endDate?: string;
  onEndDateChange?: (date: string) => void;
  extraFilters?: ExtraFilterField[];
  onReset?: () => void;
  align?: 'right' | 'left';
  buttonLabel?: string;
  iconOnly?: boolean;
}

export const STANDARD_MONTH_OPTIONS: SelectOption[] = [
  { value: 'ALL', label: 'All Months' },
  { value: '0', label: 'January' },
  { value: '1', label: 'February' },
  { value: '2', label: 'March' },
  { value: '3', label: 'April' },
  { value: '4', label: 'May' },
  { value: '5', label: 'June' },
  { value: '6', label: 'July' },
  { value: '7', label: 'August' },
  { value: '8', label: 'September' },
  { value: '9', label: 'October' },
  { value: '10', label: 'November' },
  { value: '11', label: 'December' },
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const Filter: React.FC<FilterProps> = ({
  year,
  onYearChange,
  yearOptions,
  defaultYear = 'ALL',
  allowAllYears = true,
  month = 'ALL',
  onMonthChange,
  monthOptions = STANDARD_MONTH_OPTIONS,
  defaultMonth = 'ALL',
  startDate = '',
  onStartDateChange,
  endDate = '',
  onEndDateChange,
  extraFilters = [],
  onReset,
  align = 'right',
  buttonLabel = 'Filter',
  iconOnly = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isInsideDrawer, setIsInsideDrawer] = useState(false);
  const [popoverRect, setPopoverRect] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 72, left: 16, width: 320 });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      setIsInsideDrawer(
        Boolean(containerRef.current.closest('[data-mobile-options-drawer="true"]'))
      );
    }
  }, []);

  const updatePopoverPosition = useCallback(() => {
    if (!buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const drawerEl = containerRef.current?.closest(
      '[data-mobile-options-drawer="true"]'
    ) as HTMLElement | null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;

    if (drawerEl) {
      const dRect = drawerEl.getBoundingClientRect();
      const width = Math.min(336, Math.max(240, dRect.width - 24));
      const left = Math.max(
        margin,
        Math.min(vw - width - margin, dRect.left + (dRect.width - width) / 2)
      );
      const top = Math.min(
        Math.max(rect.bottom + 8, dRect.top + 56),
        Math.max(56, vh - 360)
      );
      setPopoverRect({ top, left, width });
      return;
    }

    const width = Math.min(340, vw - margin * 2);
    let left = align === 'right' ? rect.right - width : rect.left;
    left = Math.max(margin, Math.min(vw - width - margin, left));
    const top = Math.min(rect.bottom + 8, Math.max(56, vh - 360));
    setPopoverRect({ top, left, width });
  }, [align]);

  const computedYearOptions = useMemo<SelectOption[]>(() => {
    if (yearOptions && yearOptions.length > 0) return yearOptions;
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    const endYear = currentYear + 5;
    const opts: SelectOption[] = allowAllYears
      ? [{ value: 'ALL', label: 'All Years' }]
      : [];
    for (let y = endYear; y >= startYear; y--) {
      opts.push({ value: y.toString(), label: y.toString() });
    }
    return opts;
  }, [yearOptions, allowAllYears]);

  useEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (
        containerRef.current?.contains(target) ||
        popoverRef.current?.contains(target) ||
        target.closest('[data-keep-menu-open="true"]')
      ) {
        return;
      }
      setIsOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside, { passive: true });
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    document.addEventListener('keydown', handleEscape, { passive: true });
    window.addEventListener('resize', updatePopoverPosition, { passive: true });
    window.addEventListener('scroll', updatePopoverPosition, { capture: true, passive: true });

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('resize', updatePopoverPosition);
      window.removeEventListener('scroll', updatePopoverPosition, true);
    };
  }, [isOpen, updatePopoverPosition]);

  // Compute active filter count
  let activeCount = 0;
  if (year !== undefined && year !== defaultYear) activeCount++;
  if (onMonthChange && month !== undefined && month !== defaultMonth) activeCount++;
  if (onStartDateChange && startDate) activeCount++;
  if (onEndDateChange && endDate) activeCount++;
  extraFilters.forEach(f => {
    const def = f.defaultValue ?? 'ALL';
    if (f.value !== def) activeCount++;
  });

  const activeSummaryLabel = useMemo(() => {
    const hasYear = year && year !== 'ALL';
    const hasMonth = onMonthChange && month !== undefined && month !== 'ALL';
    const monthIdx = hasMonth ? parseInt(month, 10) : -1;
    const monthShort =
      monthIdx >= 0 && monthIdx < 12 ? SHORT_MONTH_NAMES[monthIdx] : '';

    if (hasMonth && hasYear) return `${monthShort} ${year}`;
    if (hasMonth) return monthShort;
    if (hasYear && year !== defaultYear) return year;
    return buttonLabel;
  }, [year, month, onMonthChange, defaultYear, buttonLabel]);

  const handleResetAll = () => {
    if (onReset) {
      onReset();
    } else {
      onYearChange(defaultYear);
      if (onMonthChange) onMonthChange(defaultMonth);
      if (onStartDateChange) onStartDateChange('');
      if (onEndDateChange) onEndDateChange('');
      extraFilters.forEach(f => f.onChange(f.defaultValue ?? 'ALL'));
    }
  };

  const applyThisMonth = () => {
    const now = new Date();
    onYearChange(now.getFullYear().toString());
    if (onMonthChange) onMonthChange(now.getMonth().toString());
    if (onStartDateChange) onStartDateChange('');
    if (onEndDateChange) onEndDateChange('');
  };

  const applyThisYear = () => {
    const now = new Date();
    onYearChange(now.getFullYear().toString());
    if (onMonthChange) onMonthChange('ALL');
    if (onStartDateChange) onStartDateChange('');
    if (onEndDateChange) onEndDateChange('');
  };

  const applyAllTime = () => {
    if (allowAllYears) {
      onYearChange('ALL');
    } else {
      onYearChange(new Date().getFullYear().toString());
    }
    if (onMonthChange) onMonthChange('ALL');
    if (onStartDateChange) onStartDateChange('');
    if (onEndDateChange) onEndDateChange('');
  };

  const showIconOnly = iconOnly && !isInsideDrawer;

  const popoverNode = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={popoverRef}
          data-keep-menu-open="true"
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 6 }}
          transition={{ duration: 0.15 }}
          style={{
            position: 'fixed',
            top: popoverRect.top,
            left: popoverRect.left,
            width: popoverRect.width,
            zIndex: 340,
          }}
          onClick={e => e.stopPropagation()}
          className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-4 space-y-3.5 max-h-[78vh] overflow-y-auto overflow-x-hidden custom-scrollbar touch-pan-y overscroll-contain"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-velaza-900 dark:text-white uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5 text-velaza-500 dark:text-emerald-400" />
              Date &amp; Filters
            </span>
            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="flex items-center gap-1 text-[11px] font-semibold text-velaza-500 hover:text-velaza-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Period Presets */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={applyThisMonth}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={applyThisYear}
              className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              This Year
            </button>
            {allowAllYears && (
              <button
                type="button"
                onClick={applyAllTime}
                className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                All Time
              </button>
            )}
          </div>

          {/* Year, Month, Custom Date Range & Extra Selectors */}
          <div className="space-y-3">
            <div
              className={`grid ${
                onMonthChange ? 'grid-cols-2' : 'grid-cols-1'
              } gap-2`}
            >
              <div className="min-w-0">
                <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Year
                </label>
                <CustomSelect
                  value={year}
                  onChange={onYearChange}
                  options={computedYearOptions}
                />
              </div>

              {onMonthChange && (
                <div className="min-w-0">
                  <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Month
                  </label>
                  <CustomSelect
                    value={month}
                    onChange={onMonthChange}
                    options={monthOptions}
                  />
                </div>
              )}
            </div>

            {(onStartDateChange || onEndDateChange) && (
              <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                  Custom Date Range
                </label>
                <div
                  className={`grid ${
                    onStartDateChange && onEndDateChange
                      ? 'grid-cols-2'
                      : 'grid-cols-1'
                  } gap-2`}
                >
                  {onStartDateChange && (
                    <div className="min-w-0">
                      <span className="block text-[10px] text-velaza-400 dark:text-slate-500 mb-1">
                        From Date
                      </span>
                      <CustomDatePicker
                        inline
                        allowClear
                        value={startDate}
                        onChange={onStartDateChange}
                        placeholder="Start date"
                      />
                    </div>
                  )}
                  {onEndDateChange && (
                    <div className="min-w-0">
                      <span className="block text-[10px] text-velaza-400 dark:text-slate-500 mb-1">
                        To Date
                      </span>
                      <CustomDatePicker
                        inline
                        allowClear
                        value={endDate}
                        onChange={onEndDateChange}
                        placeholder="End date"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {extraFilters.length > 0 && (
              <div
                className={`pt-1 grid ${
                  extraFilters.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                } gap-2`}
              >
                {extraFilters.map((field, i) => (
                  <div
                    key={i}
                    className={`min-w-0 ${
                      extraFilters.length % 2 === 1 &&
                      i === extraFilters.length - 1 &&
                      extraFilters.length > 1
                        ? 'col-span-2'
                        : ''
                    }`}
                  >
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1 truncate">
                      {field.label}
                    </label>
                    <CustomSelect
                      value={field.value}
                      onChange={field.onChange}
                      options={field.options}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div
      ref={containerRef}
      className={`relative touch-manipulation ${isInsideDrawer ? 'w-full' : 'inline-block'}`}
    >
      <button
        ref={buttonRef}
        type="button"
        data-keep-menu-open="true"
        onClick={() => {
          const inDrawer = Boolean(
            containerRef.current?.closest('[data-mobile-options-drawer="true"]')
          );
          if (inDrawer !== isInsideDrawer) setIsInsideDrawer(inDrawer);
          if (!isOpen) updatePopoverPosition();
          setIsOpen(prev => !prev);
        }}
        className={`relative flex items-center justify-center rounded-xl text-xs sm:text-sm font-semibold border transition-all touch-manipulation cursor-pointer whitespace-nowrap ${
          showIconOnly
            ? 'w-9 h-9'
            : isInsideDrawer
              ? 'w-full h-10 gap-2 px-3'
              : 'gap-2 px-3 py-2'
        } ${
          activeCount > 0 || isOpen
            ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
            : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-200 border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800'
        }`}
        title={activeSummaryLabel}
        aria-label={activeSummaryLabel}
        aria-expanded={isOpen}
      >
        <FilterIcon className="w-4 h-4 shrink-0" />
        {!showIconOnly && <span className="truncate">{activeSummaryLabel}</span>}
        {activeCount > 0 && (
          <span
            className={
              showIconOnly
                ? 'absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold bg-emerald-600 dark:bg-velaza-800 text-white flex items-center justify-center border border-white dark:border-neutral-900'
                : 'px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-white/20 text-white shrink-0'
            }
          >
            {activeCount}
          </span>
        )}
      </button>

      {typeof document !== 'undefined'
        ? createPortal(popoverNode, document.body)
        : popoverNode}
    </div>
  );
};

export default Filter;
