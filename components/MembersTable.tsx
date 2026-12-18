import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Reorder, useDragControls } from 'framer-motion';
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  GripVertical,
  Check,
  Minus,
  RotateCcw,
  Eye,
  Edit,
  MessageSquare,
  Receipt,
  Archive,
  ArchiveRestore,
  Home,
  Cake,
  X,
  Columns3,
} from 'lucide-react';
import {
  Member,
  MemberStatus,
  FamilyRole,
  CustomMemberFieldDefinition,
  resolveMemberContact,
} from '../types';
import { formatAppDate } from '../constants';
import { formatCustomFieldValue } from './CustomProfileFieldsManager';
import {
  ColumnOption,
  ColumnOrderConstraints,
  enforceColumnConstraints,
  savePersistedVisibleColumns,
  reorderColumnIds,
} from './ColumnSelector';
import {
  ClassicAvatar,
  ClassicColorBadge,
  ClassicStatusBadge,
} from './StandardUIControls';
import ActionMenu from './ActionMenu';
import ListPagination from './ListPagination';
import { MemberTagsTriggerPopover } from './MemberTagsPopover';

export const MEMBERS_COLUMN_CONSTRAINTS: ColumnOrderConstraints = {
  pinnedFirst: ['name'],
  pinnedLast: ['options'],
  requiredIds: ['name', 'options'],
};

export interface MembersColumnsListProps {
  columns: ColumnOption[];
  visibleColumns: string[];
  onChangeColumns: (next: string[]) => void;
  storageKey: string;
  constraints?: ColumnOrderConstraints;
  maxHeightClassName?: string;
}

const DraggableVisibleColumnRow: React.FC<{
  col: ColumnOption;
  onToggle: () => void;
}> = ({ col, onToggle }) => {
  const dragControls = useDragControls();
  return (
    <Reorder.Item
      value={col.id}
      initial={false}
      dragListener={false}
      dragControls={dragControls}
      whileDrag={{
        scale: 1.015,
        boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
        zIndex: 20,
      }}
      transition={{ layout: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }}
      style={{ position: 'relative' }}
      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-transparent bg-velaza-50/80 dark:bg-neutral-800/70 transition-colors select-none"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
      >
        <span className="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600">
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
        <span className="text-xs font-medium text-velaza-900 dark:text-white truncate">
          {col.label}
        </span>
      </button>

      <span
        onPointerDown={e => {
          e.preventDefault();
          e.stopPropagation();
          dragControls.start(e);
        }}
        title="Drag 6-dot handle to reorder"
        className="p-1 -mr-0.5 rounded text-velaza-400 dark:text-neutral-500 hover:text-velaza-800 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700 cursor-grab active:cursor-grabbing shrink-0 touch-none"
      >
        <GripVertical className="w-3.5 h-3.5 pointer-events-none" />
      </span>
    </Reorder.Item>
  );
};

