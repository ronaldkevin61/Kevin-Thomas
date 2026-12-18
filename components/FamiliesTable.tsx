import React, { useState, useRef, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  GripVertical,
  ChevronDown,
  Home,
  Search,
  UserPlus,
  Archive,
  ArchiveRestore,
  User,
  Edit,
  Users,
  Phone,
  Mail,
} from 'lucide-react';
import {
  Member,
  MemberStatus,
  FamilyRole,
} from '../types';
import {
  ColumnOption,
  ColumnOrderConstraints,
  enforceColumnConstraints,
  reorderColumnIds,
} from './ColumnSelector';
import {
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicColorBadge,
  ClassicStatusBadge,
} from './StandardUIControls';
import ActionMenu from './ActionMenu';
import ListPagination from './ListPagination';
import { ClassicRowCheckbox, ClassicStatusTone } from './MembersTable';

export interface FamilyTableRowGroup {
  key: string;
  familyTitle: string;
  isNamedFamily: boolean;
  members: Member[];
  headMember: Member;
  householdStatus: MemberStatus;
  primaryPhone: string;
  primaryEmail: string;
  primaryAddress: string;
}

export const FAMILY_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Family', required: true },
  { id: 'head', label: 'Head of House' },
  { id: 'household', label: 'Household' },
  { id: 'status', label: 'Status' },
  { id: 'address', label: 'Address' },
  { id: 'phone', label: 'Phone' },
  { id: 'email', label: 'Email' },
  { id: 'options', label: 'Actions', required: true },
];

export const FAMILIES_COLUMN_CONSTRAINTS: ColumnOrderConstraints = {
  pinnedFirst: ['name'],
  pinnedLast: ['options'],
  requiredIds: ['name', 'options'],
};

const FAMILY_COLUMN_HEADER_LABELS: Record<string, string> = {
  name: 'FAMILY',
  head: 'HEAD OF HOUSE',
  household: 'HOUSEHOLD',
  status: 'STATUS',
  address: 'ADDRESS',
  phone: 'PHONE',
  email: 'EMAIL',
  options: 'ACTIONS',
};

export interface FamilyTableSortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export interface FamiliesTableProps {
  families: FamilyTableRowGroup[];
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  columns: ColumnOption[];
  visibleColumns: string[];
  onChangeColumns: (next: string[]) => void;
  storageKey: string;
  sortConfig: FamilyTableSortConfig | null;
  onSortChange: (colId: string) => void;
  selectedMemberIds: Set<string>;
  onToggleFamilySelection: (group: FamilyTableRowGroup) => void;
  onToggleAllFamilies: () => void;
  isAllFamiliesSelected: boolean;
  isPartiallySelectedFamilies: boolean;
  expandedKeys: Set<string>;
  onToggleExpand: (key: string) => void;
  onOpenMemberProfile: (member: Member, tab?: 'OVERVIEW' | 'GIVING' | 'EMAIL') => void;
  onEditMember: (member: Member) => void;
  onChangeMemberHousehold: (member: Member) => void;
  onToggleArchiveMember: (member: Member) => void;
  onAddExistingToFamily: (group: FamilyTableRowGroup) => void;
  onCreateNewInFamily: (group: FamilyTableRowGroup) => void;
  onArchiveFamily: (group: FamilyTableRowGroup) => void;
  statusMeta: Record<MemberStatus, { label: string; badgeClass: string }>;
  familyRoleLabels: Record<FamilyRole, string>;
  getMemberStatusTone: (status?: string) => ClassicStatusTone;
}

