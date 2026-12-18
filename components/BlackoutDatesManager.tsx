import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarOff,
  Plus,
  Search,
  Filter,
  X,
  ArrowLeft,
  Calendar,
  Users,
  Check,
  Edit,
  Trash2,
  Clock,
} from 'lucide-react';
import { BlackoutDateEntry, Member, ChurchTeam } from '../types';
import {
  formatAppDate,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomSelect } from './CustomSelect';
import ActionMenu from './ActionMenu';
import { PageTopActions } from './BulkActionSystem';

const BLACKOUT_STORAGE_KEY = 'cfb_blackout_dates_v1';

const DEFAULT_BLACKOUT_REASONS = [
  'Vacation / Out of Town',
  'Exams / Academic Schedule',
  'Family Celebration',
  'Work / Shift Duty',
  'Medical / Personal Rest',
  'Visiting Another Parish',
];

export const DEFAULT_BLACKOUT_DATES: BlackoutDateEntry[] = [
  {
    id: 'bo_default_1',
    memberId: 'm_1',
    memberName: 'Kevin Thomas',
    startDate: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 86400000 * 6).toISOString().slice(0, 10),
    reason: 'Family Celebration',
    teamIds: ['ALL'],
    recurringPattern: 'NONE',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  },
];

export function loadBlackoutDatesFromStorage(): BlackoutDateEntry[] {
  try {
    const raw = localStorage.getItem(BLACKOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_BLACKOUT_DATES;
}

export function saveBlackoutDatesToStorage(entries: BlackoutDateEntry[]) {
  try {
    localStorage.setItem(BLACKOUT_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function getMemberBlackoutConflict(
  memberId: string | undefined,
  memberName: string | undefined,
  dateIso: string | undefined,
  entries?: BlackoutDateEntry[]
): BlackoutDateEntry | null {
  if (!dateIso) return null;
  const list = (entries || loadBlackoutDatesFromStorage()).filter(
    e => !e.isArchived && e.status !== 'ARCHIVED'
  );
  const targetDate = dateIso.slice(0, 10);
  for (const item of list) {
    const matchesMember =
      (memberId && item.memberId === memberId) ||
      (memberName &&
        item.memberName.trim().toLowerCase() === memberName.trim().toLowerCase());
    if (!matchesMember) continue;
    const start = (item.startDate || '').slice(0, 10);
    const end = (item.endDate || item.startDate || '').slice(0, 10);
    if (start && end && targetDate >= start && targetDate <= end) {
      return item;
    }
  }
  return null;
}

interface BlackoutDatesManagerProps {
  members: Member[];
  teams?: ChurchTeam[];
  blackoutDates?: BlackoutDateEntry[];
  onSaveBlackoutDates?: (next: BlackoutDateEntry[]) => void;
  records?: BlackoutDateEntry[];
  onSaveRecords?: (next: BlackoutDateEntry[]) => void;
  initialMemberId?: string | null;
  initialOpenForm?: boolean;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
}

export const BlackoutDatesManager: React.FC<BlackoutDatesManagerProps> = ({
  members,
  teams = [],
  blackoutDates,
  onSaveBlackoutDates,
  records,
  onSaveRecords,
  initialMemberId,
  initialOpenForm,
  returnToMemberName,
  onReturnToMemberProfile,
}) => {
  const [localEntries, setLocalEntries] = useState<BlackoutDateEntry[]>(() =>
    loadBlackoutDatesFromStorage()
  );

  const effectivePropEntries = blackoutDates ?? records;

  const entries = useMemo(() => {
    const source = effectivePropEntries ?? localEntries;
    return source.filter(e => !e.isArchived);
  }, [effectivePropEntries, localEntries]);

  const persistEntries = (nextAll: BlackoutDateEntry[]) => {
    setLocalEntries(nextAll);
    saveBlackoutDatesToStorage(nextAll);
    onSaveBlackoutDates?.(nextAll);
    onSaveRecords?.(nextAll);
  };

  // Header & filter states
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('ALL');
  const [timeScopeFilter, setTimeScopeFilter] = useState<'UPCOMING' | 'ALL' | 'PAST'>('UPCOMING');
  const [dateFromFilter, setDateFromFilter] = useState<string>('');
  const [dateToFilter, setDateToFilter] = useState<string>('');
  const [displayViewMode, setDisplayViewMode] = useState<'LIST' | 'CARDS'>('LIST');

  const activeFilterCount =
    (selectedTeamFilter !== 'ALL' ? 1 : 0) +
    (timeScopeFilter !== 'UPCOMING' ? 1 : 0) +
    (dateFromFilter ? 1 : 0) +
    (dateToFilter ? 1 : 0);

  const resetAllFilters = () => {
    setSelectedTeamFilter('ALL');
    setTimeScopeFilter('UPCOMING');
    setDateFromFilter('');
    setDateToFilter('');
  };

  // Inline full-screen workspace state
  const [workspaceMode, setWorkspaceMode] = useState<'LIST' | 'FORM'>('LIST');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [memberSearchText, setMemberSearchText] = useState('');
  const [isMemberDropdownOpen, setIsMemberDropdownOpen] = useState(false);
  const memberDropdownRef = useRef<HTMLDivElement | null>(null);

  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [reason, setReason] = useState(DEFAULT_BLACKOUT_REASONS[0]);
  const [reasonPreset, setReasonPreset] = useState<string>(DEFAULT_BLACKOUT_REASONS[0]);
  const [quickDatePreset, setQuickDatePreset] = useState<string>('THIS_SUNDAY');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>(['ALL']);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        memberDropdownRef.current &&
        !memberDropdownRef.current.contains(e.target as Node)
      ) {
        setIsMemberDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const activeTeams = useMemo(
    () => teams.filter(t => !t.isArchived),
    [teams]
  );

  const filteredMembersForPicker = useMemo(() => {
    const q = memberSearchText.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 40);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q) ||
          (m.role || '').toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [activeMembers, memberSearchText]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter(entry => {
        if (timeScopeFilter === 'UPCOMING' && entry.endDate < todayIso) {
          return false;
        }
        if (timeScopeFilter === 'PAST' && entry.endDate >= todayIso) {
          return false;
        }
        if (dateFromFilter && entry.endDate < dateFromFilter) {
          return false;
        }
        if (dateToFilter && entry.startDate > dateToFilter) {
          return false;
        }
        if (selectedTeamFilter !== 'ALL') {
          const appliesToAll =
            !entry.teamIds ||
            entry.teamIds.length === 0 ||
            entry.teamIds.includes('ALL');
          if (!appliesToAll && !entry.teamIds?.includes(selectedTeamFilter)) {
            return false;
          }
        }
        if (!q) return true;
        return (
          entry.memberName.toLowerCase().includes(q) ||
          (entry.reason || '').toLowerCase().includes(q) ||
          entry.startDate.includes(q) ||
          entry.endDate.includes(q)
        );
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [entries, searchQuery, selectedTeamFilter, timeScopeFilter, dateFromFilter, dateToFilter, todayIso]);

  const getNextSundayIso = (weeksAhead = 0) => {
    const d = new Date();
    const diff = (7 - d.getDay()) % 7;
    d.setDate(d.getDate() + diff + weeksAhead * 7);
    return d.toISOString().slice(0, 10);
  };

  const getNextSaturdayIso = () => {
    const d = new Date();
    const diff = (6 - d.getDay() + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    return d.toISOString().slice(0, 10);
  };

  const applyQuickDatePreset = (presetKey: string) => {
    setQuickDatePreset(presetKey);
    if (presetKey === 'THIS_SUNDAY') {
      const s = getNextSundayIso(0);
      setStartDate(s);
      setEndDate(s);
    } else if (presetKey === 'NEXT_SATURDAY') {
      const s = getNextSaturdayIso();
      setStartDate(s);
      setEndDate(s);
    } else if (presetKey === 'NEXT_SUNDAY') {
      const s = getNextSundayIso(1);
      setStartDate(s);
      setEndDate(s);
    } else if (presetKey === 'TWO_WEEKS') {
      const s = getNextSundayIso(0);
      const e = getNextSundayIso(1);
      setStartDate(s);
      setEndDate(e);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    const defaultMem =
      (initialMemberId ? activeMembers.find(m => m.id === initialMemberId) : undefined) ||
      activeMembers[0];
    setSelectedMemberId(defaultMem?.id || '');
    setMemberSearchText(defaultMem?.name || '');
    const nextSun = getNextSundayIso(0);
    setStartDate(nextSun);
    setEndDate(nextSun);
    setQuickDatePreset('THIS_SUNDAY');
    setReason(DEFAULT_BLACKOUT_REASONS[0]);
    setReasonPreset(DEFAULT_BLACKOUT_REASONS[0]);
    setSelectedTeamIds(['ALL']);
    setWorkspaceMode('FORM');
  };

  useEffect(() => {
    if (initialMemberId) {
      const mem = activeMembers.find(m => m.id === initialMemberId);
      if (mem) {
        setSelectedMemberId(mem.id);
        setMemberSearchText(mem.name);
      }
      if (initialOpenForm) {
        setWorkspaceMode('FORM');
      }
    }
  }, [initialMemberId, initialOpenForm, activeMembers]);

  const handleOpenEdit = (item: BlackoutDateEntry) => {
    setEditingId(item.id);
    setSelectedMemberId(item.memberId);
    setMemberSearchText(item.memberName);
    setStartDate(item.startDate);
    setEndDate(item.endDate || item.startDate);
    const existingReason = item.reason || '';
    setReason(existingReason);
    setReasonPreset(
      DEFAULT_BLACKOUT_REASONS.includes(existingReason) ? existingReason : 'OTHER'
    );
    setSelectedTeamIds(
      item.teamIds && item.teamIds.length > 0 ? item.teamIds : ['ALL']
    );
    setWorkspaceMode('FORM');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedMember = activeMembers.find(m => m.id === selectedMemberId);
    const finalName = (matchedMember?.name || memberSearchText).trim();
    if (!finalName || !startDate) return;

    const normalizedEnd = endDate && endDate >= startDate ? endDate : startDate;
    const allRaw = blackoutDates ?? localEntries;

    if (editingId) {
      const updated = allRaw.map(item =>
        item.id === editingId
          ? {
              ...item,
              memberId: matchedMember?.id || selectedMemberId || `mem_${Date.now()}`,
              memberName: finalName,
              startDate,
              endDate: normalizedEnd,
              reason: reason.trim() || 'Unavailable',
              teamIds: selectedTeamIds.length > 0 ? selectedTeamIds : ['ALL'],
            }
          : item
      );
      persistEntries(updated);
    } else {
      const newEntry: BlackoutDateEntry = {
        id: `bo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        memberId: matchedMember?.id || selectedMemberId || `mem_${Date.now()}`,
        memberName: finalName,
        startDate,
        endDate: normalizedEnd,
        reason: reason.trim() || 'Unavailable',
        teamIds: selectedTeamIds.length > 0 ? selectedTeamIds : ['ALL'],
        recurringPattern: 'NONE',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      };
      persistEntries([newEntry, ...allRaw]);
    }
    setWorkspaceMode('LIST');
  };

  const handleDeleteEntry = (id: string) => {
    const allRaw = blackoutDates ?? localEntries;
    persistEntries(allRaw.filter(item => item.id !== id));
  };

  const handleArchiveEntry = (id: string) => {
    const allRaw = blackoutDates ?? localEntries;
    persistEntries(
      allRaw.map(item =>
        item.id === id
          ? { ...item, isArchived: true, status: 'ARCHIVED' as const }
          : item
      )
    );
  };

  if (workspaceMode === 'FORM') {
    return (
      <div className="space-y-5 pb-24 animate-fade-in">
        <div className="flex items-center gap-3 flex-wrap">
          {onReturnToMemberProfile ? (
            <button
              type="button"
              onClick={onReturnToMemberProfile}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                Back to {returnToMemberName || 'Member'}&apos;s Volunteering
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setWorkspaceMode('LIST')}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Blockout Dates</span>
            </button>
          )}
          <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
            {editingId ? 'Edit Blockout Date' : 'Add Blockout Date'}
          </h2>
        </div>

        <form
          onSubmit={handleSaveForm}
          data-skip-global-confirm="true"
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 space-y-5 shadow-xs max-w-3xl"
        >
          {/* Volunteer / Member Searchable Picker */}
          <div ref={memberDropdownRef} className="relative">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400 mb-2">
              VOLUNTEER DETAILS
            </p>
            <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
              Volunteer / Team Member *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={memberSearchText}
                onFocus={() => setIsMemberDropdownOpen(true)}
                onChange={e => {
                  setMemberSearchText(e.target.value);
                  setIsMemberDropdownOpen(true);
                }}
                placeholder="Type or select volunteer name..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              {memberSearchText && (
                <button
                  type="button"
                  onClick={() => {
                    setMemberSearchText('');
                    setSelectedMemberId('');
                    setIsMemberDropdownOpen(true);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {isMemberDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 max-h-60 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                {filteredMembersForPicker.map(m => {
                  const isSelected = m.id === selectedMemberId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMemberId(m.id);
                        setMemberSearchText(m.name);
                        setIsMemberDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                            m.name
                          )}`}
                        >
                          {getMemberInitials(m.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {m.name}
                          </p>
                          {m.mobile && (
                            <p className="text-[10px] text-velaza-500 dark:text-neutral-400 font-mono">
                              {m.mobile}
                            </p>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
                {filteredMembersForPicker.length === 0 && (
                  <p className="py-3 px-3 text-xs text-velaza-500">
                    No matching member found. "{memberSearchText}" will be saved directly.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Quick Sunday / Date Range Presets */}
          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400 shrink-0">
                UNAVAILABLE DATES *
              </label>

              {/* Mobile Dropdown for Quick Date Presets */}
              <div className="sm:hidden w-44">
                <CustomSelect
                  value={quickDatePreset}
                  onChange={applyQuickDatePreset}
                  options={[
                    { value: 'THIS_SUNDAY', label: 'This Sunday' },
                    { value: 'NEXT_SATURDAY', label: 'Next Saturday' },
                    { value: 'NEXT_SUNDAY', label: 'Next Sunday' },
                    { value: 'TWO_WEEKS', label: '2 Weeks' },
                  ]}
                />
              </div>

              {/* Desktop Single-Line Quick Date Buttons */}
              <div className="hidden sm:flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                {[
                  { key: 'THIS_SUNDAY', label: 'This Sunday' },
                  { key: 'NEXT_SATURDAY', label: 'Next Saturday' },
                  { key: 'NEXT_SUNDAY', label: 'Next Sunday' },
                  { key: 'TWO_WEEKS', label: '2 Weeks' },
                ].map(preset => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyQuickDatePreset(preset.key)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      quickDatePreset === preset.key
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                        : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:border-emerald-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                  From Date
                </span>
                <CustomDatePicker
                  value={startDate}
                  onChange={val => {
                    setStartDate(val);
                    if (endDate < val) setEndDate(val);
                  }}
                />
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                  To Date
                </span>
                <CustomDatePicker
                  value={endDate}
                  onChange={val => setEndDate(val < startDate ? startDate : val)}
                />
              </div>
            </div>
          </div>

          {/* Serving Teams Scope */}
          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
            <label className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400 mb-2">
              SERVING TEAMS SCOPE
            </label>

            {/* Mobile CustomSelect Dropdown for Serving Teams */}
            <div className="sm:hidden">
              <CustomSelect
                value={
                  selectedTeamIds.includes('ALL')
                    ? 'ALL'
                    : selectedTeamIds[0] || 'ALL'
                }
                onChange={val => {
                  if (val === 'ALL') {
                    setSelectedTeamIds(['ALL']);
                  } else {
                    setSelectedTeamIds([val]);
                  }
                }}
                options={[
                  { value: 'ALL', label: 'All Serving Teams' },
                  ...activeTeams.map(t => ({
                    value: t.id,
                    label: t.name,
                  })),
                ]}
              />
            </div>

            {/* Desktop Pills with Team Icons */}
            <div className="hidden sm:flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTeamIds(['ALL'])}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  selectedTeamIds.includes('ALL')
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>All Serving Teams</span>
              </button>
              {activeTeams.map(team => {
                const checked =
                  !selectedTeamIds.includes('ALL') &&
                  selectedTeamIds.includes(team.id);
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => {
                      setSelectedTeamIds(prev => {
                        const withoutAll = prev.filter(id => id !== 'ALL');
                        if (withoutAll.includes(team.id)) {
                          const next = withoutAll.filter(id => id !== team.id);
                          return next.length === 0 ? ['ALL'] : next;
                        }
                        return [...withoutAll, team.id];
                      });
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      checked
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 opacity-80" />
                    <span>{team.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reason / Note */}
          <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
            <label className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400 mb-2">
              REASON (OPTIONAL)
            </label>

            {/* Mobile CustomSelect Dropdown for Reason */}
            <div className="sm:hidden mb-2">
              <CustomSelect
                value={reasonPreset}
                onChange={val => {
                  setReasonPreset(val);
                  if (val !== 'OTHER') {
                    setReason(val);
                  } else if (DEFAULT_BLACKOUT_REASONS.includes(reason)) {
                    setReason('');
                  }
                }}
                options={[
                  ...DEFAULT_BLACKOUT_REASONS.map(r => ({
                    value: r,
                    label: r,
                  })),
                  { value: 'OTHER', label: 'Other (Specify Reason)' },
                ]}
              />
            </div>

            {/* Desktop Reason Pills + Other */}
            <div className="hidden sm:flex flex-wrap gap-1.5 mb-2">
              {DEFAULT_BLACKOUT_REASONS.map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setReasonPreset(r);
                    setReason(r);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    reasonPreset === r && reason === r
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                  }`}
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setReasonPreset('OTHER');
                  if (DEFAULT_BLACKOUT_REASONS.includes(reason)) {
                    setReason('');
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  reasonPreset === 'OTHER'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                }`}
              >
                Other
              </button>
            </div>

            {reasonPreset === 'OTHER' && (
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Type custom reason (e.g., Family function, Out of station)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
              />
            )}
          </div>

          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (onReturnToMemberProfile) {
                  onReturnToMemberProfile();
                } else {
                  setWorkspaceMode('LIST');
                }
              }}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {editingId ? 'Update Blockout Date' : 'Save Blockout Date'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
      {onReturnToMemberProfile && (
        <div className="flex items-center justify-between gap-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl px-4 py-2.5">
          <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
            Viewing Blockout Dates for {returnToMemberName || 'Member'}
          </span>
          <button
            type="button"
            onClick={onReturnToMemberProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {returnToMemberName || 'Member'}&apos;s Profile</span>
          </button>
        </div>
      )}

      {/* Standardized Outside Page Header (hidden on mobile/tablet where App.tsx renders top header) */}
      <div className="hidden xl:flex items-center justify-between gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
          Blockout Dates
        </h2>

        <PageTopActions
          includeThreeDotMenu
          mobileSections={[
            {
              id: 'blockout-filters',
              title: 'Filter Blockout Dates',
              icon: Filter,
              badge: activeFilterCount > 0 ? String(activeFilterCount) : undefined,
              defaultExpanded: false,
              content: (
                <div className="space-y-2.5 pt-1" data-keep-menu-open="true">
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                      Time Window
                    </span>
                    <CustomSelect
                      value={timeScopeFilter}
                      onChange={val =>
                        setTimeScopeFilter(val as 'UPCOMING' | 'ALL' | 'PAST')
                      }
                      options={[
                        { value: 'UPCOMING', label: 'Upcoming' },
                        { value: 'ALL', label: 'All Dates' },
                        { value: 'PAST', label: 'Past Dates' },
                      ]}
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                      Serving Team
                    </span>
                    <CustomSelect
                      value={selectedTeamFilter}
                      onChange={setSelectedTeamFilter}
                      options={[
                        { value: 'ALL', label: 'All Teams' },
                        ...activeTeams.map(t => ({ value: t.id, label: t.name })),
                      ]}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                        From Date
                      </span>
                      <input
                        type="date"
                        value={dateFromFilter}
                        onChange={e => setDateFromFilter(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                        To Date
                      </span>
                      <input
                        type="date"
                        value={dateToFilter}
                        onChange={e => setDateToFilter(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white"
                      />
                    </div>
                  </div>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="w-full py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        >
          {/* Search Icon Button */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(prev => !prev)}
            title="Search Blockout Dates"
            aria-label="Search Blockout Dates"
            className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isSearchOpen || searchQuery
                ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
          </button>

          {/* Filter Trigger Button (Works on Desktop & Mobile) */}
          <button
            type="button"
            onClick={() => setIsFilterPanelOpen(prev => !prev)}
            title="Filter Blockout Dates"
            aria-label="Filter Blockout Dates"
            data-mobile-label="Filter"
            data-mobile-skip-overflow="true"
            className={`h-9 px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              isFilterPanelOpen || activeFilterCount > 0
                ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5 shrink-0" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-black tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={handleOpenCreate}
            data-mobile-label="Add Blockout Date"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-2xs cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Blockout Date</span>
          </button>
        </PageTopActions>
      </div>

      {/* Collapsible Search Input Bar */}
      {isSearchOpen && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs animate-fade-in">
          <Search className="w-4 h-4 text-velaza-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search volunteer name, reason, or date..."
            className="w-full bg-transparent text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Responsive Filter Panel (Works on Desktop, Tablet & Mobile) */}
      {isFilterPanelOpen && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 sm:p-4 shadow-sm animate-fade-in space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-velaza-900 dark:text-white inline-flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-emerald-600" />
              <span>Filter Blockout Dates</span>
            </span>
            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Reset All
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFilterPanelOpen(false)}
                className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-1">
                Time Scope
              </label>
              <CustomSelect
                value={timeScopeFilter}
                onChange={val =>
                  setTimeScopeFilter(val as 'UPCOMING' | 'ALL' | 'PAST')
                }
                options={[
                  { value: 'UPCOMING', label: 'Upcoming' },
                  { value: 'ALL', label: 'All Dates' },
                  { value: 'PAST', label: 'Past Dates' },
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-1">
                Serving Team
              </label>
              <CustomSelect
                value={selectedTeamFilter}
                onChange={setSelectedTeamFilter}
                options={[
                  { value: 'ALL', label: 'All Teams' },
                  ...activeTeams.map(t => ({ value: t.id, label: t.name })),
                ]}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={dateFromFilter}
                onChange={e => setDateFromFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-neutral-400 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={dateToFilter}
                onChange={e => setDateToFilter(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Blockout Date List */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CalendarOff className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-velaza-900 dark:text-white">
            No blockout dates registered
          </p>
          <p className="text-xs text-velaza-500 dark:text-neutral-400 max-w-md mx-auto">
            Volunteers can register unavailable dates in advance so Service Setlist and Team schedules automatically avoid scheduling conflicts.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Blockout Date</span>
          </button>
        </div>
      ) : displayViewMode === 'LIST' ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-800/60 text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  <th className="py-3 px-4">Volunteer</th>
                  <th className="py-3 px-4">Blockout Dates</th>
                  <th className="py-3 px-4">Serving Teams</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs sm:text-sm">
                {filteredEntries.map(entry => {
                  const isSingleDay =
                    !entry.endDate || entry.endDate === entry.startDate;
                  const teamLabels =
                    !entry.teamIds ||
                    entry.teamIds.length === 0 ||
                    entry.teamIds.includes('ALL')
                      ? 'All Serving Teams'
                      : entry.teamIds
                          .map(
                            id =>
                              activeTeams.find(t => t.id === id)?.name || 'Team'
                          )
                          .join(', ');
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                              entry.memberName
                            )}`}
                          >
                            {getMemberInitials(entry.memberName)}
                          </div>
                          <span className="font-bold text-velaza-900 dark:text-white truncate">
                            {entry.memberName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap tabular-nums">
                        {isSingleDay
                          ? formatAppDate(entry.startDate)
                          : `${formatAppDate(entry.startDate)} – ${formatAppDate(
                              entry.endDate
                            )}`}
                      </td>
                      <td className="py-3 px-4 text-velaza-700 dark:text-neutral-300 font-semibold">
                        {teamLabels}
                      </td>
                      <td className="py-3 px-4 text-velaza-600 dark:text-neutral-400">
                        {entry.reason || 'Unavailable'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <ActionMenu
                          items={[
                            {
                              label: 'Edit Blockout Date',
                              icon: Edit,
                              onClick: () => handleOpenEdit(entry),
                            },
                            {
                              label: 'Archive',
                              icon: Clock,
                              onClick: () => handleArchiveEntry(entry.id),
                            },
                            {
                              label: 'Delete',
                              icon: Trash2,
                              variant: 'danger',
                              onClick: () => handleDeleteEntry(entry.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredEntries.map(entry => {
            const isSingleDay =
              !entry.endDate || entry.endDate === entry.startDate;
            const teamLabels =
              !entry.teamIds ||
              entry.teamIds.length === 0 ||
              entry.teamIds.includes('ALL')
                ? 'All Serving Teams'
                : entry.teamIds
                    .map(
                      id => activeTeams.find(t => t.id === id)?.name || 'Team'
                    )
                    .join(', ');

            return (
              <div
                key={entry.id}
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3 shadow-2xs hover:border-velaza-300 dark:hover:border-neutral-700 transition-all"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                        entry.memberName
                      )}`}
                    >
                      {getMemberInitials(entry.memberName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                        {entry.memberName}
                      </p>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                        {entry.reason || 'Unavailable'} · {teamLabels}
                      </p>
                    </div>
                  </div>

                  <ActionMenu
                    items={[
                      {
                        label: 'Edit Blockout Date',
                        icon: Edit,
                        onClick: () => handleOpenEdit(entry),
                      },
                      {
                        label: 'Archive',
                        icon: Clock,
                        onClick: () => handleArchiveEntry(entry.id),
                      },
                      {
                        label: 'Delete',
                        icon: Trash2,
                        variant: 'danger',
                        onClick: () => handleDeleteEntry(entry.id),
                      },
                    ]}
                  />
                </div>

                <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isSingleDay
                        ? formatAppDate(entry.startDate)
                        : `${formatAppDate(entry.startDate)} – ${formatAppDate(
                            entry.endDate
                          )}`}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                    {isSingleDay ? '1 day' : 'Date range'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile Bottom-Right Floating + Button */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="sm:hidden fixed bottom-20 right-4 z-40 no-print">
            <button
              type="button"
              onClick={handleOpenCreate}
              title="Add Blockout Date"
              aria-label="Add Blockout Date"
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform hover:scale-105 active:scale-95 touch-manipulation cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};

export default BlackoutDatesManager;
