import React, { useEffect } from 'react';
import { List, Grid, LayoutGrid } from 'lucide-react';

export type PageViewMode = 'TITLE' | 'SMALL' | 'MEDIUM';

export interface DisplayViewOptionItem {
  id: string;
  title: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

export const DEFAULT_VIEW_OPTIONS: DisplayViewOptionItem[] = [
  { id: 'TITLE', title: 'List view', shortLabel: 'List', icon: List },
  { id: 'SMALL', title: 'Compact grid view', shortLabel: 'Compact', icon: Grid },
  { id: 'MEDIUM', title: 'Card grid view', shortLabel: 'Cards', icon: LayoutGrid },
];

export const TWO_MODE_VIEW_OPTIONS: DisplayViewOptionItem[] = [
  { id: 'LIST', title: 'List view', shortLabel: 'List', icon: List },
  { id: 'CARDS', title: 'Card grid view', shortLabel: 'Cards', icon: LayoutGrid },
];

export interface ActiveDisplayViewRegistration {
  viewMode: string;
  onChange: (mode: any) => void;
  layoutId?: string;
  options: DisplayViewOptionItem[];
}

let currentRegistration: ActiveDisplayViewRegistration | null = null;
const listeners = new Set<() => void>();

export function setGlobalDisplayViewRegistration(
  reg: ActiveDisplayViewRegistration | null
) {
  currentRegistration = reg;
  listeners.forEach(fn => fn());
}

export function getGlobalDisplayViewRegistration(): ActiveDisplayViewRegistration | null {
  return currentRegistration;
}

export function subscribeGlobalDisplayView(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

interface ViewSwitcherProps {
  viewMode: PageViewMode | string;
  onChange: (mode: any) => void;
  layoutId?: string;
  options?: DisplayViewOptionItem[];
}

/**
 * Registers the active page's Display View settings into the 3-dot Page Options
 * right-side slide-over drawer across mobile, tablet, and desktop.
 */
const ViewSwitcher: React.FC<ViewSwitcherProps> = ({
  viewMode,
  onChange,
  layoutId,
  options,
}) => {
  const resolvedOptions =
    options ||
    (viewMode === 'LIST' || viewMode === 'CARDS'
      ? TWO_MODE_VIEW_OPTIONS
      : DEFAULT_VIEW_OPTIONS);

  // Hydrate persisted viewMode if layoutId is provided
  useEffect(() => {
    if (!layoutId) return;
    try {
      const saved = localStorage.getItem(`cfb_view_${layoutId}`);
      if (saved && resolvedOptions.some(o => o.id === saved) && saved !== viewMode) {
        onChange(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [layoutId]);

  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const optionsRef = React.useRef(resolvedOptions);
  optionsRef.current = resolvedOptions;

  useEffect(() => {
    const handleSelect = (nextMode: string) => {
      onChangeRef.current(nextMode);
      if (layoutId) {
        try {
          localStorage.setItem(`cfb_view_${layoutId}`, nextMode);
        } catch {
          // Ignore storage errors
        }
      }
    };

    setGlobalDisplayViewRegistration({
      viewMode,
      onChange: handleSelect,
      layoutId,
      options: optionsRef.current,
    });

    return () => {
      setGlobalDisplayViewRegistration(null);
    };
  }, [viewMode, layoutId]);

  // Display View is now housed inside the 3-dot Page Options drawer on all devices.
  return null;
};

export default ViewSwitcher;