export const FamiliesTable: React.FC<FamiliesTableProps> = ({
  families,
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
  selectedMemberIds,
  onToggleFamilySelection,
  onToggleAllFamilies,
  isAllFamiliesSelected,
  isPartiallySelectedFamilies,
  expandedKeys,
  onToggleExpand,
  onOpenMemberProfile,
  onEditMember,
  onChangeMemberHousehold,
  onToggleArchiveMember,
  onAddExistingToFamily,
  onCreateNewInFamily,
  onArchiveFamily,
  statusMeta,
  familyRoleLabels,
  getMemberStatusTone,
}) => {
  const [armedHeaderColId, setArmedHeaderColId] = useState<string | null>(null);
  const [headerDragId, setHeaderDragId] = useState<string | null>(null);
  const [headerDragOverId, setHeaderDragOverId] = useState<string | null>(null);
  const allowHeaderDragRef = useRef(false);

  const normalizedVisibleColumns = useMemo(
    () =>
      enforceColumnConstraints(
        visibleColumns,
        FAMILIES_COLUMN_CONSTRAINTS,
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

  const renderFamilyActionsMenu = (group: FamilyTableRowGroup) => {
    const primaryMember = group.headMember || group.members[0];
    return (
      <ActionMenu
        align="right"
        items={[
          {
            label: 'Add Existing Person',
            icon: Search,
            onClick: () => onAddExistingToFamily(group),
          },
          {
            label: 'Create New Person',
            icon: UserPlus,
            onClick: () => onCreateNewInFamily(group),
          },
          ...(primaryMember
            ? [
                {
                  label: 'View Household',
                  icon: Home,
                  onClick: () => onOpenMemberProfile(primaryMember, 'OVERVIEW'),
                },
              ]
            : []),
          {
            label: 'Archive Family',
            icon: Archive,
            variant: 'danger',
            onClick: () => onArchiveFamily(group),
          },
        ]}
      />
    );
  };

  const renderExpandedMembersPanel = (group: FamilyTableRowGroup) => {
    const primaryMember = group.headMember || group.members[0];
    return (
      <div className="space-y-2.5">
        <div className="rounded-xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
          {group.members.map(m => {
            const statusKey = m.membershipStatus || 'ACTIVE';
            const mStatus = statusMeta[statusKey] || statusMeta.ACTIVE;
            const mPhone = (m.mobile || '').trim();
            const mEmail = (m.email || '').trim();
            const relationLabel = m.familyRole
              ? familyRoleLabels[m.familyRole] || m.familyRole
              : 'Household Member';

            return (
              <div
                key={m.id}
                onClick={() => onOpenMemberProfile(m, 'OVERVIEW')}
                className="px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <ClassicAvatar src={m.photoUrl} name={m.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-[13px] text-velaza-900 dark:text-white truncate">
                        {m.name}
                      </span>
                      <span className="text-xs text-velaza-500 dark:text-neutral-400">
                        {relationLabel}
                      </span>
                    </div>
                    {(mPhone || mEmail) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5 text-[11.5px] text-velaza-500 dark:text-neutral-400">
                        {mPhone && (
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{mPhone}</span>
                          </span>
                        )}
                        {mEmail && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                            <Mail className="w-3 h-3 shrink-0" />
                            <span className="truncate">{mEmail}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={e => e.stopPropagation()}
                >
                  <ClassicStatusBadge
                    label={mStatus.label}
                    tone={getMemberStatusTone(statusKey)}
                  />
                  <ActionMenu
                    align="right"
                    items={[
                      {
                        label: 'View Profile',
                        icon: User,
                        onClick: () => onOpenMemberProfile(m, 'OVERVIEW'),
                      },
                      {
                        label: 'Edit Member',
                        icon: Edit,
                        onClick: () => onEditMember(m),
                      },
                      {
                        label: 'Change Household',
                        icon: Users,
                        onClick: () => onChangeMemberHousehold(m),
                      },
                      {
                        label: m.isArchived ? 'Restore' : 'Archive',
                        icon: m.isArchived ? ArchiveRestore : Archive,
                        variant: m.isArchived ? 'default' : 'danger',
                        onClick: () => onToggleArchiveMember(m),
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAddExistingToFamily(group)}
              className="h-8 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Add Existing Person</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateNewInFamily(group)}
              className="h-8 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create New Person</span>
            </button>
          </div>

          {primaryMember && (
            <button
              type="button"
              onClick={() => onOpenMemberProfile(primaryMember, 'OVERVIEW')}
              className="h-8 px-3 rounded-xl text-xs font-semibold text-velaza-800 dark:text-emerald-400 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              View Household →
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 animate-fade-in">
      {/* Desktop / Tablet Expandable Table (>= md) */}
      <div className="hidden md:block bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full table-auto text-left border-collapse">
            <thead>
              <tr className="bg-velaza-50/90 dark:bg-neutral-950/70 border-b border-velaza-100 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-400">
                <th className="w-10 px-3.5 py-3 text-center align-middle">
                  <span
                    title={
                      isAllFamiliesSelected
                        ? 'Clear selection'
                        : 'Select all filtered families'
                    }
                    className="inline-flex items-center justify-center"
                  >
                    <ClassicRowCheckbox
                      checked={isAllFamiliesSelected}
                      indeterminate={isPartiallySelectedFamilies}
                      onChange={onToggleAllFamilies}
                      ariaLabel="Select all families"
                    />
                  </span>
                </th>

                {normalizedVisibleColumns.map(colId => {
                  const isFirstCol = colId === 'name';
                  const isActions = colId === 'options';
                  const isLocked = isFirstCol || isActions;
                  const isSorted = !isActions && sortConfig?.key === colId;
                  const isDragTarget =
                    !isLocked &&
                    headerDragOverId === colId &&
                    headerDragId !== colId;
                  const label =
                    FAMILY_COLUMN_HEADER_LABELS[colId] || colId.toUpperCase();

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
                            FAMILIES_COLUMN_CONSTRAINTS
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
              {families.map(group => {
                const isExpanded = expandedKeys.has(group.key);
                const selectedCountInFamily = group.members.filter(m =>
                  selectedMemberIds.has(m.id)
                ).length;
                const isSelected =
                  group.members.length > 0 &&
                  selectedCountInFamily === group.members.length;
                const isPartial =
                  selectedCountInFamily > 0 &&
                  selectedCountInFamily < group.members.length;

                const hStatusKey = group.householdStatus || 'ACTIVE';
                const hStatusObj = statusMeta[hStatusKey] || statusMeta.ACTIVE;
                const headRole = group.headMember?.familyRole
                  ? familyRoleLabels[group.headMember.familyRole] ||
                    group.headMember.familyRole
                  : 'Household';
                const isMarkedHead =
                  group.headMember?.familyRole === 'HEAD' ||
                  group.headMember?.familyRole === 'PRIMARY';

                return (
                  <React.Fragment key={group.key}>
                    <tr
                      onClick={() => onToggleExpand(group.key)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                          : isExpanded
                          ? 'bg-velaza-50/70 dark:bg-neutral-800/50'
                          : 'hover:bg-velaza-50/70 dark:hover:bg-neutral-800/40'
                      }`}
                    >
                      <td
                        className="w-10 px-3.5 py-2.5 align-middle text-center"
                        onClick={e => e.stopPropagation()}
                      >
                        <ClassicRowCheckbox
                          checked={isSelected}
                          indeterminate={isPartial}
                          onChange={() => onToggleFamilySelection(group)}
                          ariaLabel={`Select ${group.familyTitle}`}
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
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <ClassicAvatarGroup
                                    members={group.members
                                      .slice(0, 3)
                                      .map(m => ({ name: m.name, src: m.photoUrl }))}
                                    overflowCount={Math.max(
                                      0,
                                      group.members.length - 3
                                    )}
                                  />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[13px] text-velaza-900 dark:text-white truncate max-w-[200px]">
                                      {group.familyTitle}
                                    </div>
                                    <div className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                                      {group.members.length}{' '}
                                      {group.members.length === 1
                                        ? 'member'
                                        : 'members'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            );

                          case 'head':
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle whitespace-nowrap"
                              >
                                {group.headMember ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <span className="text-xs font-medium text-velaza-900 dark:text-white">
                                      {group.headMember.name}
                                    </span>
                                    {isMarkedHead && (
                                      <ClassicColorBadge tone="green">
                                        Head
                                      </ClassicColorBadge>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-velaza-400 dark:text-neutral-500">
                                    —
                                  </span>
                                )}
                              </td>
                            );

                          case 'household':
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle text-xs font-medium text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                              >
                                {headRole}
                              </td>
                            );

                          case 'status':
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle whitespace-nowrap"
                              >
                                <ClassicStatusBadge
                                  label={hStatusObj.label}
                                  tone={getMemberStatusTone(hStatusKey)}
                                />
                              </td>
                            );

                          case 'address':
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-neutral-300 max-w-[220px] truncate"
                              >
                                {group.primaryAddress ? (
                                  <span title={group.primaryAddress}>
                                    {group.primaryAddress}
                                  </span>
                                ) : (
                                  <span className="text-velaza-400 dark:text-neutral-500">
                                    —
                                  </span>
                                )}
                              </td>
                            );

                          case 'phone':
                            return (
                              <td
                                key={colId}
                                className="px-3 py-2.5 align-middle text-xs font-mono tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap"
                              >
                                {group.primaryPhone ? (
                                  <span>{group.primaryPhone}</span>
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
                                className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-neutral-300 whitespace-nowrap max-w-[200px] truncate"
                              >
                                {group.primaryEmail ? (
                                  <span title={group.primaryEmail}>
                                    {group.primaryEmail}
                                  </span>
                                ) : (
                                  <span className="text-velaza-400 dark:text-neutral-500">
                                    —
                                  </span>
                                )}
                              </td>
                            );

                          case 'options':
                            return (
                              <td
                                key={colId}
                                className="w-px px-3 py-2.5 align-middle text-right whitespace-nowrap"
                                onClick={e => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center justify-end gap-1">
                                  {renderFamilyActionsMenu(group)}
                                  <button
                                    type="button"
                                    title={
                                      isExpanded
                                        ? 'Collapse household'
                                        : 'Expand household'
                                    }
                                    aria-label={
                                      isExpanded
                                        ? `Collapse ${group.familyTitle}`
                                        : `Expand ${group.familyTitle}`
                                    }
                                    aria-expanded={isExpanded}
                                    onClick={() => onToggleExpand(group.key)}
                                    className="w-8 h-8 rounded-xl border border-transparent text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <ChevronDown
                                      className={`w-4 h-4 transition-transform duration-200 ${
                                        isExpanded ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>
                                </div>
                              </td>
                            );

                          default:
                            return null;
                        }
                      })}
                    </tr>

                    {isExpanded && (
                      <tr>
                        <td
                          colSpan={normalizedVisibleColumns.length + 1}
                          className="px-4 py-3 bg-velaza-50/70 dark:bg-neutral-950/60 border-t border-velaza-100 dark:border-neutral-800"
                        >
                          {renderExpandedMembersPanel(group)}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Expandable Families List (< md) */}
      <div className="md:hidden bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
        {families.map(group => {
          const isExpanded = expandedKeys.has(group.key);
          const hStatusKey = group.householdStatus || 'ACTIVE';
          const hStatusObj = statusMeta[hStatusKey] || statusMeta.ACTIVE;
          const isMarkedHead =
            group.headMember?.familyRole === 'HEAD' ||
            group.headMember?.familyRole === 'PRIMARY';

          return (
            <div key={group.key} className="transition-colors">
              <div
                onClick={() => onToggleExpand(group.key)}
                className="px-3.5 py-3 flex items-center justify-between gap-2.5 active:bg-velaza-50 dark:active:bg-neutral-800 cursor-pointer select-none"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <ClassicAvatarGroup
                    members={group.members
                      .slice(0, 3)
                      .map(m => ({ name: m.name, src: m.photoUrl }))}
                    overflowCount={Math.max(0, group.members.length - 3)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-semibold text-[13.5px] text-velaza-900 dark:text-white truncate">
                        {group.familyTitle}
                      </span>
                      <ClassicStatusBadge
                        label={hStatusObj.label}
                        tone={getMemberStatusTone(hStatusKey)}
                      />
                    </div>
                    <div className="text-[11.5px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5 flex items-center gap-1.5">
                      <span className="truncate">
                        {group.headMember?.name || 'No head recorded'}
                      </span>
                      {isMarkedHead && (
                        <span className="text-[10.5px] font-semibold text-velaza-800 dark:text-emerald-400 shrink-0">
                          · Head
                        </span>
                      )}
                      <span className="tabular-nums shrink-0">
                        · {group.members.length}{' '}
                        {group.members.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={e => e.stopPropagation()}
                >
                  {renderFamilyActionsMenu(group)}
                  <button
                    type="button"
                    aria-label={
                      isExpanded
                        ? `Collapse ${group.familyTitle}`
                        : `Expand ${group.familyTitle}`
                    }
                    aria-expanded={isExpanded}
                    onClick={() => onToggleExpand(group.key)}
                    className="w-8 h-8 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-950/60"
                  >
                    <div className="p-3 space-y-2.5">
                      {(group.primaryAddress || group.primaryPhone) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-velaza-500 dark:text-neutral-400 px-0.5">
                          {group.primaryAddress && (
                            <span className="truncate">{group.primaryAddress}</span>
                          )}
                          {group.primaryPhone && (
                            <span className="font-mono tabular-nums">
                              {group.primaryPhone}
                            </span>
                          )}
                        </div>
                      )}
                      {renderExpandedMembersPanel(group)}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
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
