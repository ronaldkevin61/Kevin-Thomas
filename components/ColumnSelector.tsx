import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  SlidersHorizontal,
  Check,
  RotateCcw,
  GripVertical,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
} from 'framer-motion';

export interface ColumnOption {
  id: string;
  label: string;
  required?: boolean;
}

export interface ColumnOrderConstraints {
  pinnedFirst?: string[];
  pinnedLast?: string[];
  requiredIds?: string[];
}

export function enforceColumnConstraints(
  ids: string[],
  constraints?: ColumnOrderConstraints,
  columns?: ColumnOption[]
): string[] {
  const deduped: string[] = [];
  for (const id of ids) {
    if (id && !deduped.includes(id)) {
      if (!columns || columns.some(c => c.id === id)) {
        deduped.push(id);
      }
    }
  }

  if (!constraints) {
    if (columns) {
      for (const col of columns) {
        if (col.required && !deduped.includes(col.id)) {
          deduped.push(col.id);
        }
      }
    }
    return deduped;
  }

  const requiredSet = new Set<string>(constraints.requiredIds || []);
  if (columns) {
    for (const col of columns) {
      if (col.required) requiredSet.add(col.id);
    }
  }

  const withRequired = [...deduped];
  requiredSet.forEach(reqId => {
    if (!withRequired.includes(reqId)) {
      if (!columns || columns.some(c => c.id === reqId)) {
        withRequired.push(reqId);
      }
    }
  });

  const pinnedFirst = (constraints.pinnedFirst || []).filter(
    id =>
      withRequired.includes(id) ||
      (requiredSet.has(id) && (!columns || columns.some(c => c.id === id)))
  );
  const pinnedLast = (constraints.pinnedLast || []).filter(
    id =>
      !pinnedFirst.includes(id) &&
      (withRequired.includes(id) ||
        (requiredSet.has(id) && (!columns || columns.some(c => c.id === id))))
  );
  const middle = withRequired.filter(
    id => !pinnedFirst.includes(id) && !pinnedLast.includes(id)
  );

  return [...pinnedFirst, ...middle, ...pinnedLast];
}

interface ColumnSelectorProps {
  columns: ColumnOption[];
  visibleColumns: string[];
  onChange?: (nextVisible: string[]) => void;
  onChangeColumns?: (nextVisible: string[]) => void;
  storageKey?: string;
  constraints?: ColumnOrderConstraints;
}

export function emitUserColumnsUpdated(
  storageKey: string,
  visibleColumns: string[],
  orderedIds?: string[],
  hiddenIds?: string[]
) {
  if (typeof window === 'undefined' || !storageKey) return;
  try {
    window.dispatchEvent(
      new CustomEvent('cfb-user-columns-updated', {
        detail: {
          storageKey,
          visibleColumns,
          orderedIds,
          hiddenIds,
        },
      })
    );
  } catch {
    // ignore
  }
}

export function hydrateUserColumnsFromSettings(
  tableColumns?: Record<string, string[]>
) {
  if (typeof window === 'undefined' || !tableColumns) return;
  try {
    let changed = false;
    for (const [key, visIds] of Object.entries(tableColumns)) {
      if (!Array.isArray(visIds) || visIds.length === 0) continue;
      const currentRaw = localStorage.getItem(`cfb_cols_user_vis_v3_${key}`);
      const nextRaw = JSON.stringify(visIds);
      if (currentRaw !== nextRaw) {
        localStorage.setItem(`cfb_cols_user_vis_v3_${key}`, nextRaw);
        localStorage.setItem(`cfb_cols_order_v2_${key}`, nextRaw);
        changed = true;
      }
    }
    if (changed) {
      window.dispatchEvent(new CustomEvent('cfb-user-columns-hydrated'));
    }
  } catch {
    // ignore
  }
}

