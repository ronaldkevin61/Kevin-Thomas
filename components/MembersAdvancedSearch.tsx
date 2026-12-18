import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  Filter,
  Bookmark,
  Search,
  ChevronDown,
  RotateCcw,
  Trash2,
  Check,
  X,
  Users,
  Cake,
  Heart,
  Sparkles,
  Plus,
} from 'lucide-react';
import {
  ChurchGroup,
  CustomMemberFieldDefinition,
  FamilyRole,
  MemberStatus,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { ClassicCountBadge } from './StandardUIControls';

export interface MemberAdvancedFiltersState {
  searchType: 'ALL' | 'CHILDREN' | 'PARENTS';
  quickSegment:
    | 'ALL'
    | 'BIRTHDAYS_MONTH'
    | 'ANNIVERSARIES_MONTH'
    | 'UPCOMING_30_DAYS';
  statusFilter: string;
  baptismFilter: 'ALL' | 'BAPTIZED' | 'NOT_BAPTIZED';
  missingContactFilter: 'ALL' | 'NO_PHONE' | 'NO_EMAIL' | 'EITHER';
  groupsMode: 'ALL' | 'IN_GROUPS' | 'NOT_IN_GROUPS';
  selectedGroupId: string;
  ministryFilter: string;
  familyFilter: string;
  roleFilter: string;
  genders: Array<'MALE' | 'FEMALE' | 'UNKNOWN'>;
  maritalFilter: string;
  photoFilter: 'ALL' | 'HAS_PHOTO' | 'NO_PHOTO';
  birthFilterMode: 'DATE' | 'YEARS';
  birthDateFrom: string;
  birthDateTo: string;
  ageGroupFilter: 'ALL' | 'KIDS' | 'YOUTH' | 'ADULTS' | 'SENIORS';
  minAgeYears: string;
  maxAgeYears: string;
  joinDateStart: string;
  joinDateEnd: string;
  baptismDateStart: string;
  baptismDateEnd: string;
  addressState: string;
  addressCity: string;
  addressLine: string;
  addressPostal: string;
  followUpFilter: 'ALL' | 'FOLLOWED_UP' | 'NOT_FOLLOWED_UP';
  givingFilter: 'ALL' | 'HAS_GIVING';
  customFieldFilters: Record<string, string>;
}

export const DEFAULT_MEMBER_ADVANCED_FILTERS: MemberAdvancedFiltersState = {
  searchType: 'ALL',
  quickSegment: 'ALL',
  statusFilter: 'ALL',
  baptismFilter: 'ALL',
  missingContactFilter: 'ALL',
  groupsMode: 'ALL',
  selectedGroupId: 'ALL',
  ministryFilter: 'ALL',
  familyFilter: 'ALL',
  roleFilter: 'ALL',
  genders: [],
  maritalFilter: 'ALL',
  photoFilter: 'ALL',
  birthFilterMode: 'YEARS',
  birthDateFrom: '',
  birthDateTo: '',
  ageGroupFilter: 'ALL',
  minAgeYears: '',
  maxAgeYears: '',
  joinDateStart: '',
  joinDateEnd: '',
  baptismDateStart: '',
  baptismDateEnd: '',
  addressState: '',
  addressCity: '',
  addressLine: '',
  addressPostal: '',
  followUpFilter: 'ALL',
  givingFilter: 'ALL',
  customFieldFilters: {},
};

export function countActiveAdvancedFilters(f: MemberAdvancedFiltersState): number {
  let c = 0;
  if (f.searchType !== 'ALL') c++;
  if (f.quickSegment !== 'ALL') c++;
  if (f.statusFilter !== 'ALL') c++;
  if (f.baptismFilter !== 'ALL') c++;
  if (f.missingContactFilter !== 'ALL') c++;
  if (f.groupsMode !== 'ALL' || f.selectedGroupId !== 'ALL') c++;
  if (f.ministryFilter !== 'ALL') c++;
  if (f.familyFilter !== 'ALL') c++;
  if (f.roleFilter !== 'ALL') c++;
  if (f.genders.length > 0 && f.genders.length < 3) c++;
  if (f.maritalFilter !== 'ALL') c++;
  if (f.photoFilter !== 'ALL') c++;
  if (
    f.birthDateFrom ||
    f.birthDateTo ||
    f.ageGroupFilter !== 'ALL' ||
    f.minAgeYears.trim() ||
    f.maxAgeYears.trim()
  ) {
    c++;
  }
  if (f.joinDateStart || f.joinDateEnd || f.baptismDateStart || f.baptismDateEnd) c++;
  if (
    f.addressState.trim() ||
    f.addressCity.trim() ||
    f.addressLine.trim() ||
    f.addressPostal.trim()
  ) {
    c++;
  }
  if (f.followUpFilter !== 'ALL') c++;
  if (f.givingFilter !== 'ALL') c++;
  Object.values(f.customFieldFilters).forEach(val => {
    if (val && val !== 'ALL') c++;
  });
  return c;
}

export interface SavedMemberSearchPreset {
  id: string;
  name: string;
  filters: MemberAdvancedFiltersState;
  createdAt: string;
}

const SAVED_SEARCHES_KEY = 'cfb_members_saved_searches_v1';

interface MembersAdvancedSearchProps {
  open: boolean;
  onClose: () => void;
  filters: MemberAdvancedFiltersState;
  onChange: (next: MemberAdvancedFiltersState) => void;
  onResetAll: () => void;
  matchCount: number;
  quickCounts: { all: number; bdays: number; annivs: number; upcoming: number };
  statusOptions: Array<{ value: MemberStatus; label: string }>;
  roleOptions: Array<{ value: FamilyRole | ''; label: string }>;
  maritalOptions: Array<{ value: string; label: string }>;
  existingFamilies: string[];
  ministryOptions: Array<{ label: string; kind: string }>;
  groups: ChurchGroup[];
  customFields: CustomMemberFieldDefinition[];
  availableStates: string[];
  availableCities: string[];
}

function ClassicSegmentedToggle<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (val: T) => void;
  options: Array<{ id: T; label: string }>;
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-wrap gap-1 p-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700"
    >
      {options.map(opt => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer flex-1 min-w-fit text-center ${
              active
                ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export const MembersAdvancedSearch: React.FC<MembersAdvancedSearchProps> = ({
  open,
  onClose,
  filters,
  onChange,
  onResetAll,
  matchCount,
  quickCounts,
  statusOptions,
  roleOptions,
  maritalOptions,
  existingFamilies,
  ministryOptions,
  groups,
  customFields,
  availableStates,
  availableCities,
}) => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const dragControls = useDragControls();

  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const persistedScrollTopRef = useRef<number>(0);

  const [filterSearch, setFilterSearch] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
    () =>
      new Set([
        'search_type',
        'status',
        'groups',
        'family',
        'demographics',
        'photo',
        'birthdate',
        'milestones',
        'address',
        'events',
        'custom_fields',
      ])
  );

  const [savedSearches, setSavedSearches] = useState<SavedMemberSearchPreset[]>(
    () => {
      try {
        const raw = localStorage.getItem(SAVED_SEARCHES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {}
      return [];
    }
  );
  const [isSavedMenuOpen, setIsSavedMenuOpen] = useState(false);
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [newSearchName, setNewSearchName] = useState('');

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!open) {
      setIsSavedMenuOpen(false);
      setIsSavingNew(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      if (scrollBodyRef.current && persistedScrollTopRef.current > 0) {
        scrollBodyRef.current.scrollTop = persistedScrollTopRef.current;
      }
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const persistSavedSearches = (next: SavedMemberSearchPreset[]) => {
    setSavedSearches(next);
    try {
      localStorage.setItem(SAVED_SEARCHES_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleSavePreset = () => {
    const trimmed = newSearchName.trim();
    if (!trimmed) return;
    const preset: SavedMemberSearchPreset = {
      id: `ss_${Date.now()}`,
      name: trimmed,
      filters: {
        ...filters,
        genders: [...filters.genders],
        customFieldFilters: { ...filters.customFieldFilters },
      },
      createdAt: new Date().toISOString(),
    };
    persistSavedSearches([preset, ...savedSearches]);
    setNewSearchName('');
    setIsSavingNew(false);
  };

  const toggleSection = (id: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const update = (patch: Partial<MemberAdvancedFiltersState>) => {
    onChange({ ...filters, ...patch });
  };

  const activeCount = useMemo(
    () => countActiveAdvancedFilters(filters),
    [filters]
  );

  const filterableCustomFields = useMemo(
    () =>
      customFields.filter(
        f => f.type === 'CHECKBOX' || f.type === 'DROPDOWN'
      ),
    [customFields]
  );

  const sectionRegistry = useMemo(
    () => [
      {
        id: 'search_type',
        title: 'PEOPLE & CELEBRATIONS',
        keywords: 'search type all children parents birthday anniversary upcoming celebrations segments',
      },
      {
        id: 'status',
        title: 'MEMBERSHIP STATUS & CONTACT',
        keywords: 'status active inactive visitor baptized missing phone email contact',
      },
      {
        id: 'groups',
        title: 'GROUPS & MINISTRY',
        keywords: 'groups ministry title volunteer talent',
      },
      {
        id: 'family',
        title: 'HOUSEHOLD & FAMILY',
        keywords: 'family household role head spouse child',
      },
      {
        id: 'demographics',
        title: 'GENDER & MARITAL',
        keywords: 'gender male female marital single married widowed',
      },
      {
        id: 'photo',
        title: 'PROFILE PHOTO',
        keywords: 'photo picture avatar image',
      },
      {
        id: 'birthdate',
        title: 'BIRTHDATE / AGE',
        keywords: 'birthdate birthday dob age years kids youth adults seniors',
      },
      {
        id: 'milestones',
        title: 'CHURCH MILESTONES',
        keywords: 'joined join date baptism date',
      },
      {
        id: 'address',
        title: 'ADDRESS',
        keywords: 'address state city postal zip pincode',
      },
      {
        id: 'events',
        title: 'FOLLOW-UPS & GIVING',
        keywords: 'follow up events attendance giving offerings',
      },
      ...(filterableCustomFields.length > 0
        ? [
            {
              id: 'custom_fields',
              title: 'MINISTRY & CUSTOM FIELDS',
              keywords: filterableCustomFields
                .map(f => f.name.toLowerCase())
                .join(' '),
            },
          ]
        : []),
    ],
    [filterableCustomFields]
  );

  const matchingSectionIds = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    if (!q) return new Set(sectionRegistry.map(s => s.id));
    return new Set(
      sectionRegistry
        .filter(
          s =>
            s.title.toLowerCase().includes(q) || s.keywords.includes(q)
        )
        .map(s => s.id)
    );
  }, [filterSearch, sectionRegistry]);

  const isSectionOpen = (id: string) =>
    filterSearch.trim() ? true : !collapsedSections.has(id);

  const renderSectionWrapper = (
    id: string,
    title: string,
    badge?: React.ReactNode,
    children?: React.ReactNode
  ) => {
    if (!matchingSectionIds.has(id)) return null;
    const isOpenSection = isSectionOpen(id);
    return (
      <div
        key={id}
        className="border-b border-velaza-100 dark:border-neutral-800 last:border-b-0 pb-3 last:pb-0"
      >
        <button
          type="button"
          onClick={() => toggleSection(id)}
          aria-expanded={isOpenSection}
          className="w-full py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer group"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-velaza-800 dark:text-emerald-400 truncate">
              {title}
            </span>
            {badge}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 group-hover:text-velaza-900 dark:group-hover:text-white shrink-0 transition-transform duration-150 ${
              isOpenSection ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {isOpenSection && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden"
            >
              <div className="pt-2 px-0.5 space-y-2.5">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const toggleGender = (val: 'MALE' | 'FEMALE' | 'UNKNOWN') => {
    const exists = filters.genders.includes(val);
    const next = exists
      ? filters.genders.filter(g => g !== val)
      : [...filters.genders, val];
    update({ genders: next });
  };

  const contentBody = (
    <>
      <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 space-y-2.5 shrink-0">
        {/* Saved Searches Row */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsSavedMenuOpen(v => !v)}
            className="w-full h-9 px-3 rounded-xl bg-velaza-50/80 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:border-velaza-300 dark:hover:border-neutral-600 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <Bookmark className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
              <span className="truncate">Saved Filters</span>
            </span>
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <ClassicCountBadge count={savedSearches.length} tone="neutral" />
              <ChevronDown
                className={`w-3.5 h-3.5 text-velaza-400 transition-transform ${
                  isSavedMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {isSavedMenuOpen && (
            <div className="mt-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-lg p-1.5 space-y-1">
              {savedSearches.length === 0 ? (
                <p className="py-2.5 px-2 text-center text-[11.5px] text-velaza-500 dark:text-neutral-400">
                  No saved filters yet
                </p>
              ) : (
                savedSearches.map(preset => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(preset.filters);
                        setIsSavedMenuOpen(false);
                      }}
                      className="flex-1 min-w-0 text-left text-xs font-medium text-velaza-900 dark:text-white truncate cursor-pointer"
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistSavedSearches(
                          savedSearches.filter(s => s.id !== preset.id)
                        )
                      }
                      aria-label={`Delete ${preset.name}`}
                      className="p-1 rounded text-velaza-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Inline Save Filter Input */}
        <AnimatePresence initial={false}>
          {isSavingNew && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-1.5 pt-0.5">
                <input
                  type="text"
                  value={newSearchName}
                  onChange={e => setNewSearchName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleSavePreset();
                    if (e.key === 'Escape') setIsSavingNew(false);
                  }}
                  placeholder="Name this filter preset..."
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSavePreset}
                  disabled={!newSearchName.trim()}
                  className="h-8 px-3 rounded-lg bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Save
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Find a Filter Search Input */}
        <div className="h-9 px-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 flex items-center gap-2 focus-within:border-velaza-800 dark:focus-within:border-emerald-500 transition-colors">
          <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
          <input
            type="text"
            value={filterSearch}
            onChange={e => setFilterSearch(e.target.value)}
            placeholder="Find a filter — e.g. gender, groups, birthday"
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-xs text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500"
          />
          {filterSearch && (
            <button
              type="button"
              onClick={() => setFilterSearch('')}
              className="text-velaza-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Accordion Filter Body */}
      <div
        ref={scrollBodyRef}
        onScroll={e => {
          persistedScrollTopRef.current = e.currentTarget.scrollTop;
        }}
        className="flex-1 overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar overscroll-contain touch-pan-y"
      >
        {matchingSectionIds.size === 0 ? (
          <div className="py-10 text-center space-y-1.5">
            <p className="text-xs font-semibold text-velaza-900 dark:text-white">
              No matching filter sections
            </p>
            <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Try a different keyword or clear the search box.
            </p>
          </div>
        ) : (
          <>
            {renderSectionWrapper(
              'search_type',
              'PEOPLE & CELEBRATIONS',
              filters.searchType !== 'ALL' || filters.quickSegment !== 'ALL' ? (
                <ClassicCountBadge count={1} tone="neutral" />
              ) : null,
              <>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Audience
                  </p>
                  <ClassicSegmentedToggle
                    ariaLabel="People audience"
                    value={filters.searchType}
                    onChange={v => update({ searchType: v })}
                    options={[
                      { id: 'ALL', label: 'All People' },
                      { id: 'CHILDREN', label: 'Children' },
                      { id: 'PARENTS', label: 'Parents' },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Special Dates
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        {
                          id: 'ALL',
                          label: 'All Members',
                          count: quickCounts.all,
                          icon: Users,
                          tone: 'neutral' as const,
                        },
                        {
                          id: 'BIRTHDAYS_MONTH',
                          label: 'Birthdays This Month',
                          count: quickCounts.bdays,
                          icon: Cake,
                          tone: 'amber' as const,
                        },
                        {
                          id: 'ANNIVERSARIES_MONTH',
                          label: 'Wedding Anniversaries (Month)',
                          count: quickCounts.annivs,
                          icon: Heart,
                          tone: 'red' as const,
                        },
                        {
                          id: 'UPCOMING_30_DAYS',
                          label: 'Birthdays & Annivs (30 Days)',
                          count: quickCounts.upcoming,
                          icon: Sparkles,
                          tone: 'neutral' as const,
                        },
                      ] as const
                    ).map(chip => {
                      const Icon = chip.icon;
                      const active = filters.quickSegment === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => update({ quickSegment: chip.id })}
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 min-w-0 truncate">
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{chip.label}</span>
                          </span>
                          <ClassicCountBadge
                            count={chip.count}
                            tone={active ? 'neutral' : chip.tone}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {renderSectionWrapper(
              'status',
              'MEMBERSHIP STATUS & CONTACT',
              undefined,
              <>
                <CustomSelect
                  label="Membership Status"
                  value={filters.statusFilter}
                  onChange={v => update({ statusFilter: v })}
                  options={[
                    { value: 'ALL', label: 'All Statuses' },
                    ...statusOptions.map(o => ({
                      value: String(o.value),
                      label: o.label,
                    })),
                  ]}
                />
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Baptism
                  </p>
                  <ClassicSegmentedToggle
                    ariaLabel="Baptism status"
                    value={filters.baptismFilter}
                    onChange={v => update({ baptismFilter: v })}
                    options={[
                      { id: 'ALL', label: 'All' },
                      { id: 'BAPTIZED', label: 'Baptized' },
                      { id: 'NOT_BAPTIZED', label: 'Not Yet' },
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Missing Contact Info
                  </p>
                  <ClassicSegmentedToggle
                    ariaLabel="Missing contact info"
                    value={filters.missingContactFilter}
                    onChange={v => update({ missingContactFilter: v })}
                    options={[
                      { id: 'ALL', label: 'Any' },
                      { id: 'NO_PHONE', label: 'No Phone' },
                      { id: 'NO_EMAIL', label: 'No Email' },
                      { id: 'EITHER', label: 'Either' },
                    ]}
                  />
                </div>
              </>
            )}

            {renderSectionWrapper(
              'groups',
              'GROUPS & MINISTRY',
              undefined,
              <>
                <ClassicSegmentedToggle
                  ariaLabel="Groups membership"
                  value={filters.groupsMode}
                  onChange={v =>
                    update({
                      groupsMode: v,
                      selectedGroupId:
                        v === 'NOT_IN_GROUPS' ? 'ALL' : filters.selectedGroupId,
                    })
                  }
                  options={[
                    { id: 'ALL', label: 'All' },
                    { id: 'IN_GROUPS', label: 'In Groups' },
                    { id: 'NOT_IN_GROUPS', label: 'Not in Groups' },
                  ]}
                />
                {filters.groupsMode !== 'NOT_IN_GROUPS' && (
                  <CustomSelect
                    label="Specific Group"
                    value={filters.selectedGroupId}
                    onChange={v => update({ selectedGroupId: v })}
                    options={[
                      { value: 'ALL', label: 'Any Group' },
                      ...groups.map(g => ({ value: g.id, label: g.name })),
                    ]}
                  />
                )}
                <CustomSelect
                  label="Ministry Role / Talent"
                  value={filters.ministryFilter}
                  onChange={v => update({ ministryFilter: v })}
                  options={[
                    { value: 'ALL', label: 'All Ministries & Talents' },
                    ...ministryOptions.map(opt => ({
                      value: opt.label,
                      label: `${opt.label} (${opt.kind})`,
                    })),
                  ]}
                />
              </>
            )}

            {renderSectionWrapper(
              'family',
              'HOUSEHOLD & FAMILY',
              undefined,
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <CustomSelect
                  label="Household"
                  value={filters.familyFilter}
                  onChange={v => update({ familyFilter: v })}
                  options={[
                    { value: 'ALL', label: 'All Households' },
                    ...existingFamilies.map(f => ({ value: f, label: f })),
                  ]}
                />
                <CustomSelect
                  label="Household Relation"
                  value={filters.roleFilter}
                  onChange={v => update({ roleFilter: v })}
                  options={[
                    { value: 'ALL', label: 'All Relations' },
                    ...roleOptions
                      .filter(o => o.value !== '')
                      .map(o => ({ value: String(o.value), label: o.label })),
                  ]}
                />
              </div>
            )}

            {renderSectionWrapper(
              'demographics',
              'GENDER & MARITAL',
              undefined,
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {(
                    [
                      { id: 'MALE', label: 'Male' },
                      { id: 'FEMALE', label: 'Female' },
                      { id: 'UNKNOWN', label: 'Unspecified' },
                    ] as const
                  ).map(opt => {
                    const checked = filters.genders.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleGender(opt.id)}
                        className="inline-flex items-center gap-2 text-xs font-medium text-velaza-900 dark:text-white cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                            checked
                              ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-600 text-white'
                              : 'border-velaza-300 dark:border-neutral-600 bg-white dark:bg-neutral-900'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <CustomSelect
                  label="Marital Status"
                  value={filters.maritalFilter}
                  onChange={v => update({ maritalFilter: v })}
                  options={[
                    { value: 'ALL', label: 'All Marital Statuses' },
                    ...maritalOptions
                      .filter(o => o.value !== '')
                      .map(o => ({ value: String(o.value), label: o.label })),
                  ]}
                />
              </>
            )}

            {renderSectionWrapper(
              'photo',
              'PROFILE PHOTO',
              undefined,
              <ClassicSegmentedToggle
                ariaLabel="Profile photo filter"
                value={filters.photoFilter}
                onChange={v => update({ photoFilter: v })}
                options={[
                  { id: 'ALL', label: 'All' },
                  { id: 'HAS_PHOTO', label: 'With Photo' },
                  { id: 'NO_PHOTO', label: 'No Photo' },
                ]}
              />
            )}

            {renderSectionWrapper(
              'birthdate',
              'BIRTHDATE / AGE',
              undefined,
              <>
                <ClassicSegmentedToggle
                  ariaLabel="Birthdate or age mode"
                  value={filters.birthFilterMode}
                  onChange={v => update({ birthFilterMode: v })}
                  options={[
                    { id: 'YEARS', label: 'Age Group / Years' },
                    { id: 'DATE', label: 'Birthdate Range' },
                  ]}
                />
                {filters.birthFilterMode === 'DATE' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <CustomDatePicker
                      label="From"
                      value={filters.birthDateFrom}
                      onChange={v => update({ birthDateFrom: v })}
                      allowClear
                    />
                    <CustomDatePicker
                      label="To"
                      value={filters.birthDateTo}
                      onChange={v => update({ birthDateTo: v })}
                      allowClear
                    />
                  </div>
                ) : (
                  <>
                    <ClassicSegmentedToggle
                      ariaLabel="Age Group"
                      value={filters.ageGroupFilter}
                      onChange={v => update({ ageGroupFilter: v })}
                      options={[
                        { id: 'ALL', label: 'All' },
                        { id: 'KIDS', label: 'Kids' },
                        { id: 'YOUTH', label: 'Youth' },
                        { id: 'ADULTS', label: 'Adults' },
                        { id: 'SENIORS', label: 'Seniors' },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1">
                          Min Age
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          placeholder="e.g. 18"
                          value={filters.minAgeYears}
                          onChange={e => update({ minAgeYears: e.target.value })}
                          className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white tabular-nums outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1">
                          Max Age
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          placeholder="e.g. 65"
                          value={filters.maxAgeYears}
                          onChange={e => update({ maxAgeYears: e.target.value })}
                          className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white tabular-nums outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}

            {renderSectionWrapper(
              'milestones',
              'CHURCH MILESTONES',
              undefined,
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1.5">
                    Join Date Range
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <CustomDatePicker
                      value={filters.joinDateStart}
                      onChange={v => update({ joinDateStart: v })}
                      placeholder="From"
                      allowClear
                    />
                    <CustomDatePicker
                      value={filters.joinDateEnd}
                      onChange={v => update({ joinDateEnd: v })}
                      placeholder="To"
                      allowClear
                    />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1.5">
                    Baptism Date Range
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <CustomDatePicker
                      value={filters.baptismDateStart}
                      onChange={v => update({ baptismDateStart: v })}
                      placeholder="From"
                      allowClear
                    />
                    <CustomDatePicker
                      value={filters.baptismDateEnd}
                      onChange={v => update({ baptismDateEnd: v })}
                      placeholder="To"
                      allowClear
                    />
                  </div>
                </div>
              </div>
            )}

            {renderSectionWrapper(
              'address',
              'ADDRESS',
              undefined,
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <CustomSelect
                    label="State"
                    value={filters.addressState}
                    onChange={v => update({ addressState: v })}
                    options={[
                      { value: '', label: 'Any State' },
                      ...availableStates.map(s => ({ value: s, label: s })),
                    ]}
                  />
                  <CustomSelect
                    label="City"
                    value={filters.addressCity}
                    onChange={v => update({ addressCity: v })}
                    options={[
                      { value: '', label: 'Any City' },
                      ...availableCities.map(c => ({ value: c, label: c })),
                    ]}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1">
                      Address Line
                    </label>
                    <input
                      type="text"
                      placeholder="Street or area..."
                      value={filters.addressLine}
                      onChange={e => update({ addressLine: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-velaza-600 dark:text-neutral-300 mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      placeholder="PIN / ZIP..."
                      value={filters.addressPostal}
                      onChange={e => update({ addressPostal: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white tabular-nums outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {renderSectionWrapper(
              'events',
              'FOLLOW-UPS & GIVING',
              undefined,
              <>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Follow-Up Status
                  </p>
                  <ClassicSegmentedToggle
                    ariaLabel="Follow-up status"
                    value={filters.followUpFilter}
                    onChange={v => update({ followUpFilter: v })}
                    options={[
                      { id: 'ALL', label: 'All' },
                      { id: 'FOLLOWED_UP', label: 'Followed Up' },
                      { id: 'NOT_FOLLOWED_UP', label: 'Not Followed Up' },
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                    Contributions
                  </p>
                  <ClassicSegmentedToggle
                    ariaLabel="Giving records"
                    value={filters.givingFilter}
                    onChange={v => update({ givingFilter: v })}
                    options={[
                      { id: 'ALL', label: 'All' },
                      { id: 'HAS_GIVING', label: 'Has Giving' },
                    ]}
                  />
                </div>
              </>
            )}

            {filterableCustomFields.length > 0 &&
              renderSectionWrapper(
                'custom_fields',
                'MINISTRY & CUSTOM FIELDS',
                undefined,
                <div className="space-y-2.5">
                  {filterableCustomFields.map(field => {
                    const cur = filters.customFieldFilters[field.id] || 'ALL';
                    if (field.type === 'CHECKBOX') {
                      return (
                        <div key={field.id} className="space-y-1">
                          <p className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                            {field.name}
                          </p>
                          <ClassicSegmentedToggle
                            ariaLabel={field.name}
                            value={cur}
                            onChange={v =>
                              update({
                                customFieldFilters: {
                                  ...filters.customFieldFilters,
                                  [field.id]: v,
                                },
                              })
                            }
                            options={[
                              { id: 'ALL', label: 'All' },
                              { id: 'YES', label: 'Yes' },
                              { id: 'NO', label: 'No' },
                            ]}
                          />
                        </div>
                      );
                    }
                    return (
                      <CustomSelect
                        key={field.id}
                        label={field.name}
                        value={cur}
                        onChange={v =>
                          update({
                            customFieldFilters: {
                              ...filters.customFieldFilters,
                              [field.id]: v,
                            },
                          })
                        }
                        options={[
                          { value: 'ALL', label: `All ${field.name}` },
                          ...(field.options || []).map(opt => ({
                            value: opt,
                            label: opt,
                          })),
                        ]}
                      />
                    );
                  })}
                </div>
              )}
          </>
        )}
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={activeCount === 0}
          onClick={onResetAll}
          className="h-9 px-3 rounded-xl text-xs font-semibold text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          {`Apply (${matchCount} ${matchCount === 1 ? 'Match' : 'Matches'})`}
        </button>
      </div>
    </>
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open &&
        (isMobile ? (
          <div
            data-filter-popover-panel="true"
            className="fixed inset-0 z-[250] flex items-end justify-center no-print"
            onClick={onClose}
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
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.38 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 70 || info.velocity.y > 350) {
                  onClose();
                }
              }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 360, mass: 0.8 }}
              onClick={e => e.stopPropagation()}
              className="relative z-10 w-full max-h-[88dvh] rounded-t-3xl bg-white dark:bg-neutral-900 border-t border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden pb-[max(10px,env(safe-area-inset-bottom))]"
            >
              <div
                onPointerDown={e => dragControls.start(e)}
                className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
              >
                <div className="flex justify-center pt-2.5 pb-1.5">
                  <span className="w-10 h-1 rounded-full bg-velaza-200 dark:bg-neutral-700" />
                </div>
                <div className="px-4 pb-2.5 pt-0.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Filter className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                    <span className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                      Advanced Filter
                    </span>
                    {activeCount > 0 && (
                      <ClassicCountBadge count={activeCount} tone="neutral" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSavingNew(v => !v)}
                    className="h-8 px-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Save Filter</span>
                  </button>
                </div>
              </div>
              {contentBody}
            </motion.div>
          </div>
        ) : (
          <div
            data-filter-popover-panel="true"
            className="fixed inset-0 z-[250] flex justify-end no-print"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/30 dark:bg-black/55 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              onClick={e => e.stopPropagation()}
              className="relative z-10 w-full max-w-[400px] h-full bg-white dark:bg-neutral-900 border-l border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Filter className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                  <span className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                    Advanced Filter
                  </span>
                  {activeCount > 0 && (
                    <ClassicCountBadge count={activeCount} tone="neutral" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSavingNew(v => !v)}
                    className="h-8 px-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bookmark className="w-3 h-3" />
                    <span>Save Filter</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Close Advanced Filter"
                    onClick={onClose}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-velaza-500 hover:text-velaza-900 dark:text-neutral-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {contentBody}
            </motion.aside>
          </div>
        ))}
    </AnimatePresence>,
    document.body
  );
};