export const MembersColumnsList: React.FC<MembersColumnsListProps> = ({
  columns,
  visibleColumns,
  onChangeColumns,
  storageKey,
  constraints = MEMBERS_COLUMN_CONSTRAINTS,
  maxHeightClassName = 'max-h-72',
}) => {
  const pinnedFirstSet = useMemo(
    () => new Set(constraints.pinnedFirst || []),
    [constraints]
  );
  const pinnedLastSet = useMemo(
    () => new Set(constraints.pinnedLast || []),
    [constraints]
  );

  const normalizedVisible = useMemo(
    () => enforceColumnConstraints(visibleColumns, constraints, columns),
    [visibleColumns, constraints, columns]
  );

  const pinnedFirst = useMemo(
    () => columns.filter(c => pinnedFirstSet.has(c.id)),
    [columns, pinnedFirstSet]
  );
  const pinnedLast = useMemo(
    () => columns.filter(c => pinnedLastSet.has(c.id) && !pinnedFirstSet.has(c.id)),
    [columns, pinnedLastSet, pinnedFirstSet]
  );
  const visMiddleIds = useMemo(
    () =>
      normalizedVisible.filter(
        id => !pinnedFirstSet.has(id) && !pinnedLastSet.has(id)
      ),
    [normalizedVisible, pinnedFirstSet, pinnedLastSet]
  );
  const visMiddleCols = useMemo(
    () =>
      visMiddleIds
        .map(id => columns.find(c => c.id === id))
        .filter((c): c is ColumnOption => Boolean(c)),
    [visMiddleIds, columns]
  );
  const hiddenMiddleCols = useMemo(
    () =>
      columns.filter(
        c =>
          !pinnedFirstSet.has(c.id) &&
          !pinnedLastSet.has(c.id) &&
          !normalizedVisible.includes(c.id)
      ),
    [columns, normalizedVisible, pinnedFirstSet, pinnedLastSet]
  );

  const emitColumns = useCallback(
    (next: string[]) => {
      const normalized = enforceColumnConstraints(next, constraints, columns);
      savePersistedVisibleColumns(columns, normalized, storageKey, constraints);
      onChangeColumns(normalized);
    },
    [columns, storageKey, onChangeColumns, constraints]
  );

  const toggleMiddleColumn = (colId: string) => {
    if (normalizedVisible.includes(colId)) {
      if (normalizedVisible.length <= pinnedFirst.length + pinnedLast.length + 1) {
        if (normalizedVisible.length <= 2) return;
      }
      emitColumns(normalizedVisible.filter(id => id !== colId));
    } else {
      emitColumns([...normalizedVisible, colId]);
    }
  };

  const renderLockedRow = (col: ColumnOption, badgeLabel: 'First' | 'Last') => (
    <div
      key={col.id}
      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-transparent bg-velaza-50/60 dark:bg-neutral-800/50 select-none"
    >
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <span className="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 bg-velaza-700 border-velaza-700 text-white dark:bg-emerald-700 dark:border-emerald-700">
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
        <span className="text-xs font-medium text-velaza-900 dark:text-white truncate">
          {col.label}
        </span>
        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-400 shrink-0 ml-auto">
          {badgeLabel}
        </span>
      </div>
    </div>
  );

  return (
    <div className={`${maxHeightClassName} overflow-y-auto space-y-1.5 pr-0.5 custom-scrollbar`}>
      {pinnedFirst.map(col => renderLockedRow(col, 'First'))}

      {visMiddleIds.length > 0 && (
        <Reorder.Group
          axis="y"
          values={visMiddleIds}
          onReorder={nextMiddle =>
            emitColumns([
              ...pinnedFirst.map(c => c.id),
              ...nextMiddle,
              ...pinnedLast.map(c => c.id),
            ])
          }
          className="space-y-1.5 list-none m-0 p-0"
        >
          {visMiddleCols.map(col => (
            <DraggableVisibleColumnRow
              key={col.id}
              col={col}
              onToggle={() => toggleMiddleColumn(col.id)}
            />
          ))}
        </Reorder.Group>
      )}

      {hiddenMiddleCols.map(col => (
        <button
          key={col.id}
          type="button"
          onClick={() => toggleMiddleColumn(col.id)}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-transparent bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors text-left cursor-pointer"
        >
          <span className="flex items-center gap-2.5 flex-1 min-w-0">
            <span className="w-4 h-4 rounded-md border border-velaza-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 flex items-center justify-center shrink-0" />
            <span className="text-xs font-medium text-velaza-600 dark:text-neutral-300 truncate">
              {col.label}
            </span>
          </span>
        </button>
      ))}

      {pinnedLast.map(col => renderLockedRow(col, 'Last'))}
    </div>
  );
};

export interface MembersColumnsSettingsButtonProps {
  columns: ColumnOption[];
  visibleColumns: string[];
  onChangeColumns: (next: string[]) => void;
  storageKey: string;
  constraints?: ColumnOrderConstraints;
  className?: string;
}