export function loadPersistedVisibleColumns(
  columns: ColumnOption[],
  storageKey: string,
  defaultVisibleIds?: string[],
  constraints?: ColumnOrderConstraints
): string[] {
  const fallbackVisible = enforceColumnConstraints(
    defaultVisibleIds || columns.map(c => c.id),
    constraints,
    columns
  );
  if (typeof window === 'undefined' || !storageKey) return fallbackVisible;
  try {
    const userSyncedVisRaw = localStorage.getItem(
      `cfb_cols_user_vis_v3_${storageKey}`
    );
    if (userSyncedVisRaw) {
      const parsedUserVis = JSON.parse(userSyncedVisRaw);
      if (Array.isArray(parsedUserVis) && parsedUserVis.length > 0) {
        const validUserVis = parsedUserVis.filter((id: string) =>
          columns.some(c => c.id === id)
        );
        if (validUserVis.length > 0) {
          return enforceColumnConstraints(validUserVis, constraints, columns);
        }
      }
    }

    const savedOrderRaw = localStorage.getItem(
      `cfb_cols_order_v2_${storageKey}`
    );
    const savedHiddenRaw = localStorage.getItem(
      `cfb_cols_hidden_v2_${storageKey}`
    );
    const legacyRaw = localStorage.getItem(`cfb_cols_v1_${storageKey}`);

    let orderedIds = columns.map(c => c.id);
    if (savedOrderRaw) {
      const parsed = JSON.parse(savedOrderRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter((id: string) =>
          columns.some(c => c.id === id)
        );
        const missing = columns
          .map(c => c.id)
          .filter(id => !valid.includes(id));
        orderedIds = [...valid, ...missing];
      }
    } else if (legacyRaw) {
      const parsedVis = JSON.parse(legacyRaw);
      if (Array.isArray(parsedVis) && parsedVis.length > 0) {
        const validVis = parsedVis.filter((id: string) =>
          columns.some(c => c.id === id)
        );
        const rest = columns
          .map(c => c.id)
          .filter(id => !validVis.includes(id));
        orderedIds = [...validVis, ...rest];
      }
    } else if (defaultVisibleIds && defaultVisibleIds.length > 0) {
      const validVis = defaultVisibleIds.filter((id: string) =>
        columns.some(c => c.id === id)
      );
      const rest = columns
        .map(c => c.id)
        .filter(id => !validVis.includes(id));
      orderedIds = [...validVis, ...rest];
    }

    let hiddenIds: string[] = [];
    if (savedHiddenRaw) {
      const parsed = JSON.parse(savedHiddenRaw);
      if (Array.isArray(parsed)) {
        hiddenIds = parsed.filter((id: string) =>
          columns.some(c => c.id === id && !c.required)
        );
      }
    } else if (legacyRaw) {
      const parsedVis = JSON.parse(legacyRaw);
      if (Array.isArray(parsedVis) && parsedVis.length > 0) {
        hiddenIds = columns
          .map(c => c.id)
          .filter(id => !parsedVis.includes(id));
      }
    } else if (defaultVisibleIds) {
      hiddenIds = columns
        .map(c => c.id)
        .filter(id => !defaultVisibleIds.includes(id));
    }

    const visible = orderedIds.filter(id => !hiddenIds.includes(id));
    return visible.length > 0
      ? enforceColumnConstraints(visible, constraints, columns)
      : fallbackVisible;
  } catch {
    return fallbackVisible;
  }
}

export function savePersistedVisibleColumns(
  columns: ColumnOption[],
  nextVisible: string[],
  storageKey?: string,
  constraints?: ColumnOrderConstraints
) {
  const constrainedVisible = enforceColumnConstraints(
    nextVisible,
    constraints,
    columns
  );
  if (typeof window === 'undefined' || !storageKey) return;
  try {
    const savedOrderRaw = localStorage.getItem(
      `cfb_cols_order_v2_${storageKey}`
    );
    let allIds = columns.map(c => c.id);
    if (savedOrderRaw) {
      const parsed = JSON.parse(savedOrderRaw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id: string) =>
          columns.some(c => c.id === id)
        );
        const missing = columns
          .map(c => c.id)
          .filter(id => !valid.includes(id));
        allIds = [...valid, ...missing];
      }
    }
    const hiddenIds = allIds.filter(id => !constrainedVisible.includes(id));
    const nextOrdered = enforceColumnConstraints(
      [...constrainedVisible, ...hiddenIds],
      constraints,
      columns
    );
    localStorage.setItem(
      `cfb_cols_user_vis_v3_${storageKey}`,
      JSON.stringify(constrainedVisible)
    );
    localStorage.setItem(
      `cfb_cols_order_v2_${storageKey}`,
      JSON.stringify(nextOrdered)
    );
    localStorage.setItem(
      `cfb_cols_hidden_v2_${storageKey}`,
      JSON.stringify(hiddenIds)
    );
    emitUserColumnsUpdated(
      storageKey,
      constrainedVisible,
      nextOrdered,
      hiddenIds
    );
  } catch {
    // Ignore storage errors
  }
}

