import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  disabled?: boolean;
  fontFamily?: string;
}

interface CustomSelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
  inline?: boolean;
}

interface DropdownPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select option',
  icon,
  className = '',
  buttonClassName = '',
  disabled = false,
  inline = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isInsideMobileDrawer, setIsInsideMobileDrawer] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selectIdRef = useRef<string>(
    `sel_${Math.random().toString(36).slice(2, 9)}`
  );

  const [pos, setPos] = useState<DropdownPosition>({
    top: 0,
    left: 0,
    width: 200,
    maxHeight: 260,
    openUpward: false,
  });

  const selectedOption = options.find(opt => opt.value === value);
  const useInlineAccordion = Boolean(inline);

  useEffect(() => {
    if (containerRef.current) {
      const inDrawer = Boolean(
        containerRef.current.closest('[data-mobile-options-drawer="true"]')
      );
      setIsInsideMobileDrawer(inDrawer);
    }
  }, []);

  const updatePosition = useCallback(() => {
    if (useInlineAccordion || !buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;

    const drawerEl = containerRef.current?.closest(
      '[data-mobile-options-drawer="true"]'
    ) as HTMLElement | null;
    const boundsLeft = drawerEl ? drawerEl.getBoundingClientRect().left + 12 : margin;
    const boundsRight = drawerEl
      ? drawerEl.getBoundingClientRect().right - 12
      : viewportW - margin;
    const availableW = Math.max(180, boundsRight - boundsLeft);

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const shouldOpenUpward = spaceBelow < 210 && spaceAbove > spaceBelow;

    const availableHeight = shouldOpenUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(280, availableHeight - 8));

    const targetWidth = drawerEl
      ? Math.min(Math.max(rect.width, 240), availableW)
      : Math.min(Math.max(rect.width, 190), availableW);
    let left = drawerEl
      ? boundsLeft + (availableW - targetWidth) / 2
      : rect.left;
    if (left + targetWidth > boundsRight) {
      left = boundsRight - targetWidth;
    }
    left = Math.max(boundsLeft, left);

    if (shouldOpenUpward) {
      setPos({
        bottom: viewportH - rect.top + 6,
        left,
        width: targetWidth,
        maxHeight,
        openUpward: true,
      });
    } else {
      setPos({
        top: rect.bottom + 6,
        left,
        width: targetWidth,
        maxHeight,
        openUpward: false,
      });
    }
  }, [useInlineAccordion]);

  useEffect(() => {
    const handleOtherOpen = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail !== selectIdRef.current) {
        setIsOpen(false);
      }
    };
    window.addEventListener('cfb-dropdown-open', handleOtherOpen, {
      passive: true,
    });
    return () =>
      window.removeEventListener('cfb-dropdown-open', handleOtherOpen);
  }, []);

  useEffect(() => {
    if (!isOpen || useInlineAccordion) return;
    updatePosition();

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (!(e.target instanceof Node)) return;
      const target = e.target;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (
        menuRef.current &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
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
  }, [isOpen, updatePosition, useInlineAccordion]);

  const handleToggleOpen = () => {
    if (disabled) return;
    const inDrawer = Boolean(
      containerRef.current?.closest('[data-mobile-options-drawer="true"]')
    );
    if (inDrawer !== isInsideMobileDrawer) {
      setIsInsideMobileDrawer(inDrawer);
    }
    if (!isOpen) {
      if (!inDrawer && !inline) {
        updatePosition();
      }
      window.dispatchEvent(
        new CustomEvent('cfb-dropdown-open', { detail: selectIdRef.current })
      );
    }
    setIsOpen(prev => !prev);
  };

  const renderOptionsList = () =>
    options.length === 0 ? (
      <div className="px-3 py-2.5 text-xs text-velaza-500 dark:text-neutral-400 text-center">
        No options available
      </div>
    ) : (
      options.map(opt => {
        const isSelected = opt.value === value;
        const isLocked = Boolean(opt.disabled) && !isSelected;
        return (
          <button
            key={opt.value}
            type="button"
            data-keep-menu-open="true"
            disabled={isLocked}
            onClick={() => {
              if (isLocked) return;
              onChange(opt.value);
              setIsOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-[13px] text-left transition-colors touch-manipulation min-h-[36px] ${
              isSelected
                ? 'font-semibold bg-velaza-800 dark:bg-emerald-600 text-white'
                : isLocked
                ? 'opacity-50 cursor-not-allowed text-velaza-400 dark:text-neutral-500'
                : 'text-velaza-900 dark:text-neutral-100 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer'
            }`}
          >
            <div className="min-w-0 flex-1">
              <span
                className="block whitespace-normal break-words leading-snug"
                style={opt.fontFamily ? { fontFamily: opt.fontFamily } : undefined}
              >
                {opt.label}
              </span>
              {opt.sublabel && (
                <span
                  className={`block text-[11px] whitespace-normal break-words mt-0.5 ${
                    isSelected
                      ? 'text-white/80'
                      : 'text-velaza-500 dark:text-neutral-400'
                  }`}
                >
                  {opt.sublabel}
                </span>
              )}
            </div>
            {isSelected ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : isLocked ? (
              <Lock className="w-3.5 h-3.5 shrink-0 text-velaza-400 dark:text-neutral-500" />
            ) : null}
          </button>
        );
      })
    );

  const dropdownMenu = (
    <AnimatePresence>
      {isOpen && !useInlineAccordion && (
        <motion.div
          ref={menuRef}
          data-custom-select-portal="true"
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
            zIndex: 360,
          }}
          onClick={e => e.stopPropagation()}
          className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl overflow-hidden"
        >
          <div
            style={{ maxHeight: pos.maxHeight }}
            className="overflow-y-auto dropdown-scroll touch-pan-y overscroll-contain p-1.5 space-y-0.5"
          >
            {renderOptionsList()}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div
      ref={containerRef}
      data-mobile-full-width="true"
      className={`relative min-w-0 ${useInlineAccordion ? 'col-span-2 w-full' : ''} ${className}`}
    >
      {label && (
        <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 mb-1.5">
          {label}
        </label>
      )}
      <button
        ref={buttonRef}
        type="button"
        data-keep-menu-open="true"
        disabled={disabled}
        onClick={handleToggleOpen}
        className={`w-full min-h-[38px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all outline-none touch-manipulation ${
          isOpen
            ? 'bg-white dark:bg-neutral-900 border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/10 dark:ring-emerald-500/20'
            : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
        } text-velaza-900 dark:text-white ${
          disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
        } ${buttonClassName}`}
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          {icon && (
            <span className="text-velaza-500 dark:text-neutral-400 shrink-0">
              {icon}
            </span>
          )}
          <span
            className={`truncate ${
              !selectedOption ? 'text-velaza-400 dark:text-neutral-500' : ''
            }`}
            style={
              selectedOption?.fontFamily
                ? { fontFamily: selectedOption.fontFamily }
                : undefined
            }
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && useInlineAccordion && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-0.5 max-h-56 overflow-y-auto custom-scrollbar">
              {renderOptionsList()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!useInlineAccordion &&
        (typeof document !== 'undefined'
          ? createPortal(dropdownMenu, document.body)
          : dropdownMenu)}
    </div>
  );
};

export default CustomSelect;
