import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  AnimatePresence,
  Reorder,
  useDragControls,
} from 'framer-motion';
import {
  CheckSquare,
  Square,
  X,
  Edit3,
  Layers,
  Check,
  AlertTriangle,
  MoreVertical,
  Archive,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  GripVertical,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  BookOpen,
  Compass,
} from 'lucide-react';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import { ColumnOption, savePersistedVisibleColumns } from './ColumnSelector';
import { usePageHelp } from './PageHelpGuide';
import {
  getGlobalDisplayViewRegistration,
  subscribeGlobalDisplayView,
  TWO_MODE_VIEW_OPTIONS,
  DEFAULT_VIEW_OPTIONS,
  DisplayViewOptionItem,
} from './ViewSwitcher';

export interface BulkActionDescriptor {
  id?: string;
  label: string;
  icon?: React.ElementType | React.ReactNode;
  variant?:
    | 'default'
    | 'primary'
    | 'emerald'
    | 'amber'
    | 'warning'
    | 'blue'
    | 'danger';
  onClick: () => void | Promise<void>;
  requireConfirm?: boolean;
  confirmTitle?: string;
  confirmMessage?: string;
  confirmButtonLabel?: string;
  disabled?: boolean;
  badge?: string | number;
}

export interface BulkEditFieldOption {
  value: string;
  label: string;
}

export interface BulkEditFieldConfig {
  key: string;
  label: string;
  type: 'select' | 'text' | 'number' | 'date' | 'tel' | 'email';
  options?: BulkEditFieldOption[];
  placeholder?: string;
  defaultValue?: string;
  helperText?: string;
}

export interface BulkCreateColumnConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'tel' | 'email';
  options?: BulkEditFieldOption[];
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
  widthClass?: string;
}

export interface MobileHeaderMenuItem {
  id?: string;
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
  active?: boolean;
  badge?: string | number;
  variant?: 'default' | 'danger' | 'emerald';
}

export interface MobileHeaderExpandableSection {
  id: string;
  title: string;
  icon?: React.ElementType;
  badge?: string | number;
  defaultExpanded?: boolean;
  content:
    | React.ReactNode
    | ((helpers: { closeMenu: () => void }) => React.ReactNode);
}

interface PageTopActionsMobileContextValue {
  isPhoneViewport: boolean;
  mobileOverflowNodes: React.ReactNode[];
  mirroredActionNodes: React.ReactNode[];
  mobileSections: MobileHeaderExpandableSection[];
  onOpenPageGuide?: () => void;
  onStartInteractiveGuide?: () => void;
}

const PageTopActionsMobileContext =
  React.createContext<PageTopActionsMobileContextValue>({
    isPhoneViewport: false,
    mobileOverflowNodes: [],
    mirroredActionNodes: [],
    mobileSections: [],
  });

/**
 * Helper to export selected records to CSV (supports both object-array and headers+rows signatures)
 */