/**
 * Helper to reorder visible columns when a table header is dragged and dropped onto another header
 */
export function reorderColumnIds(
  currentVisible: string[],
  draggedId: string,
  targetId: string,
  storageKey?: string,
  constraints?: ColumnOrderConstraints
): string[] {
  if (!draggedId || !targetId || draggedId === targetId) return currentVisible;
  if (constraints) {
    const locked = new Set([
      ...(constraints.pinnedFirst || []),
      ...(constraints.pinnedLast || []),
    ]);
    if (locked.has(draggedId) || locked.has(targetId)) {
      return enforceColumnConstraints(currentVisible, constraints);
    }
  }
  const fromIdx = currentVisible.indexOf(draggedId);
  const toIdx = currentVisible.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return currentVisible;

  const swapped = [...currentVisible];
  const [moved] = swapped.splice(fromIdx, 1);
  swapped.splice(toIdx, 0, moved);
  const next = enforceColumnConstraints(swapped, constraints);

  if (storageKey) {
    try {
      localStorage.setItem(
        `cfb_cols_user_vis_v3_${storageKey}`,
        JSON.stringify(next)
      );
      const savedOrderRaw = localStorage.getItem(
        `cfb_cols_order_v2_${storageKey}`
      );
      if (savedOrderRaw) {
        const parsed = JSON.parse(savedOrderRaw);
        if (Array.isArray(parsed)) {
          const visibleSet = new Set(next);
          let visPointer = 0;
          const nextFull = parsed.map((id: string) =>
            visibleSet.has(id) ? next[visPointer++] : id
          );
          localStorage.setItem(
            `cfb_cols_order_v2_${storageKey}`,
            JSON.stringify(nextFull)
          );
        }
      } else {
        localStorage.setItem(
          `cfb_cols_order_v2_${storageKey}`,
          JSON.stringify(next)
        );
      }
      emitUserColumnsUpdated(storageKey, next);
    } catch {
      // Ignore storage errors
    }
  }

  return next;
}

/**
 * Reusable Draggable Table Column Header (`<th>`) where dragging is strictly initiated ONLY by the 6-dot GripVertical handle
 */