export const MembersColumnsSettingsButton: React.FC<
  MembersColumnsSettingsButtonProps
> = ({
  columns,
  visibleColumns,
  onChangeColumns,
  storageKey,
  constraints = MEMBERS_COLUMN_CONSTRAINTS,
  className = '',
}) => {
  const [colsMenuOpen, setColsMenuOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number } | null>(
    null
  );
  const colsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const colsPopoverRef = useRef<HTMLDivElement | null>(null);

  const emitReset = useCallback(() => {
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
  }, [columns, storageKey, onChangeColumns, constraints]);

  const computePopoverPos = useCallback((): { top: number; left: number } | null => {
    const el = colsTriggerRef.current;
    if (!el || typeof window === 'undefined') return null;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.min(280, window.innerWidth - 24);
    let left = rect.right - menuWidth;
    if (left < 12) left = 12;
    if (left + menuWidth > window.innerWidth - 12) {
      left = window.innerWidth - menuWidth - 12;
    }
    return {
      top: Math.max(12, Math.min(window.innerHeight - 360, rect.bottom + 6)),
      left,
    };
  }, []);

  const updateColsPopoverPos = useCallback(() => {
    const next = computePopoverPos();
    if (next) setPopoverPos(next);
  }, [computePopoverPos]);

  useEffect(() => {
    if (!colsMenuOpen) return;
    updateColsPopoverPos();
    const onOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      if (
        colsTriggerRef.current?.contains(target) ||
        colsPopoverRef.current?.contains(target)
      ) {
        return;
      }
      setColsMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setColsMenuOpen(false);
    };
    window.addEventListener('resize', updateColsPopoverPos);
    window.addEventListener('scroll', updateColsPopoverPos, true);
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', updateColsPopoverPos);
      window.removeEventListener('scroll', updateColsPopoverPos, true);
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [colsMenuOpen, updateColsPopoverPos]);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <button
        ref={colsTriggerRef}
        type="button"
        title="Table columns"
        aria-label="Table columns"
        aria-expanded={colsMenuOpen}
        onClick={() => {
          if (colsMenuOpen) {
            setColsMenuOpen(false);
          } else {
            const next = computePopoverPos();
            if (next) setPopoverPos(next);
            setColsMenuOpen(true);
          }
        }}
        className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer ${
          colsMenuOpen
            ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
            : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
        }`}
      >
        <Columns3 className="w-4 h-4" />
      </button>

      {typeof document !== 'undefined' &&
        colsMenuOpen &&
        popoverPos &&
        createPortal(
          <div
            ref={colsPopoverRef}
            style={{
              position: 'fixed',
              top: popoverPos.top,
              left: popoverPos.left,
              width: Math.min(280, window.innerWidth - 24),
              zIndex: 10055,
              transformOrigin: 'top right',
            }}
            className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-3 space-y-2 animate-fade-in select-none"
          >
            <div className="px-1 pb-1.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-bold text-velaza-900 dark:text-white">
                  Columns
                </p>
                <p className="text-[10.5px] text-velaza-500 dark:text-neutral-400">
                  Drag 6-dot handle to reorder
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={emitReset}
                  className="h-6 px-2 rounded-md text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setColsMenuOpen(false)}
                  aria-label="Close column settings"
                  className="w-6 h-6 rounded-md text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <MembersColumnsList
              columns={columns}
              visibleColumns={visibleColumns}
              onChangeColumns={onChangeColumns}
              storageKey={storageKey}
              constraints={constraints}
              maxHeightClassName="max-h-72"
            />
          </div>,
          document.body
        )}
    </div>
  );
};

export interface MemberTableSortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export type ClassicStatusTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'active'
  | 'pending'
  | 'review'
  | 'inactive'
  | 'archived'
  | 'failed'
  | 'draft'
  | 'youth';

export interface MembersTableProps {
  members: Member[];
  allMembers: Member[];
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  columns: ColumnOption[];
  visibleColumns: string[];
  onChangeColumns: (next: string[]) => void;
  storageKey: string;
  sortConfig: MemberTableSortConfig | null;
  onSortChange: (colId: string) => void;
  selectedIds: Set<string>;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  onToggleAll: () => void;
  onToggleOne: (id: string) => void;
  onClearSelection: () => void;
  onOpenProfile: (member: Member, tab?: 'OVERVIEW' | 'GIVING' | 'EMAIL') => void;
  onEditMember: (member: Member) => void;
  onMessageMember: (member: Member) => void;
  onAddOffering: (member: Member) => void;
  onToggleArchive: (member: Member) => void;
  effectiveCustomFields: CustomMemberFieldDefinition[];
  resolveTitlesForMember: (m: Member) => { primaryTitle: string; allTitles: string[] };
  statusMeta: Record<MemberStatus, { label: string; badgeClass: string }>;
  familyRoleLabels: Record<FamilyRole, string>;
  getMemberStatusTone: (status?: string) => ClassicStatusTone;
  formatBirthdayMonthDay: (ymd?: string) => string;
  isUpcomingWithinDays: (ymd?: string, days?: number) => boolean;
}

export const ClassicRowCheckbox: React.FC<{
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  ariaLabel: string;
}> = ({ checked, indeterminate = false, onChange, ariaLabel }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={indeterminate ? 'mixed' : checked}
    aria-label={ariaLabel}
    onClick={e => {
      e.stopPropagation();
      onChange();
    }}
    className={`w-[17px] h-[17px] rounded-[5px] border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velaza-700/40 dark:focus-visible:ring-emerald-500/40 ${
      checked || indeterminate
        ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white shadow-2xs'
        : 'bg-white dark:bg-neutral-900 border-velaza-300 dark:border-neutral-600 hover:border-velaza-600 dark:hover:border-emerald-500'
    }`}
  >
    {indeterminate ? (
      <Minus className="w-2.5 h-2.5 stroke-[3]" />
    ) : checked ? (
      <Check className="w-2.5 h-2.5 stroke-[3]" />
    ) : null}
  </button>
);

const COLUMN_HEADER_LABELS: Record<string, string> = {
  name: 'MEMBER',
  ministryTitle: 'MINISTRY TITLE',
  family: 'FAMILY',
  role: 'HOUSEHOLD',
  status: 'STATUS',
  mobile: 'MOBILE',
  email: 'EMAIL',
  birthday: 'BIRTHDAY',
  joinDate: 'JOINED',
  envelope: 'ENVELOPE',
  options: 'ACTIONS',
};

export const MembersTable: React.FC<MembersTableProps> = ({
  members,
  allMembers,
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  columns,
  visibleColumns,
  onChangeColumns,
  storageKey,
  sortConfig,
  onSortChange,
  selectedIds,
  isAllSelected,
  isPartiallySelected,
  onToggleAll,
  onToggleOne,
  onOpenProfile,
  onEditMember,
  onMessageMember,
  onAddOffering,
  onToggleArchive,
  effectiveCustomFields,
  resolveTitlesForMember,
  statusMeta,
  familyRoleLabels,
  getMemberStatusTone,
  formatBirthdayMonthDay,
  isUpcomingWithinDays,
}) => {
  const [armedHeaderColId, setArmedHeaderColId] = useState<string | null>(null);
  const [headerDragId, setHeaderDragId] = useState<string | null>(null);
  const [headerDragOverId, setHeaderDragOverId] = useState<string | null>(null);
  const allowHeaderDragRef = useRef(false);

  const normalizedVisibleColumns = useMemo(
    () =>
      enforceColumnConstraints(
        visibleColumns,
        MEMBERS_COLUMN_CONSTRAINTS,
        columns
      ),
    [visibleColumns, columns]
  );

  useEffect(() => {
    if (!armedHeaderColId) return;
    const clearArm = () => {
      if (!headerDragId) {
        allowHeaderDragRef.current = false;
        setArmedHeaderColId(null);
      }
    };
    window.addEventListener('pointerup', clearArm);
    window.addEventListener('mouseup', clearArm);
    window.addEventListener('touchend', clearArm);
    return () => {
      window.removeEventListener('pointerup', clearArm);
      window.removeEventListener('mouseup', clearArm);
      window.removeEventListener('touchend', clearArm);
    };
  }, [armedHeaderColId, headerDragId]);

  const getHeaderLabel = (colId: string): string => {
    if (COLUMN_HEADER_LABELS[colId]) return COLUMN_HEADER_LABELS[colId];
    if (colId.startsWith('custom_')) {
      const fId = colId.replace(/^custom_/, '');
      return (effectiveCustomFields.find(f => f.id === fId)?.name || 'Field').toUpperCase();
    }
    return (columns.find(c => c.id === colId)?.label || colId).toUpperCase();
  };

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full table-auto text-left border-collapse">
            <thead>
              <tr className="bg-velaza-50/90 dark:bg-neutral-950/70 border-b border-velaza-100 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
                <th className="w-10 px-3.5 py-3 text-center align-middle">
                  <span
                    title={
                      isAllSelected
                        ? 'Clear selection'
                        : 'Select all filtered members'
                    }
                    className="inline-flex items-center justify-center"
                  >
                    <ClassicRowCheckbox
                      checked={isAllSelected}
                      indeterminate={isPartiallySelected}
                      onChange={onToggleAll}
                      ariaLabel="Select all members"
                    />
                  </span>
                </th>

                {normalizedVisibleColumns.map(colId => {
                  const isMemberCol = colId === 'name';
                  const isActions = colId === 'options';
                  const isLocked = isMemberCol || isActions;
                  const isSorted = !isActions && sortConfig?.key === colId;
                  const isDragTarget =
                    !isLocked &&
                    headerDragOverId === colId &&
                    headerDragId !== colId;
                  const label = getHeaderLabel(colId);

                  return (
                    <th
                      key={colId}
                      draggable={!isLocked}
                      onDragStart={e => {
                        if (isLocked || !allowHeaderDragRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }
                        setHeaderDragId(colId);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', colId);
                      }}
                      onDragOver={e => {
                        if (isLocked || !headerDragId || headerDragId === colId) {
                          return;
                        }
                        e.preventDefault();
                        setHeaderDragOverId(colId);
                      }}
                      onDragLeave={() => {
                        if (headerDragOverId === colId) setHeaderDragOverId(null);
                      }}
                      onDrop={e => {
                        if (isLocked) return;
                        e.preventDefault();
                        const src =
                          headerDragId || e.dataTransfer.getData('text/plain');
                        if (
                          src &&
                          src !== colId &&
                          src !== 'name' &&
                          src !== 'options'
                        ) {
                          const next = reorderColumnIds(
                            normalizedVisibleColumns,
                            src,
                            colId,
                            storageKey,
                            MEMBERS_COLUMN_CONSTRAINTS
                          );
                          onChangeColumns(next);
                        }
                        allowHeaderDragRef.current = false;
                        setArmedHeaderColId(null);
                        setHeaderDragId(null);
                        setHeaderDragOverId(null);
                      }}
                      onDragEnd={() => {
                        allowHeaderDragRef.current = false;
                        setArmedHeaderColId(null);
                        setHeaderDragId(null);
                        setHeaderDragOverId(null);
                      }}
                      className={`group px-3 py-3 whitespace-nowrap select-none align-middle transition-colors ${
                        isActions ? 'text-right w-px' : ''
                      } ${
                        isDragTarget
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-l-2 border-emerald-600'
                          : ''
                      } ${headerDragId === colId ? 'opacity-50' : ''}`}
                    >
                      <div
                        className={`inline-flex items-center gap-1 ${
                          isActions ? 'justify-end' : ''
                        }`}
                      >
                        {!isLocked && (
                          <span
                            onPointerDown={e => {
                              e.stopPropagation();
                              allowHeaderDragRef.current = true;
                              setArmedHeaderColId(colId);
                            }}
                            onMouseDown={e => {
                              e.stopPropagation();
                              allowHeaderDragRef.current = true;
                              setArmedHeaderColId(colId);
                            }}
                            onTouchStart={e => {
                              e.stopPropagation();
                              allowHeaderDragRef.current = true;
                              setArmedHeaderColId(colId);
                            }}
                            title="Grab 6-dot handle to reorder column"
                            className="opacity-55 group-hover:opacity-100 cursor-grab active:cursor-grabbing inline-flex items-center p-0.5 -ml-1 rounded hover:bg-velaza-200/60 dark:hover:bg-neutral-800 shrink-0 touch-none"
                          >
                            <GripVertical className="w-3 h-3 pointer-events-none" />
                          </span>
                        )}

                        {isActions ? (
                          <span className="text-[11px] font-bold">{label}</span>
                        ) : (
                          <button
                            type="button"
                            onPointerDown={() => {
                              allowHeaderDragRef.current = false;
                              setArmedHeaderColId(null);
                            }}
                            onMouseDown={() => {
                              allowHeaderDragRef.current = false;
                              setArmedHeaderColId(null);
                            }}
                            onClick={() => onSortChange(colId)}
                            className={`inline-flex items-center gap-1 rounded-md px-1 py-0.5 -mx-1 cursor-pointer transition-colors ${
                              isSorted
                                ? 'text-velaza-900 dark:text-emerald-400 font-bold'
                                : 'hover:text-velaza-900 dark:hover:text-white'
                            }`}
                          >
                            <span>{label}</span>
                            {isSorted ? (
                              sortConfig?.direction === 'asc' ? (
                                <ArrowUp className="w-3 h-3 shrink-0" />
                              ) : (
                                <ArrowDown className="w-3 h-3 shrink-0" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity" />
                            )}
                          </button>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {members.map(m => {
                const isSelected = selectedIds.has(m.id);
                const statusKey = m.membershipStatus || 'ACTIVE';
                const statusObj = statusMeta[statusKey] || statusMeta.ACTIVE;
                const contact = resolveMemberContact(m, allMembers);
                const hasBirthdaySoon = isUpcomingWithinDays(m.dateOfBirth, 30);

                return (
                  <tr
                    key={m.id}
                    onClick={() => onOpenProfile(m)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <td
                      className="w-10 px-3.5 py-2.5 align-middle text-center"
                      onClick={e => e.stopPropagation()}
                    >
                      <ClassicRowCheckbox
                        checked={isSelected}
                        onChange={() => onToggleOne(m.id)}
                        ariaLabel={`Select ${m.name}`}
                      />
                    </td>

                    {normalizedVisibleColumns.map(colId => {
                      switch (colId) {
                        case 'name':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle whitespace-nowrap"
                            >
                              <div className="flex items-center gap-2.5">
                                <ClassicAvatar
                                  src={m.photoUrl}
                                  name={m.name}
                                  size="sm"
                                />
                                <div className="min-w-0 flex items-center gap-1.5">
                                  <span className="font-semibold text-[13px] text-velaza-900 dark:text-white">
                                    {m.name}
                                  </span>
                                  {m.envelopeNumber && (
                                    <span className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                                      #{m.envelopeNumber}
                                    </span>
                                  )}
                                  {m.isArchived && (
                                    <ClassicColorBadge tone="neutral">
                                      Archived
                                    </ClassicColorBadge>
                                  )}
                                </div>
                              </div>
                            </td>
                          );

                        case 'ministryTitle': {
                          const resolved = resolveTitlesForMember(m);
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2 align-middle text-xs whitespace-nowrap"
                            >
                              <MemberTagsTriggerPopover
                                tags={resolved.allTitles}
                                primaryTag={resolved.primaryTitle}
                                variant="badge"
                                layout="row"
                                maxInline={1}
                                emptyFallback={
                                  <span className="text-velaza-400 dark:text-neutral-500">
                                    —
                                  </span>
                                }
                              />
                            </td>
                          );
                        }

                        case 'family':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                            >
                              {m.familyName ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Home className="w-3 h-3 text-velaza-400 dark:text-neutral-500 shrink-0" />
                                  <span className="font-medium text-velaza-900 dark:text-white">
                                    {m.familyName}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'role':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs whitespace-nowrap"
                            >
                              {m.familyRole ? (
                                <span className="font-medium text-velaza-700 dark:text-neutral-300">
                                  {familyRoleLabels[m.familyRole] || m.familyRole}
                                </span>
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'status':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle whitespace-nowrap"
                            >
                              <ClassicStatusBadge
                                label={statusObj.label}
                                tone={getMemberStatusTone(statusKey)}
                              />
                            </td>
                          );

                        case 'mobile':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs font-mono tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                            >
                              {contact.phone ? (
                                <span>{contact.phone}</span>
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500 font-sans">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'email':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                            >
                              {contact.email ? (
                                <span>{contact.email}</span>
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'birthday':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs tabular-nums whitespace-nowrap"
                            >
                              {m.dateOfBirth ? (
                                <span
                                  className={`inline-flex items-center gap-1 ${
                                    hasBirthdaySoon
                                      ? 'text-pink-600 dark:text-pink-400 font-semibold'
                                      : 'text-velaza-600 dark:text-neutral-300'
                                  }`}
                                >
                                  {hasBirthdaySoon && (
                                    <Cake className="w-3 h-3 shrink-0" />
                                  )}
                                  <span>{formatBirthdayMonthDay(m.dateOfBirth)}</span>
                                </span>
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'joinDate':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                            >
                              {m.joinDate ? (
                                formatAppDate(m.joinDate)
                              ) : (
                                <span className="text-velaza-400 dark:text-neutral-500">
                                  —
                                </span>
                              )}
                            </td>
                          );

                        case 'envelope':
                          return (
                            <td
                              key={colId}
                              className="px-3 py-2.5 align-middle text-xs tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                            >
                              {m.envelopeNumber ? `#${m.envelopeNumber}` : '—'}
                            </td>
                          );

                        case 'options':
                          return (
                            <td
                              key={colId}
                              className="w-px px-3 py-2.5 align-middle text-right whitespace-nowrap"
                              onClick={e => e.stopPropagation()}
                            >
                              <ActionMenu
                                align="right"
                                items={[
                                  {
                                    label: 'View Profile',
                                    icon: Eye,
                                    onClick: () => onOpenProfile(m, 'OVERVIEW'),
                                  },
                                  {
                                    label: 'Edit Member',
                                    icon: Edit,
                                    onClick: () => onEditMember(m),
                                  },
                                  {
                                    label: 'Message',
                                    icon: MessageSquare,
                                    onClick: () => onMessageMember(m),
                                  },
                                  {
                                    label: 'Add Offering',
                                    icon: Receipt,
                                    onClick: () => onAddOffering(m),
                                  },
                                  {
                                    label: m.isArchived ? 'Restore' : 'Archive',
                                    icon: m.isArchived ? ArchiveRestore : Archive,
                                    variant: m.isArchived ? 'default' : 'danger',
                                    onClick: () => onToggleArchive(m),
                                  },
                                ]}
                              />
                            </td>
                          );

                        default: {
                          if (colId.startsWith('custom_')) {
                            const fId = colId.replace(/^custom_/, '');
                            const cField = effectiveCustomFields.find(
                              f => f.id === fId
                            );
                            if (!cField) return null;
                            const val = formatCustomFieldValue(
                              cField,
                              m.customFields?.[fId]
                            );
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                              >
                                {val}
                              </td>
                            );
                          }
                          return null;
                        }
                      }
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ListPagination
        totalItems={totalItems}
        currentPage={currentPage}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </div>
  );
};
