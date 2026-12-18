import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  MoreVertical,
  X,
  UserPlus,
  Users,
  Archive,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  ColumnOption,
  ColumnOrderConstraints,
  enforceColumnConstraints,
  savePersistedVisibleColumns,
} from './ColumnSelector';
import {
  MembersColumnsList,
  MEMBERS_COLUMN_CONSTRAINTS,
} from './MembersTable';
import { ClassicCountBadge } from './StandardUIControls';

export interface MembersPageOptionsMenuProps {
  groupMode: 'DASHBOARD' | 'INDIVIDUALS' | 'HOUSEHOLDS';
  archiveMode: 'ACTIVE' | 'ARCHIVED';
  onToggleArchive: () => void;
  archivedCount: number;
  activeFilterCount: number;
  onOpenFilters: () => void;
  duplicateCount: number;
  onOpenDuplicates: () => void;
  onAddMember: () => void;
  columns: ColumnOption[];
  visibleColumns: string[];
  onChangeColumns: (next: string[]) => void;
  storageKey: string;
  constraints?: ColumnOrderConstraints;
  isOpen?: boolean;
  onOpenChange?: (next: boolean) => void;
}

export const MembersPageOptionsMenu: React.FC<MembersPageOptionsMenuProps> = ({
  groupMode,
  archiveMode,
  onToggleArchive,
  archivedCount,
  activeFilterCount,
  onOpenFilters,
  duplicateCount,
  onOpenDuplicates,
  onAddMember,
  columns,
  visibleColumns,
  onChangeColumns,
  storageKey,
  constraints = MEMBERS_COLUMN_CONSTRAINTS,
  isOpen: controlledOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setIsOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [isColumnsOpen, setIsColumnsOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const dragControls = useDragControls();

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setSheetExpanded(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setIsOpen]);

  const resetDefaultColumns = () => {
    const normalized = enforceColumnConstraints(
      columns.map(c => c.id),
      constraints,
      columns
    );
    savePersistedVisibleColumns(
      columns,
      normalized,
      storageKey,
      constraints
    );
    onChangeColumns(normalized);
  };

  const isArchiveActive = archiveMode === 'ARCHIVED';
  const hasIndicator = isArchiveActive || duplicateCount > 0 || activeFilterCount > 0;
  const showColumns =
    (groupMode === 'INDIVIDUALS' || groupMode === 'HOUSEHOLDS') &&
    columns.length > 0;

  const menuBody = (
    <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
      {/* 1. Quick Actions */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
          Quick actions
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onAddMember();
            }}
            className="h-9 px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onOpenDuplicates();
            }}
            className="h-9 px-3 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Duplicates</span>
            {duplicateCount > 0 && (
              <ClassicCountBadge count={duplicateCount} tone="amber" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onOpenFilters();
            }}
            className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <ClassicCountBadge count={activeFilterCount} tone="neutral" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleArchive();
              setIsOpen(false);
            }}
            className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              isArchiveActive
                ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Archive</span>
            {archivedCount > 0 && (
              <ClassicCountBadge
                count={archivedCount}
                tone={isArchiveActive ? 'amber' : 'neutral'}
              />
            )}
          </button>
        </div>
      </div>

      {/* 2. Visible Columns */}
      {showColumns && (
        <div className="pt-3.5 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
          <button
            type="button"
            onClick={() => setIsColumnsOpen(v => !v)}
            className="w-full h-9 px-2.5 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
              <span>Visible Columns</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-[10.5px] font-bold text-velaza-700 dark:text-neutral-300 tabular-nums">
                {visibleColumns.length}/{columns.length}
              </span>
              {isColumnsOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-velaza-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-velaza-400" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {isColumnsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="overflow-hidden"
              >
                <div className="space-y-2 pt-1">
                  <div className="px-1 flex items-center justify-between gap-2">
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Drag 6-dot handle to reorder
                    </p>
                    <button
                      type="button"
                      onClick={resetDefaultColumns}
                      className="h-6 px-2 rounded-md text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                  <MembersColumnsList
                    columns={columns}
                    visibleColumns={visibleColumns}
                    onChangeColumns={onChangeColumns}
                    storageKey={storageKey}
                    constraints={constraints}
                    maxHeightClassName="max-h-72"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );

  return (
    <div
      className="relative inline-flex shrink-0"
      data-mobile-header-menu="true"
    >
      <button
        type="button"
        title="Page options"
        aria-label="Page options"
        onClick={() => setIsOpen(true)}
        className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
          isOpen
            ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
            : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {hasIndicator && !isOpen && (
        <span className="pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white dark:border-neutral-900" />
      )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen &&
              (isMobile ? (
                <div
                  className="fixed inset-0 z-[240] flex items-end justify-center no-print"
                  onClick={() => setIsOpen(false)}
                >
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-[2px]"
                  />
                  <motion.div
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
                        setIsOpen(false);
                        return;
                      }
                      if (info.offset.y > 58 || info.velocity.y > 280) {
                        if (sheetExpanded) setSheetExpanded(false);
                        else setIsOpen(false);
                      }
                    }}
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.82 }}
                    onClick={e => e.stopPropagation()}
                    style={{
                      maxHeight: sheetExpanded ? '92dvh' : '78dvh',
                    }}
                    className={`relative z-10 w-full ${
                      sheetExpanded ? 'min-h-[78dvh]' : ''
                    } rounded-t-3xl bg-white dark:bg-neutral-900 border-t border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden will-change-transform transition-[max-height] duration-200 ease-out pb-[max(12px,env(safe-area-inset-bottom))]`}
                  >
                    <div
                      onPointerDown={e => dragControls.start(e)}
                      onClick={() => setSheetExpanded(prev => !prev)}
                      className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex justify-center pt-2.5 pb-1.5">
                        <span className="w-10 h-1 rounded-full bg-velaza-200 dark:bg-neutral-700" />
                      </div>
                      <div className="px-4 pb-2.5 pt-0.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <h3 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                          Page Options
                        </h3>
                      </div>
                    </div>
                    {menuBody}
                  </motion.div>
                </div>
              ) : (
                <div className="fixed inset-0 z-[240] flex justify-end no-print">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 bg-black/35 dark:bg-black/60 backdrop-blur-[2px]"
                  />

                  <motion.aside
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                    onClick={e => e.stopPropagation()}
                    className="relative z-10 w-80 sm:w-[340px] max-w-[92vw] h-full bg-white dark:bg-neutral-900 border-l border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                      <h3 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                        Page Options
                      </h3>
                      <button
                        type="button"
                        aria-label="Close Page Options"
                        onClick={() => setIsOpen(false)}
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-velaza-500 hover:text-velaza-900 dark:text-neutral-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {menuBody}
                  </motion.aside>
                </div>
              ))}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
