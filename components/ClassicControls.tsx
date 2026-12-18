import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  useLayoutEffect,
} from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  Search,
  X,
  XCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Check,
  CheckCircle2,
  Info,
  AlertTriangle,
  Plus,
} from 'lucide-react';
import {
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicEmptyState,
  ClassicStatusBadge,
  ClassicColorBadge,
  ClassicCountBadge,
  getClassicColorToneForText,
  formatClassicDate,
  formatClassicTime12h,
  StandardToggleSwitch,
  type ClassicColorBadgeTone,
} from './StandardUIControls';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';

export const CLASSIC_EASE = [0.22, 1, 0.36, 1] as const;

export {
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicEmptyState,
  ClassicStatusBadge,
  ClassicColorBadge,
  ClassicCountBadge,
  getClassicColorToneForText,
  formatClassicDate,
  formatClassicTime12h,
};
export type { ClassicColorBadgeTone };

/* =============================================================================
   1. BADGE SYSTEM (Classic Velaza EndSlot & Status Tones)
============================================================================= */
export type ClassicBadgeTone = 'blue' | 'amber' | 'emerald' | 'red' | 'neutral';

export const ClassicEndSlotBadge: React.FC<{
  value: string | number;
  tone?: ClassicBadgeTone;
  shape?: 'circle' | 'chip';
  className?: string;
}> = ({ value, tone = 'blue', shape, className = '' }) => {
  const isNumeric = typeof value === 'number' || /^\d+\+?$/.test(String(value));
  const resolvedShape = shape ?? (isNumeric ? 'circle' : 'chip');
  const displayValue =
    typeof value === 'number' && value > 99 ? '99+' : value;

  const toneCls: Record<ClassicBadgeTone, string> = {
    blue: 'bg-sky-600 text-white font-bold',
    amber: 'bg-amber-400 text-slate-950 font-bold',
    emerald: 'bg-velaza-800 dark:bg-emerald-600 text-white font-bold',
    red: 'bg-rose-600 text-white font-bold',
    neutral:
      'bg-velaza-100 text-velaza-700 dark:bg-neutral-800 dark:text-neutral-200 font-semibold',
  };

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 tabular-nums leading-none ${
        resolvedShape === 'circle'
          ? 'min-w-[18px] h-[18px] px-1.5 rounded-full text-[10.5px]'
          : 'h-[18px] px-2 rounded-full text-[10.5px]'
      } ${toneCls[tone]} ${className}`}
    >
      {displayValue}
    </span>
  );
};

export type ClassicStatusBadgeTone =
  | 'active'
  | 'pending'
  | 'failed'
  | 'review'
  | 'draft'
  | 'youth'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'inactive'
  | 'archived';

/* =============================================================================
   2. CITATIONS (Inline & Source List)
============================================================================= */
export const ClassicInlineCitation: React.FC<{
  index?: number | string;
  label?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  title?: string;
  className?: string;
}> = ({ index, label, icon, onClick, title, className = '' }) => {
  if (index !== undefined && !label) {
    const Comp = onClick ? 'button' : 'span';
    return (
      <Comp
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        title={title}
        className={`inline-flex items-center justify-center align-super min-w-[18px] h-[18px] px-1 rounded-full bg-velaza-100 dark:bg-neutral-800 text-[10px] font-semibold text-velaza-700 dark:text-neutral-200 tabular-nums leading-none ${
          onClick ? 'cursor-pointer hover:bg-velaza-200 dark:hover:bg-neutral-700' : ''
        } ${className}`}
      >
        {index}
      </Comp>
    );
  }

  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title || label}
      className={`inline-flex items-center gap-1.5 rounded-full border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 py-0.5 text-[11.5px] font-medium text-velaza-700 dark:text-neutral-200 leading-tight align-middle whitespace-nowrap transition-colors ${
        onClick
          ? 'cursor-pointer hover:border-velaza-400 dark:hover:border-neutral-500 hover:text-velaza-900 dark:hover:text-white'
          : ''
      } ${className}`}
    >
      {icon && (
        <span className="inline-flex items-center justify-center opacity-75 shrink-0">
          {icon}
        </span>
      )}
      <span className="truncate max-w-[180px]">{label}</span>
    </Comp>
  );
};

export interface ClassicSourceItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  title?: string;
}

export const ClassicSourceList: React.FC<{
  heading?: string;
  items: ClassicSourceItem[];
  className?: string;
}> = ({ heading, items, className = '' }) => {
  if (items.length === 0) return null;
  return (
    <div className={`space-y-1.5 ${className}`}>
      {heading && (
        <div className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
          {heading}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {items.map(item => (
          <ClassicInlineCitation
            key={item.id}
            label={item.label}
            icon={item.icon}
            onClick={item.onClick}
            title={item.title}
          />
        ))}
      </div>
    </div>
  );
};

/* =============================================================================
   3. BUTTONS, ICON BUTTONS, BUTTON GROUPS, SPLIT BUTTON & TOGGLES
============================================================================= */
export type ClassicCoreButtonVariant =
  | 'primary'
  | 'secondary'
  | 'surface'
  | 'ghost'
  | 'destructive';

export type ClassicCoreButtonSize = 'sm' | 'md' | 'lg';

export interface ClassicCoreButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ClassicCoreButtonVariant;
  size?: ClassicCoreButtonSize;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  endSlot?: React.ReactNode;
  badge?: string | number;
  badgeTone?: ClassicBadgeTone;
  fullWidth?: boolean;
}

const BUTTON_SIZE_CLS: Record<ClassicCoreButtonSize, string> = {
  sm: 'h-[34px] sm:h-8 px-2.5 text-xs rounded-xl gap-1.5',
  md: 'h-[38px] sm:h-9 px-3.5 text-xs rounded-xl gap-1.5',
  lg: 'h-10 sm:h-10 px-4 text-[13px] rounded-xl gap-2',
};

const getButtonVariantCls = (variant: ClassicCoreButtonVariant): string => {
  switch (variant) {
    case 'primary':
      return 'bg-velaza-800 hover:bg-velaza-900 active:bg-velaza-950 text-white border-transparent dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:active:bg-emerald-700 shadow-xs';
    case 'surface':
      return 'bg-white hover:bg-velaza-50 active:bg-velaza-100 text-velaza-800 border-velaza-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:active:bg-neutral-700 dark:text-neutral-100 dark:border-neutral-700 shadow-2xs';
    case 'secondary':
      return 'bg-velaza-100/85 hover:bg-velaza-200/80 active:bg-velaza-200 text-velaza-900 border-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:active:bg-neutral-600 dark:text-neutral-100 dark:border-neutral-700';
    case 'ghost':
      return 'bg-transparent hover:bg-velaza-100/70 active:bg-velaza-200/70 text-velaza-700 border-transparent dark:hover:bg-neutral-800 dark:active:bg-neutral-700 dark:text-neutral-200';
    case 'destructive':
      return 'bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:hover:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800/60';
  }
};

export const ClassicCoreButton = React.forwardRef<
  HTMLButtonElement,
  ClassicCoreButtonProps
>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      iconLeft,
      iconRight,
      endSlot,
      badge,
      badgeTone = 'blue',
      fullWidth = false,
      className = '',
      type = 'button',
      children,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`relative inline-flex items-center justify-center font-semibold border cursor-pointer select-none whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-velaza-800/25 dark:focus-visible:ring-emerald-500/35 ${
          BUTTON_SIZE_CLS[size]
        } ${getButtonVariantCls(variant)} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...rest}
      >
        <span
          className={`inline-flex items-center justify-center gap-1.5 min-w-0 ${
            loading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {iconLeft && (
            <span className="inline-flex items-center justify-center shrink-0">
              {iconLeft}
            </span>
          )}
          {children && <span className="truncate">{children}</span>}
          {badge !== undefined && badge !== null && badge !== '' && (
            <ClassicEndSlotBadge value={badge} tone={badgeTone} />
          )}
          {endSlot}
          {iconRight && (
            <span className="inline-flex items-center justify-center shrink-0">
              {iconRight}
            </span>
          )}
        </span>
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          </span>
        )}
      </button>
    );
  }
);
ClassicCoreButton.displayName = 'ClassicCoreButton';

export interface ClassicIconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ClassicCoreButtonVariant;
  size?: ClassicCoreButtonSize;
  loading?: boolean;
  icon: React.ReactNode;
  'aria-label': string;
}

const ICON_BTN_SIZE_CLS: Record<ClassicCoreButtonSize, string> = {
  sm: 'w-[34px] h-[34px] sm:w-8 sm:h-8 rounded-xl',
  md: 'w-[38px] h-[38px] sm:w-9 sm:h-9 rounded-xl',
  lg: 'w-10 h-10 rounded-xl',
};

export const ClassicIconButton = React.forwardRef<
  HTMLButtonElement,
  ClassicIconButtonProps
>(
  (
    {
      variant = 'surface',
      size = 'md',
      loading = false,
      disabled = false,
      icon,
      className = '',
      type = 'button',
      title,
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        title={title ?? rest['aria-label']}
        className={`relative inline-flex items-center justify-center border cursor-pointer select-none shrink-0 transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-velaza-800/25 dark:focus-visible:ring-emerald-500/35 ${
          ICON_BTN_SIZE_CLS[size]
        } ${getButtonVariantCls(variant)} ${className}`}
        {...rest}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <span className="inline-flex items-center justify-center shrink-0">
            {icon}
          </span>
        )}
      </button>
    );
  }
);
ClassicIconButton.displayName = 'ClassicIconButton';

export interface ClassicButtonGroupItem {
  id: string;
  label?: string;
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  active?: boolean;
  badge?: string | number;
  badgeTone?: ClassicBadgeTone;
  title?: string;
  destructive?: boolean;
}

export const ClassicButtonGroup: React.FC<{
  items: ClassicButtonGroupItem[];
  variant?: 'secondary' | 'surface' | 'primary';
  activeTone?: 'neutral' | 'primary';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
}> = ({
  items,
  variant = 'surface',
  activeTone = 'neutral',
  size = 'md',
  fullWidth = false,
  className = '',
  ariaLabel,
}) => {
  const heightCls =
    size === 'sm'
      ? 'h-[34px] sm:h-8 px-2.5 text-xs gap-1.5'
      : 'h-[38px] sm:h-9 px-3 text-xs gap-1.5';

  const shellCls =
    variant === 'primary'
      ? 'bg-velaza-800 dark:bg-emerald-600 border-transparent divide-white/20 text-white shadow-xs'
      : variant === 'surface'
      ? 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 divide-velaza-200 dark:divide-neutral-700 text-velaza-800 dark:text-neutral-100 shadow-2xs'
      : 'bg-velaza-100/80 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 divide-velaza-200 dark:divide-neutral-700 text-velaza-800 dark:text-neutral-100';

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-stretch rounded-xl border overflow-hidden divide-x shrink-0 ${shellCls} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {items.map(item => {
        const itemHoverCls =
          variant === 'primary'
            ? 'hover:bg-white/10 active:bg-white/20'
            : item.destructive
            ? 'text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40'
            : item.active
            ? activeTone === 'primary'
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white font-semibold'
              : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-900 dark:text-white font-semibold'
            : 'hover:bg-velaza-50 active:bg-velaza-100 dark:hover:bg-neutral-800 dark:active:bg-neutral-700';

        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled || item.loading}
            onClick={item.onClick}
            title={item.title || item.label}
            aria-pressed={item.active !== undefined ? item.active : undefined}
            className={`relative inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 cursor-pointer select-none transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none ${heightCls} ${
              fullWidth ? 'flex-1 min-w-0' : ''
            } ${itemHoverCls}`}
          >
            <span
              className={`inline-flex items-center justify-center gap-1.5 min-w-0 ${
                item.loading ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {item.icon && (
                <span className="inline-flex items-center justify-center shrink-0">
                  {item.icon}
                </span>
              )}
              {item.label && <span className="truncate">{item.label}</span>}
              {item.badge !== undefined && item.badge !== null && item.badge !== '' && (
                <ClassicEndSlotBadge
                  value={item.badge}
                  tone={item.badgeTone || 'blue'}
                />
              )}
            </span>
            {item.loading && (
              <span className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export interface ClassicSplitMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

export const ClassicSplitButton: React.FC<{
  label: string;
  iconLeft?: React.ReactNode;
  onPrimaryClick: () => void;
  menuItems: ClassicSplitMenuItem[];
  variant?: 'primary' | 'secondary' | 'surface';
  size?: 'sm' | 'md';
  loading?: boolean;
  disabled?: boolean;
  align?: 'left' | 'right';
  className?: string;
}> = ({
  label,
  iconLeft,
  onPrimaryClick,
  menuItems,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  align = 'right',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const heightCls = size === 'sm' ? 'h-[34px] sm:h-8 text-xs' : 'h-[38px] sm:h-9 text-xs';
  const mainPadCls = size === 'sm' ? 'px-2.5 gap-1.5' : 'px-3.5 gap-1.5';
  const caretPadCls = size === 'sm' ? 'px-1.5' : 'px-2';

  const shellCls =
    variant === 'primary'
      ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-transparent divide-white/20 shadow-xs'
      : variant === 'surface'
      ? 'bg-white dark:bg-neutral-900 text-velaza-800 dark:text-neutral-100 border-velaza-200 dark:border-neutral-700 divide-velaza-200 dark:divide-neutral-700'
      : 'bg-velaza-100/85 dark:bg-neutral-800 text-velaza-900 dark:text-neutral-100 border-velaza-200 dark:border-neutral-700 divide-velaza-200 dark:divide-neutral-700';

  const hoverCls =
    variant === 'primary'
      ? 'hover:bg-velaza-900 dark:hover:bg-emerald-500'
      : 'hover:bg-velaza-50 dark:hover:bg-neutral-800';

  return (
    <div ref={rootRef} className={`relative inline-flex shrink-0 ${className}`}>
      <div className={`inline-flex items-stretch rounded-xl border overflow-hidden divide-x ${shellCls}`}>
        <button
          type="button"
          disabled={disabled || loading}
          onClick={onPrimaryClick}
          className={`relative inline-flex items-center justify-center font-semibold whitespace-nowrap cursor-pointer select-none transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed ${heightCls} ${mainPadCls} ${hoverCls}`}
        >
          <span className={`inline-flex items-center gap-1.5 ${loading ? 'opacity-0' : 'opacity-100'}`}>
            {iconLeft && <span className="inline-flex items-center justify-center shrink-0">{iconLeft}</span>}
            <span>{label}</span>
          </span>
          {loading && (
            <span className="absolute inset-0 flex items-center justify-center">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            </span>
          )}
        </button>
        <button
          type="button"
          disabled={disabled || loading}
          aria-label={`More ${label} options`}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen(v => !v)}
          className={`inline-flex items-center justify-center cursor-pointer select-none transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed ${heightCls} ${caretPadCls} ${hoverCls}`}
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 3, scale: 0.98 }}
            transition={{ duration: 0.14, ease: CLASSIC_EASE }}
            className={`absolute top-full mt-1.5 z-50 w-56 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-1 ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {menuItems.map(item => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  item.destructive
                    ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                    : 'text-velaza-900 dark:text-neutral-100 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
              >
                {item.icon && <span className="inline-flex items-center justify-center shrink-0 opacity-85">{item.icon}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold leading-tight">{item.label}</span>
                  {item.description && (
                    <span className="block text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 leading-snug">
                      {item.description}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export interface ClassicToggleButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  icon?: React.ReactNode;
  label?: React.ReactNode;
  badge?: string | number;
  badgeTone?: ClassicBadgeTone;
  size?: 'sm' | 'md';
  tone?: 'neutral' | 'accent';
  surface?: boolean;
}

export const ClassicToggleButton: React.FC<ClassicToggleButtonProps> = ({
  pressed,
  onPressedChange,
  icon,
  label,
  badge,
  badgeTone = 'blue',
  size = 'md',
  tone = 'neutral',
  surface = true,
  className = '',
  disabled = false,
  ...rest
}) => {
  const sizeCls =
    size === 'sm'
      ? 'h-[34px] sm:h-8 px-2.5 text-xs rounded-xl gap-1.5'
      : 'h-[38px] sm:h-9 px-3 text-xs rounded-xl gap-1.5';

  const stateCls = pressed
    ? tone === 'accent'
      ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600 shadow-xs'
      : 'bg-velaza-100 text-velaza-900 border-velaza-300 dark:bg-neutral-800 dark:text-white dark:border-neutral-600'
    : surface
    ? 'bg-white hover:bg-velaza-50 text-velaza-800 border-velaza-200 dark:bg-neutral-900 dark:hover:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-700 shadow-2xs'
    : 'bg-transparent text-velaza-600 border-transparent hover:bg-velaza-50 hover:text-velaza-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={`inline-flex items-center justify-center font-semibold border cursor-pointer select-none whitespace-nowrap shrink-0 transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed ${sizeCls} ${stateCls} ${className}`}
      {...rest}
    >
      {icon && <span className="inline-flex items-center justify-center shrink-0">{icon}</span>}
      {label && <span>{label}</span>}
      {badge !== undefined && badge !== null && badge !== '' && (
        <ClassicEndSlotBadge value={badge} tone={badgeTone} />
      )}
    </button>
  );
};

export interface ClassicToggleOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  badgeTone?: ClassicBadgeTone;
  disabled?: boolean;
}

export const ClassicToggleGroup: React.FC<{
  options: ClassicToggleOption[];
  value: string | string[];
  onChange: (next: any) => void;
  multiple?: boolean;
  size?: 'sm' | 'md';
  tone?: 'neutral' | 'accent';
  surface?: boolean;
  className?: string;
  ariaLabel?: string;
}> = ({
  options,
  value,
  onChange,
  multiple = false,
  size = 'md',
  tone = 'accent',
  surface = true,
  className = '',
  ariaLabel,
}) => {
  const isPressed = (id: string) =>
    multiple ? Array.isArray(value) && value.includes(id) : value === id;

  const handleToggle = (id: string) => {
    if (multiple) {
      const current = Array.isArray(value) ? value : [];
      const next = current.includes(id) ? current.filter(v => v !== id) : [...current, id];
      onChange(next);
    } else {
      onChange(id);
    }
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {options.map(opt => (
        <ClassicToggleButton
          key={opt.id}
          pressed={isPressed(opt.id)}
          onPressedChange={() => handleToggle(opt.id)}
          icon={opt.icon}
          label={opt.label}
          badge={opt.badge}
          badgeTone={opt.badgeTone}
          size={size}
          tone={tone}
          surface={surface}
          disabled={opt.disabled}
        />
      ))}
    </div>
  );
};

/* =============================================================================
   4. TYPEAHEAD, VALIDATED INPUT, TEXTAREA & SELECT
============================================================================= */
export interface ClassicTypeaheadOption {
  id: string;
  label: string;
  subtitle?: string;
  avatarSrc?: string | null;
  meta?: string;
  keywords?: string;
  showAvatar?: boolean;
}

export interface ClassicTypeaheadFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  items: ClassicTypeaheadOption[];
  value: string;
  onChange: (val: string) => void;
  onSelect: (item: ClassicTypeaheadOption) => void;
  onClear?: () => void;
  placeholder?: string;
  emptyLabel?: string;
  showSearchIcon?: boolean;
  showAvatars?: boolean;
  maxResults?: number;
  openOnFocus?: boolean;
  minCharsToOpen?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  inputId?: string;
  className?: string;
  inputClassName?: string;
}

export const ClassicTypeaheadField: React.FC<ClassicTypeaheadFieldProps> = ({
  label,
  helperText,
  error,
  required = false,
  items,
  value,
  onChange,
  onSelect,
  onClear,
  placeholder = 'Search...',
  emptyLabel = 'No matching results',
  showSearchIcon = false,
  showAvatars = false,
  maxResults = 6,
  openOnFocus = true,
  minCharsToOpen = 0,
  disabled = false,
  autoFocus = false,
  inputId,
  className = '',
  inputClassName = '',
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const effectiveMinChars = openOnFocus ? minCharsToOpen : Math.max(1, minCharsToOpen);

  const { visibleMatches, totalMatches } = useMemo(() => {
    const q = value.trim().toLowerCase();
    const filtered = !q
      ? items
      : items.filter(
          item =>
            item.label.toLowerCase().includes(q) ||
            (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
            (item.keywords && item.keywords.toLowerCase().includes(q))
        );
    return {
      visibleMatches: filtered.slice(0, maxResults),
      totalMatches: filtered.length,
    };
  }, [items, value, maxResults]);

  useEffect(() => {
    setActiveIndex(0);
  }, [value, items.length]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && e.target instanceof Node && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
    };
  }, [open]);

  const handleClear = useCallback(() => {
    onChange('');
    onClear?.();
    if (effectiveMinChars > 0) setOpen(false);
    inputRef.current?.focus();
  }, [onChange, onClear, effectiveMinChars]);

  const hasError = Boolean(error && error.trim());
  const canShowPopover = open && value.trim().length >= effectiveMinChars;

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      {helperText && (
        <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
          {helperText}
        </p>
      )}

      <div className={`rounded-xl transition-colors ${hasError ? 'bg-rose-50 dark:bg-rose-950/30' : ''}`}>
        <div
          className={`min-h-[38px] rounded-xl border px-3 flex items-center gap-2 transition-colors ${
            hasError
              ? 'bg-white dark:bg-neutral-900 border-rose-500'
              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 focus-within:border-velaza-800 dark:focus-within:border-emerald-500'
          } ${disabled ? 'opacity-50 pointer-events-none' : ''} ${inputClassName}`}
        >
          {showSearchIcon && <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            autoFocus={autoFocus}
            disabled={disabled}
            aria-expanded={canShowPopover}
            aria-invalid={hasError || undefined}
            value={value}
            onFocus={() => {
              if (value.trim().length >= effectiveMinChars) setOpen(true);
            }}
            onChange={e => {
              const next = e.target.value;
              onChange(next);
              setOpen(next.trim().length >= effectiveMinChars);
            }}
            onKeyDown={e => {
              if (!canShowPopover && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                if (value.trim().length >= effectiveMinChars) setOpen(true);
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex(i => (visibleMatches.length > 0 ? (i + 1) % visibleMatches.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex(i => (visibleMatches.length > 0 ? (i - 1 + visibleMatches.length) % visibleMatches.length : 0));
              } else if (e.key === 'Enter' && canShowPopover && visibleMatches[activeIndex]) {
                e.preventDefault();
                onSelect(visibleMatches[activeIndex]);
                setOpen(false);
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            placeholder={placeholder}
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs sm:text-[13px] text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500"
          />
          {hasError ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear invalid input"
              className="p-0.5 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
            >
              <XCircle className="w-4 h-4" />
            </button>
          ) : value ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear field"
              className="p-0.5 rounded-md text-velaza-400 hover:text-velaza-800 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
        {hasError && (
          <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-rose-700 dark:text-rose-300 leading-snug">
            {error}
          </div>
        )}
      </div>

      <AnimatePresence>
        {canShowPopover && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: 4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.99 }}
            transition={{ duration: 0.13, ease: CLASSIC_EASE }}
            className="absolute left-0 right-0 top-full mt-1.5 z-[60] rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl p-1 max-h-60 overflow-y-auto custom-scrollbar"
          >
            {visibleMatches.length === 0 ? (
              <div className="py-4 px-3 text-center text-xs text-velaza-500 dark:text-neutral-400">
                {emptyLabel}
              </div>
            ) : (
              <>
                {visibleMatches.map((item, idx) => {
                  const isSelected = value.trim().toLowerCase() === item.label.trim().toLowerCase();
                  const isHighlighted = idx === activeIndex;
                  const renderAvatar = item.showAvatar ?? showAvatars;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={e => {
                        e.preventDefault();
                        onSelect(item);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left cursor-pointer transition-colors ${
                        isHighlighted
                          ? 'bg-velaza-100 dark:bg-neutral-800'
                          : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/70'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {renderAvatar && (
                          <ClassicAvatar src={item.avatarSrc || undefined} name={item.label} size="xs" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-velaza-900 dark:text-white truncate">
                            {item.label}
                          </div>
                          {item.subtitle && (
                            <div className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                              {item.subtitle}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.meta && (
                          <span className="text-[10.5px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                            {item.meta}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
                {totalMatches > visibleMatches.length && (
                  <div className="px-2.5 py-1.5 mt-0.5 border-t border-velaza-100 dark:border-neutral-800 text-[10.5px] text-velaza-500 dark:text-neutral-400 flex items-center justify-between tabular-nums">
                    <span>Showing top {visibleMatches.length} of {totalMatches}</span>
                    <span>Keep typing to narrow</span>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export interface ClassicValidatedInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  optional?: boolean;
  iconLeft?: React.ReactNode;
  onClear?: () => void;
  containerClassName?: string;
}

export const ClassicValidatedInput = React.forwardRef<
  HTMLInputElement,
  ClassicValidatedInputProps
>(
  (
    {
      label,
      helperText,
      error,
      required,
      optional = false,
      iconLeft,
      onClear,
      value,
      containerClassName = '',
      className = '',
      id,
      ...rest
    },
    ref
  ) => {
    const hasError = Boolean(error && error.trim());

    return (
      <div className={`w-full ${containerClassName}`}>
        {label && (
          <label
            htmlFor={id}
            className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1"
          >
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
            {optional && !required && (
              <span className="ml-1 text-xs font-normal text-velaza-500 dark:text-neutral-400">
                (Optional)
              </span>
            )}
          </label>
        )}
        {helperText && (
          <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
            {helperText}
          </p>
        )}
        <div className={`rounded-xl transition-colors ${hasError ? 'bg-rose-50 dark:bg-rose-950/30' : ''}`}>
          <div
            className={`min-h-[38px] rounded-xl border px-3 flex items-center gap-2 transition-colors ${
              hasError
                ? 'bg-white dark:bg-neutral-900 border-rose-500'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 focus-within:border-velaza-800 dark:focus-within:border-emerald-500'
            }`}
          >
            {iconLeft && (
              <span className="inline-flex items-center text-velaza-400 dark:text-neutral-500 shrink-0">
                {iconLeft}
              </span>
            )}
            <input
              ref={ref}
              id={id}
              value={value}
              aria-invalid={hasError || undefined}
              className={`flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 ${className}`}
              {...rest}
            />
            {hasError ? (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear invalid input"
                className="p-0.5 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
              >
                <XCircle className="w-4 h-4" />
              </button>
            ) : onClear && value ? (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear input"
                className="p-0.5 rounded-md text-velaza-400 hover:text-velaza-800 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
          {hasError && (
            <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-rose-700 dark:text-rose-300 leading-snug">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }
);
ClassicValidatedInput.displayName = 'ClassicValidatedInput';

export interface ClassicTextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  optional?: boolean;
  autoGrow?: boolean;
  showCharCount?: boolean;
  iconLeft?: React.ReactNode;
  containerClassName?: string;
}

export const ClassicTextArea = React.forwardRef<
  HTMLTextAreaElement,
  ClassicTextAreaProps
>(
  (
    {
      label,
      helperText,
      error,
      required,
      optional = false,
      autoGrow = false,
      showCharCount = false,
      iconLeft,
      value,
      maxLength,
      rows = 3,
      containerClassName = '',
      className = '',
      id,
      onChange,
      ...rest
    },
    ref
  ) => {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);
    const hasError = Boolean(error && error.trim());
    const strVal = value !== undefined && value !== null ? String(value) : '';

    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );

    useEffect(() => {
      if (!autoGrow || !innerRef.current) return;
      const el = innerRef.current;
      el.style.height = 'auto';
      el.style.height = `${Math.max(el.scrollHeight, rows * 22 + 16)}px`;
    }, [strVal, autoGrow, rows]);

    return (
      <div className={`w-full ${containerClassName}`}>
        {(label || showCharCount) && (
          <div className="flex items-center justify-between gap-2 mb-1">
            {label ? (
              <label
                htmlFor={id}
                className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug"
              >
                {label}
                {required && <span className="text-rose-500 ml-0.5">*</span>}
                {optional && !required && (
                  <span className="ml-1 text-xs font-normal text-velaza-500 dark:text-neutral-400">
                    (Optional)
                  </span>
                )}
              </label>
            ) : (
              <span />
            )}
            {showCharCount && (
              <span className="text-xs tabular-nums text-velaza-500 dark:text-neutral-400">
                {maxLength ? `${strVal.length} / ${maxLength}` : `${strVal.length} chars`}
              </span>
            )}
          </div>
        )}
        {helperText && (
          <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
            {helperText}
          </p>
        )}
        <div className={`rounded-xl transition-colors ${hasError ? 'bg-rose-50 dark:bg-rose-950/30' : ''}`}>
          <div
            className={`rounded-xl border px-3 py-2 flex items-start gap-2 transition-colors ${
              hasError
                ? 'bg-white dark:bg-neutral-900 border-rose-500'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 focus-within:border-velaza-800 dark:focus-within:border-emerald-500'
            }`}
          >
            {iconLeft && (
              <span className="inline-flex items-center text-velaza-400 dark:text-neutral-500 mt-0.5 shrink-0">
                {iconLeft}
              </span>
            )}
            <textarea
              ref={setRefs}
              id={id}
              rows={rows}
              value={value}
              maxLength={maxLength}
              aria-invalid={hasError || undefined}
              onChange={onChange}
              className={`flex-1 min-w-0 bg-transparent border-0 outline-none text-[13px] sm:text-xs text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 resize-y leading-relaxed ${
                autoGrow ? 'overflow-hidden resize-none' : ''
              } ${className}`}
              {...rest}
            />
          </div>
          {hasError && (
            <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-rose-700 dark:text-rose-300 leading-snug">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }
);
ClassicTextArea.displayName = 'ClassicTextArea';

export interface ClassicSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface ClassicSelectProps {
  id?: string;
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  value: string;
  onChange: (nextValue: string) => void;
  options: ClassicSelectOption[];
  placeholder?: string;
  searchable?: boolean;
  size?: 'sm' | 'md';
  disabled?: boolean;
  className?: string;
}

export const ClassicSelect: React.FC<ClassicSelectProps> = ({
  id,
  label,
  helperText,
  error,
  required = false,
  optional = false,
  value,
  onChange,
  options,
  placeholder = 'Select...',
  searchable = false,
  size = 'md',
  disabled = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<{
    placement: 'bottom' | 'top';
    top: number;
    bottom: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ placement: 'bottom', top: 0, bottom: 0, left: 0, width: 220, maxHeight: 260 });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find(o => String(o.value) === String(value)),
    [options, value]
  );

  const showSearch = searchable || options.length > 8;
  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      o =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q))
    );
  }, [options, query]);

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const menuWidth = Math.min(Math.max(rect.width, 190), vw - margin * 2);
    let left = rect.left;
    if (left + menuWidth > vw - margin) {
      left = Math.max(margin, vw - menuWidth - margin);
    }
    if (left < margin) left = margin;

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estimatedNeed = Math.min(260, (showSearch ? 44 : 10) + Math.max(1, filteredOptions.length) * 34);
    const shouldOpenTop = spaceBelow < Math.min(estimatedNeed, 190) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(260, shouldOpenTop ? spaceAbove - 6 : spaceBelow - 6));

    setPos({
      placement: shouldOpenTop ? 'top' : 'bottom',
      top: Math.round(rect.bottom + 5),
      bottom: Math.round(vh - rect.top + 5),
      left: Math.round(left),
      width: Math.round(menuWidth),
      maxHeight: Math.round(maxHeight),
    });
  }, [showSearch, filteredOptions.length]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    updatePos();
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, updatePos]);

  const hasError = Boolean(error && error.trim());
  const heightCls = size === 'sm' ? 'min-h-[34px]' : 'min-h-[38px]';

  return (
    <div className={`relative w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
          {optional && !required && (
            <span className="ml-1 text-xs font-normal text-velaza-500 dark:text-neutral-400">(Optional)</span>
          )}
        </label>
      )}
      {helperText && (
        <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">{helperText}</p>
      )}
      <div className={`rounded-xl transition-colors ${hasError ? 'bg-rose-50 dark:bg-rose-950/30' : ''}`}>
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => !disabled && setOpen(v => !v)}
          className={`w-full ${heightCls} rounded-xl border px-3 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer select-none transition-colors outline-none ${
            hasError
              ? 'bg-white dark:bg-neutral-900 border-rose-500'
              : open
              ? 'bg-white dark:bg-neutral-900 border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/10 dark:ring-emerald-500/20'
              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
          } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <span
            className={`flex-1 min-w-0 truncate ${size === 'sm' ? 'text-xs' : 'text-xs sm:text-[13px]'} ${
              selectedOption
                ? 'text-velaza-900 dark:text-white font-medium'
                : 'text-velaza-400 dark:text-neutral-500'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
        {hasError && (
          <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-rose-700 dark:text-rose-300 leading-snug">
            {error}
          </div>
        )}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="listbox"
                data-custom-select-portal="true"
                initial={{ opacity: 0, y: pos.placement === 'top' ? -4 : 4, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: pos.placement === 'top' ? -2 : 2, scale: 0.985 }}
                transition={{ duration: 0.13, ease: CLASSIC_EASE }}
                style={{
                  position: 'fixed',
                  ...(pos.placement === 'top' ? { bottom: pos.bottom } : { top: pos.top }),
                  left: pos.left,
                  width: pos.width,
                  maxHeight: pos.maxHeight,
                  zIndex: 10080,
                }}
                onMouseDown={e => e.stopPropagation()}
                onClick={e => e.stopPropagation()}
                className="rounded-2xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden flex flex-col"
              >
                {showSearch && (
                  <div className="p-2 border-b border-velaza-100 dark:border-neutral-800 flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 ml-1 shrink-0" />
                    <input
                      type="text"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Filter options..."
                      className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 py-0.5"
                    />
                  </div>
                )}
                <div className="overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                  {filteredOptions.length === 0 ? (
                    <div className="px-2.5 py-3 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No matching options
                    </div>
                  ) : (
                    filteredOptions.map(opt => {
                      const isSelected = String(opt.value) === String(value);
                      return (
                        <button
                          key={`${opt.value}-${opt.label}`}
                          type="button"
                          disabled={opt.disabled}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            if (opt.disabled) return;
                            onChange(String(opt.value));
                            setOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isSelected
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white font-semibold'
                              : 'text-velaza-900 dark:text-neutral-100 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate">{opt.label}</div>
                            {opt.description && (
                              <div
                                className={`text-[10.5px] truncate ${
                                  isSelected ? 'text-white/80' : 'text-velaza-500 dark:text-neutral-400'
                                }`}
                              >
                                {opt.description}
                              </div>
                            )}
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

/* =============================================================================
   5. UNDERLINE TABLIST, TOOLTIP, DROPDOWN MENU, SWITCH, TAG PILL, PAGINATION
============================================================================= */
export interface ClassicUnderlineTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
  badgeTone?: ClassicBadgeTone;
  disabled?: boolean;
}

export interface ClassicUnderlineTabListProps {
  tabs: ClassicUnderlineTabItem[];
  activeTabId: string;
  onSelect: (id: string) => void;
  ariaLabel: string;
  layout?: 'fill' | 'auto';
  layoutId?: string;
  className?: string;
}

export const ClassicUnderlineTabList: React.FC<ClassicUnderlineTabListProps> = ({
  tabs,
  activeTabId,
  onSelect,
  ariaLabel,
  layout = 'fill',
  layoutId,
  className = '',
}) => {
  const generatedId = React.useId();
  const indicatorId = layoutId || `velaza-underline-${generatedId}`;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`border-b border-velaza-200 dark:border-neutral-800 flex items-stretch ${
        layout === 'fill' ? 'w-full' : 'w-full overflow-x-auto no-scrollbar'
      } ${className}`}
    >
      {tabs.map(tab => {
        const isActive = tab.id === activeTabId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            disabled={tab.disabled}
            aria-selected={isActive}
            onClick={() => !tab.disabled && onSelect(tab.id)}
            className={`relative h-10 px-3 sm:px-4 text-xs sm:text-[13px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed ${
              layout === 'fill' ? 'flex-1 min-w-0' : 'shrink-0'
            } ${
              isActive
                ? 'font-bold text-velaza-900 dark:text-white'
                : 'font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
            }`}
          >
            {tab.icon && (
              <span className={`inline-flex items-center shrink-0 transition-opacity ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                {tab.icon}
              </span>
            )}
            <span className="truncate">{tab.label}</span>
            {tab.badge !== undefined && (
              <ClassicEndSlotBadge
                value={tab.badge}
                tone={tab.badgeTone || (isActive ? 'emerald' : 'neutral')}
              />
            )}
            {isActive && (
              <motion.span
                layoutId={indicatorId}
                transition={{ duration: 0.18, ease: CLASSIC_EASE }}
                className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-velaza-800 dark:bg-emerald-500 rounded-full"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

export interface ClassicTooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: 'top' | 'bottom';
  delayMs?: number;
  disabled?: boolean;
  className?: string;
}

export const ClassicTooltip: React.FC<ClassicTooltipProps> = ({
  content,
  children,
  side = 'top',
  delayMs = 160,
  disabled = false,
  className = '',
}) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placed: 'top' | 'bottom' }>({
    top: 0,
    left: 0,
    placed: side,
  });
  const anchorRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const updatePos = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const gap = 8;
    const estH = 30;
    let placed: 'top' | 'bottom' = side;
    if (side === 'top' && rect.top < estH + gap + 8) placed = 'bottom';
    else if (side === 'bottom' && window.innerHeight - rect.bottom < estH + gap + 8) placed = 'top';
    const top = placed === 'top' ? rect.top - gap : rect.bottom + gap;
    const clampedLeft = Math.max(16, Math.min(vw - 16, rect.left + rect.width / 2));
    setCoords({ top, left: clampedLeft, placed });
  }, [side]);

  const show = useCallback(() => {
    if (disabled || !content) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      updatePos();
      setVisible(true);
    }, delayMs);
  }, [disabled, content, delayMs, clearTimer, updatePos]);

  const hide = useCallback(() => {
    clearTimer();
    setVisible(false);
  }, [clearTimer]);

  useEffect(() => {
    if (disabled || !content) hide();
  }, [disabled, content, hide]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  useEffect(() => {
    if (!visible) return;
    const onScrollOrResize = () => setVisible(false);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [visible]);

  if (!content) return children;

  return (
    <span
      ref={anchorRef}
      onMouseEnter={disabled ? undefined : show}
      onMouseLeave={hide}
      onFocus={disabled ? undefined : show}
      onBlur={hide}
      onPointerDown={hide}
      onClick={hide}
      className={`inline-flex items-center ${className}`}
    >
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {visible && !disabled && (
              <motion.div
                role="tooltip"
                initial={{ opacity: 0, y: coords.placed === 'top' ? 3 : -3, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.11, ease: CLASSIC_EASE }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  transform:
                    coords.placed === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0%)',
                  zIndex: 10090,
                  pointerEvents: 'none',
                }}
                className="px-2.5 py-1 rounded-lg bg-velaza-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11.5px] font-medium leading-tight whitespace-nowrap shadow-lg border border-white/10 dark:border-black/10"
              >
                {content}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </span>
  );
};

export interface ClassicDropdownItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  endLabel?: string;
  selected?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  keywords?: string;
  onClick: () => void;
}

export interface ClassicDropdownSection {
  id?: string;
  title?: string;
  items: ClassicDropdownItem[];
}

export interface ClassicDropdownMenuProps {
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    ref: React.RefObject<HTMLDivElement | null>;
  }) => React.ReactNode;
  sections: ClassicDropdownSection[];
  align?: 'left' | 'right';
  width?: number;
  mobileTitle?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  maxHeight?: number;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (next: boolean) => void;
  forcePopover?: boolean;
  className?: string;
}

export const ClassicDropdownMenu: React.FC<ClassicDropdownMenuProps> = ({
  trigger,
  sections,
  align = 'right',
  width = 216,
  mobileTitle = 'Actions',
  searchable = false,
  searchPlaceholder = 'Search...',
  maxHeight = 320,
  disabled = false,
  open: controlledOpen,
  onOpenChange,
  forcePopover = false,
  className = '',
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const [query, setQuery] = useState('');
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const useMobileSheet = isMobile && !forcePopover;
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width,
  });

  const triggerWrapRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragControls = useDragControls();

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections.filter(s => s.items.length > 0);
    return sections
      .map(sec => ({
        ...sec,
        items: sec.items.filter(
          item =>
            item.label.toLowerCase().includes(q) ||
            (item.description && item.description.toLowerCase().includes(q)) ||
            (item.endLabel && item.endLabel.toLowerCase().includes(q)) ||
            (item.keywords && item.keywords.toLowerCase().includes(q))
        ),
      }))
      .filter(sec => sec.items.length > 0);
  }, [sections, query]);

  const updatePos = useCallback(() => {
    const el = triggerWrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 10;
    const menuW = Math.min(width, vw - margin * 2);

    let left = align === 'right' ? rect.right - menuW : rect.left;
    if (left + menuW > vw - margin) left = vw - menuW - margin;
    if (left < margin) left = margin;

    const itemCount = filteredSections.reduce((sum, s) => sum + s.items.length, 0);
    const sectionTitles = filteredSections.filter(s => Boolean(s.title)).length;
    const estH = Math.min(
      maxHeight + (searchable ? 52 : 12),
      Math.max(48, itemCount * 34 + sectionTitles * 24 + filteredSections.length * 8 + (searchable ? 52 : 14))
    );
    const measuredH = menuRef.current ? menuRef.current.getBoundingClientRect().height : 0;
    const menuH = measuredH > 0 ? measuredH : estH;

    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;

    let top = rect.bottom + 6;
    if (spaceBelow < menuH + 6 && spaceAbove > spaceBelow) {
      top = Math.max(margin, rect.top - Math.min(menuH, spaceAbove) - 6);
    } else if (top + menuH > vh - margin) {
      top = Math.max(margin, vh - margin - menuH);
    }

    setPos({ top, left, width: menuW });
  }, [align, width, maxHeight, searchable, filteredSections]);

  useLayoutEffect(() => {
    if (!open || useMobileSheet) return;
    updatePos();
    const raf = window.requestAnimationFrame(() => updatePos());
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && menuRef.current) {
      ro = new ResizeObserver(() => updatePos());
      ro.observe(menuRef.current);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [open, useMobileSheet, updatePos, query, filteredSections.length]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSheetExpanded(false);
      return;
    }
    if (searchable) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && (triggerWrapRef.current?.contains(target) || menuRef.current?.contains(target))) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const onWindowUpdate = () => {
      if (!useMobileSheet) updatePos();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onWindowUpdate);
    window.addEventListener('scroll', onWindowUpdate, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onWindowUpdate);
      window.removeEventListener('scroll', onWindowUpdate, true);
    };
  }, [open, useMobileSheet, setOpen, updatePos]);

  const toggle = useCallback(() => {
    if (disabled) return;
    setOpen(!open);
  }, [disabled, open, setOpen]);

  const renderSections = () => (
    <div
      style={{ maxHeight: useMobileSheet ? (sheetExpanded ? '78dvh' : '58dvh') : maxHeight }}
      className="overflow-y-auto custom-scrollbar p-1.5 touch-pan-y overscroll-contain transition-[max-height] duration-200 ease-out"
    >
      {filteredSections.length === 0 ? (
        <div className="py-5 px-3 text-center text-xs text-velaza-500 dark:text-neutral-400">
          No matching options
        </div>
      ) : (
        filteredSections.map((sec, secIdx) => (
          <div
            key={sec.id || `sec-${secIdx}`}
            className={secIdx > 0 ? 'mt-1.5 pt-1.5 border-t border-velaza-100 dark:border-neutral-800' : ''}
          >
            {sec.title && (
              <div className="px-2.5 pt-1 pb-1 text-xs font-semibold text-velaza-500 dark:text-neutral-400">
                {sec.title}
              </div>
            )}
            <div className="space-y-0.5">
              {sec.items.map(item => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onMouseDown={e => e.stopPropagation()}
                  onClick={e => {
                    e.stopPropagation();
                    if (item.disabled) return;
                    setOpen(false);
                    item.onClick();
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 ${
                    useMobileSheet ? 'min-h-[42px] py-2' : 'py-1.5'
                  } rounded-xl text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    item.destructive
                      ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                      : item.selected
                      ? 'bg-velaza-800/10 text-velaza-900 dark:bg-emerald-500/20 dark:text-emerald-300 font-semibold'
                      : 'text-velaza-900 dark:text-neutral-100 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                  }`}
                >
                  {item.icon && (
                    <span
                      className={`inline-flex items-center justify-center shrink-0 ${
                        item.destructive
                          ? 'text-rose-600 dark:text-rose-400'
                          : item.selected
                          ? 'text-velaza-800 dark:text-emerald-400'
                          : 'text-velaza-500 dark:text-neutral-400'
                      }`}
                    >
                      {item.icon}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] sm:text-xs font-medium leading-tight truncate">
                      {item.label}
                    </span>
                    {item.description && (
                      <span className="block text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 leading-snug truncate">
                        {item.description}
                      </span>
                    )}
                  </span>
                  {item.endLabel && (
                    <span className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400 shrink-0">
                      {item.endLabel}
                    </span>
                  )}
                  {item.selected && (
                    <Check className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div ref={triggerWrapRef} className={`inline-flex shrink-0 ${className}`}>
      {trigger({ open, toggle, ref: triggerWrapRef })}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open &&
              (useMobileSheet ? (
                <div
                  className="fixed inset-0 z-[10060] flex items-end justify-center no-print"
                  onClick={e => {
                    e.stopPropagation();
                    setOpen(false);
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
                  />
                  <motion.div
                    ref={menuRef}
                    role="menu"
                    drag="y"
                    dragControls={dragControls}
                    dragListener={false}
                    dragConstraints={{ top: sheetExpanded ? 0 : -44, bottom: 0 }}
                    dragElastic={{ top: sheetExpanded ? 0.04 : 0.16, bottom: 0.34 }}
                    onDragEnd={(_, info) => {
                      if (info.offset.y < -36 || info.velocity.y < -260) {
                        setSheetExpanded(true);
                        return;
                      }
                      if (info.offset.y > 140 || info.velocity.y > 540) {
                        setOpen(false);
                        return;
                      }
                      if (info.offset.y > 58 || info.velocity.y > 280) {
                        if (sheetExpanded) setSheetExpanded(false);
                        else setOpen(false);
                      }
                    }}
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.82 }}
                    onClick={e => e.stopPropagation()}
                    className="relative z-10 w-full rounded-t-3xl border-t border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden will-change-transform pb-[max(12px,env(safe-area-inset-bottom))]"
                  >
                    <div
                      onPointerDown={e => dragControls.start(e)}
                      onClick={() => setSheetExpanded(prev => !prev)}
                      className="touch-none select-none cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex justify-center pt-2.5 pb-1.5">
                        <span className="w-10 h-1 rounded-full bg-velaza-200 dark:bg-neutral-700" />
                      </div>
                      <div className="px-4 pb-2.5 pt-0.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-velaza-900 dark:text-white truncate">
                          {mobileTitle}
                        </span>
                      </div>
                    </div>
                    {searchable && (
                      <div className="px-3 py-2 border-b border-velaza-100 dark:border-neutral-800">
                        <div className="h-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 px-2.5 flex items-center gap-2">
                          <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
                          <input
                            ref={searchInputRef}
                            type="text"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500"
                          />
                          {query && (
                            <button
                              type="button"
                              onClick={() => setQuery('')}
                              className="text-velaza-400 hover:text-velaza-900 dark:hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                    {renderSections()}
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  ref={menuRef}
                  role="menu"
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 2, scale: 0.98 }}
                  transition={{ duration: 0.13, ease: CLASSIC_EASE }}
                  onClick={e => e.stopPropagation()}
                  onMouseDown={e => e.stopPropagation()}
                  style={{
                    position: 'fixed',
                    top: pos.top,
                    left: pos.left,
                    width: pos.width,
                    zIndex: 10060,
                  }}
                  className="rounded-2xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-2xl overflow-hidden no-print"
                >
                  {searchable && (
                    <div className="p-2 border-b border-velaza-100 dark:border-neutral-800">
                      <div className="h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 px-2.5 flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={query}
                          onChange={e => setQuery(e.target.value)}
                          placeholder={searchPlaceholder}
                          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500"
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="text-velaza-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {renderSections()}
                </motion.div>
              ))}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export interface ClassicSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  variant?: 'inline' | 'card';
  statusBanner?: {
    tone: 'success' | 'info' | 'warning' | 'neutral';
    text: string;
  } | null;
  id?: string;
  className?: string;
}

const STATUS_BANNER_TONES = {
  success:
    'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-200',
  info: 'bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950/40 dark:border-sky-800/60 dark:text-sky-200',
  warning:
    'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-200',
  neutral:
    'bg-velaza-50 border-velaza-200 text-velaza-700 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300',
};

export const ClassicSwitch: React.FC<ClassicSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  variant = 'inline',
  statusBanner,
  id,
  className = '',
}) => {
  const switchButton = (
    <StandardToggleSwitch
      id={id}
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      size={size}
      activeColorClass="bg-velaza-800 dark:bg-emerald-600"
      ariaLabel={label}
    />
  );

  if (!label && !description && !statusBanner) {
    return <span className={`inline-flex items-center ${className}`}>{switchButton}</span>;
  }

  return (
    <div
      className={`${
        variant === 'card'
          ? `rounded-xl border p-3 transition-colors bg-white dark:bg-neutral-900 ${
              checked
                ? 'border-velaza-500/60 dark:border-emerald-600/60'
                : 'border-velaza-200 dark:border-neutral-700'
            }`
          : ''
      } ${disabled ? 'opacity-60' : ''} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          onClick={() => !disabled && onChange(!checked)}
          className={`min-w-0 flex-1 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
        >
          {label && (
            <div className="text-xs font-semibold text-velaza-900 dark:text-white leading-snug">
              {label}
            </div>
          )}
          {description && (
            <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug mt-0.5">
              {description}
            </p>
          )}
        </div>
        <div className="pt-0.5 shrink-0">{switchButton}</div>
      </div>

      {statusBanner && (
        <div
          className={`mt-2.5 px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium flex items-center gap-1.5 leading-snug ${STATUS_BANNER_TONES[statusBanner.tone]}`}
        >
          {statusBanner.tone === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          {statusBanner.tone === 'info' && <Info className="w-3.5 h-3.5 shrink-0" />}
          {statusBanner.tone === 'warning' && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          <span>{statusBanner.text}</span>
        </div>
      )}
    </div>
  );
};

export interface ClassicTagPillProps {
  label: string;
  selected?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  icon?: React.ReactNode;
  prefixPlus?: boolean;
  disabled?: boolean;
  className?: string;
}

export const ClassicTagPill: React.FC<ClassicTagPillProps> = ({
  label,
  selected = false,
  onClick,
  onRemove,
  icon,
  prefixPlus = false,
  disabled = false,
  className = '',
}) => {
  const isInteractive = Boolean(onClick) && !disabled;

  return (
    <button
      type="button"
      disabled={disabled || (!onClick && !onRemove)}
      aria-pressed={onClick ? selected : undefined}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-[11.5px] font-semibold leading-none whitespace-nowrap transition-colors duration-150 select-none ${
        isInteractive ? 'cursor-pointer' : 'cursor-default'
      } disabled:opacity-50 ${
        selected
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700/60'
          : 'bg-white text-velaza-700 border-velaza-200 hover:border-velaza-400 hover:text-velaza-900 dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-neutral-600'
      } ${className}`}
    >
      {selected ? (
        <Check className="w-3 h-3 stroke-[2.6] shrink-0" />
      ) : icon ? (
        <span className="inline-flex items-center shrink-0 opacity-75">{icon}</span>
      ) : prefixPlus ? (
        <span className="text-[12px] font-bold leading-none opacity-70">+</span>
      ) : null}
      <span>{label}</span>
      {onRemove && (
        <span
          role="button"
          tabIndex={0}
          aria-label={`Remove ${label}`}
          onClick={e => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          className="ml-0.5 -mr-0.5 w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/15 dark:hover:bg-white/20 cursor-pointer"
        >
          <X className="w-2.5 h-2.5" />
        </span>
      )}
    </button>
  );
};

export interface ClassicPaginationProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  borderless?: boolean;
  className?: string;
}

export const ClassicPagination: React.FC<ClassicPaginationProps> = ({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  itemLabel,
  borderless = true,
  className = '',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  if (totalItems === 0) return null;

  return (
    <div
      className={`flex flex-row items-center justify-between gap-2 bg-transparent ${
        borderless
          ? 'px-1 py-1'
          : 'px-3.5 py-2.5 border-t border-velaza-100 dark:border-neutral-800'
      } ${className}`}
    >
      <nav aria-label="Pagination" className="inline-flex items-center gap-1 min-w-0">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className="w-7 h-7 rounded-lg bg-transparent text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 hover:text-velaza-900 dark:hover:text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="px-1 text-xs font-medium text-velaza-600 dark:text-neutral-400 tabular-nums whitespace-nowrap">
          <strong className="font-semibold text-velaza-900 dark:text-white">
            {startItem}–{endItem}
          </strong>{' '}
          of <strong className="font-semibold text-velaza-900 dark:text-white">{totalItems}</strong>
          {itemLabel ? ` ${itemLabel}` : ''}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className="w-7 h-7 rounded-lg bg-transparent text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 hover:text-velaza-900 dark:hover:text-white inline-flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>

      {onPageSizeChange && (
        <ClassicDropdownMenu
          align="right"
          width={122}
          forcePopover
          sections={[
            {
              items: pageSizeOptions.map(opt => ({
                id: String(opt),
                label: `${opt} / page`,
                selected: opt === pageSize,
                onClick: () => {
                  onPageSizeChange(opt);
                  onPageChange(1);
                },
              })),
            },
          ]}
          trigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-expanded={open}
              aria-label="Rows per page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-transparent border-0 text-xs font-medium text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 tabular-nums cursor-pointer transition-colors shrink-0 whitespace-nowrap"
            >
              <span>{pageSize}</span>
              <ChevronDown className={`w-3.5 h-3.5 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        />
      )}
    </div>
  );
};

/* =============================================================================
   6. DATE & TIME CONTROLS (Clean Classic Velaza Pickers)
============================================================================= */
export type ClassicDateFormat = 'app' | 'short' | 'long' | 'weekday' | 'iso' | ((date: Date) => string);
export type ClassicValidationState = 'error' | 'warning' | 'success';

export const isYearUnknownIso = (iso?: string | null): boolean => {
  if (!iso || typeof iso !== 'string') return false;
  return /^--\d{1,2}-\d{1,2}$/.test(iso.trim());
};

export interface ClassicDateInputProps {
  label?: string;
  description?: string;
  required?: boolean;
  value: string;
  onChange: (isoDate: string) => void;
  format?: ClassicDateFormat;
  allowFormatSwitch?: boolean;
  allowYearUnknown?: boolean;
  yearUnknown?: boolean;
  onYearUnknownChange?: (next: boolean) => void;
  clearable?: boolean;
  minDate?: string;
  maxDate?: string;
  validationState?: ClassicValidationState;
  validationMessage?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputId?: string;
}

export const ClassicDateInput: React.FC<ClassicDateInputProps> = ({
  label,
  description,
  required = false,
  value,
  onChange,
  allowYearUnknown = false,
  yearUnknown = false,
  onYearUnknownChange,
  clearable = true,
  validationState,
  validationMessage,
  placeholder = 'DD/MM/YYYY',
  disabled = false,
  className = '',
  inputId,
}) => {
  const isPartial = yearUnknown || isYearUnknownIso(value);
  const pickerVal = useMemo(() => {
    if (!value) return '';
    if (value.startsWith('--')) return `2000-${value.slice(2)}`;
    return value;
  }, [value]);

  const handlePickerChange = (nextIso: string) => {
    if (!nextIso) {
      onChange('');
      return;
    }
    if (isPartial) {
      onChange(`--${nextIso.slice(5)}`);
    } else {
      onChange(nextIso);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {(label || allowYearUnknown) && (
        <div className="flex items-center justify-between gap-2 mb-1">
          {label ? (
            <label htmlFor={inputId} className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
              {label}
              {required && <span className="text-rose-500 ml-0.5">*</span>}
            </label>
          ) : (
            <span />
          )}
          {allowYearUnknown && onYearUnknownChange && (
            <button
              type="button"
              onClick={() => onYearUnknownChange(!yearUnknown)}
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                yearUnknown
                  ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                  : 'bg-velaza-50 text-velaza-600 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700'
              }`}
            >
              {yearUnknown ? 'Year unknown ✓' : 'Year unknown'}
            </button>
          )}
        </div>
      )}
      {description && (
        <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
          {description}
        </p>
      )}
      <div className={disabled ? 'opacity-55 pointer-events-none' : ''}>
        <CustomDatePicker
          value={pickerVal}
          onChange={handlePickerChange}
          placeholder={isPartial ? 'Day & Month' : placeholder}
          allowClear={clearable}
        />
      </div>
      {validationMessage && (
        <p
          className={`mt-1 text-[11px] font-medium ${
            validationState === 'error'
              ? 'text-rose-600 dark:text-rose-400'
              : validationState === 'warning'
              ? 'text-amber-700 dark:text-amber-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {validationMessage}
        </p>
      )}
    </div>
  );
};

export interface ClassicDateRangePreset {
  id: string;
  label: string;
  getRange: () => { start: string; end: string };
}

const toLocalIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const DEFAULT_DATE_RANGE_PRESETS: ClassicDateRangePreset[] = [
  {
    id: 'last-7',
    label: 'Last 7 days',
    getRange: () => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 6);
      return { start: toLocalIso(start), end: toLocalIso(end) };
    },
  },
  {
    id: 'last-30',
    label: 'Last 30 days',
    getRange: () => {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 29);
      return { start: toLocalIso(start), end: toLocalIso(end) };
    },
  },
  {
    id: 'this-year',
    label: 'This year',
    getRange: () => {
      const now = new Date();
      return { start: `${now.getFullYear()}-01-01`, end: toLocalIso(now) };
    },
  },
  {
    id: 'last-year',
    label: 'Last year',
    getRange: () => {
      const yr = new Date().getFullYear() - 1;
      return { start: `${yr}-01-01`, end: `${yr}-12-31` };
    },
  },
];

export interface ClassicDateRangeInputProps {
  label?: string;
  description?: string;
  startDate: string;
  endDate: string;
  onChange: (range: { start: string; end: string }) => void;
  presets?: ClassicDateRangePreset[];
  clearable?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const ClassicDateRangeInput: React.FC<ClassicDateRangeInputProps> = ({
  label,
  description,
  startDate,
  endDate,
  onChange,
  presets = DEFAULT_DATE_RANGE_PRESETS,
  clearable = true,
  disabled = false,
  className = '',
}) => (
  <div className={`w-full space-y-2 ${className}`}>
    {label && (
      <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
        {label}
      </label>
    )}
    {description && (
      <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug">{description}</p>
    )}
    <div className={`grid grid-cols-2 gap-2 ${disabled ? 'opacity-55 pointer-events-none' : ''}`}>
      <CustomDatePicker
        value={startDate}
        onChange={start => onChange({ start, end: endDate })}
        placeholder="From date"
        allowClear={clearable}
      />
      <CustomDatePicker
        value={endDate}
        onChange={end => onChange({ start: startDate, end })}
        placeholder="To date"
        allowClear={clearable}
      />
    </div>
    {presets.length > 0 && (
      <div className="flex flex-wrap items-center gap-1">
        {presets.map(p => {
          const r = p.getRange();
          const active = r.start === startDate && r.end === endDate;
          return (
            <button
              key={p.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(r)}
              className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                  : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    )}
  </div>
);

export interface ClassicTimeInputProps {
  label?: string;
  description?: string;
  value: string;
  onChange: (hhmm: string) => void;
  clearable?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const ClassicTimeInput: React.FC<ClassicTimeInputProps> = ({
  label,
  description,
  value,
  onChange,
  disabled = false,
  className = '',
}) => (
  <div className={`w-full ${className}`}>
    {label && (
      <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
        {label}
      </label>
    )}
    {description && (
      <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
        {description}
      </p>
    )}
    <div className={disabled ? 'opacity-55 pointer-events-none' : ''}>
      <CustomTimePicker value={value} onChange={onChange} />
    </div>
  </div>
);

export interface ClassicDateTimeInputProps {
  label?: string;
  description?: string;
  dateValue: string;
  timeValue: string;
  onDateChange: (isoDate: string) => void;
  onTimeChange: (hhmm: string) => void;
  dateFormat?: ClassicDateFormat;
  minDate?: string;
  maxDate?: string;
  validationState?: ClassicValidationState;
  validationMessage?: string;
  className?: string;
}

export const ClassicDateTimeInput: React.FC<ClassicDateTimeInputProps> = ({
  label,
  description,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  validationState,
  validationMessage,
  className = '',
}) => (
  <div className={`w-full ${className}`}>
    {label && (
      <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1">
        {label}
      </label>
    )}
    {description && (
      <p className="text-[11.5px] text-velaza-500 dark:text-neutral-400 leading-snug mb-1.5">
        {description}
      </p>
    )}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <ClassicDateInput
        value={dateValue}
        onChange={onDateChange}
        validationState={validationState}
        validationMessage={validationMessage}
        placeholder="Select a date"
      />
      <ClassicTimeInput value={timeValue} onChange={onTimeChange} placeholder="Select a time" />
    </div>
  </div>
);

/* =============================================================================
   7. AUTO TIMESTAMP, MOBILE FAB & KANBAN COLUMN
============================================================================= */
export function formatClassicAutoTimestamp(input?: string | number | Date | null): {
  display: string;
  full: string;
} {
  if (!input) return { display: '—', full: '' };
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return { display: String(input), full: String(input) };
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const absMs = Math.abs(diffMs);
  const full = date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  if (diffMs < -60_000 || absMs >= sevenDaysMs) {
    const shortDate = date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    });
    return { display: shortDate, full };
  }

  const mins = Math.floor(absMs / 60_000);
  if (mins < 1) return { display: 'Just now', full };
  if (mins < 60) return { display: `${mins}m ago`, full };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { display: `${hours}h ago`, full };
  const days = Math.floor(hours / 24);
  if (days === 1) return { display: 'Yesterday', full };
  return { display: `${days}d ago`, full };
}

export const ClassicAutoTimestamp: React.FC<{
  value?: string | number | Date | null;
  prefix?: string;
  className?: string;
}> = ({ value, prefix, className = '' }) => {
  const { display, full } = useMemo(() => formatClassicAutoTimestamp(value), [value]);
  return (
    <time
      dateTime={value ? new Date(value).toISOString() : undefined}
      title={full || undefined}
      className={`tabular-nums text-velaza-500 dark:text-neutral-400 ${className}`}
    >
      {prefix ? `${prefix} ${display}` : display}
    </time>
  );
};

export const ClassicMobileFab: React.FC<{
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}> = ({ onClick, label, icon, className = '' }) => {
  const fabButton = (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`md:hidden fixed bottom-[calc(5.65rem+env(safe-area-inset-bottom,0px))] right-4 z-[45] w-[54px] h-[54px] rounded-full flex items-center justify-center bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-xl border border-white/15 active:scale-95 transition-transform duration-150 cursor-pointer no-print ${className}`}
    >
      {icon || <Plus className="w-6 h-6" strokeWidth={2.4} />}
    </button>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fabButton, document.body);
  }
  return fabButton;
};

export const ClassicKanbanColumn: React.FC<{
  title: string;
  count: number;
  dotColor?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  headerAction?: React.ReactNode;
  compactEmpty?: boolean;
  isDragOver?: boolean;
  onDragOver?: React.DragEventHandler<HTMLDivElement>;
  onDragLeave?: React.DragEventHandler<HTMLDivElement>;
  onDrop?: React.DragEventHandler<HTMLDivElement>;
  children: React.ReactNode;
  className?: string;
}> = ({
  title,
  count,
  dotColor = '#78716C',
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Items moved into this stage appear here.',
  emptyIcon,
  headerAction,
  compactEmpty = false,
  isDragOver = false,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
  className = '',
}) => {
  const useCompactEmpty = compactEmpty && count === 0;
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`w-[292px] sm:w-[308px] shrink-0 rounded-2xl border flex flex-col transition-colors duration-150 ${
        isDragOver
          ? 'bg-velaza-100/80 dark:bg-neutral-800/80 border-velaza-400 dark:border-emerald-500'
          : 'bg-velaza-50/70 dark:bg-neutral-900/80 border-velaza-200 dark:border-neutral-800'
      } ${className}`}
    >
      <div className="px-3.5 py-3 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            style={{ backgroundColor: dotColor }}
            className="w-2 h-2 rounded-full shrink-0"
          />
          <h3 className="text-[13px] font-bold text-velaza-900 dark:text-white truncate">
            {title}
          </h3>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {headerAction}
          <span className="tabular-nums text-xs font-semibold text-velaza-500 dark:text-neutral-400 px-1">
            {count}
          </span>
        </div>
      </div>

      <div
        className={`p-2.5 flex flex-col gap-2.5 ${
          useCompactEmpty ? 'min-h-[84px]' : 'flex-1 min-h-[320px]'
        }`}
      >
        {count === 0 ? (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              useCompactEmpty ? 'px-3 py-4' : 'flex-1 px-4 py-12'
            }`}
          >
            {emptyIcon && <div className="text-velaza-400 dark:text-neutral-500 mb-2">{emptyIcon}</div>}
            <div className="text-xs font-semibold text-velaza-800 dark:text-neutral-200">{emptyTitle}</div>
            {!useCompactEmpty && (
              <p className="mt-1 text-xs text-velaza-500 dark:text-neutral-400 max-w-[200px]">
                {emptyDescription}
              </p>
            )}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};