export const DraggableTableHeader: React.FC<{
  colId?: string;
  columns?: ColumnOption[];
  leadingHeaderCell?: React.ReactNode;
  visibleColumns: string[];
  onReorderColumns: (nextVisible: string[]) => void;
  storageKey?: string;
  className?: string;
  align?: 'left' | 'right' | 'center';
  children?: React.ReactNode;
}> = ({
  colId = '',
  columns,
  leadingHeaderCell,
  visibleColumns,
  onReorderColumns,
  storageKey,
  className = 'px-4 py-3.5 font-bold whitespace-nowrap',
  align = 'left',
  children,
}) => {
  if (columns && columns.length > 0 && !colId) {
    return (
      <thead className="bg-velaza-50/80 dark:bg-neutral-950/60 border-b border-velaza-200 dark:border-neutral-800 text-[11px] uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
        <tr>
          {leadingHeaderCell}
          {visibleColumns.map(cId => {
            const colDef = columns.find(c => c.id === cId);
            if (!colDef) return null;
            return (
              <DraggableTableHeader
                key={cId}
                colId={cId}
                visibleColumns={visibleColumns}
                onReorderColumns={onReorderColumns}
                storageKey={storageKey}
              >
                {colDef.label}
              </DraggableTableHeader>
            );
          })}
        </tr>
      </thead>
    );
  }
  const [isDragging, setIsDragging] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isHandleArmed, setIsHandleArmed] = useState(false);
  const allowDragRef = useRef(false);

  useEffect(() => {
    if (!isHandleArmed) return;
    const resetHandle = () => {
      if (!isDragging) {
        allowDragRef.current = false;
        setIsHandleArmed(false);
      }
    };
    window.addEventListener('pointerup', resetHandle);
    window.addEventListener('mouseup', resetHandle);
    window.addEventListener('touchend', resetHandle);
    window.addEventListener('pointercancel', resetHandle);
    return () => {
      window.removeEventListener('pointerup', resetHandle);
      window.removeEventListener('mouseup', resetHandle);
      window.removeEventListener('touchend', resetHandle);
      window.removeEventListener('pointercancel', resetHandle);
    };
  }, [isHandleArmed, isDragging]);

  const handleDragStart = (e: React.DragEvent<HTMLTableCellElement>) => {
    if (!allowDragRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', colId);
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableCellElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLTableCellElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    setIsDragging(false);
    allowDragRef.current = false;
    setIsHandleArmed(false);
    const draggedId = e.dataTransfer.getData('text/plain');
    if (draggedId && draggedId !== colId) {
      const next = reorderColumnIds(
        visibleColumns,
        draggedId,
        colId,
        storageKey
      );
      onReorderColumns(next);
    }
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setIsDragOver(false);
    allowDragRef.current = false;
    setIsHandleArmed(false);
  };

  return (
    <th
      draggable={isHandleArmed}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
      className={`group/th select-none transition-all ${className} ${
        isDragging ? 'opacity-45 bg-velaza-100 dark:bg-neutral-700' : ''
      } ${
        isDragOver
          ? 'bg-emerald-50/90 dark:bg-emerald-950/50 ring-2 ring-inset ring-emerald-500'
          : ''
      }`}
    >
      <div
        className={`inline-flex items-center gap-1 ${
          align === 'right'
            ? 'justify-end w-full'
            : align === 'center'
            ? 'justify-center w-full'
            : 'justify-start'
        }`}
      >
        <span
          onPointerDown={e => {
            e.stopPropagation();
            allowDragRef.current = true;
            setIsHandleArmed(true);
          }}
          onMouseDown={e => {
            e.stopPropagation();
            allowDragRef.current = true;
            setIsHandleArmed(true);
          }}
          onTouchStart={e => {
            e.stopPropagation();
            allowDragRef.current = true;
            setIsHandleArmed(true);
          }}
          onMouseUp={() => {
            if (!isDragging) {
              allowDragRef.current = false;
              setIsHandleArmed(false);
            }
          }}
          title="Drag 6-dot handle to reorder column"
          className="inline-flex items-center justify-center p-1 -ml-1 rounded hover:bg-velaza-200/60 dark:hover:bg-neutral-700/60 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 opacity-70 group-hover/th:opacity-100 hover:text-emerald-600 transition-opacity shrink-0" />
        </span>
        <span
          onPointerDown={() => {
            allowDragRef.current = false;
            setIsHandleArmed(false);
          }}
          onMouseDown={() => {
            allowDragRef.current = false;
            setIsHandleArmed(false);
          }}
        >
          {children}
        </span>
      </div>
    </th>
  );
};

interface ColumnReorderRowProps {
  col: ColumnOption;
  index: number;
  totalCount: number;
  isVisible: boolean;
  isLastVisible: boolean;
  onToggleColumn: (id: string, required?: boolean) => void;
  onMoveColumn: (index: number, direction: -1 | 1, e: React.MouseEvent) => void;
}