export function exportRowsToCsv(
  filename: string,
  headersOrRows: string[] | Record<string, string | number | undefined | null>[],
  maybeRows?: (string | number | undefined | null)[][]
) {
  const escapeCell = (val: string | number | undefined | null) => {
    const str = val === undefined || val === null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  let headers: string[] = [];
  let rows: (string | number | undefined | null)[][] = [];

  if (maybeRows !== undefined) {
    headers = headersOrRows as string[];
    rows = maybeRows;
  } else {
    const objRows = headersOrRows as Record<
      string,
      string | number | undefined | null
    >[];
    if (objRows.length > 0) {
      headers = Object.keys(objRows[0]);
      rows = objRows.map(r => headers.map(h => r[h]));
    }
  }

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map(row => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    filename.endsWith('.csv') ? filename : `${filename}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Universal Hook for Desktop Checkbox + Mobile Long-Press Bulk Selection
 */
export function useBulkSelection<T>(
  items: T[],
  getId: (item: T) => string = (item: any) =>
    typeof item === 'string' ? item : String(item?.id ?? '')
) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const longPressTimerRef = useRef<number | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);

  // Prune any selected IDs that are no longer in items
  const validIdsSet = useMemo(
    () => new Set((items || []).map(getId)),
    [items, getId]
  );

  useEffect(() => {
    setSelectedIds(prev => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set<string>();
      prev.forEach(id => {
        if (validIdsSet.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [validIdsSet]);

  const toggleSelect = useCallback(
    (id: string, e?: React.MouseEvent | React.TouchEvent) => {
      if (e) {
        e.stopPropagation();
      }
      setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    },
    []
  );

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(items.map(getId)));
  }, [items, getId]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = useCallback(
    (id: string) => selectedIds.has(id),
    [selectedIds]
  );

  const selectedCount = selectedIds.size;
  const totalCount = items.length;
  const isAllSelected = totalCount > 0 && selectedCount === totalCount;
  const isPartiallySelected = selectedCount > 0 && selectedCount < totalCount;
  const isSelectionMode = selectedCount > 0;

  const toggleSelectAll = useCallback(() => {
    if (isAllSelected) {
      clearSelection();
    } else {
      selectAll();
    }
  }, [isAllSelected, clearSelection, selectAll]);

  const selectedItems = useMemo(
    () => items.filter(item => selectedIds.has(getId(item))),
    [items, selectedIds, getId]
  );

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  // Cancel any pending long-press timer immediately if any container scrolls or component unmounts
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleScrollOrCancel = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      touchStartPosRef.current = null;
    };
    window.addEventListener('scroll', handleScrollOrCancel, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchcancel', handleScrollOrCancel, {
      passive: true,
    });
    return () => {
      handleScrollOrCancel();
      window.removeEventListener('scroll', handleScrollOrCancel, true);
      window.removeEventListener('touchcancel', handleScrollOrCancel);
    };
  }, []);

  const consumeLongPress = useCallback(() => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return true;
    }
    return false;
  }, []);

  const getLongPressProps = useCallback(
    (id: string) => ({
      'data-bulk-selectable': 'true' as const,
      onTouchStart: (e: React.TouchEvent) => {
        if (e.touches.length !== 1) {
          clearLongPressTimer();
          return;
        }
        const targetEl = e.target as HTMLElement | null;
        if (
          targetEl &&
          targetEl.closest(
            'button, a, input, select, textarea, label, [role="button"], [data-no-select="true"]'
          )
        ) {
          clearLongPressTimer();
          return;
        }
        const touch = e.touches[0];
        touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
        longPressTriggeredRef.current = false;
        clearLongPressTimer();

        longPressTimerRef.current = window.setTimeout(() => {
          longPressTriggeredRef.current = true;
          try {
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(18);
            }
          } catch {
            // ignore
          }
          setSelectedIds(prev => {
            const next = new Set(prev);
            next.add(id);
            return next;
          });
        }, 380);
      },
      onTouchMove: (e: React.TouchEvent) => {
        if (!touchStartPosRef.current || e.touches.length !== 1) {
          clearLongPressTimer();
          return;
        }
        const touch = e.touches[0];
        const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
        const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
        if (dx > 6 || dy > 6) {
          clearLongPressTimer();
          touchStartPosRef.current = null;
        }
      },
      onTouchEnd: () => {
        clearLongPressTimer();
        touchStartPosRef.current = null;
      },
      onTouchCancel: () => {
        clearLongPressTimer();
        touchStartPosRef.current = null;
      },
    }),
    [clearLongPressTimer]
  );

  /**
   * Attach to cards or rows to enable:
   * - Mobile long-press (~380ms) to start selection
   * - Once selection mode is active on mobile, tapping anywhere on the card toggles selection
   */
  const getItemSelectionProps = useCallback(
    (id: string, onNormalClick?: () => void) => {
      const lp = getLongPressProps(id);
      const handleRowClick = (
        e?: React.MouseEvent | (() => void),
        maybeNormalClick?: () => void
      ): boolean => {
        const eventObj =
          typeof e === 'object' && e !== null && 'preventDefault' in e
            ? (e as React.MouseEvent)
            : undefined;
        const callback =
          typeof e === 'function' ? e : maybeNormalClick || onNormalClick;

        if (longPressTriggeredRef.current) {
          eventObj?.preventDefault();
          eventObj?.stopPropagation();
          longPressTriggeredRef.current = false;
          return true;
        }
        const isMobileViewport =
          typeof window !== 'undefined' && window.innerWidth < 640;
        if (isMobileViewport && selectedIds.size > 0) {
          eventObj?.preventDefault();
          eventObj?.stopPropagation();
          toggleSelect(id);
          return true;
        }
        if (callback) {
          callback();
        }
        return false;
      };

      const domProps = {
        ...lp,
        onClick: (e: React.MouseEvent) => handleRowClick(e, onNormalClick),
      } as ReturnType<typeof getLongPressProps> & {
        onClick: (e: React.MouseEvent) => boolean;
        handleRowClick: typeof handleRowClick;
      };

      Object.defineProperty(domProps, 'handleRowClick', {
        value: handleRowClick,
        enumerable: false,
        configurable: true,
        writable: true,
      });

      return domProps;
    },
    [getLongPressProps, selectedIds.size, toggleSelect]
  );

  return {
    selectedIds,
    selectedItems,
    selectedCount,
    totalCount,
    isAllSelected,
    allSelected: isAllSelected,
    isPartiallySelected,
    someSelected: isPartiallySelected,
    isSelectionMode,
    isSelected,
    toggleSelect,
    toggleOne: toggleSelect,
    toggleItem: toggleSelect,
    selectAll,
    clearSelection,
    toggleSelectAll,
    getLongPressProps,
    consumeLongPress,
    getItemSelectionProps,
  };
}

/**
 * Standardized App-Wide Checkbox
 * - Identical 20x20px (w-5 h-5 rounded-md) look & feel across all tables, cards, and reconciliation rows
 * - Vertically centered (self-center my-auto)
 * - Table header "Select all" checkboxes stay hidden until at least 1 item is selected
 */
export const BulkCheckbox: React.FC<{
  checked: boolean;
  indeterminate?: boolean;
  onChange: (e: React.MouseEvent) => void;
  isSelectionMode?: boolean;
  selectionMode?: boolean;
  showOnMobileAlways?: boolean;
  alwaysVisible?: boolean;
  className?: string;
  title?: string;
  ariaLabel?: string;
}> = ({
  checked,
  indeterminate = false,
  onChange,
  isSelectionMode = false,
  selectionMode = false,
  showOnMobileAlways = false,
  alwaysVisible = false,
  className = '',
  title,
  ariaLabel,
}) => {
  const effectiveSelectionMode = isSelectionMode || selectionMode;
  const effectiveAlwaysVisible = showOnMobileAlways || alwaysVisible;
  const labelText = ariaLabel || title || 'Select item';
  const isHeaderSelectAll = /select\s+all/i.test(labelText);

  let visibilityClass: string;
  if (isHeaderSelectAll) {
    // Only show "Select All" checkbox when at least 1 item is selected
    visibilityClass =
      effectiveSelectionMode || checked || indeterminate
        ? 'inline-flex'
        : 'hidden';
  } else if (
    effectiveSelectionMode ||
    checked ||
    indeterminate ||
    effectiveAlwaysVisible
  ) {
    visibilityClass = 'inline-flex';
  } else {
    visibilityClass = 'hidden sm:inline-flex';
  }

  // Strip ad-hoc top margins (like mt-0.5, mt-1) so checkbox placement is uniformly centered
  const normalizedClassName = className
    .replace(/\bmt-(?:0\.5|1|1\.5|2)\b/g, '')
    .trim();

  return (
    <button
      type="button"
      data-no-select="true"
      onTouchStart={e => e.stopPropagation()}
      onClick={e => {
        e.stopPropagation();
        onChange(e);
      }}
      title={labelText}
      aria-label={labelText}
      aria-pressed={checked}
      className={`${visibilityClass} items-center justify-center w-5 h-5 rounded-md border transition-all duration-150 shrink-0 self-center my-auto cursor-pointer select-none touch-manipulation ${
        checked || indeterminate
          ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-500 text-white shadow-2xs'
          : 'bg-white dark:bg-neutral-800 border-velaza-300 dark:border-neutral-600 text-transparent hover:border-velaza-600 dark:hover:border-emerald-400'
      } ${normalizedClassName}`}
    >
      <Check className="w-3.5 h-3.5 stroke-[2.75]" />
    </button>
  );
};

/**
 * Compact Toolbar Controls for Select All
 * - Only appears when at least 1 item is selected (selectedCount > 0)
 * - Never renders "Bulk Add" / Multi-Row Rapid Create
 */
export const BulkToolbarControls: React.FC<{
  selectedCount: number;
  totalCount: number;
  isAllSelected?: boolean;
  allSelected?: boolean;
  isSelectionMode?: boolean;
  onToggleSelectAll?: () => void;
  onSelectAll?: () => void;
  onClearSelection?: () => void;
  onOpenBulkCreate?: () => void;
  onOpenBulkAdd?: () => void;
  onOpenMultiCreate?: () => void;
  bulkCreateLabel?: string;
  bulkAddLabel?: string;
  multiCreateLabel?: string;
}> = ({
  selectedCount,
  totalCount,
  isAllSelected,
  allSelected,
  onToggleSelectAll,
  onSelectAll,
  onClearSelection,
}) => {
  // Do not show Select All button unless at least one item is selected
  if (selectedCount <= 0 || totalCount <= 0) {
    return null;
  }

  const effectiveAllSelected = Boolean(isAllSelected ?? allSelected);
  const handleSelectAllClick = () => {
    if (onToggleSelectAll) {
      onToggleSelectAll();
    } else if (effectiveAllSelected && onClearSelection) {
      onClearSelection();
    } else if (onSelectAll) {
      onSelectAll();
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={handleSelectAllClick}
        title={
          effectiveAllSelected
            ? 'Deselect all items'
            : `Select all ${totalCount} items`
        }
        className="h-9 px-2.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-all touch-manipulation bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-500 shadow-2xs"
      >
        {effectiveAllSelected ? (
          <CheckSquare className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Square className="w-3.5 h-3.5 shrink-0" />
        )}
        <span className="whitespace-nowrap">
          {effectiveAllSelected
            ? 'Deselect All'
            : `Select All (${totalCount})`}
        </span>
      </button>
    </div>
  );
};

/**
 * Responsive Bulk Action Bar:
 * - Desktop (sm+): Floating bottom bar with context-aware bulk action buttons
 * - Mobile (<640px): Compact "Bulk Action" pill button at the bottom that opens a clean menu sheet
 */
export const BulkActionBar: React.FC<{
  selectedCount: number;
  totalCount?: number;
  isAllSelected?: boolean;
  allSelected?: boolean;
  onToggleSelectAll?: () => void;
  onSelectAll?: () => void;
  onClearSelection: () => void;
  actions: BulkActionDescriptor[];
  entityLabel?: string;
  itemLabel?: string;
  pluralLabel?: string;
  entitySingular?: string;
  entityPlural?: string;
}> = ({
  selectedCount,
  totalCount = 0,
  isAllSelected,
  allSelected,
  onToggleSelectAll,
  onSelectAll,
  onClearSelection,
  actions,
  entityLabel,
  itemLabel,
  pluralLabel,
  entitySingular,
  entityPlural,
}) => {
  const effectiveAllSelected = Boolean(isAllSelected ?? allSelected);
  const singular = entitySingular || itemLabel || entityLabel || 'item';
  const plural =
    entityPlural ||
    pluralLabel ||
    (singular.endsWith('s') ? singular : `${singular}s`);

  // Strip out any Bulk Add / Bulk Create actions globally
  const visibleActions = useMemo(
    () =>
      actions.filter(
        a =>
          a.id !== 'bulk-add' &&
          a.id !== 'bulk-create' &&
          !/bulk\s*(add|create)/i.test(a.label)
      ),
    [actions]
  );

  const handleToggleSelectAllClick = () => {
    if (onToggleSelectAll) {
      onToggleSelectAll();
    } else if (effectiveAllSelected) {
      onClearSelection();
    } else if (onSelectAll) {
      onSelectAll();
    }
  };

  const [confirmingAction, setConfirmingAction] =
    useState<BulkActionDescriptor | null>(null);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  useEffect(() => {
    if (selectedCount === 0) {
      setConfirmingAction(null);
      setIsMobileSheetOpen(false);
    }
  }, [selectedCount]);

  const handleActionClick = async (action: BulkActionDescriptor) => {
    if (action.disabled || isExecuting) return;
    setIsMobileSheetOpen(false);
    const isArchiveRestoreOrDelete =
      /\b(archive|restore|delete|remove)\b/i.test(action.id || '') ||
      /\b(archive|restore|delete|remove)\b/i.test(action.label) ||
      action.variant === 'danger';
    if (
      isArchiveRestoreOrDelete ||
      action.requireConfirm ||
      action.confirmTitle ||
      action.confirmMessage
    ) {
      setConfirmingAction(action);
      return;
    }
    setIsExecuting(true);
    try {
      await action.onClick();
    } finally {
      setIsExecuting(false);
    }
  };

  const handleConfirmExecute = async () => {
    if (!confirmingAction || isExecuting) return;
    setIsExecuting(true);
    try {
      await confirmingAction.onClick();
      setConfirmingAction(null);
    } finally {
      setIsExecuting(false);
    }
  };

  const getButtonStyle = (
    variant: BulkActionDescriptor['variant'] = 'default'
  ) => {
    switch (variant) {
      case 'primary':
      case 'emerald':
        return 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/40';
      case 'amber':
      case 'warning':
        return 'bg-amber-600 hover:bg-amber-500 text-white border-amber-500/40';
      case 'blue':
        return 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500/40';
      case 'danger':
        return 'bg-red-600/90 hover:bg-red-600 text-white border-red-500/40';
      default:
        return 'bg-white/10 hover:bg-white/20 text-white border-white/15';
    }
  };

  const getMobileItemStyle = (
    variant: BulkActionDescriptor['variant'] = 'default'
  ) => {
    switch (variant) {
      case 'danger':
        return 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 hover:bg-red-100/80';
      case 'primary':
      case 'emerald':
        return 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80';
      case 'amber':
      case 'warning':
        return 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80';
      case 'blue':
        return 'bg-blue-50/80 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/50 text-blue-800 dark:text-blue-300 hover:bg-blue-100/80';
      default:
        return 'bg-white dark:bg-neutral-800/90 border-velaza-200/80 dark:border-neutral-700 text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800';
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <AnimatePresence>
        {selectedCount > 0 && (
          <>
            {/* DESKTOP (sm+): Floating Bottom Action Bar */}
            <motion.div
              key="desktop-bulk-bar"
              initial={{ y: 80, opacity: 0, scale: 0.96 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 80, opacity: 0, scale: 0.96 }}
              transition={{
                type: 'spring',
                stiffness: 420,
                damping: 32,
                mass: 0.8,
              }}
              className="hidden sm:flex fixed bottom-20 xl:bottom-5 inset-x-6 xl:left-80 xl:right-8 z-[65] justify-center pointer-events-none no-print"
            >
              <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-velaza-900/95 dark:bg-neutral-900/95 text-white border border-velaza-700/70 dark:border-neutral-700 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 backdrop-blur-[2px]">
                {/* Left: Selection Counter + Select All Toggle */}
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold font-mono tabular-nums">
                    <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {selectedCount} {selectedCount === 1 ? singular : plural}
                    </span>
                  </span>

                  {totalCount > 1 && (
                    <button
                      type="button"
                      onClick={handleToggleSelectAllClick}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-velaza-100 hover:text-white transition-colors whitespace-nowrap"
                    >
                      {effectiveAllSelected
                        ? 'Deselect All'
                        : `Select All (${totalCount})`}
                    </button>
                  )}
                </div>

                {/* Right: Context-Aware Bulk Action Buttons + Clear */}
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {visibleActions.map((action, idx) => {
                    const rawIcon = action.icon;
                    const IconComp =
                      typeof rawIcon === 'function' ||
                      (typeof rawIcon === 'object' &&
                        rawIcon !== null &&
                        !React.isValidElement(rawIcon))
                        ? (rawIcon as React.ElementType)
                        : null;
                    return (
                      <button
                        key={action.id || `${action.label}-${idx}`}
                        type="button"
                        disabled={action.disabled || isExecuting}
                        onClick={() => handleActionClick(action)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-45 touch-manipulation whitespace-nowrap ${getButtonStyle(
                          action.variant
                        )}`}
                      >
                        {IconComp ? (
                          <IconComp className="w-3.5 h-3.5 shrink-0" />
                        ) : React.isValidElement(rawIcon) ? (
                          rawIcon
                        ) : null}
                        <span>{action.label}</span>
                        {action.badge !== undefined && (
                          <span className="px-1.5 py-0.2 rounded bg-black/25 text-[10px] font-mono tabular-nums">
                            {action.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={onClearSelection}
                    title="Clear selection"
                    aria-label="Clear selection"
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-velaza-200 hover:text-white transition-colors ml-0.5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>

            {/* MOBILE (<640px): Compact "Bulk Action" Pill Button at Bottom */}
            <motion.div
              key="mobile-bulk-pill"
              initial={{ y: 64, opacity: 0, scale: 0.92 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 64, opacity: 0, scale: 0.92 }}
              transition={{
                type: 'spring',
                stiffness: 440,
                damping: 30,
              }}
              className="flex sm:hidden fixed bottom-20 inset-x-0 z-[65] justify-center pointer-events-none no-print px-4"
            >
              <div className="pointer-events-auto inline-flex items-center rounded-full bg-velaza-900 dark:bg-neutral-900 text-white border border-velaza-700/80 dark:border-neutral-700 shadow-2xl p-1 pl-3.5 pr-1.5 gap-2">
                <button
                  type="button"
                  onClick={() => setIsMobileSheetOpen(true)}
                  className="inline-flex items-center gap-2 py-1.5 text-xs font-bold text-white active:scale-95 transition-transform touch-manipulation"
                >
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Bulk Action</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-mono font-extrabold tabular-nums">
                    {selectedCount}
                  </span>
                </button>

                <div className="w-px h-4 bg-white/20" />

                <button
                  type="button"
                  onClick={onClearSelection}
                  title="Clear selection"
                  aria-label="Clear selection"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-velaza-200 hover:text-white transition-colors touch-manipulation"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* MOBILE BULK ACTION BOTTOM SHEET */}
      <SwipeableBottomSheet
        isOpen={isMobileSheetOpen && selectedCount > 0}
        onClose={() => setIsMobileSheetOpen(false)}
        variant="overview"
      >
        {(() => {
          const regularActions = visibleActions.filter(
            a => a.variant !== 'danger' && !/\b(delete|remove)\b/i.test(a.id || a.label)
          );
          const dangerActions = visibleActions.filter(
            a => a.variant === 'danger' || /\b(delete|remove)\b/i.test(a.id || a.label)
          );

          const renderCardIcon = (rawIcon: BulkActionDescriptor['icon']) => {
            const IconComp =
              typeof rawIcon === 'function' ||
              (typeof rawIcon === 'object' &&
                rawIcon !== null &&
                !React.isValidElement(rawIcon))
                ? (rawIcon as React.ElementType)
                : null;
            if (IconComp) return <IconComp className="w-4 h-4 shrink-0" />;
            if (React.isValidElement(rawIcon)) return rawIcon;
            return null;
          };

          return (
            <div className="flex flex-col max-h-[82vh]">
              <div
                className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                      Bulk Actions
                    </h3>
                    <p className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400 truncate">
                      {selectedCount} {selectedCount === 1 ? singular : plural} selected
                    </p>
                  </div>
                </div>

                {totalCount > 1 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllClick}
                    className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white inline-flex items-center gap-1.5 active:scale-95 transition-all shrink-0 cursor-pointer"
                  >
                    {effectiveAllSelected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Square className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {effectiveAllSelected
                        ? 'Deselect All'
                        : `Select All (${totalCount})`}
                    </span>
                  </button>
                )}
              </div>

              <div className="p-4 space-y-3 overflow-y-auto custom-scrollbar">
                {regularActions.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {regularActions.map((action, idx) => (
                      <button
                        key={action.id || `${action.label}-${idx}`}
                        type="button"
                        disabled={action.disabled || isExecuting}
                        onClick={() => handleActionClick(action)}
                        className={`relative p-3 rounded-2xl border flex flex-col items-start justify-between gap-2.5 min-h-[76px] text-left transition-all active:scale-[0.98] disabled:opacity-45 cursor-pointer ${getMobileItemStyle(
                          action.variant
                        )}`}
                      >
                        <div className="w-full flex items-center justify-between gap-2">
                          <span className="w-8 h-8 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
                            {renderCardIcon(action.icon)}
                          </span>
                          {action.badge !== undefined && (
                            <span className="px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/10 text-[10px] font-mono tabular-nums">
                              {action.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold leading-snug line-clamp-2">
                          {action.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {dangerActions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {dangerActions.map((action, idx) => (
                      <button
                        key={action.id || `danger-${action.label}-${idx}`}
                        type="button"
                        disabled={action.disabled || isExecuting}
                        onClick={() => handleActionClick(action)}
                        className={`w-full px-3.5 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 transition-all active:scale-[0.99] disabled:opacity-45 cursor-pointer ${getMobileItemStyle(
                          'danger'
                        )}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {renderCardIcon(action.icon)}
                          <span className="truncate">{action.label}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="px-4 py-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSheetOpen(false);
                    onClearSelection();
                  }}
                  className="w-full py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          );
        })()}
      </SwipeableBottomSheet>

      {/* Confirmation Modal for Destructive, Archive, Restore, or Major Bulk Actions */}
      <AnimatePresence>
        {confirmingAction && (() => {
          const isRestore =
            /\brestore\b/i.test(confirmingAction.id || '') ||
            /\brestore\b/i.test(confirmingAction.label);
          const isArchive =
            !isRestore &&
            (/\barchive\b/i.test(confirmingAction.id || '') ||
              /\barchive\b/i.test(confirmingAction.label));
          const isDelete =
            !isRestore &&
            !isArchive &&
            (confirmingAction.variant === 'danger' ||
              /\b(delete|remove)\b/i.test(confirmingAction.id || '') ||
              /\b(delete|remove)\b/i.test(confirmingAction.label));
          const targetNoun = `${selectedCount} selected ${
            selectedCount === 1 ? singular : plural
          }`;
          const computedTitle =
            confirmingAction.confirmTitle ||
            (isRestore
              ? 'Restore from Archive?'
              : isArchive
              ? 'Move to Archive?'
              : isDelete
              ? 'Delete Permanently?'
              : confirmingAction.label);
          const computedMessage =
            confirmingAction.confirmMessage ||
            (isRestore
              ? `Do you really want to restore ${targetNoun} back to the active view?`
              : isArchive
              ? `Do you really want to move ${targetNoun} to the archive?`
              : isDelete
              ? `Do you really want to permanently delete ${targetNoun}? This action cannot be undone.`
              : `Apply "${confirmingAction.label}" to ${targetNoun}?`);
          return (
            <div className="fixed inset-0 z-[260] bg-black/25 dark:bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 border border-velaza-200 dark:border-neutral-800 shadow-2xl space-y-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      confirmingAction.variant === 'danger'
                        ? 'bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                        : isRestore
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                        : isArchive
                        ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                        : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400'
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                      {computedTitle}
                    </h3>
                    <p className="text-xs text-velaza-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {computedMessage}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isExecuting}
                    onClick={() => setConfirmingAction(null)}
                    className="px-4 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-slate-200 text-xs font-bold transition-colors"
                  >
                    No
                  </button>
                  <button
                    type="button"
                    disabled={isExecuting}
                    onClick={handleConfirmExecute}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition-colors ${
                      confirmingAction.variant === 'danger'
                        ? 'bg-red-600 hover:bg-red-700'
                        : isRestore
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : isArchive
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                    }`}
                  >
                    {isExecuting
                      ? 'Applying...'
                      : isArchive || isRestore
                      ? 'Yes'
                      : confirmingAction.confirmButtonLabel || 'Yes'}
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </>,
    document.body
  );
};

export const ConfirmArchiveRestoreModal: React.FC<{
  isOpen: boolean;
  mode: 'ARCHIVE' | 'RESTORE' | 'DELETE' | 'SAVE' | 'EDIT' | 'archive' | 'restore' | 'delete' | 'save' | 'edit';
  itemLabel?: string;
  entityLabel?: string;
  count?: number;
  itemCount?: number;
  customTitle?: string;
  customMessage?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  onClose?: () => void;
}> = ({ isOpen, mode, itemLabel, entityLabel, customTitle, customMessage, onConfirm, onCancel, onClose }) => {
  if (typeof document === 'undefined') return null;
  const handleDismiss = () => {
    if (onCancel) onCancel();
    else if (onClose) onClose();
  };
  const effectiveLabel = itemLabel || entityLabel;
  const m = mode.toLowerCase();
  const isRestore = m === 'restore';
  const isDelete = m === 'delete';
  const isSave = m === 'save' || m === 'edit';
  const isEdit = m === 'edit';

  const title =
    customTitle ||
    (isDelete
      ? 'Are you sure you want to delete?'
      : isRestore
      ? 'Are you sure you want to restore?'
      : isEdit
      ? 'Are you sure you want to save changes?'
      : isSave
      ? 'Are you sure you want to save?'
      : 'Are you sure you want to archive?');

  const message =
    customMessage ||
    (isDelete
      ? `Are you sure you want to delete ${effectiveLabel ? `"${effectiveLabel}"` : 'this record'}? This action cannot be undone.`
      : isRestore
      ? `Are you sure you want to restore ${effectiveLabel ? `"${effectiveLabel}"` : 'this item'} back to the active view?`
      : isEdit
      ? `Are you sure you want to save the edited changes to ${effectiveLabel ? `"${effectiveLabel}"` : 'this record'}?`
      : isSave
      ? `Are you sure you want to save ${effectiveLabel ? `"${effectiveLabel}"` : 'this record'}?`
      : `Are you sure you want to move ${effectiveLabel ? `"${effectiveLabel}"` : 'this item'} to the archive?`);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[260] bg-black/30 dark:bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={e => {
            e.stopPropagation();
            handleDismiss();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
            className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full p-5 border border-velaza-200 dark:border-neutral-800 shadow-2xl space-y-4"
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isDelete
                    ? 'bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                    : isRestore || isSave
                    ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  {title}
                </h3>
                <p className="text-xs text-velaza-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {message}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handleDismiss();
                }}
                className="px-4 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-slate-200 text-xs font-bold transition-colors"
              >
                No
              </button>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onConfirm();
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition-colors ${
                  isDelete
                    ? 'bg-red-600 hover:bg-red-700'
                    : isRestore || isSave
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                Yes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/**
 * Reusable Mobile Page Header Three-Dot (⋮) Overflow Menu
 * Houses secondary header actions on mobile (<640px):
 * - Archive / Active View toggle
 * - Table Column customization (when in TITLE / table mode)
 * - Page-specific secondary actions (Restore Defaults, Transfer, Deposit, etc.)
 */
export const MobileHeaderMenu: React.FC<{
  archiveMode?: 'ACTIVE' | 'ARCHIVED';
  onToggleArchive?: () => void;
  archivedCount?: number;
  archiveLabel?: string;
  columns?: ColumnOption[];
  visibleColumns?: string[];
  onChangeColumns?: (nextVisible: string[]) => void;
  showColumns?: boolean;
  storageKey?: string;
  extraItems?: MobileHeaderMenuItem[];
  mobileSections?: MobileHeaderExpandableSection[];
  viewMode?: string;
  onViewModeChange?: (mode: any) => void;
  viewOptions?: DisplayViewOptionItem[];
  onOpenPageGuide?: () => void;
  onStartInteractiveGuide?: () => void;
}> = ({
  archiveMode,
  onToggleArchive,
  archivedCount = 0,
  archiveLabel,
  columns,
  visibleColumns,
  onChangeColumns,
  showColumns = true,
  storageKey,
  extraItems = [],
  mobileSections: propMobileSections = [],
  viewMode: propViewMode,
  onViewModeChange: propOnViewModeChange,
  viewOptions: propViewOptions,
  onOpenPageGuide: propOnOpenPageGuide,
  onStartInteractiveGuide: propOnStartInteractiveGuide,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isColumnsExpanded, setIsColumnsExpanded] = useState(false);
  const [isOverflowActionsExpanded, setIsOverflowActionsExpanded] =
    useState(true);
  const [expandedSectionIds, setExpandedSectionIds] = useState<
    Record<string, boolean>
  >({});

  const topActionsCtx = React.useContext(PageTopActionsMobileContext);
  const effectiveOnOpenPageGuide =
    propOnOpenPageGuide ?? topActionsCtx.onOpenPageGuide;
  const effectiveOnStartInteractiveGuide =
    propOnStartInteractiveGuide ?? topActionsCtx.onStartInteractiveGuide;
  const effectiveMobileSections = useMemo(() => {
    const map = new Map<string, MobileHeaderExpandableSection>();
    (topActionsCtx.mobileSections || []).forEach(s => map.set(s.id, s));
    propMobileSections.forEach(s => map.set(s.id, s));
    return Array.from(map.values());
  }, [topActionsCtx.mobileSections, propMobileSections]);

  const toggleSectionExpanded = (
    id: string,
    defaultExpanded = false
  ) => {
    setExpandedSectionIds(prev => {
      const current = prev[id] !== undefined ? prev[id] : defaultExpanded;
      return { ...prev, [id]: !current };
    });
  };

  const [globalDisplayView, setGlobalDisplayView] = useState(() =>
    getGlobalDisplayViewRegistration()
  );

  useEffect(() => {
    return subscribeGlobalDisplayView(() => {
      setGlobalDisplayView(getGlobalDisplayViewRegistration());
    });
  }, []);

  const {
    activePageKey,
    activePageTitle,
    openPageHelp,
    isInteractiveHelpMode,
    setIsInteractiveHelpMode,
  } = usePageHelp();

  const PAGES_WITHOUT_DISPLAY_VIEW = useMemo(
    () =>
      new Set([
        'FOLLOW_UPS',
        'COMMUNICATION',
        'CALENDAR',
        'FORMS',
        'APPOINTMENTS',
        'BLACKOUT_DATES',
        'ADD_TRANSACTION',
        'DASHBOARD',
        'CHECKIN_KIOSK',
        'CHILD_SAFETY',
        'EMAIL_BUILDER',
        'PORTAL_STUDIO',
        'SETTINGS',
        'NOTIFICATIONS',
        'CONNECTION_CARD',
        'CUSTOM_FIELDS',
      ]),
    []
  );

  const allowDisplayView =
    !PAGES_WITHOUT_DISPLAY_VIEW.has(activePageKey) &&
    Boolean(propViewMode ?? globalDisplayView?.viewMode);

  const activeViewMode = allowDisplayView
    ? propViewMode ?? globalDisplayView?.viewMode
    : undefined;
  const activeOnViewModeChange = allowDisplayView
    ? propOnViewModeChange ?? globalDisplayView?.onChange
    : undefined;
  const activeViewOptions =
    propViewOptions ??
    globalDisplayView?.options ??
    (activeViewMode === 'LIST' || activeViewMode === 'CARDS'
      ? TWO_MODE_VIEW_OPTIONS
      : DEFAULT_VIEW_OPTIONS);

  const emitColumnChange = (nextVisible: string[]) => {
    if (columns && storageKey) {
      savePersistedVisibleColumns(columns, nextVisible, storageKey);
    }
    onChangeColumns?.(nextVisible);
  };

  const hasArchive = Boolean(onToggleArchive);
  const hasColumns =
    Boolean(showColumns && columns && columns.length > 0 && visibleColumns && onChangeColumns);
  const hasExtras = extraItems.length > 0;

  const isArchiveActive = archiveMode === 'ARCHIVED';
  const hasActiveIndicator =
    isArchiveActive || extraItems.some(item => item.active);

  const orderedColumnsList = useMemo(() => {
    if (!columns) return [];
    if (!visibleColumns || visibleColumns.length === 0) return columns;
    const visCols = visibleColumns
      .map(id => columns.find(c => c.id === id))
      .filter((c): c is ColumnOption => Boolean(c));
    const hiddenCols = columns.filter(c => !visibleColumns.includes(c.id));
    return [...visCols, ...hiddenCols];
  }, [columns, visibleColumns]);

  const handleToggleColumn = (colId: string, required?: boolean) => {
    if (!visibleColumns || !onChangeColumns || required) return;
    const isCurrentlyVisible = visibleColumns.includes(colId);
    if (isCurrentlyVisible) {
      if (visibleColumns.length <= 1) return;
      emitColumnChange(visibleColumns.filter(id => id !== colId));
    } else {
      emitColumnChange([...visibleColumns, colId]);
    }
  };

  const handleMoveVisibleColumn = (colId: string, direction: -1 | 1) => {
    if (!visibleColumns || !onChangeColumns) return;
    const idx = visibleColumns.indexOf(colId);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= visibleColumns.length) return;
    const next = [...visibleColumns];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    emitColumnChange(next);
  };

  useEffect(() => {
    if (!isOpen) return;
    setIsOverflowActionsExpanded(true);
    setIsColumnsExpanded(false);
    setExpandedSectionIds({});
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const hasTextChild = (children: React.ReactNode): boolean => {
    let found = false;
    React.Children.forEach(children, child => {
      if (found) return;
      if (typeof child === 'string' && child.trim().length > 0) {
        found = true;
        return;
      }
      if (React.isValidElement(child)) {
        const cp = (child.props || {}) as Record<string, any>;
        // Ignore numeric badge spans
        if (
          typeof cp.children === 'number' ||
          (typeof cp.children === 'string' && /^\d+\+?$/.test(cp.children.trim()))
        ) {
          return;
        }
        if (hasTextChild(cp.children)) {
          found = true;
        }
      }
    });
    return found;
  };

  const extractCleanButtonLabel = (props: Record<string, any>): string => {
    const raw =
      props['data-mobile-label'] ||
      props.title ||
      props['aria-label'] ||
      '';
    if (!raw || typeof raw !== 'string') return '';
    return raw
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .split(/\s*[—–•:]\s*/)[0]
      .trim();
  };

  const renderNormalizedMobileActionNode = (
    node: React.ReactNode,
    idx: number
  ): React.ReactNode => {
    if (!React.isValidElement(node)) return null;
    const p = (node.props || {}) as Record<string, any>;

    const sanitizeButtonClasses = (raw?: string): string => {
      if (!raw || typeof raw !== 'string') return '';
      return raw
        .replace(/\b(?:hidden|sm:inline-flex|md:inline-flex|lg:inline-flex|xl:inline-flex|sm:flex|md:flex|lg:flex|xl:flex|flex-col|justify-between|justify-center|text-center|w-9|w-10|h-9|h-10)\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    };

    const fullWidthRowBtnCls =
      '!w-full !h-10 min-h-[40px] !px-3.5 !py-0 rounded-xl !inline-flex !flex-row !items-center !justify-start !gap-2.5 text-xs font-semibold leading-none text-left overflow-hidden [&_svg]:shrink-0 [&_svg]:block [&_.hidden]:!inline-flex [&_.hidden]:!items-center [&_.sm\\:inline]:!inline [&_.md\\:inline]:!inline [&_.lg\\:inline]:!inline [&_.xl\\:inline]:!inline';

    if (node.type === 'button') {
      const alreadyHasText = hasTextChild(p.children);
      const fallbackLabel = !alreadyHasText ? extractCleanButtonLabel(p) : '';
      const keepMenuOpen =
        p['data-keep-menu-open'] === true || p['data-keep-menu-open'] === 'true';

      return React.cloneElement(
        node as React.ReactElement<any>,
        {
          key: node.key ?? `mob-act-${idx}`,
          onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
            p.onClick?.(e);
            if (!keepMenuOpen && !e.defaultPrevented) {
              setIsOpen(false);
            }
          },
          className: `${sanitizeButtonClasses(p.className)} w-full ${fullWidthRowBtnCls}`,
        },
        <>
          {p.children}
          {fallbackLabel ? (
            <span className="truncate leading-none">{fallbackLabel}</span>
          ) : null}
        </>
      );
    }

    // If node is a wrapper div (e.g., <div className="relative"> around a Filter button + popover),
    // normalize its trigger button child into a full-width Classic list row with icon + label
    let normalizedInnerNode: React.ReactNode = node;
    if (node.type === 'div' && p.children) {
      const childArray = React.Children.toArray(p.children);
      const firstButtonIdx = childArray.findIndex(
        c => React.isValidElement(c) && c.type === 'button'
      );
      if (firstButtonIdx !== -1) {
        const btnEl = childArray[firstButtonIdx] as React.ReactElement<any>;
        const bp = (btnEl.props || {}) as Record<string, any>;
        const alreadyHasText = hasTextChild(bp.children);
        const fallbackLabel = !alreadyHasText
          ? extractCleanButtonLabel(bp) || extractCleanButtonLabel(p) || 'Filter'
          : '';
        const clonedBtn = React.cloneElement(
          btnEl,
          {
            className: `${sanitizeButtonClasses(bp.className)} ${fullWidthRowBtnCls}`,
          },
          <>
            {bp.children}
            {fallbackLabel ? (
              <span className="truncate leading-none">{fallbackLabel}</span>
            ) : null}
          </>
        );
        const nextChildren = [...childArray];
        nextChildren[firstButtonIdx] = clonedBtn;
        normalizedInnerNode = React.cloneElement(
          node as React.ReactElement<any>,
          {
            className: `${p.className || ''} w-full`,
          },
          ...nextChildren
        );
      }
    } else if (typeof node.type !== 'string') {
      // Custom React button components: render as crisp full-width list rows
      normalizedInnerNode = React.cloneElement(node as React.ReactElement<any>, {
        className: `${sanitizeButtonClasses(p.className)} ${fullWidthRowBtnCls}`,
      });
    }

    return (
      <div
        key={node.key ?? `mob-wrap-${idx}`}
        onClick={e => {
          const target = e.target as HTMLElement | null;
          const btn = target?.closest('button');
          if (!btn) return;
          if (
            btn.getAttribute('data-keep-menu-open') === 'true' ||
            btn.closest('[data-keep-menu-open="true"]')
          ) {
            return;
          }
          setTimeout(() => setIsOpen(false), 15);
        }}
        className="w-full flex items-stretch [&>button]:!inline-flex [&>button.hidden]:!inline-flex [&>button]:!flex-row [&>button]:!w-full [&>button]:!h-10 [&>button]:min-h-[40px] [&>button]:!px-3.5 [&>button]:!py-0 [&>button]:!items-center [&>button]:!justify-start [&>button]:!gap-2.5 [&>button]:!leading-none [&>button_svg]:shrink-0 [&>button_svg]:block [&>button_.hidden]:!inline [&>div[role='tablist']]:w-full [&>div[role='tablist']]:grid [&>div[role='tablist']]:grid-cols-3"
      >
        {normalizedInnerNode}
      </div>
    );
  };

  return (
    <div className="inline-flex shrink-0" data-mobile-header-menu="true">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Page options"
        aria-label="Page options"
        className={`relative w-10 h-10 md:w-9 md:h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 touch-manipulation cursor-pointer ${
          isOpen || hasActiveIndicator
            ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
            : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600'
        }`}
      >
        <MoreVertical className="w-4 h-4" />
        {hasActiveIndicator && !isOpen && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
        )}
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <div className="fixed inset-0 z-[240] flex justify-end no-print">
                {/* Subtle blur backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onClick={() => setIsOpen(false)}
                  className="fixed inset-0 bg-black/30 dark:bg-black/55 backdrop-blur-[2px]"
                />

                {/* Right-to-Left Slide-Over Page Options Panel */}
                <motion.aside
                  data-mobile-options-drawer="true"
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{
                    type: 'spring',
                    stiffness: 400,
                    damping: 36,
                    mass: 0.85,
                  }}
                  onClick={e => e.stopPropagation()}
                  className="relative z-10 w-80 sm:w-96 max-w-[88vw] h-full bg-white dark:bg-neutral-900 border-l border-velaza-200 dark:border-neutral-800 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden"
                >
                  {/* Drawer Header */}
                  <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                        Page options
                      </h3>
                      {activePageTitle && (
                        <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                          {activePageTitle}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      title="Close page options"
                      aria-label="Close page options"
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Drawer Main Options Body */}
                  <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
                    {/* 1. Display View */}
                    {activeViewMode && activeOnViewModeChange && (
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 flex items-center gap-1.5 px-0.5">
                          <LayoutGrid className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                          <span>Display view</span>
                        </span>
                        <div
                          className={`grid gap-1.5 ${
                            activeViewOptions.length === 2
                              ? 'grid-cols-2'
                              : 'grid-cols-3'
                          }`}
                        >
                          {activeViewOptions.map(opt => {
                            const Icon = opt.icon;
                            const isActive = activeViewMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  activeOnViewModeChange(opt.id);
                                }}
                                className={`min-w-0 px-2 py-2.5 rounded-xl border text-[11px] leading-tight font-semibold flex flex-col items-center justify-center text-center gap-1.5 transition-colors cursor-pointer overflow-hidden ${
                                  isActive
                                    ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                                    : 'bg-velaza-50/70 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600'
                                }`}
                              >
                                <Icon className="w-4 h-4 shrink-0" />
                                <span className="w-full whitespace-normal break-words text-center leading-tight line-clamp-2">
                                  {opt.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Page Top Actions & Filters */}
                    {(topActionsCtx.isPhoneViewport
                      ? topActionsCtx.mobileOverflowNodes
                      : topActionsCtx.mirroredActionNodes
                    ).length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-800/40 p-3">
                        <div
                          onClick={() =>
                            setIsOverflowActionsExpanded(prev => !prev)
                          }
                          className="flex items-center justify-between gap-2 cursor-pointer select-none"
                        >
                          <span className="text-xs font-semibold text-velaza-900 dark:text-white flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                            <span>Page actions &amp; filters</span>
                          </span>
                          <button
                            type="button"
                            aria-label={
                              isOverflowActionsExpanded
                                ? 'Collapse section'
                                : 'Expand section'
                            }
                            onClick={e => {
                              e.stopPropagation();
                              setIsOverflowActionsExpanded(prev => !prev);
                            }}
                            className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 flex items-center justify-center transition-colors touch-manipulation shrink-0 cursor-pointer"
                          >
                            {isOverflowActionsExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        <AnimatePresence initial={false}>
                          {isOverflowActionsExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: 'easeInOut' }}
                              className="overflow-visible"
                            >
                              <div className="pt-1.5 grid grid-cols-1 gap-2 items-stretch">
                                {(topActionsCtx.isPhoneViewport
                                  ? topActionsCtx.mobileOverflowNodes
                                  : topActionsCtx.mirroredActionNodes
                                ).map((node, idx) =>
                                  renderNormalizedMobileActionNode(node, idx)
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* 3. Archive & Extra Utility Items */}
                    {(hasArchive || hasExtras) && (
                      <div className="space-y-2">
                        {hasArchive && onToggleArchive && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              onToggleArchive();
                            }}
                            className={`w-full px-3.5 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isArchiveActive
                                ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                                : 'bg-velaza-50/70 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              {isArchiveActive ? (
                                <RotateCcw className="w-4 h-4 shrink-0" />
                              ) : (
                                <Archive className="w-4 h-4 shrink-0 text-velaza-500 dark:text-neutral-400" />
                              )}
                              <span>
                                {archiveLabel ||
                                  (isArchiveActive
                                    ? 'Back to Active Records'
                                    : 'View Archived Records')}
                              </span>
                            </div>
                            <span className="text-xs font-mono tabular-nums opacity-75">
                              {archivedCount}
                            </span>
                          </button>
                        )}

                        {extraItems.map((item, idx) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.id || idx}
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                item.onClick();
                              }}
                              className={`w-full px-3.5 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                item.active
                                  ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                                  : item.variant === 'danger'
                                  ? 'bg-rose-500/8 border-rose-500/25 text-rose-600 dark:text-rose-400 hover:bg-rose-500/15'
                                  : 'bg-velaza-50/70 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {Icon && (
                                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                                )}
                                <span className="truncate">{item.label}</span>
                              </div>
                              {item.badge !== undefined && (
                                <span className="text-xs font-mono tabular-nums opacity-75 shrink-0">
                                  {item.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 4. Expandable Page Sections */}
                    {effectiveMobileSections.map(sec => {
                      const SecIcon = sec.icon || Layers;
                      const isSecExpanded =
                        expandedSectionIds[sec.id] !== undefined
                          ? Boolean(expandedSectionIds[sec.id])
                          : Boolean(sec.defaultExpanded);
                      return (
                        <div
                          key={sec.id}
                          className="space-y-2 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-800/40 p-3"
                        >
                          <div
                            onClick={() =>
                              toggleSectionExpanded(
                                sec.id,
                                Boolean(sec.defaultExpanded)
                              )
                            }
                            className="flex items-center justify-between gap-2 cursor-pointer select-none"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <SecIcon className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                              <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                {sec.title}
                              </span>
                              {sec.badge !== undefined && (
                                <span className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400 shrink-0">
                                  · {sec.badge}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={
                                isSecExpanded
                                  ? 'Collapse section'
                                  : 'Expand section'
                              }
                              onClick={e => {
                                e.stopPropagation();
                                toggleSectionExpanded(
                                  sec.id,
                                  Boolean(sec.defaultExpanded)
                                );
                              }}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 flex items-center justify-center transition-colors touch-manipulation shrink-0 cursor-pointer"
                            >
                              {isSecExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          <AnimatePresence initial={false}>
                            {isSecExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2, ease: 'easeInOut' }}
                                className="overflow-hidden"
                              >
                                <div className="pt-2">
                                  {typeof sec.content === 'function'
                                    ? sec.content({
                                        closeMenu: () => setIsOpen(false),
                                      })
                                    : sec.content}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}

                    {/* 5. Columns & Order */}
                    {hasColumns && columns && visibleColumns && (
                      <div className="space-y-2 rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-800/40 p-3">
                        <div
                          onClick={() => setIsColumnsExpanded(prev => !prev)}
                          className="flex items-center justify-between gap-2 cursor-pointer select-none"
                        >
                          <span className="text-xs font-semibold text-velaza-900 dark:text-white flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                            <span>Columns &amp; order</span>
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isColumnsExpanded && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  if (storageKey) {
                                    try {
                                      localStorage.removeItem(
                                        `cfb_cols_order_v2_${storageKey}`
                                      );
                                      localStorage.removeItem(
                                        `cfb_cols_hidden_v2_${storageKey}`
                                      );
                                      localStorage.removeItem(
                                        `cfb_cols_v1_${storageKey}`
                                      );
                                    } catch {
                                      // ignore
                                    }
                                  }
                                  onChangeColumns?.(columns.map(c => c.id));
                                }}
                                className="text-[11px] font-semibold bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors touch-manipulation shrink-0 cursor-pointer hover:bg-velaza-50 dark:hover:bg-neutral-700"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Reset</span>
                              </button>
                            )}
                            <button
                              type="button"
                              aria-label={
                                isColumnsExpanded
                                  ? 'Collapse columns'
                                  : 'Expand columns'
                              }
                              onClick={e => {
                                e.stopPropagation();
                                setIsColumnsExpanded(prev => !prev);
                              }}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 flex items-center justify-center transition-colors touch-manipulation shrink-0 cursor-pointer"
                            >
                              {isColumnsExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <AnimatePresence initial={false}>
                          {isColumnsExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: 'easeInOut' }}
                              className="overflow-hidden space-y-2 pt-1"
                            >
                              <Reorder.Group
                                axis="y"
                                values={visibleColumns}
                                onReorder={nextOrder =>
                                  emitColumnChange(nextOrder)
                                }
                                style={{ touchAction: 'pan-y' }}
                                className="space-y-1.5 touch-pan-y"
                              >
                                {visibleColumns.map((colId, idx) => {
                                  const col = columns.find(c => c.id === colId);
                                  if (!col) return null;
                                  const isLast = visibleColumns.length <= 1;
                                  return (
                                    <MobileColumnReorderItem
                                      key={col.id}
                                      col={col}
                                      idx={idx}
                                      totalVisible={visibleColumns.length}
                                      isLast={isLast}
                                      onToggleColumn={handleToggleColumn}
                                      onMoveVisibleColumn={
                                        handleMoveVisibleColumn
                                      }
                                    />
                                  );
                                })}
                              </Reorder.Group>

                              {orderedColumnsList.some(
                                c => !visibleColumns.includes(c.id)
                              ) && (
                                <div className="pt-1 space-y-1">
                                  <span className="block text-xs font-semibold text-velaza-500 dark:text-neutral-400 px-1">
                                    Hidden columns
                                  </span>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {orderedColumnsList
                                      .filter(
                                        c => !visibleColumns.includes(c.id)
                                      )
                                      .map(col => (
                                        <button
                                          key={col.id}
                                          type="button"
                                          onClick={() =>
                                            handleToggleColumn(
                                              col.id,
                                              col.required
                                            )
                                          }
                                          className="min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-500 dark:text-neutral-400 text-xs font-medium flex items-center gap-2 text-left cursor-pointer hover:border-velaza-300 dark:hover:border-neutral-600"
                                        >
                                          <div className="w-4 h-4 rounded-md border border-velaza-300 dark:border-neutral-600 bg-transparent shrink-0" />
                                          <span className="truncate">
                                            {col.label}
                                          </span>
                                        </button>
                                      ))}
                                  </div>
                                </div>
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* 6. Help & Guidance */}
                    <div className="pt-3.5 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                      <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 px-0.5">
                        Help &amp; guidance
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          window.setTimeout(() => {
                            if (effectiveOnOpenPageGuide) {
                              effectiveOnOpenPageGuide();
                            } else {
                              openPageHelp();
                            }
                          }, 120);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs font-semibold flex items-center justify-between gap-3 hover:border-velaza-300 dark:hover:border-neutral-600 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BookOpen className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                          <span className="truncate">Page guide &amp; help</span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          window.setTimeout(() => {
                            if (effectiveOnStartInteractiveGuide) {
                              effectiveOnStartInteractiveGuide();
                            } else {
                              setIsInteractiveHelpMode(prev => !prev);
                            }
                          }, 160);
                        }}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          !effectiveOnStartInteractiveGuide && isInteractiveHelpMode
                            ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                            : 'bg-velaza-50/70 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Compass className="w-4 h-4 opacity-80 shrink-0" />
                          <span className="truncate">
                            {!effectiveOnStartInteractiveGuide && isInteractiveHelpMode
                              ? 'Exit interactive guide'
                              : 'Interactive guide'}
                          </span>
                        </div>
                        {!effectiveOnStartInteractiveGuide && isInteractiveHelpMode ? (
                          <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-black/20">
                            On
                          </span>
                        ) : (
                          <ChevronRight className="w-4 h-4 opacity-60 shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

/**
 * Returns true if the node or any of its children is a Search button or search input.
 * Search controls must NEVER be placed inside Page Options.
 */
function isSearchControlNode(node: React.ReactNode): boolean {
  if (!React.isValidElement(node)) return false;
  const props = (node.props || {}) as Record<string, any>;
  const typeName =
    typeof node.type === 'function' || typeof node.type === 'object'
      ? (node.type as any)?.displayName || (node.type as any)?.name || ''
      : '';

  if (typeName === 'Search' || props.type === 'search') {
    return true;
  }

  const textMeta = [
    props.title,
    props['aria-label'],
    props['data-mobile-label'],
    props.placeholder,
    typeof props.children === 'string' ? props.children : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (/\bsearch\b/i.test(textMeta)) {
    return true;
  }

  if (props.children) {
    const childArray = React.Children.toArray(props.children);
    return childArray.some(child => isSearchControlNode(child));
  }

  return false;
}

/**
 * Helper that inspects a React node subtree to determine if it is a Search control,
 * a Full-Screen control, or explicitly marked `data-mobile-top-keep="true"`.
 */
function shouldKeepInMobileTopHeader(node: React.ReactNode): boolean {
  if (!React.isValidElement(node)) return false;
  if (isSearchControlNode(node)) return true;

  const props = (node.props || {}) as Record<string, any>;
  if (
    props['data-mobile-top-keep'] === true ||
    props['data-mobile-top-keep'] === 'true'
  ) {
    return true;
  }

  const typeName =
    typeof node.type === 'function' || typeof node.type === 'object'
      ? (node.type as any)?.displayName || (node.type as any)?.name || ''
      : '';

  if (typeName === 'Maximize2' || typeName === 'Minimize2') {
    return true;
  }

  const textMeta = [
    props.title,
    props['aria-label'],
    props.placeholder,
    typeof props.children === 'string' ? props.children : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (/full\s*-?\s*screen|expand.*screen|exit\s+full/i.test(textMeta)) {
    return true;
  }

  if (props.children) {
    const childArray = React.Children.toArray(props.children);
    return childArray.some(child => shouldKeepInMobileTopHeader(child));
  }

  return false;
}

/**
 * Renders top-right page header actions on the second line underneath the page title,
 * aligned to the right (`justify-end`) on both mobile (via mobileHeaderPortalEl) and desktop.
 * On mobile phones (<640px), automatically consolidates all top action buttons into the
 * 3-dot Page Options menu EXCEPT the Search button and any Full-Screen button.
 */
export const PageTopActions: React.FC<{
  children?: React.ReactNode;
  className?: string;
  includeThreeDotMenu?: boolean;
  viewMode?: string;
  onViewModeChange?: (mode: any) => void;
  viewOptions?: DisplayViewOptionItem[];
  mobileSections?: MobileHeaderExpandableSection[];
  onOpenPageGuide?: () => void;
  onStartInteractiveGuide?: () => void;
}> = ({
  children,
  className = '',
  includeThreeDotMenu,
  viewMode,
  onViewModeChange,
  viewOptions,
  mobileSections = [],
  onOpenPageGuide,
  onStartInteractiveGuide,
}) => {
  const { mobileHeaderPortalEl, setHasPortaledMobileActions } = usePageHelp();
  const desktopContainerRef = useRef<HTMLDivElement | null>(null);
  const [hasChildMenu, setHasChildMenu] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1280 : false
  );
  const [isPhoneViewport, setIsPhoneViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqTablet = window.matchMedia('(max-width: 1279px)');
    const mqPhone = window.matchMedia('(max-width: 639px)');
    const update = () => {
      setIsMobileView(mqTablet.matches);
      setIsPhoneViewport(mqPhone.matches);
    };
    update();
    mqTablet.addEventListener('change', update);
    mqPhone.addEventListener('change', update);
    return () => {
      mqTablet.removeEventListener('change', update);
      mqPhone.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (isMobileView && mobileHeaderPortalEl) {
      setHasPortaledMobileActions(true);
      return () => setHasPortaledMobileActions(false);
    }
  }, [isMobileView, mobileHeaderPortalEl, setHasPortaledMobileActions]);

  useEffect(() => {
    if (!desktopContainerRef.current) return;
    const menus = desktopContainerRef.current.querySelectorAll(
      '[data-mobile-header-menu="true"]:not([data-auto-page-menu="true"] [data-mobile-header-menu="true"])'
    );
    setHasChildMenu(menus.length > 0);
  }, [children, isMobileView, isPhoneViewport]);

  useEffect(() => {
    if (!isMobileView && desktopContainerRef.current?.parentElement) {
      const parent = desktopContainerRef.current.parentElement;
      const cls = parent.className || '';
      if (!cls.includes('space-y-')) {
        parent.classList.remove('flex-col', 'sm:flex-col');
        parent.classList.add(
          'flex',
          'flex-row',
          'items-center',
          'justify-between',
          'flex-wrap'
        );
      }
    }
  }, [isMobileView]);

  const {
    topBarChildren,
    mobileOverflowNodes,
    mirroredActionNodes,
    hasExplicitMobileMenu,
  } = useMemo(() => {
    const flattened: React.ReactNode[] = [];
    const flattenNodes = (nodes: React.ReactNode) => {
      React.Children.forEach(nodes, child => {
        if (!React.isValidElement(child)) return;
        const p = (child.props || {}) as Record<string, any>;
        if (child.type === React.Fragment) {
          flattenNodes(p.children);
          return;
        }
        // Unwrap plain flex wrapper divs that only group buttons
        if (
          child.type === 'div' &&
          !p.onClick &&
          !p['data-mobile-top-keep'] &&
          !p['data-mobile-skip-overflow'] &&
          typeof p.className === 'string' &&
          p.className.includes('flex') &&
          !p.className.includes('relative') &&
          !p.className.includes('bg-')
        ) {
          flattenNodes(p.children);
          return;
        }
        flattened.push(child);
      });
    };
    flattenNodes(children);

    const topNodes: React.ReactNode[] = [];
    const overflowNodes: React.ReactNode[] = [];
    const mirroredNodes: React.ReactNode[] = [];
    let foundMenu = false;

    flattened.forEach(child => {
      if (!React.isValidElement(child)) return;
      const p = (child.props || {}) as Record<string, any>;
      const typeName =
        typeof child.type === 'function' || typeof child.type === 'object'
          ? (child.type as any)?.displayName || (child.type as any)?.name || ''
          : '';

      if (
        child.type === MobileHeaderMenu ||
        p['data-mobile-header-menu'] === 'true' ||
        p['data-mobile-header-menu'] === true ||
        typeName === 'MobileHeaderMenu' ||
        typeName === 'MembersPageOptionsMenu'
      ) {
        foundMenu = true;
        topNodes.push(child);
        return;
      }

      if (child.type === BulkToolbarControls || typeName === 'BulkToolbarControls') {
        topNodes.push(child);
        return;
      }

      // Skip ViewSwitcher, ColumnSelector, or nodes with explicit skip flag
      if (
        p['data-mobile-skip-overflow'] === true ||
        p['data-mobile-skip-overflow'] === 'true' ||
        typeName === 'ViewSwitcher' ||
        typeName === 'ColumnSelector' ||
        (p.columns && p.visibleColumns && p.storageKey && typeName !== 'MembersPageOptionsMenu') ||
        (p.viewMode !== undefined && p.layoutId !== undefined)
      ) {
        return;
      }

      // Never include Search controls inside Page Options (neither mobile nor desktop)
      if (isSearchControlNode(child)) {
        topNodes.push(child);
        return;
      }

      if (shouldKeepInMobileTopHeader(child)) {
        topNodes.push(child);
        if (!isPhoneViewport) {
          mirroredNodes.push(child);
        }
        return;
      }

      // On desktop, include all page action buttons inside mirroredNodes so Page Options duplicates them cleanly
      mirroredNodes.push(child);

      // On mobile phone header, skip desktop-only primary "+ Add / + Create" buttons covered by bottom-right + FAB
      if (
        typeof p.className === 'string' &&
        /\bhidden\s+(?:sm|md):(?:inline-)?flex\b/.test(p.className) &&
        (child.type === 'button' || p.variant === 'primary')
      ) {
        return;
      }

      overflowNodes.push(child);
    });

    return {
      topBarChildren: isPhoneViewport ? topNodes : children,
      mobileOverflowNodes: overflowNodes,
      mirroredActionNodes: mirroredNodes,
      hasExplicitMobileMenu: foundMenu,
    };
  }, [children, isPhoneViewport]);

  const shouldRenderAutoMenu =
    includeThreeDotMenu === true ||
    (includeThreeDotMenu !== false && !hasChildMenu && !hasExplicitMobileMenu);

  const contextValue = useMemo(
    () => ({
      isPhoneViewport,
      mobileOverflowNodes,
      mirroredActionNodes,
      mobileSections,
      onOpenPageGuide,
      onStartInteractiveGuide,
    }),
    [
      isPhoneViewport,
      mobileOverflowNodes,
      mirroredActionNodes,
      mobileSections,
      onOpenPageGuide,
      onStartInteractiveGuide,
    ]
  );

  const content = (
    <PageTopActionsMobileContext.Provider value={contextValue}>
      <div
        ref={desktopContainerRef}
        className={`flex items-center justify-end gap-1.5 sm:gap-2 flex-wrap ml-auto ${className}`}
      >
        {isPhoneViewport ? topBarChildren : children}
        {shouldRenderAutoMenu && (
          <span data-auto-page-menu="true" className="inline-flex shrink-0">
            <MobileHeaderMenu
              viewMode={viewMode}
              onViewModeChange={onViewModeChange}
              viewOptions={viewOptions}
              mobileSections={mobileSections}
              onOpenPageGuide={onOpenPageGuide}
              onStartInteractiveGuide={onStartInteractiveGuide}
            />
          </span>
        )}
      </div>
    </PageTopActionsMobileContext.Provider>
  );

  if (isMobileView && mobileHeaderPortalEl) {
    return createPortal(content, mobileHeaderPortalEl);
  }

  return content;
};

const MobileColumnReorderItem: React.FC<{
  col: ColumnOption;
  idx: number;
  totalVisible: number;
  isLast: boolean;
  onToggleColumn: (colId: string, required?: boolean) => void;
  onMoveVisibleColumn: (colId: string, direction: -1 | 1) => void;
}> = ({ col, isLast, onToggleColumn }) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={col.id}
      dragListener={false}
      dragControls={dragControls}
      style={{
        touchAction: 'pan-y',
      }}
      className="min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs font-medium flex items-center justify-between gap-2 select-none touch-pan-y"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 touch-pan-y">
        <div
          onPointerDown={e => {
            e.preventDefault();
            e.stopPropagation();
            dragControls.start(e);
          }}
          style={{ touchAction: 'none' }}
          className="p-1.5 -ml-1 rounded-md text-velaza-400 dark:text-neutral-500 hover:text-velaza-900 dark:hover:text-white cursor-grab active:cursor-grabbing shrink-0 touch-none select-none"
          title="Press and drag 6-dot handle to reorder"
        >
          <GripVertical className="w-3.5 h-3.5 pointer-events-none" />
        </div>
        <button
          type="button"
          disabled={col.required || isLast}
          onPointerDown={e => e.stopPropagation()}
          onClick={() => onToggleColumn(col.id, col.required)}
          style={{ touchAction: 'pan-y' }}
          className="flex items-center gap-2 min-w-0 flex-1 text-left touch-pan-y"
        >
          <div className="w-4 h-4 rounded-md bg-velaza-800 dark:bg-emerald-600 border border-velaza-800 dark:border-emerald-600 text-white flex items-center justify-center shrink-0">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </div>
          <span className="truncate">{col.label}</span>
        </button>
      </div>
    </Reorder.Item>
  );
};

/**
 * Reusable Bulk Edit Modal
 * Users toggle which fields they want to update across all selected records.
 */
export const BulkEditModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  selectedCount: number;
  fields: BulkEditFieldConfig[];
  onApply?: (updates: Record<string, string>) => Promise<void> | void;
  onSubmit?: (updates: Record<string, string>) => Promise<void> | void;
}> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  selectedCount,
  fields,
  onApply,
  onSubmit,
}) => {
  const [enabledKeys, setEnabledKeys] = useState<Record<string, boolean>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initialEnabled: Record<string, boolean> = {};
      const initialValues: Record<string, string> = {};
      fields.forEach((f, idx) => {
        initialEnabled[f.key] = idx === 0;
        initialValues[f.key] =
          f.defaultValue !== undefined
            ? f.defaultValue
            : f.options?.[0]?.value || '';
      });
      setEnabledKeys(initialEnabled);
      setValues(initialValues);
    }
  }, [isOpen, fields]);

  const handleToggleField = (key: string) => {
    setEnabledKeys(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleChangeValue = (key: string, val: string) => {
    setValues(prev => ({ ...prev, [key]: val }));
    setEnabledKeys(prev => ({ ...prev, [key]: true }));
  };

  const activeFieldCount = Object.values(enabledKeys).filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeFieldCount === 0 || isSaving) return;

    const payload: Record<string, string> = {};
    fields.forEach(f => {
      if (enabledKeys[f.key]) {
        payload[f.key] = values[f.key] ?? '';
      }
    });

    setIsSaving(true);
    try {
      const handler = onApply || onSubmit;
      if (handler) {
        await handler(payload);
      }
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SwipeableBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="sm:max-w-lg"
      variant="overview"
    >
      <form onSubmit={handleSubmit} className="flex flex-col max-h-[85vh]">
        <div className="p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Edit3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-velaza-900 dark:text-white truncate">
                {title}
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 truncate">
                {subtitle ||
                  `Check the fields you want to update across ${selectedCount} selected records`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-velaza-500 hover:bg-velaza-200/70 dark:hover:bg-neutral-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 custom-scrollbar">
          {fields.map(field => {
            const isEnabled = Boolean(enabledKeys[field.key]);
            return (
              <div
                key={field.key}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isEnabled
                    ? 'bg-velaza-50/70 dark:bg-neutral-800/80 border-velaza-400 dark:border-emerald-500/60 shadow-2xs'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200/70 dark:border-neutral-800 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    onClick={() => handleToggleField(field.key)}
                    className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-velaza-900 dark:text-white"
                  >
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={() => handleToggleField(field.key)}
                      className="w-4 h-4 rounded accent-velaza-800 dark:accent-emerald-500"
                    />
                    <span>{field.label}</span>
                  </label>
                  <span className="text-[10px] font-semibold text-velaza-500 dark:text-slate-400">
                    {isEnabled ? 'Will Update' : 'Keep Existing'}
                  </span>
                </div>

                {field.type === 'select' ? (
                  <select
                    value={values[field.key] ?? ''}
                    onChange={e => handleChangeValue(field.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm font-medium text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-velaza-800 dark:focus:ring-emerald-500"
                  >
                    {(field.options || []).map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    value={values[field.key] ?? ''}
                    placeholder={field.placeholder}
                    onChange={e => handleChangeValue(field.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm font-medium text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-velaza-800 dark:focus:ring-emerald-500"
                  />
                )}

                {field.helperText && (
                  <p className="text-[11px] text-velaza-500 dark:text-slate-400 mt-1.5">
                    {field.helperText}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 bg-velaza-50/70 dark:bg-neutral-900 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-semibold text-velaza-600 dark:text-slate-400">
            Updating <strong>{selectedCount}</strong> records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={activeFieldCount === 0 || isSaving}
              className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-45 transition-colors"
            >
              {isSaving ? 'Updating...' : `Apply to ${selectedCount} Items`}
            </button>
          </div>
        </div>
      </form>
    </SwipeableBottomSheet>
  );
};

/**
 * Multi-Row Rapid Entry ("Bulk Create") is intentionally disabled per user preference.
 */
export const BulkMultiCreateModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  entitySingular?: string;
  submitLabel?: string;
  columns: BulkCreateColumnConfig[];
  initialRowCount?: number;
  initialRows?: number;
  onCreateAll?: (rows: Record<string, string>[]) => Promise<void> | void;
  onSaveRows?: (rows: Record<string, string>[]) => Promise<void> | void;
  onSubmit?: (rows: Record<string, string>[]) => Promise<void> | void;
}> = () => null;

