import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CustomDatePickerProps {
  label?: string;
  value: string;
  onChange: (dateStr: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  inline?: boolean;
  className?: string;
  buttonClassName?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const parseDateParts = (
  dateStr: string
): { year: number; month: number; day: number } | null => {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (
    isNaN(year) ||
    isNaN(month) ||
    isNaN(day) ||
    month < 0 ||
    month > 11 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  return { year, month, day };
};

const formatToDdMmYyyy = (dateStr: string): string => {
  const parsed = parseDateParts(dateStr);
  if (!parsed) return '';
  const dd = String(parsed.day).padStart(2, '0');
  const mm = String(parsed.month + 1).padStart(2, '0');
  return `${dd}/${mm}/${parsed.year}`;
};

const toIsoDateString = (year: number, month: number, day: number): string => {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

/**
 * Formats user typing into DD/MM/YYYY and returns valid ISO YYYY-MM-DD when complete
 */
const formatTypedDateInput = (
  raw: string
): { formatted: string; isoValid: string | null } => {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  let formatted = digits;
  if (digits.length > 4) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length > 2) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  if (digits.length === 8) {
    const day = parseInt(digits.slice(0, 2), 10);
    const month = parseInt(digits.slice(2, 4), 10) - 1;
    const year = parseInt(digits.slice(4, 8), 10);
    if (year >= 1900 && year <= 2100 && month >= 0 && month <= 11 && day >= 1) {
      const maxDay = new Date(year, month + 1, 0).getDate();
      if (day <= maxDay) {
        return {
          formatted,
          isoValid: toIsoDateString(year, month, day),
        };
      }
    }
  }

  return { formatted, isoValid: null };
};

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  label,
  value,
  onChange,
  placeholder = 'DD/MM/YYYY',
  allowClear = false,
  className = '',
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
  const [typedText, setTypedText] = useState<string>(() =>
    formatToDdMmYyyy(value)
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const yearListRef = useRef<HTMLDivElement>(null);
  const activeYearBtnRef = useRef<HTMLButtonElement>(null);
  const pickerIdRef = useRef<string>(
    `dp_${Math.random().toString(36).slice(2, 9)}`
  );

  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUpward: boolean;
  }>({
    top: 0,
    left: 0,
    width: 284,
    openUpward: false,
  });

  const parsedValue = useMemo(() => parseDateParts(value), [value]);

  const [viewYear, setViewYear] = useState<number>(() =>
    parsedValue ? parsedValue.year : new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(() =>
    parsedValue ? parsedValue.month : new Date().getMonth()
  );

  // Sync typedText when external value changes
  useEffect(() => {
    setTypedText(formatToDdMmYyyy(value));
    const p = parseDateParts(value);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
    }
  }, [value]);

  // Scroll active year button into view when compact year picker opens
  useEffect(() => {
    if (isYearPickerOpen && activeYearBtnRef.current && yearListRef.current) {
      const container = yearListRef.current;
      const btn = activeYearBtnRef.current;
      container.scrollTop =
        btn.offsetTop - container.clientHeight / 2 + btn.clientHeight / 2;
    }
  }, [isYearPickerOpen]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const calendarWidth = Math.min(288, viewportW - margin * 2);

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const shouldOpenUpward = spaceBelow < 320 && spaceAbove > spaceBelow;

    let left = rect.left;
    if (left + calendarWidth > viewportW - margin) {
      left = viewportW - calendarWidth - margin;
    }
    left = Math.max(margin, left);

    if (shouldOpenUpward) {
      setPos({
        bottom: viewportH - rect.top + 6,
        left,
        width: calendarWidth,
        openUpward: true,
      });
    } else {
      setPos({
        top: rect.bottom + 6,
        left,
        width: calendarWidth,
        openUpward: false,
      });
    }
  }, []);

  useEffect(() => {
    const handleOtherOpen = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail !== pickerIdRef.current) {
        setIsOpen(false);
        setIsYearPickerOpen(false);
      }
    };
    window.addEventListener('cfb-dropdown-open', handleOtherOpen, {
      passive: true,
    });
    return () =>
      window.removeEventListener('cfb-dropdown-open', handleOtherOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setIsYearPickerOpen(false);
      return;
    }
    updatePosition();

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (!(e.target instanceof Node)) return;
      const target = e.target;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (
        popoverRef.current &&
        e.target instanceof Node &&
        popoverRef.current.contains(e.target)
      ) {
        return;
      }
      updatePosition();
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside, {
      passive: true,
    });
    document.addEventListener('touchstart', handleClickOutside, {
      passive: true,
    });
    document.addEventListener('keydown', handleEscape, { passive: true });
    window.addEventListener('scroll', handleScrollOrResize, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('orientationchange', handleScrollOrResize, {
      passive: true,
    });

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('orientationchange', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  const yearsRange = useMemo(() => {
    const currentYr = new Date().getFullYear();
    const maxYr = currentYr + 10;
    const minYr = 1920;
    const list: number[] = [];
    for (let y = maxYr; y >= minYr; y--) {
      list.push(y);
    }
    return list;
  }, []);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateStr: string }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, dateStr: `empty-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        dateStr: toIsoDateString(viewYear, viewMonth, d),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDateString(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleSelectDay = (dateStr: string) => {
    onChange(dateStr);
    setTypedText(formatToDdMmYyyy(dateStr));
    setIsOpen(false);
  };

  const handleSelectToday = () => {
    const now = new Date();
    const iso = toIsoDateString(now.getFullYear(), now.getMonth(), now.getDate());
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onChange(iso);
    setTypedText(formatToDdMmYyyy(iso));
    setIsOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange('');
    setTypedText('');
    setIsOpen(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      setTypedText('');
      if (allowClear) onChange('');
      return;
    }
    const { formatted, isoValid } = formatTypedDateInput(raw);
    setTypedText(formatted);
    if (isoValid) {
      onChange(isoValid);
      const p = parseDateParts(isoValid);
      if (p) {
        setViewYear(p.year);
        setViewMonth(p.month);
      }
    }
  };

  const handleInputBlur = () => {
    if (!typedText.trim()) {
      if (allowClear) {
        onChange('');
      } else {
        setTypedText(formatToDdMmYyyy(value));
      }
      return;
    }
    const { isoValid } = formatTypedDateInput(typedText);
    if (!isoValid) {
      // Revert to last valid value if incomplete
      setTypedText(formatToDdMmYyyy(value));
    }
  };

  const openCalendar = () => {
    updatePosition();
    window.dispatchEvent(
      new CustomEvent('cfb-dropdown-open', { detail: pickerIdRef.current })
    );
    setIsOpen(true);
  };

  const calendarPopover = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={popoverRef}
          data-date-popover="true"
          initial={{ opacity: 0, y: pos.openUpward ? 6 : -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: pos.openUpward ? 4 : -4, scale: 0.98 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: pos.top,
            bottom: pos.bottom,
            left: pos.left,
            width: pos.width,
            maxWidth: 'calc(100vw - 1.5rem)',
            maxHeight: 'calc(100dvh - 1.5rem)',
            zIndex: 360,
          }}
          onClick={e => e.stopPropagation()}
          className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl overflow-y-auto dropdown-scroll select-none"
        >
          <div className="p-3">
            {/* Month & Compact App-Styled Year Header */}
            <div className="flex items-center justify-between mb-2.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white">
                  {MONTH_NAMES[viewMonth]}
                </span>
                <button
                  type="button"
                  onClick={() => setIsYearPickerOpen(prev => !prev)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold font-mono tabular-nums border transition-colors cursor-pointer ${
                    isYearPickerOpen
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                      : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white border-velaza-200 dark:border-neutral-700'
                  }`}
                >
                  <span>{viewYear}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-150 ${
                      isYearPickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Compact In-App Year Selector Grid */}
            {isYearPickerOpen ? (
              <div className="mb-2">
                <div
                  ref={yearListRef}
                  className="grid grid-cols-4 gap-1 max-h-48 overflow-y-auto dropdown-scroll p-1 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700"
                >
                  {yearsRange.map(yr => {
                    const isSelectedYr = yr === viewYear;
                    return (
                      <button
                        key={yr}
                        ref={isSelectedYr ? activeYearBtnRef : undefined}
                        type="button"
                        onClick={() => {
                          setViewYear(yr);
                          setIsYearPickerOpen(false);
                        }}
                        className={`py-1.5 rounded-lg text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                          isSelectedYr
                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                            : 'text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-700 hover:text-velaza-900 dark:hover:text-white'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-0.5 mb-1">
                  {WEEKDAYS.map(day => (
                    <div
                      key={day}
                      className="text-center text-[10px] font-semibold text-velaza-500 dark:text-neutral-400 py-1"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-0.5">
                  {calendarDays.map(cell => {
                    if (cell.day === null) {
                      return <div key={cell.dateStr} className="h-8" />;
                    }
                    const isSelected = cell.dateStr === value;
                    const isToday = cell.dateStr === todayIso;

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => handleSelectDay(cell.dateStr)}
                        className={`h-8 w-full rounded-lg text-xs font-mono tabular-nums flex items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white font-bold'
                            : isToday
                            ? 'border border-velaza-800 dark:border-emerald-500 bg-velaza-50 dark:bg-emerald-950/40 text-velaza-900 dark:text-emerald-300 font-bold'
                            : 'text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={handleSelectToday}
                className="text-xs font-semibold text-velaza-800 dark:text-emerald-400 hover:underline px-1.5 py-0.5 rounded cursor-pointer"
              >
                Today
              </button>

              <div className="flex items-center gap-2">
                {(allowClear || value) && (
                  <button
                    type="button"
                    onClick={() => handleClear()}
                    className="text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-xs font-medium text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white px-1.5 py-0.5 rounded cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={containerRef} className={`relative min-w-0 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 mb-1.5">
          {label}
        </label>
      )}

      <div
        ref={triggerRef}
        className={`w-full min-h-[38px] flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-xl border bg-white dark:bg-neutral-900 transition-all ${
          isOpen
            ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/10 dark:ring-emerald-500/20'
            : 'border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
        } ${buttonClassName}`}
      >
        <input
          type="text"
          inputMode="numeric"
          value={typedText}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onFocus={openCalendar}
          placeholder={placeholder === 'Select date' ? 'DD/MM/YYYY' : placeholder}
          className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums font-medium text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 outline-none"
        />

        <div className="flex items-center gap-1 shrink-0">
          {allowClear && value && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-400 hover:text-velaza-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Clear date"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => (isOpen ? setIsOpen(false) : openCalendar())}
            className="p-1 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            title="Open calendar"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {typeof document !== 'undefined'
        ? createPortal(calendarPopover, document.body)
        : calendarPopover}
    </div>
  );
};

export default CustomDatePicker;