const ColumnReorderRow: React.FC<ColumnReorderRowProps> = ({
  col,
  index,
  totalCount,
  isVisible,
  isLastVisible,
  onToggleColumn,
  onMoveColumn,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={col.id}
      initial={false}
      dragListener={false}
      dragControls={dragControls}
      style={{ touchAction: 'pan-y' }}
      whileDrag={{
        scale: 1.02,
        boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
      }}
      transition={{ layout: { duration: 0.14, ease: [0.22, 1, 0.36, 1] } }}
      className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors bg-white dark:bg-neutral-900 border border-transparent hover:border-velaza-200/80 dark:hover:border-neutral-800 touch-pan-y ${
        isVisible
          ? 'text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800/70'
          : 'text-velaza-400 dark:text-slate-500 hover:bg-velaza-50/50 dark:hover:bg-neutral-800/40'
      }`}
    >
      {/* 6-Dot Drag Handle ONLY + Toggle Button */}
      <div className="flex items-center gap-2 min-w-0 flex-1 touch-pan-y">
        <div
          onPointerDown={e => {
            e.preventDefault();
            e.stopPropagation();
            dragControls.start(e);
          }}
          style={{ touchAction: 'none' }}
          className="p-1.5 -ml-1 rounded-md text-velaza-400 hover:text-emerald-600 hover:bg-velaza-100 dark:text-slate-500 dark:hover:text-emerald-400 dark:hover:bg-neutral-800 cursor-grab active:cursor-grabbing shrink-0 touch-none select-none"
          title="Press and drag 6-dot handle to reorder"
        >
          <GripVertical className="w-3.5 h-3.5 pointer-events-none" />
        </div>

        <button
          type="button"
          disabled={col.required || isLastVisible}
          onPointerDown={e => e.stopPropagation()}
          onClick={() => onToggleColumn(col.id, col.required)}
          style={{ touchAction: 'pan-y' }}
          className={`flex items-center gap-2 min-w-0 flex-1 text-left touch-pan-y ${
            col.required || isLastVisible
              ? 'opacity-60 cursor-not-allowed'
              : 'cursor-pointer'
          }`}
        >
          <div
            className={`w-4 h-4 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
              isVisible
                ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                : 'border-velaza-300 dark:border-neutral-600'
            }`}
          >
            {isVisible && <Check className="w-3 h-3 stroke-[3]" />}
          </div>
          <span className="truncate font-medium">{col.label}</span>
        </button>
      </div>
    </Reorder.Item>
  );
};

export const ColumnSelector: React.FC<ColumnSelectorProps> = ({
  columns,
  visibleColumns,
  onChange,
  onChangeColumns,
  storageKey,
}) => {
  const emitChange = (next: string[]) => {
    onChange?.(next);
    onChangeColumns?.(next);
  };
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const defaultOrder = useMemo(() => columns.map(c => c.id), [columns]);

  const [orderedIds, setOrderedIds] = useState<string[]>(() => {
    if (storageKey) {
      try {
        const userVisRaw = localStorage.getItem(
          `cfb_cols_user_vis_v3_${storageKey}`
        );
        if (userVisRaw) {
          const parsedVis = JSON.parse(userVisRaw);
          if (Array.isArray(parsedVis) && parsedVis.length > 0) {
            const validVis = parsedVis.filter((id: string) =>
              columns.some(c => c.id === id)
            );
            const rest = columns
              .map(c => c.id)
              .filter(id => !validVis.includes(id));
            return [...validVis, ...rest];
          }
        }
        const savedOrderRaw = localStorage.getItem(
          `cfb_cols_order_v2_${storageKey}`
        );
        if (savedOrderRaw) {
          const parsed = JSON.parse(savedOrderRaw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const validSaved = parsed.filter((id: string) =>
              columns.some(c => c.id === id)
            );
            const missing = columns
              .map(c => c.id)
              .filter(id => !validSaved.includes(id));
            return [...validSaved, ...missing];
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return columns.map(c => c.id);
  });

  const [hiddenIds, setHiddenIds] = useState<string[]>(() => {
    if (storageKey) {
      try {
        const userVisRaw = localStorage.getItem(
          `cfb_cols_user_vis_v3_${storageKey}`
        );
        if (userVisRaw) {
          const parsedVis = JSON.parse(userVisRaw);
          if (Array.isArray(parsedVis) && parsedVis.length > 0) {
            return columns
              .map(c => c.id)
              .filter(id => !parsedVis.includes(id));
          }
        }
        const savedHiddenRaw = localStorage.getItem(
          `cfb_cols_hidden_v2_${storageKey}`
        );
        if (savedHiddenRaw) {
          const parsed = JSON.parse(savedHiddenRaw);
          if (Array.isArray(parsed)) {
            return parsed.filter((id: string) =>
              columns.some(c => c.id === id)
            );
          }
        }
        const legacyRaw = localStorage.getItem(`cfb_cols_v1_${storageKey}`);
        if (legacyRaw) {
          const parsedVis = JSON.parse(legacyRaw);
          if (Array.isArray(parsedVis) && parsedVis.length > 0) {
            return columns
              .map(c => c.id)
              .filter(id => !parsedVis.includes(id));
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return [];
  });

  // Listen for cross-device / Firestore user column hydration
  useEffect(() => {
    if (!storageKey) return;
    const handleHydrate = () => {
      try {
        const userVisRaw = localStorage.getItem(
          `cfb_cols_user_vis_v3_${storageKey}`
        );
        if (!userVisRaw) return;
        const parsedVis = JSON.parse(userVisRaw);
        if (Array.isArray(parsedVis) && parsedVis.length > 0) {
          const validVis = parsedVis.filter((id: string) =>
            columns.some(c => c.id === id)
          );
          if (validVis.length > 0) {
            const rest = columns
              .map(c => c.id)
              .filter(id => !validVis.includes(id));
            setOrderedIds([...validVis, ...rest]);
            setHiddenIds(rest);
            (onChange || onChangeColumns)?.(validVis);
          }
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('cfb-user-columns-hydrated', handleHydrate);
    return () =>
      window.removeEventListener('cfb-user-columns-hydrated', handleHydrate);
  }, [storageKey, columns]);

  const hasMountedSyncRef = useRef(false);

  // Sync when visibleColumns order changes externally (e.g., via DraggableTableHeader)
  useEffect(() => {
    if (!hasMountedSyncRef.current) {
      hasMountedSyncRef.current = true;
      return;
    }
    setOrderedIds(prev => {
      const currentVisibleInOrder = prev.filter(id => !hiddenIds.includes(id));
      const isDifferentOrder =
        visibleColumns.length === currentVisibleInOrder.length &&
        visibleColumns.some((id, idx) => id !== currentVisibleInOrder[idx]);

      if (!isDifferentOrder) return prev;

      const next: string[] = [];
      let visPointer = 0;
      for (const id of prev) {
        if (hiddenIds.includes(id)) {
          next.push(id);
        } else if (visPointer < visibleColumns.length) {
          next.push(visibleColumns[visPointer++]);
        }
      }
      return next;
    });
  }, [visibleColumns, hiddenIds]);

  // Sync if columns definition changes dynamically
  useEffect(() => {
    setOrderedIds(prev => {
      const valid = prev.filter(id => columns.some(c => c.id === id));
      const missing = columns.map(c => c.id).filter(id => !valid.includes(id));
      const next = [...valid, ...missing];
      return next.length === prev.length && next.every((v, i) => v === prev[i])
        ? prev
        : next;
    });
  }, [columns]);

  // Emit ordered visible columns to parent & persist to localStorage + user profile
  useEffect(() => {
    const nextVisible = orderedIds.filter(id => !hiddenIds.includes(id));
    const safeVisible = nextVisible.length > 0 ? nextVisible : [orderedIds[0]];

    if (
      safeVisible.length !== visibleColumns.length ||
      safeVisible.some((id, idx) => id !== visibleColumns[idx])
    ) {
      emitChange(safeVisible);
    }

    if (storageKey) {
      try {
        localStorage.setItem(
          `cfb_cols_user_vis_v3_${storageKey}`,
          JSON.stringify(safeVisible)
        );
        localStorage.setItem(
          `cfb_cols_order_v2_${storageKey}`,
          JSON.stringify(orderedIds)
        );
        localStorage.setItem(
          `cfb_cols_hidden_v2_${storageKey}`,
          JSON.stringify(hiddenIds)
        );
        emitUserColumnsUpdated(
          storageKey,
          safeVisible,
          orderedIds,
          hiddenIds
        );
      } catch {
        // Ignore storage errors
      }
    }
  }, [orderedIds, hiddenIds, storageKey]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside, {
      passive: true,
    });
    document.addEventListener('touchstart', handleClickOutside, {
      passive: true,
    });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleColumn = (id: string, required?: boolean) => {
    if (required) return;
    const isCurrentlyHidden = hiddenIds.includes(id);
    if (!isCurrentlyHidden) {
      const visibleCount = orderedIds.filter(
        colId => !hiddenIds.includes(colId)
      ).length;
      if (visibleCount <= 1) return;
      setHiddenIds(prev => [...prev, id]);
    } else {
      setHiddenIds(prev => prev.filter(item => item !== id));
    }
  };

  const handleMoveColumn = (
    index: number,
    direction: -1 | 1,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedIds.length) return;
    setOrderedIds(prev => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleResetAll = () => {
    setOrderedIds(defaultOrder);
    setHiddenIds([]);
    emitChange(defaultOrder);
    if (storageKey) {
      try {
        localStorage.removeItem(`cfb_cols_user_vis_v3_${storageKey}`);
        localStorage.removeItem(`cfb_cols_order_v2_${storageKey}`);
        localStorage.removeItem(`cfb_cols_hidden_v2_${storageKey}`);
        emitUserColumnsUpdated(storageKey, defaultOrder, defaultOrder, []);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const hiddenCount = hiddenIds.length;
  const isOrderCustomized = orderedIds.some(
    (id, idx) => id !== defaultOrder[idx]
  );
  const isCustomized = hiddenCount > 0 || isOrderCustomized;

  const columnMap = useMemo(() => {
    const map = new Map<string, ColumnOption>();
    columns.forEach(c => map.set(c.id, c));
    return map;
  }, [columns]);

  return (
    <div
      ref={containerRef}
      className="relative hidden sm:inline-block touch-manipulation"
    >
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        title="Customize & Reorder Columns"
        aria-label="Customize & Reorder Columns"
        className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 cursor-pointer touch-manipulation ${
          isOpen || isCustomized
            ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
            : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:border-velaza-400 dark:hover:border-neutral-600'
        }`}
      >
        <SlidersHorizontal className="w-4 h-4" />
        {isCustomized && !isOpen && (
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-14 sm:top-auto sm:mt-2 sm:w-72 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl p-2.5 z-50 origin-top-right select-none"
          >
            <div className="flex items-center justify-between px-2 py-1.5 border-b border-velaza-100 dark:border-neutral-800 mb-1.5">
              <span className="block text-xs font-semibold text-velaza-900 dark:text-white">
                Columns &amp; Order
              </span>
              <button
                type="button"
                onClick={handleResetAll}
                title="Reset columns and order to default"
                className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 flex items-center gap-1 cursor-pointer px-2 py-1 rounded-lg transition-colors touch-manipulation shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <Reorder.Group
              axis="y"
              values={orderedIds}
              onReorder={setOrderedIds}
              style={{ touchAction: 'pan-y' }}
              className="space-y-1 max-h-72 overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain pr-0.5"
            >
              {orderedIds.map((colId, index) => {
                const col = columnMap.get(colId);
                if (!col) return null;
                const isVisible = !hiddenIds.includes(col.id);
                const visibleCount = orderedIds.length - hiddenIds.length;
                const isLastVisible = isVisible && visibleCount === 1;

                return (
                  <ColumnReorderRow
                    key={col.id}
                    col={col}
                    index={index}
                    totalCount={orderedIds.length}
                    isVisible={isVisible}
                    isLastVisible={isLastVisible}
                    onToggleColumn={handleToggleColumn}
                    onMoveColumn={handleMoveColumn}
                  />
                );
              })}
            </Reorder.Group>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ColumnSelector;
