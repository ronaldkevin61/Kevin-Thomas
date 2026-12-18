import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Heart,
  Plus,
  Search,
  X,
  CheckCircle2,
  Users,
  Trash2,
  ChevronDown,
  Download,
  Archive,
  Layers,
  ArrowLeft,
  Check,
  Grid,
  LayoutGrid,
} from 'lucide-react';
import {
  Member,
  ChurchGroup,
  NewcomerFollowUp,
  PrayerRequestItem,
} from '../types';
import { PRAYER_CATEGORY_OPTIONS } from './FollowUpManager';
import { formatAppDate } from '../constants';
import ViewSwitcher, {
  DisplayViewOptionItem,
  PageViewMode,
} from './ViewSwitcher';
import { ClassicRowCheckbox } from './MembersTable';
import {
  ClassicCoreButton,
  ClassicIconButton,
  ClassicUnderlineTabList,
  ClassicTooltip,
  ClassicColorBadge,
  ClassicStatusBadge,
  ClassicEndSlotBadge,
  ClassicSelect,
  ClassicValidatedInput,
  ClassicTextArea,
  ClassicTagPill,
  getClassicColorToneForText,
} from './ClassicControls';
import {
  useBulkSelection,
  BulkToolbarControls,
  BulkActionBar,
  PageTopActions,
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';
import {
  ClassicEmptyState,
  ClassicMobileFab,
} from './ClassicControls';

const PRAYER_VIEW_OPTIONS: DisplayViewOptionItem[] = [
  { id: 'MEDIUM', title: 'Card grid view', shortLabel: 'Cards', icon: LayoutGrid },
  { id: 'SMALL', title: 'Compact cards view', shortLabel: 'Compact', icon: Grid },
];

interface PrayerRequestsManagerProps {
  members: Member[];
  groups: ChurchGroup[];
  newcomerFollowUps: NewcomerFollowUp[];
  prayerRequests?: PrayerRequestItem[];
  churchName?: string;
  onSavePrayerRequests?: (items: PrayerRequestItem[]) => void;
  onSaveNewcomerFollowUps?: (followUps: NewcomerFollowUp[]) => void;
}

// Searchable Church Group Selector (Classic Velaza Select for forms/modals)
const SearchableGroupPicker: React.FC<{
  groups: ChurchGroup[];
  selectedGroupId: string;
  selectedGroupName?: string;
  onSelectGroup: (group: ChurchGroup | null) => void;
  placeholder?: string;
  label?: string;
  optional?: boolean;
}> = ({
  groups,
  selectedGroupId,
  onSelectGroup,
  placeholder = 'Choose church group...',
  label,
  optional = false,
}) => {
  const activeGroups = useMemo(
    () => groups.filter(g => !g.isArchived),
    [groups]
  );

  const selectOptions = useMemo(
    () => [
      { value: '', label: 'Unassigned' },
      ...activeGroups.map(g => ({
        value: g.id,
        label: g.name,
        description: g.category || undefined,
      })),
    ],
    [activeGroups]
  );

  return (
    <ClassicSelect
      label={label}
      optional={optional}
      searchable
      value={selectedGroupId}
      onChange={val => {
        if (!val) {
          onSelectGroup(null);
          return;
        }
        const matched = activeGroups.find(g => g.id === val) || null;
        onSelectGroup(matched);
      }}
      options={selectOptions}
      placeholder={placeholder}
    />
  );
};

// Compact Group Picker for Table Cells & Cards (Portaled Popover so it never clips)
const CompactCardGroupPicker: React.FC<{
  groups: ChurchGroup[];
  selectedGroupId: string;
  selectedGroupName?: string;
  onSelectGroup: (group: ChurchGroup | null) => void;
}> = ({ groups, selectedGroupId, selectedGroupName, onSelectGroup }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
    placement: 'top' | 'bottom';
  }>({ top: 0, left: 0, width: 248, placement: 'bottom' });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const activeGroups = useMemo(
    () => groups.filter(g => !g.isArchived),
    [groups]
  );

  const selectedGroup = useMemo(
    () => activeGroups.find(g => g.id === selectedGroupId) || null,
    [activeGroups, selectedGroupId]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeGroups;
    return activeGroups.filter(
      g =>
        g.name.toLowerCase().includes(q) ||
        (g.category || '').toLowerCase().includes(q)
    );
  }, [activeGroups, query]);

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const width = Math.min(256, vw - margin * 2);
    let left = rect.right - width;
    if (left < margin) left = Math.max(margin, rect.left);
    if (left + width > vw - margin) left = Math.max(margin, vw - width - margin);

    const estH = 260;
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openTop = spaceBelow < estH && spaceAbove > spaceBelow;
    const top = openTop
      ? Math.max(margin, rect.top - estH - 6)
      : Math.min(vh - estH - margin, rect.bottom + 6);

    setPos({
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
      placement: openTop ? 'top' : 'bottom',
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePos();
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || popoverRef.current?.contains(target))
      ) {
        return;
      }
      setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, updatePos]);

  const displayLabel = selectedGroup?.name || selectedGroupName || '';

  return (
    <div className="flex items-center justify-between gap-2 min-w-0">
      <div className="flex items-center gap-1.5 min-w-0">
        {displayLabel ? (
          <ClassicColorBadge
            tone={getClassicColorToneForText(displayLabel)}
            icon={<Users className="w-3 h-3" />}
            onRemove={() => onSelectGroup(null)}
            className="max-w-[180px]"
          >
            <span className="truncate">{displayLabel}</span>
          </ClassicColorBadge>
        ) : (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setQuery('');
              updatePos();
              setIsOpen(true);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white truncate cursor-pointer transition-colors"
          >
            <Users className="w-3.5 h-3.5 shrink-0 opacity-70" />
            <span className="truncate">Assign group</span>
          </button>
        )}
      </div>

      <ClassicTooltip content={displayLabel ? 'Change assigned group' : 'Assign church group'}>
        <ClassicIconButton
          ref={triggerRef}
          size="sm"
          variant={isOpen ? 'primary' : 'surface'}
          aria-label={displayLabel ? 'Change assigned group' : 'Assign church group'}
          title=""
          icon={<Plus className="w-3.5 h-3.5" />}
          onClick={e => {
            e.stopPropagation();
            if (isOpen) {
              setIsOpen(false);
            } else {
              setQuery('');
              updatePos();
              setIsOpen(true);
            }
          }}
        />
      </ClassicTooltip>

      {typeof document !== 'undefined' &&
        isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            onClick={e => e.stopPropagation()}
            onMouseDown={e => e.stopPropagation()}
            style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 10070 }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-[0_14px_38px_rgba(0,0,0,0.2)] p-2 space-y-2 animate-fade-in"
          >
            <ClassicValidatedInput
              autoFocus
              iconLeft={<Search className="w-3.5 h-3.5" />}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onClear={query ? () => setQuery('') : undefined}
              placeholder="Search church group..."
            />

            <div className="max-h-44 overflow-y-auto space-y-0.5 custom-scrollbar">
              <button
                type="button"
                onClick={() => {
                  onSelectGroup(null);
                  setIsOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-left text-xs font-medium text-velaza-500 dark:text-neutral-400 flex items-center justify-between cursor-pointer"
              >
                <span>Unassigned</span>
                {!selectedGroupId && <Check className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
              </button>
              {filteredGroups.length === 0 ? (
                <div className="px-2.5 py-3 text-xs text-velaza-500 dark:text-neutral-400 text-center">
                  No matching church groups
                </div>
              ) : (
                filteredGroups.map(grp => {
                  const isChosen = grp.id === selectedGroupId;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        onSelectGroup(grp);
                        setIsOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isChosen
                          ? 'bg-[var(--app-cta)]/12 text-[var(--app-cta)] dark:text-emerald-300 font-semibold'
                          : 'text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 font-medium'
                      }`}
                    >
                      <span className="text-xs truncate">{grp.name}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {grp.category && (
                          <span className="text-[10.5px] text-velaza-500 dark:text-neutral-400">
                            {grp.category}
                          </span>
                        )}
                        {isChosen && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export const PrayerRequestsManager: React.FC<PrayerRequestsManagerProps> = ({
  groups,
  newcomerFollowUps,
  prayerRequests,
  onSavePrayerRequests,
}) => {
  const [localRequests, setLocalRequests] = useState<PrayerRequestItem[]>(() => {
    if (prayerRequests) return prayerRequests;
    try {
      const raw = localStorage.getItem('cfb_prayer_requests_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return [];
  });

  const storedItems = prayerRequests ?? localRequests;

  const saveRequests = (next: PrayerRequestItem[]) => {
    setLocalRequests(next);
    try {
      localStorage.setItem('cfb_prayer_requests_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    onSavePrayerRequests?.(next);
  };

  // Normalize status ('ANSWERED' legacy -> 'INACTIVE') and merge with Connection Card prayer requests
  const unifiedPrayerRequests = useMemo(() => {
    const map = new Map<string, PrayerRequestItem>();

    storedItems.forEach(item => {
      const normalizedStatus =
        item.status === 'INACTIVE' || item.status === 'ANSWERED'
          ? 'INACTIVE'
          : 'ACTIVE';
      map.set(item.id, {
        ...item,
        status: normalizedStatus,
        assignedType: item.assignedType === 'GROUP' ? 'GROUP' : '',
        assignedId: item.assignedType === 'GROUP' ? item.assignedId : '',
        assignedName: item.assignedType === 'GROUP' ? item.assignedName : '',
      });
    });

    newcomerFollowUps.forEach(fu => {
      const hasCats = fu.prayerCategories && fu.prayerCategories.length > 0;
      const hasText = Boolean(fu.prayerRequest && fu.prayerRequest.trim());
      if (!hasCats && !hasText) return;

      const syntheticId = `cc_prayer_${fu.id}`;
      const existing = map.get(syntheticId);
      if (existing) {
        map.set(syntheticId, {
          ...existing,
          requesterName: fu.name,
          categories:
            existing.categories.length > 0
              ? existing.categories
              : fu.prayerCategories || [],
          requestText: existing.requestText || fu.prayerRequest,
        });
      } else {
        map.set(syntheticId, {
          id: syntheticId,
          requesterName: fu.name,
          categories: fu.prayerCategories || [],
          requestText: fu.prayerRequest,
          date: fu.firstVisitDate || fu.createdAt.split('T')[0],
          status: 'ACTIVE',
          isImportant: false,
          assignedType: '',
          assignedId: '',
          assignedName: '',
          sourceFollowUpId: fu.id,
          createdAt: fu.createdAt,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      (b.date || '').localeCompare(a.date || '')
    );
  }, [storedItems, newcomerFollowUps]);

  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'INACTIVE' | 'ALL'>(
    'ACTIVE'
  );
  const [viewMode, setViewMode] = useState<'MEDIUM' | 'SMALL'>(() => {
    try {
      const saved = localStorage.getItem('cfb_view_prayerRequestsViewMode');
      if (saved === 'SMALL') return 'SMALL';
    } catch {
      // ignore
    }
    return 'MEDIUM';
  });
  const handlePrayerViewChange = (next: PageViewMode) => {
    setViewMode(next === 'SMALL' ? 'SMALL' : 'MEDIUM');
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Confirmation modal state
  const [pendingToggleItem, setPendingToggleItem] =
    useState<PrayerRequestItem | null>(null);
  const [pendingDeleteItem, setPendingDeleteItem] =
    useState<PrayerRequestItem | null>(null);
  const [isBulkAssignGroupOpen, setIsBulkAssignGroupOpen] = useState(false);
  const [bulkGroupId, setBulkGroupId] = useState('');

  // Add Prayer Request Inline Form State
  const [reqName, setReqName] = useState('');
  const [reqCategories, setReqCategories] = useState<string[]>([]);
  const [reqText, setReqText] = useState('');
  const [reqGroupId, setReqGroupId] = useState('');
  const [reqGroupName, setReqGroupName] = useState('');
  const [isAddCategoriesDropdownOpen, setIsAddCategoriesDropdownOpen] = useState(false);

  useEffect(() => {
    const handleOpenAddPrayer = () => {
      setIsAddModalOpen(true);
    };
    window.addEventListener('cfb:open-add-prayer', handleOpenAddPrayer);
    return () =>
      window.removeEventListener('cfb:open-add-prayer', handleOpenAddPrayer);
  }, []);

  const activeCount = useMemo(
    () => unifiedPrayerRequests.filter(r => r.status === 'ACTIVE').length,
    [unifiedPrayerRequests]
  );
  const inactiveCount = useMemo(
    () => unifiedPrayerRequests.filter(r => r.status === 'INACTIVE').length,
    [unifiedPrayerRequests]
  );

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return unifiedPrayerRequests.filter(item => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (q) {
        const match =
          item.requesterName.toLowerCase().includes(q) ||
          (item.requestText || '').toLowerCase().includes(q) ||
          (item.assignedName || '').toLowerCase().includes(q) ||
          item.categories.some(c => c.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [unifiedPrayerRequests, statusFilter, searchTerm]);

  const bulk = useBulkSelection(filteredRequests, item => item.id);

  const upsertPrayerItem = (updated: PrayerRequestItem) => {
    const exists = storedItems.some(i => i.id === updated.id);
    if (exists) {
      saveRequests(storedItems.map(i => (i.id === updated.id ? updated : i)));
    } else {
      saveRequests([updated, ...storedItems]);
    }
  };

  const handleToggleImportant = (item: PrayerRequestItem) => {
    upsertPrayerItem({
      ...item,
      isImportant: !item.isImportant,
    });
  };

  const executeToggleStatus = (item: PrayerRequestItem) => {
    upsertPrayerItem({
      ...item,
      status: item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
    });
    setPendingToggleItem(null);
  };

  const handleAssignGroup = (
    item: PrayerRequestItem,
    group: ChurchGroup | null
  ) => {
    if (!group) {
      upsertPrayerItem({
        ...item,
        assignedType: '',
        assignedId: '',
        assignedName: '',
      });
      return;
    }
    upsertPrayerItem({
      ...item,
      assignedType: 'GROUP',
      assignedId: group.id,
      assignedName: group.name,
    });
  };

  const handleBulkStatusChange = (targetStatus: 'ACTIVE' | 'INACTIVE') => {
    const selectedIds = new Set(bulk.selectedItems.map(i => i.id));
    const nextMap = new Map<string, PrayerRequestItem>();
    storedItems.forEach(item => nextMap.set(item.id, item));
    bulk.selectedItems.forEach(item => {
      nextMap.set(item.id, {
        ...item,
        status: targetStatus,
      });
    });
    saveRequests(
      Array.from(nextMap.values()).map(item =>
        selectedIds.has(item.id) ? { ...item, status: targetStatus } : item
      )
    );
    bulk.clearSelection();
  };

  const handleBulkToggleImportant = () => {
    const allAlreadyImportant = bulk.selectedItems.every(i => i.isImportant);
    const nextVal = !allAlreadyImportant;
    const nextMap = new Map<string, PrayerRequestItem>();
    storedItems.forEach(item => nextMap.set(item.id, item));
    bulk.selectedItems.forEach(item => {
      nextMap.set(item.id, {
        ...item,
        isImportant: nextVal,
      });
    });
    saveRequests(Array.from(nextMap.values()));
    bulk.clearSelection();
  };

  const handleBulkAssignToGroup = () => {
    const chosenGroup = groups.find(g => g.id === bulkGroupId) || null;
    const nextMap = new Map<string, PrayerRequestItem>();
    storedItems.forEach(item => nextMap.set(item.id, item));
    bulk.selectedItems.forEach(item => {
      nextMap.set(item.id, {
        ...item,
        assignedType: chosenGroup ? 'GROUP' : '',
        assignedId: chosenGroup?.id || '',
        assignedName: chosenGroup?.name || '',
      });
    });
    saveRequests(Array.from(nextMap.values()));
    setIsBulkAssignGroupOpen(false);
    setBulkGroupId('');
    bulk.clearSelection();
  };

  const handleCreatePrayerRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = reqName.trim();
    if (!cleanName) return;

    const created: PrayerRequestItem = {
      id: `pr_${Date.now().toString(36)}`,
      requesterName: cleanName,
      categories: reqCategories,
      requestText: reqText.trim() || undefined,
      date: new Date().toISOString().split('T')[0],
      status: 'ACTIVE',
      isImportant: false,
      assignedType: reqGroupId ? 'GROUP' : '',
      assignedId: reqGroupId || undefined,
      assignedName: reqGroupName || undefined,
      createdAt: new Date().toISOString(),
    };

    saveRequests([created, ...storedItems]);
    setReqName('');
    setReqCategories([]);
    setReqText('');
    setReqGroupId('');
    setReqGroupName('');
    setIsAddCategoriesDropdownOpen(false);
    setIsAddModalOpen(false);
  };

  const closeAddModal = () => {
    setIsAddCategoriesDropdownOpen(false);
    setIsAddModalOpen(false);
  };

  // Inline Add Prayer Request Workspace (Cancel + Save pinned cleanly in top-right header)
  if (isAddModalOpen) {
    return (
      <div className="space-y-4 animate-fade-in pb-24">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              iconLeft={<ArrowLeft className="w-4 h-4" />}
              onClick={closeAddModal}
            >
              Back
            </ClassicCoreButton>
            <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
              Add prayer request
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ClassicCoreButton
              type="button"
              variant="secondary"
              size="md"
              onClick={closeAddModal}
            >
              Cancel
            </ClassicCoreButton>
            <ClassicCoreButton
              type="submit"
              form="add-prayer-request-form"
              variant="primary"
              size="md"
              disabled={!reqName.trim()}
              iconLeft={<Check className="w-3.5 h-3.5" />}
            >
              Save request
            </ClassicCoreButton>
          </div>
        </div>

        <form
          id="add-prayer-request-form"
          onSubmit={handleCreatePrayerRequest}
          data-skip-global-confirm="true"
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-4 sm:p-6 space-y-5 max-w-3xl"
        >
          <ClassicValidatedInput
            id="prayer-req-name"
            label="Name or family"
            required
            value={reqName}
            onChange={e => setReqName(e.target.value)}
            onClear={reqName ? () => setReqName('') : undefined}
            placeholder="Name or family"
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
              Prayer categories
              <span className="ml-1 text-xs font-normal text-velaza-500 dark:text-neutral-400">
                (Optional)
              </span>
            </label>

            {/* Mobile: Expandable Multi-Select Drawer */}
            <div className="sm:hidden">
              <button
                type="button"
                onClick={() => setIsAddCategoriesDropdownOpen(prev => !prev)}
                
                className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-full h-[38px] px-3 rounded-[10px] border text-sm font-medium flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">
                  {reqCategories.length > 0
                    ? `${reqCategories.length} selected: ${reqCategories.join(', ')}`
                    : 'Select prayer categories...'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-500 dark:text-neutral-400 transition-transform duration-150 shrink-0 ${
                    isAddCategoriesDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isAddCategoriesDropdownOpen && (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 mt-2 p-2.5 rounded-xl border flex flex-wrap gap-1.5 animate-fade-in"
                >
                  {PRAYER_CATEGORY_OPTIONS.map(cat => {
                    const active = reqCategories.includes(cat);
                    return (
                      <ClassicTagPill
                        key={cat}
                        label={cat}
                        selected={active}
                        prefixPlus
                        onClick={() =>
                          setReqCategories(prev =>
                            prev.includes(cat)
                              ? prev.filter(c => c !== cat)
                              : [...prev, cat]
                          )
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>

            {/* Desktop: Compact Flex Wrap Tag Pills */}
            <div className="hidden sm:flex flex-wrap gap-1.5">
              {PRAYER_CATEGORY_OPTIONS.map(cat => {
                const active = reqCategories.includes(cat);
                return (
                  <ClassicTagPill
                    key={cat}
                    label={cat}
                    selected={active}
                    prefixPlus
                    onClick={() =>
                      setReqCategories(prev =>
                        prev.includes(cat)
                          ? prev.filter(c => c !== cat)
                          : [...prev, cat]
                      )
                    }
                  />
                );
              })}
            </div>
          </div>

          <ClassicTextArea
            id="prayer-req-details"
            label="Prayer details"
            optional
            autoGrow
            rows={3}
            value={reqText}
            onChange={e => setReqText(e.target.value)}
            placeholder="Specific prayer need..."
          />

          <SearchableGroupPicker
            label="Assign to church group"
            optional
            groups={groups}
            selectedGroupId={reqGroupId}
            selectedGroupName={reqGroupName}
            onSelectGroup={grp => {
              setReqGroupId(grp?.id || '');
              setReqGroupName(grp?.name || '');
            }}
            placeholder="Search or select church group..."
          />
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Classic Page Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
            Prayer requests
          </h2>
          <ClassicEndSlotBadge
            value={filteredRequests.length}
            tone="neutral"
            shape="chip"
          />
        </div>

        <PageTopActions
          includeThreeDotMenu
        >
          {/* Search Icon Toggle */}
          <ClassicTooltip content="Search prayer requests">
            <ClassicIconButton
              size="md"
              variant={isSearchOpen || Boolean(searchTerm) ? 'primary' : 'surface'}
              aria-label="Search prayer requests"
              title=""
              icon={<Search className="w-3.5 h-3.5" />}
              onClick={() => setIsSearchOpen(prev => !prev)}
            />
          </ClassicTooltip>

          {/* Registers Card Grid & Compact Cards Display View inside 3-dot Page Options Drawer */}
          <ViewSwitcher
            viewMode={viewMode}
            onChange={handlePrayerViewChange}
            layoutId="prayerRequestsViewMode"
            options={PRAYER_VIEW_OPTIONS}
          />

          <BulkToolbarControls
            totalCount={filteredRequests.length}
            selectedCount={bulk.selectedCount}
            isAllSelected={bulk.isAllSelected}
            isSelectionMode={bulk.isSelectionMode}
            onSelectAll={bulk.selectAll}
            onClearSelection={bulk.clearSelection}
          />

          <ClassicCoreButton
            type="button"
            variant="primary"
            size="md"
            iconLeft={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setIsAddModalOpen(true)}
            className="hidden md:inline-flex"
            data-mobile-skip-overflow="true"
          >
            Add prayer request
          </ClassicCoreButton>
        </PageTopActions>
      </div>

      {/* Expandable Search Bar */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="animate-fade-in">
          <ClassicValidatedInput
            autoFocus
            iconLeft={<Search className="w-3.5 h-3.5" />}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            onClear={() => {
              setSearchTerm('');
              setIsSearchOpen(false);
            }}
            placeholder="Search name, prayer category, prayer point, or assigned church group..."
          />
        </div>
      )}

      {/* Full-Width Underline Switching Tabs: Active | Inactive | All */}
      <div className="w-full">
        <ClassicUnderlineTabList
          layout="fill"
          layoutId="prayerRequestsStatusTabs"
          ariaLabel="Filter prayer requests by status"
          activeTabId={statusFilter}
          onSelect={id => setStatusFilter(id as 'ACTIVE' | 'INACTIVE' | 'ALL')}
          tabs={[
            {
              id: 'ACTIVE',
              label: 'Active',
              icon: <CheckCircle2 className="w-3.5 h-3.5" />,
              badge: activeCount,
              badgeTone: statusFilter === 'ACTIVE' ? 'emerald' : 'neutral',
            },
            {
              id: 'INACTIVE',
              label: 'Inactive',
              icon: <Archive className="w-3.5 h-3.5" />,
              badge: inactiveCount,
              badgeTone: 'neutral',
            },
            {
              id: 'ALL',
              label: 'All',
              icon: <Layers className="w-3.5 h-3.5" />,
              badge: unifiedPrayerRequests.length,
              badgeTone: 'neutral',
            },
          ]}
        />
      </div>

      {/* Prayer Requests Card Views Only */}
      {filteredRequests.length === 0 ? (
        <div
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-8"
        >
          <ClassicEmptyState
            icon={<Heart className="w-6 h-6 text-rose-500" />}
            title={`No ${statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} prayer requests`}
            description="Prayer requests submitted on the Connection card or added manually appear here."
            action={
              <ClassicCoreButton
                type="button"
                variant="primary"
                size="md"
                iconLeft={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsAddModalOpen(true)}
              >
                Add prayer request
              </ClassicCoreButton>
            }
          />
        </div>
      ) : viewMode === 'SMALL' ? (
        /* COMPACT CARD GRID */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredRequests.map(item => {
            const isSelected = bulk.isSelected(item.id);
            return (
              <div
                key={item.id}
                style={{ borderColor: isSelected ? 'var(--app-cta)' : undefined }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors shadow-2xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ClassicRowCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleItem(item.id)}
                        ariaLabel={`Select ${item.requesterName}`}
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-velaza-900 dark:text-white truncate">
                          {item.requesterName}
                        </h3>
                        <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                          {formatAppDate(item.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <ClassicTooltip
                        content={
                          item.isImportant
                            ? 'Important / Praying'
                            : 'Mark important'
                        }
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleImportant(item)}
                          aria-label={
                            item.isImportant
                              ? 'Unmark important'
                              : 'Mark important'
                          }
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            item.isImportant
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                              : 'border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-neutral-400 hover:text-rose-500 hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              item.isImportant ? 'fill-current' : ''
                            }`}
                          />
                        </button>
                      </ClassicTooltip>
                      <ClassicTooltip
                        content={
                          item.status === 'ACTIVE'
                            ? 'Mark as inactive'
                            : 'Mark as active'
                        }
                      >
                        <button
                          type="button"
                          onClick={() => setPendingToggleItem(item)}
                          aria-label={
                            item.status === 'ACTIVE'
                              ? 'Mark as inactive'
                              : 'Mark as active'
                          }
                          className="p-1.5 rounded-lg border border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          {item.status === 'ACTIVE' ? (
                            <Archive className="w-3.5 h-3.5" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </button>
                      </ClassicTooltip>
                    </div>
                  </div>

                  {item.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.categories.slice(0, 3).map(cat => (
                        <ClassicColorBadge
                          key={cat}
                          tone={getClassicColorToneForText(cat)}
                        >
                          {cat}
                        </ClassicColorBadge>
                      ))}
                    </div>
                  )}

                  {item.requestText && (
                    <p className="text-xs text-velaza-700 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                      {item.requestText}
                    </p>
                  )}
                </div>

                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 pt-2 border-t flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <CompactCardGroupPicker
                      groups={groups}
                      selectedGroupId={item.assignedId || ''}
                      selectedGroupName={item.assignedName}
                      onSelectGroup={grp => handleAssignGroup(item, grp)}
                    />
                  </div>
                  {!item.sourceFollowUpId && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteItem(item)}
                      aria-label={`Delete ${item.requesterName}`}
                      className="p-1.5 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* COMPACT 3-COLUMN PRAYER REQUEST CARDS */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredRequests.map(item => {
            const isSelected = bulk.isSelected(item.id);
            const initials = item.requesterName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map(part => part.charAt(0).toUpperCase())
              .join('') || 'P';

            return (
              <div
                key={item.id}
                style={{ borderColor: isSelected ? 'var(--app-cta)' : undefined }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all shadow-2xs"
              >
                <div className="space-y-2.5">
                  {/* Card Header: Checkbox, Avatar, Name, Date & Important Heart */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="pt-0.5">
                        <ClassicRowCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleItem(item.id)}
                          ariaLabel={`Select ${item.requesterName}`}
                        />
                      </div>
                      <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/60 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-velaza-900 dark:text-white truncate leading-snug">
                          {item.requesterName}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                            {formatAppDate(item.date)}
                          </span>
                          {item.sourceFollowUpId && (
                            <ClassicColorBadge tone="green">
                              Connection card
                            </ClassicColorBadge>
                          )}
                          <ClassicStatusBadge
                            label={
                              item.status === 'INACTIVE' ? 'Inactive' : 'Active'
                            }
                            tone={
                              item.status === 'INACTIVE' ? 'draft' : 'active'
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <ClassicTooltip
                      content={
                        item.isImportant
                          ? 'Important / Praying (click to unmark)'
                          : 'Mark as Important / Praying'
                      }
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleImportant(item)}
                        aria-label={
                          item.isImportant
                            ? 'Unmark important'
                            : 'Mark important'
                        }
                        className={`p-1.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                          item.isImportant
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                            : 'border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-neutral-400 hover:text-rose-500 hover:bg-velaza-100/70 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            item.isImportant ? 'fill-current' : ''
                          }`}
                        />
                      </button>
                    </ClassicTooltip>
                  </div>

                  {/* Categories */}
                  {item.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {item.categories.map(cat => (
                        <ClassicColorBadge
                          key={cat}
                          tone={getClassicColorToneForText(cat)}
                        >
                          {cat}
                        </ClassicColorBadge>
                      ))}
                    </div>
                  )}

                  {/* Prayer Point Body */}
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 rounded-lg border p-2.5 space-y-0.5"
                  >
                    <span className="block text-xs font-medium text-velaza-500 dark:text-neutral-400">
                      Prayer point
                    </span>
                    {item.requestText ? (
                      <p className="text-[13px] text-velaza-900 dark:text-white leading-snug whitespace-pre-wrap">
                        {item.requestText}
                      </p>
                    ) : (
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 italic">
                        No specific details provided.
                      </p>
                    )}
                  </div>

                  {/* Assigned Church Group */}
                  <div className="space-y-1">
                    <span className="block text-xs font-medium text-velaza-500 dark:text-neutral-400">
                      Assigned church group
                    </span>
                    <SearchableGroupPicker
                      groups={groups}
                      selectedGroupId={item.assignedId || ''}
                      selectedGroupName={item.assignedName}
                      onSelectGroup={grp => handleAssignGroup(item, grp)}
                      placeholder="Unassigned"
                    />
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 pt-2.5 border-t flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setPendingToggleItem(item)}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-velaza-200 dark:border-neutral-800 text-xs font-semibold text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    {item.status === 'ACTIVE' ? (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>Mark inactive</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Mark active</span>
                      </>
                    )}
                  </button>

                  {!item.sourceFollowUpId && (
                    <button
                      type="button"
                      onClick={() => setPendingDeleteItem(item)}
                      aria-label={`Delete prayer request for ${item.requesterName}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        entitySingular="prayer request"
        entityPlural="prayer requests"
        onClearSelection={bulk.clearSelection}
        actions={[
          {
            id: 'assign-group',
            label: 'Assign group',
            icon: Users,
            onClick: () => setIsBulkAssignGroupOpen(true),
          },
          {
            id: 'toggle-important',
            label: 'Important / praying',
            icon: Heart,
            onClick: handleBulkToggleImportant,
          },
          {
            id: 'mark-active',
            label: 'Mark active',
            icon: CheckCircle2,
            onClick: () => handleBulkStatusChange('ACTIVE'),
          },
          {
            id: 'mark-inactive',
            label: 'Mark inactive',
            icon: Archive,
            onClick: () => handleBulkStatusChange('INACTIVE'),
          },
          {
            id: 'export-csv',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const rows = bulk.selectedItems.map(item => ({
                Name: item.requesterName,
                Date: formatAppDate(item.date),
                Status: item.status,
                Important: item.isImportant ? 'Yes' : 'No',
                Categories: item.categories.join(', '),
                AssignedGroup: item.assignedName || 'Unassigned',
                PrayerPoint: item.requestText || '',
              }));
              exportRowsToCsv('prayer-requests.csv', rows);
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            confirmMessage:
              'Are you sure you want to delete the selected prayer requests?',
            onClick: () => {
              const idsToDelete = new Set(bulk.selectedItems.map(i => i.id));
              saveRequests(storedItems.filter(i => !idsToDelete.has(i.id)));
              bulk.clearSelection();
            },
          },
        ]}
      />

      {/* Confirmation Prompt When Changing Active/Inactive Status */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingToggleItem)}
        onClose={() => setPendingToggleItem(null)}
        onConfirm={() => {
          if (pendingToggleItem) executeToggleStatus(pendingToggleItem);
        }}
        mode="EDIT"
        count={1}
        entityLabel="prayer request status"
        customTitle={
          pendingToggleItem?.status === 'ACTIVE'
            ? 'Are you sure you want to mark this prayer request as Inactive?'
            : 'Are you sure you want to mark this prayer request as Active?'
        }
        customMessage={
          pendingToggleItem
            ? `Change "${pendingToggleItem.requesterName}" prayer request from ${
                pendingToggleItem.status === 'ACTIVE'
                  ? 'Active to Inactive'
                  : 'Inactive to Active'
              }?`
            : undefined
        }
      />

      {/* Confirmation Prompt When Deleting a Prayer Request */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingDeleteItem)}
        onClose={() => setPendingDeleteItem(null)}
        onConfirm={() => {
          if (!pendingDeleteItem) return;
          saveRequests(storedItems.filter(i => i.id !== pendingDeleteItem.id));
          setPendingDeleteItem(null);
        }}
        mode="DELETE"
        count={1}
        entityLabel="prayer request"
        customTitle="Are you sure you want to delete this prayer request?"
        customMessage={
          pendingDeleteItem
            ? `Delete prayer request for "${pendingDeleteItem.requesterName}"?`
            : undefined
        }
      />

      {/* Bulk Assign Church Group Modal */}
      {isBulkAssignGroupOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[220] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setIsBulkAssignGroupOpen(false)}
          >
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border shadow-2xl w-full max-w-md p-5 space-y-4 animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 flex items-center justify-between border-b pb-3"
              >
                <h3 className="text-base font-semibold text-velaza-900 dark:text-white">
                  Bulk assign church group ({bulk.selectedCount})
                </h3>
                <ClassicIconButton
                  size="sm"
                  variant="ghost"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsBulkAssignGroupOpen(false)}
                />
              </div>

              <ClassicSelect
                label="Select church group"
                searchable
                value={bulkGroupId}
                onChange={setBulkGroupId}
                options={[
                  { value: '', label: 'Unassigned (clear group)' },
                  ...groups
                    .filter(g => !g.isArchived)
                    .map(g => ({
                      value: g.id,
                      label: g.name,
                      description: g.category || undefined,
                    })),
                ]}
                placeholder="Choose church group..."
              />

              <div className="flex justify-end gap-2 pt-2">
                <ClassicCoreButton
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setIsBulkAssignGroupOpen(false)}
                >
                  Cancel
                </ClassicCoreButton>
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleBulkAssignToGroup}
                >
                  Apply to {bulk.selectedCount} request(s)
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      <div>
        <ClassicMobileFab
          label="Add prayer request"
          onClick={() => setIsAddModalOpen(true)}
        />
      </div>
    </div>
  );
};
