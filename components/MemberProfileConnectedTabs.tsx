import React, { useState, useMemo } from 'react';
import {
  Users,
  Calendar,
  Briefcase,
  ClipboardList,
  UserCheck,
  GraduationCap,
  Plus,
  Trash2,
  Check,
  CalendarOff,
  Clock,
  FileText,
  Bell,
  ArrowUpRight,
  X,
} from 'lucide-react';
import {
  Member,
  ChurchGroup,
  ChurchTeam,
  ChurchEvent,
  ChurchForm,
  NewcomerFollowUp,
  BlackoutDateEntry,
  MemberSundaySchoolYearEntry,
} from '../types';
import { loadMemberFollowUpStages } from './FollowUpManager';
import { DEFAULT_CHURCH_FORMS } from './FormsManager';
import {
  loadBlackoutDatesFromStorage,
  saveBlackoutDatesToStorage,
} from './BlackoutDatesManager';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import {
  StandardToggleSwitch,
  ClassicEmptyState,
  ClassicColorBadge,
  ClassicCountBadge,
  ClassicStatusBadge,
  getClassicColorToneForText,
  formatClassicDate,
  formatClassicTime12h,
} from './StandardUIControls';

export const MemberProfileAuditCard: React.FC<{
  member: Member;
  currentUserName?: string;
}> = ({ member, currentUserName = 'Administrator' }) => {
  const createdDate =
    member.createdAt || member.joinDate || '2026-01-15T09:00:00.000Z';
  const createdBy = member.createdBy || currentUserName || 'Administrator';
  const updatedDate =
    member.updatedAt || member.createdAt || new Date().toISOString();
  const updatedBy = member.updatedBy || currentUserName || 'Administrator';

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-velaza-500 dark:text-neutral-400">
      <div className="flex items-center gap-2">
        <Clock className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
        <span>
          Created{' '}
          <span className="font-semibold text-velaza-900 dark:text-white">
            {formatClassicDate(createdDate, 'short') || createdDate}
          </span>{' '}
          by{' '}
          <span className="font-semibold text-velaza-900 dark:text-white">
            {createdBy}
          </span>
        </span>
      </div>
      <div>
        <span>
          Updated{' '}
          <span className="font-semibold text-velaza-900 dark:text-white">
            {formatClassicDate(updatedDate, 'short') || updatedDate}
          </span>{' '}
          by{' '}
          <span className="font-semibold text-velaza-900 dark:text-white">
            {updatedBy}
          </span>
        </span>
      </div>
    </div>
  );
};

export const MemberProfileSundaySchoolProgression: React.FC<{
  member: Member;
  onUpdateMember: (updated: Member) => void;
}> = ({ member }) => {
  const historyList: MemberSundaySchoolYearEntry[] = useMemo(() => {
    if (member.sundaySchoolHistory && member.sundaySchoolHistory.length > 0) {
      return member.sundaySchoolHistory;
    }
    return [
      {
        id: `ssh_default_1_${member.id}`,
        academicYear: '2024-2025',
        classId: 'ss_beginner',
        className: 'Beginner Class (Ages 4–6)',
        teacherName: 'Sis. Grace',
        attendanceRate: 94,
        finalExamScore: '92/100',
        rankOrAward: 'Promoted with Distinction',
        status: 'PROMOTED',
      },
      {
        id: `ssh_default_2_${member.id}`,
        academicYear: '2025-2026',
        classId: 'ss_primary',
        className: 'Primary Class (Ages 7–9)',
        teacherName: 'Bro. Samuel',
        attendanceRate: 96,
        finalExamScore: '95/100',
        rankOrAward: '1st Rank • Promoted',
        status: 'PROMOTED',
      },
    ];
  }, [member]);

  return (
    <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
          <span>Class Progression Across Years</span>
          <ClassicCountBadge count={historyList.length} tone="neutral" />
        </h5>
      </div>

      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
        {historyList.map(item => (
          <div
            key={item.id}
            className="py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <ClassicColorBadge tone="blue">{item.academicYear}</ClassicColorBadge>
                <span className="font-semibold text-velaza-900 dark:text-white">
                  {item.className}
                </span>
              </div>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                {item.attendanceRate ? `Attendance ${item.attendanceRate}%` : ''}
                {item.finalExamScore ? ` · Exam ${item.finalExamScore}` : ''}
                {item.teacherName ? ` · Teacher: ${item.teacherName}` : ''}
              </p>
            </div>
            <ClassicStatusBadge
              label={
                item.status === 'PROMOTED'
                  ? 'Promoted'
                  : (item.status || 'Active').replace(/_/g, ' ')
              }
              tone={item.status === 'PROMOTED' ? 'active' : 'review'}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

interface ConnectedTabsProps {
  activeTab: 'GROUPS' | 'EVENTS' | 'VOLUNTEERING' | 'FORMS' | 'FOLLOW_UPS';
  selectedMember: Member;
  allMembers: Member[];
  linkedFamilyMembers: Member[];
  groups: ChurchGroup[];
  onSaveGroups?: (next: ChurchGroup[]) => void;
  teams: ChurchTeam[];
  onSaveTeams?: (next: ChurchTeam[]) => void;
  events: ChurchEvent[];
  onSaveEvents?: (next: ChurchEvent[]) => void;
  forms: ChurchForm[];
  onSaveForms?: (next: ChurchForm[]) => void;
  followUps: NewcomerFollowUp[];
  onSaveFollowUps?: (next: NewcomerFollowUp[]) => void;
  blackoutDates?: BlackoutDateEntry[];
  onSaveBlackoutDates?: (next: BlackoutDateEntry[]) => void;
  onOpenEventInEventsPage?: (eventId: string) => void;
  onOpenTeamsForMember?: (memberId: string) => void;
  onOpenBlockoutDatesForMember?: (memberId: string) => void;
  onOpenFormForMember?: (formId: string, memberId: string) => void;
}

export const MemberProfileGroupDetailsCard: React.FC<{
  id?: string;
  selectedMember: Member;
  groups: ChurchGroup[];
  onSaveGroups?: (next: ChurchGroup[]) => void;
}> = ({ id, selectedMember, groups, onSaveGroups }) => {
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedGroupRole, setSelectedGroupRole] = useState<
    'LEADER' | 'MEMBER'
  >('MEMBER');

  const activeGroups = useMemo(
    () => groups.filter(g => !g.isArchived),
    [groups]
  );

  const memberGroups = useMemo(
    () =>
      activeGroups.filter(
        g =>
          (g.memberIds || []).includes(selectedMember.id) ||
          g.leaderId === selectedMember.id
      ),
    [activeGroups, selectedMember.id]
  );

  const assignableGroups = useMemo(
    () =>
      activeGroups.filter(
        g =>
          !(g.memberIds || []).includes(selectedMember.id) ||
          g.leaderId !== selectedMember.id
      ),
    [activeGroups, selectedMember.id]
  );

  const handleAssignGroup = () => {
    const targetId =
      selectedGroupId || assignableGroups[0]?.id || activeGroups[0]?.id;
    if (!targetId) return;
    const next = groups.map(g => {
      if (g.id !== targetId) return g;
      const nextIds = Array.from(
        new Set([...(g.memberIds || []), selectedMember.id])
      );
      return {
        ...g,
        memberIds: nextIds,
        leaderId:
          selectedGroupRole === 'LEADER' ? selectedMember.id : g.leaderId,
        leaderName:
          selectedGroupRole === 'LEADER' ? selectedMember.name : g.leaderName,
      };
    });
    onSaveGroups?.(next);
  };

  return (
    <div
      id={id}
      className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card overflow-visible"
    >
      <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-velaza-600 dark:text-emerald-400 shrink-0" />
          <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white truncate">
            Group details
          </h4>
          <ClassicCountBadge count={memberGroups.length} tone="blue" />
        </div>
      </div>

      {activeGroups.length > 0 && (
        <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/40 grid grid-cols-1 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_auto] gap-2 items-center">
          <CustomSelect
            value={selectedGroupId || assignableGroups[0]?.id || activeGroups[0]?.id || ''}
            onChange={setSelectedGroupId}
            placeholder="Select group..."
            options={activeGroups.map(g => ({
              value: g.id,
              label: g.category ? `${g.name} (${g.category})` : g.name,
            }))}
          />
          <CustomSelect
            value={selectedGroupRole}
            onChange={val => setSelectedGroupRole(val as 'LEADER' | 'MEMBER')}
            options={[
              { value: 'MEMBER', label: 'Member' },
              { value: 'LEADER', label: 'Leader' },
            ]}
          />
          <button
            type="button"
            onClick={handleAssignGroup}
            className="h-[38px] px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}

      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
        {memberGroups.map(grp => {
          const isLeader = grp.leaderId === selectedMember.id;
          return (
            <div
              key={grp.id}
              className="px-4 py-2.5 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                    {grp.name}
                  </p>
                  <ClassicColorBadge tone={isLeader ? 'violet' : 'blue'}>
                    {isLeader ? 'Group Leader' : 'Member'}
                  </ClassicColorBadge>
                  {grp.category && (
                    <ClassicColorBadge
                      tone={getClassicColorToneForText(grp.category)}
                    >
                      {grp.category}
                    </ClassicColorBadge>
                  )}
                </div>
                {grp.schedule && (
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                    {grp.schedule}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Remove from ${grp.name}`}
                  title={`Remove from ${grp.name}`}
                  onClick={() => {
                    const next = groups.map(g =>
                      g.id === grp.id
                        ? {
                            ...g,
                            memberIds: (g.memberIds || []).filter(
                              id => id !== selectedMember.id
                            ),
                            leaderId:
                              g.leaderId === selectedMember.id
                                ? undefined
                                : g.leaderId,
                            leaderName:
                              g.leaderId === selectedMember.id
                                ? undefined
                                : g.leaderName,
                          }
                        : g
                    );
                    onSaveGroups?.(next);
                  }}
                  className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                </button>
              </div>
            </div>
          );
        })}

        {memberGroups.length === 0 && (
          <div className="px-4 py-6 text-center space-y-1">
            <p className="text-xs font-semibold text-velaza-900 dark:text-white">
              No groups assigned
            </p>
            <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Assign {selectedMember.name} to a small group or ministry group above.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export const MemberProfileConnectedTabs: React.FC<ConnectedTabsProps> = ({
  activeTab,
  selectedMember,
  allMembers,
  linkedFamilyMembers,
  groups,
  onSaveGroups,
  teams,
  onSaveTeams,
  events,
  onSaveEvents,
  forms,
  onSaveForms,
  followUps,
  onSaveFollowUps,
  blackoutDates,
  onSaveBlackoutDates,
  onOpenEventInEventsPage,
  onOpenTeamsForMember,
  onOpenBlockoutDatesForMember,
  onOpenFormForMember,
}) => {
  const [eventsTimeScope, setEventsTimeScope] = useState<
    'ALL' | 'UPCOMING' | 'PAST'
  >('ALL');
  const [eventsStartDate, setEventsStartDate] = useState<string>('');
  const [eventsEndDate, setEventsEndDate] = useState<string>('');
  const [registerEventId, setRegisterEventId] = useState<string>('');
  const [selectedRegistrantIds, setSelectedRegistrantIds] = useState<string[]>([
    selectedMember.id,
  ]);

  const [isQuickAssignTeamOpen, setIsQuickAssignTeamOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [selectedTeamRole, setSelectedTeamRole] = useState<string>('Volunteer');
  const [localBlackoutDates, setLocalBlackoutDates] = useState<
    BlackoutDateEntry[]
  >(() => loadBlackoutDatesFromStorage());

  const [formsStartDate, setFormsStartDate] = useState<string>('');
  const [formsEndDate, setFormsEndDate] = useState<string>('');
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [formMarkedNotice, setFormMarkedNotice] = useState<string | null>(null);

  const memberCareStages = useMemo(() => loadMemberFollowUpStages(), [followUps]);
  const [isAddFollowUpOpen, setIsAddFollowUpOpen] = useState<boolean>(false);
  const [fuActionType, setFuActionType] = useState<string>('CALL');
  const [fuStageId, setFuStageId] = useState<string>(
    () => loadMemberFollowUpStages()[0]?.id || 'stage_mem_checkin'
  );
  const [fuLeaderId, setFuLeaderId] = useState<string>('');
  const [fuDate, setFuDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [fuStartTime, setFuStartTime] = useState<string>('10:00');
  const [fuEndTime, setFuEndTime] = useState<string>('10:30');
  const [fuFrequency, setFuFrequency] = useState<string>('WEEKLY');
  const [fuEnablePush, setFuEnablePush] = useState<boolean>(true);
  const [fuFamilyIds, setFuFamilyIds] = useState<string[]>([]);
  const [fuNotes, setFuNotes] = useState<string>('');

  const activeTeams = useMemo(() => teams.filter(t => !t.isArchived), [teams]);
  const memberTeams = useMemo(
    () =>
      activeTeams.filter(
        t =>
          (t.memberIds || []).includes(selectedMember.id) ||
          (t.members || []).includes(selectedMember.id) ||
          t.leaderId === selectedMember.id
      ),
    [activeTeams, selectedMember.id]
  );

  const allBlackouts = blackoutDates ?? localBlackoutDates;
  const memberBlackouts = useMemo(
    () =>
      allBlackouts.filter(
        b =>
          !b.isArchived &&
          (b.memberId === selectedMember.id ||
            b.memberName.toLowerCase() === selectedMember.name.toLowerCase())
      ),
    [allBlackouts, selectedMember]
  );

  const persistBlackouts = (next: BlackoutDateEntry[]) => {
    setLocalBlackoutDates(next);
    saveBlackoutDatesToStorage(next);
    onSaveBlackoutDates?.(next);
  };

  if (activeTab === 'GROUPS') {
    return (
      <div className="animate-fade-in">
        <MemberProfileGroupDetailsCard
          selectedMember={selectedMember}
          groups={groups}
          onSaveGroups={onSaveGroups}
        />
      </div>
    );
  }

  if (activeTab === 'EVENTS') {
    const todayIso = new Date().toISOString().slice(0, 10);
    const activeEvents = events.filter(ev => !ev.isArchived);
    const householdMemberIds = new Set([
      selectedMember.id,
      ...linkedFamilyMembers.map(fm => fm.id),
    ]);

    const filteredEvents = activeEvents.filter(ev => {
      if (eventsTimeScope === 'UPCOMING' && ev.date < todayIso) return false;
      if (eventsTimeScope === 'PAST' && ev.date >= todayIso) return false;
      if (eventsStartDate && ev.date < eventsStartDate) return false;
      if (eventsEndDate && ev.date > eventsEndDate) return false;
      return true;
    });

    const memberEventRows = filteredEvents
      .map(ev => {
        const matchingAttendees = (ev.attendees || []).filter(
          a =>
            (a.memberId && householdMemberIds.has(a.memberId)) ||
            a.name.toLowerCase() === selectedMember.name.toLowerCase()
        );
        return matchingAttendees.length > 0
          ? { event: ev, attendees: matchingAttendees }
          : null;
      })
      .filter(Boolean) as Array<{
      event: ChurchEvent;
      attendees: ChurchEvent['attendees'];
    }>;

    const attendedCount = memberEventRows.filter(r =>
      r.attendees.some(a => a.checkedIn)
    ).length;
    const registeredCount = memberEventRows.filter(r =>
      r.attendees.some(a => a.rsvpStatus === 'GOING')
    ).length;
    const upcomingCount = memberEventRows.filter(
      r => r.event.date >= todayIso
    ).length;
    const attendanceRate =
      memberEventRows.length > 0
        ? Math.round((attendedCount / memberEventRows.length) * 100)
        : 100;

    const upcomingSelectableEvents = activeEvents.filter(
      ev => ev.date >= todayIso
    );
    const eventOptionsPool =
      upcomingSelectableEvents.length > 0
        ? upcomingSelectableEvents
        : activeEvents;

    const householdChildrenOrFamily = linkedFamilyMembers.filter(
      fm => fm.id !== selectedMember.id
    );

    return (
      <div className="space-y-4 animate-fade-in">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
              <span>Events</span>
              <ClassicCountBadge count={memberEventRows.length} tone="blue" />
            </h4>

            <div className="inline-flex p-0.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
              {(['ALL', 'UPCOMING', 'PAST'] as const).map(scope => (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setEventsTimeScope(scope)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    eventsTimeScope === scope
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  {scope === 'ALL' ? 'All' : scope === 'UPCOMING' ? 'Upcoming' : 'Past'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5 grid grid-cols-2 gap-2">
              <CustomDatePicker
                label="From"
                value={eventsStartDate}
                onChange={setEventsStartDate}
                placeholder="Start"
                allowClear
              />
              <CustomDatePicker
                label="To"
                value={eventsEndDate}
                onChange={setEventsEndDate}
                placeholder="End"
                allowClear
              />
            </div>
            <div className="sm:col-span-4">
              <CustomSelect
                label="Register for Event"
                value={registerEventId || eventOptionsPool[0]?.id || ''}
                onChange={setRegisterEventId}
                placeholder="Select event..."
                options={eventOptionsPool.map(ev => ({
                  value: ev.id,
                  label: `${ev.title} (${formatClassicDate(ev.date, 'short') || ev.date})`,
                }))}
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={() => {
                  const targetEvId =
                    registerEventId || eventOptionsPool[0]?.id;
                  if (!targetEvId) return;
                  const idsToRegister =
                    selectedRegistrantIds.length > 0
                      ? selectedRegistrantIds
                      : [selectedMember.id];
                  const peopleToRegister = allMembers.filter(m =>
                    idsToRegister.includes(m.id)
                  );
                  if (peopleToRegister.length === 0) {
                    peopleToRegister.push(selectedMember);
                  }
                  const nextEvents = events.map(ev => {
                    if (ev.id !== targetEvId) return ev;
                    const existingAttendees = [...(ev.attendees || [])];
                    peopleToRegister.forEach(person => {
                      const exists = existingAttendees.some(
                        a => a.memberId === person.id
                      );
                      if (!exists) {
                        existingAttendees.push({
                          id: `att_${Date.now()}_${person.id}`,
                          memberId: person.id,
                          name: person.name,
                          phone: person.mobile || selectedMember.mobile,
                          rsvpStatus: 'GOING' as const,
                          checkedIn: false,
                        });
                      }
                    });
                    return {
                      ...ev,
                      attendees: existingAttendees,
                    };
                  });
                  onSaveEvents?.(nextEvents);
                }}
                className="w-full h-[38px] px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Register</span>
              </button>
            </div>
          </div>

          {householdChildrenOrFamily.length > 0 && (
            <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800">
              <span className="block text-[11px] font-medium text-velaza-500 dark:text-neutral-400 mb-1.5">
                Who is attending?
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[selectedMember, ...householdChildrenOrFamily].map(person => {
                  const isChecked = selectedRegistrantIds.includes(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() =>
                        setSelectedRegistrantIds(prev =>
                          prev.includes(person.id)
                            ? prev.filter(id => id !== person.id)
                            : [...prev, person.id]
                        )
                      }
                      className={`h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                          : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3" />}
                      <span>
                        {person.name}
                        {person.role ? ` (${person.role})` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-velaza-100 dark:divide-neutral-800">
          <div className="p-3.5">
            <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Attendance Rate
            </span>
            <p className="text-[15px] font-bold tabular-nums text-velaza-900 dark:text-white mt-0.5">
              {attendanceRate}%
            </p>
          </div>
          <div className="p-3.5">
            <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Attended
            </span>
            <p className="text-[15px] font-bold tabular-nums text-velaza-900 dark:text-white mt-0.5">
              {attendedCount}
            </p>
          </div>
          <div className="p-3.5">
            <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Registered
            </span>
            <p className="text-[15px] font-bold tabular-nums text-velaza-900 dark:text-white mt-0.5">
              {registeredCount}
            </p>
          </div>
          <div className="p-3.5">
            <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
              Upcoming
            </span>
            <p className="text-[15px] font-bold tabular-nums text-velaza-900 dark:text-white mt-0.5">
              {upcomingCount}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
          {memberEventRows.map(({ event, attendees }) => {
            const isUpcoming = event.date >= todayIso;
            const anyCheckedIn = attendees.some(a => a.checkedIn);
            const namesRegistered = attendees.map(a => a.name).join(', ');
            return (
              <div
                key={event.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-[13px] font-semibold text-velaza-900 dark:text-white">
                      {event.title}
                    </p>
                    <ClassicColorBadge tone={isUpcoming ? 'sky' : 'yellow'}>
                      {isUpcoming ? 'Upcoming' : 'Past'}
                    </ClassicColorBadge>
                  </div>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                    {formatClassicDate(event.date, 'short') || event.date} ·{' '}
                    {event.location || 'Main Sanctuary'} · {namesRegistered}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <ClassicStatusBadge
                    label={anyCheckedIn ? 'Checked In' : 'Registered'}
                    tone={anyCheckedIn ? 'active' : 'review'}
                  />

                  {onOpenEventInEventsPage && (
                    <button
                      type="button"
                      aria-label={`Open ${event.title}`}
                      title="View Event"
                      onClick={() => onOpenEventInEventsPage(event.id)}
                      className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {isUpcoming && !anyCheckedIn && (
                    <button
                      type="button"
                      aria-label={`Unregister from ${event.title}`}
                      title="Unregister"
                      onClick={() => {
                        const nextEvents = events.map(ev =>
                          ev.id === event.id
                            ? {
                                ...ev,
                                attendees: (ev.attendees || []).filter(
                                  a =>
                                    !(
                                      (a.memberId &&
                                        householdMemberIds.has(a.memberId)) ||
                                      a.name.toLowerCase() ===
                                        selectedMember.name.toLowerCase()
                                    )
                                ),
                              }
                            : ev
                        );
                        onSaveEvents?.(nextEvents);
                      }}
                      className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {memberEventRows.length === 0 && (
            <ClassicEmptyState
              icon={<Calendar className="w-6 h-6" />}
              title="No event records"
              description="No event registrations or check-ins match the selected filter."
              className="border-0 rounded-none shadow-none"
            />
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'VOLUNTEERING') {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
              <span>Volunteering</span>
              <ClassicCountBadge count={memberTeams.length} tone="green" />
            </h4>

            <div className="flex items-center gap-2">
              {onOpenTeamsForMember ? (
                <button
                  type="button"
                  onClick={() => onOpenTeamsForMember(selectedMember.id)}
                  className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign to Team</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsQuickAssignTeamOpen(prev => !prev)}
                  className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Assign to Team</span>
                </button>
              )}
            </div>
          </div>

          {isQuickAssignTeamOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-velaza-100 dark:border-neutral-800 items-center">
              <CustomSelect
                value={selectedTeamId || activeTeams[0]?.id || ''}
                onChange={setSelectedTeamId}
                placeholder="Select team..."
                options={activeTeams.map(t => ({
                  value: t.id,
                  label: t.name,
                }))}
              />
              <input
                type="text"
                value={selectedTeamRole}
                onChange={e => setSelectedTeamRole(e.target.value)}
                placeholder="Role (e.g., Vocalist, Usher, Sound)..."
                className="w-full h-[38px] px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => {
                  const targetId = selectedTeamId || activeTeams[0]?.id;
                  if (!targetId) return;
                  const next = teams.map(t => {
                    if (t.id !== targetId) return t;
                    const nextIds = Array.from(
                      new Set([...(t.memberIds || []), selectedMember.id])
                    );
                    return {
                      ...t,
                      memberIds: nextIds,
                      memberRoles: {
                        ...(t.memberRoles || {}),
                        [selectedMember.id]:
                          selectedTeamRole.trim() || 'Volunteer',
                      },
                    };
                  });
                  onSaveTeams?.(next);
                  setIsQuickAssignTeamOpen(false);
                }}
                className="h-[38px] px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Assignment</span>
              </button>
            </div>
          )}

          <div className="divide-y divide-velaza-100 dark:divide-neutral-800 pt-1">
            {memberTeams.map(tm => {
              const roleLabel =
                tm.memberRoles?.[selectedMember.id] ||
                (tm.leaderId === selectedMember.id
                  ? 'Team Leader'
                  : 'Volunteer');
              return (
                <div
                  key={tm.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <p className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                      {tm.name}
                    </p>
                    <ClassicColorBadge tone={getClassicColorToneForText(roleLabel)}>
                      {roleLabel}
                    </ClassicColorBadge>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onOpenTeamsForMember && (
                      <button
                        type="button"
                        aria-label={`Manage ${tm.name}`}
                        title="Manage Team"
                        onClick={() => onOpenTeamsForMember(selectedMember.id)}
                        className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove from ${tm.name}`}
                      title="Remove from Team"
                      onClick={() =>
                        onSaveTeams?.(
                          teams.map(t =>
                            t.id === tm.id
                              ? {
                                  ...t,
                                  memberIds: (t.memberIds || []).filter(
                                    id => id !== selectedMember.id
                                  ),
                                }
                              : t
                          )
                        )
                      }
                      className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    </button>
                  </div>
                </div>
              );
            })}
            {memberTeams.length === 0 && (
              <ClassicEmptyState
                icon={<Briefcase className="w-6 h-6" />}
                title="No serving teams"
                description={`${selectedMember.name} is not assigned to any volunteer teams yet.`}
                className="border-0 shadow-none"
              />
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2 tabular-nums">
              <CalendarOff className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
              <span>Blockout Dates</span>
              <ClassicCountBadge count={memberBlackouts.length} tone="amber" />
            </h4>

            {onOpenBlockoutDatesForMember && (
              <button
                type="button"
                onClick={() => onOpenBlockoutDatesForMember(selectedMember.id)}
                className="h-8 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-semibold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Blockout</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
            {memberBlackouts.map(bo => (
              <div
                key={bo.id}
                className="py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="tabular-nums font-semibold text-velaza-900 dark:text-white">
                    {formatClassicDate(bo.startDate, 'short') || bo.startDate} –{' '}
                    {formatClassicDate(bo.endDate, 'short') || bo.endDate}
                  </p>
                  {bo.reason && (
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                      {bo.reason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Remove Blockout Date"
                  title="Remove Blockout Date"
                  onClick={() =>
                    persistBlackouts(allBlackouts.filter(b => b.id !== bo.id))
                  }
                  className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                </button>
              </div>
            ))}
            {memberBlackouts.length === 0 && (
              <p className="py-3 text-xs text-velaza-500 dark:text-neutral-400">
                No blockout dates recorded for {selectedMember.name}.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'FORMS') {
    const effectiveForms =
      forms && forms.length > 0 ? forms : DEFAULT_CHURCH_FORMS;
    const activeForms = effectiveForms.filter(f => !f.isArchived);
    const memberSubmissions = activeForms.flatMap(frm =>
      (frm.submissions || [])
        .filter(
          sub =>
            sub.linkedMemberId === selectedMember.id ||
            sub.respondentName.toLowerCase() ===
              selectedMember.name.toLowerCase()
        )
        .filter(sub => {
          const d = sub.submittedAt.slice(0, 10);
          if (formsStartDate && d < formsStartDate) return false;
          if (formsEndDate && d > formsEndDate) return false;
          return true;
        })
        .map(sub => ({ form: frm, submission: sub }))
    );

    return (
      <div className="space-y-4 animate-fade-in">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
              <span>Forms</span>
              <ClassicCountBadge count={memberSubmissions.length} tone="blue" />
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5 grid grid-cols-2 gap-2">
              <CustomDatePicker
                label="From"
                value={formsStartDate}
                onChange={setFormsStartDate}
                placeholder="Start"
                allowClear
              />
              <CustomDatePicker
                label="To"
                value={formsEndDate}
                onChange={setFormsEndDate}
                placeholder="End"
                allowClear
              />
            </div>
            <div className="sm:col-span-4">
              <CustomSelect
                label="Select Form"
                value={selectedFormId || activeForms[0]?.id || ''}
                onChange={setSelectedFormId}
                placeholder="Select form..."
                options={activeForms.map(f => ({
                  value: f.id,
                  label: f.title,
                }))}
              />
            </div>
            <div className="sm:col-span-3 flex items-center gap-2">
              {onOpenFormForMember && (
                <button
                  type="button"
                  onClick={() => {
                    const targetFormId = selectedFormId || activeForms[0]?.id;
                    if (!targetFormId) return;
                    onOpenFormForMember(targetFormId, selectedMember.id);
                  }}
                  className="flex-1 h-[38px] px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Fill</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetFormId = selectedFormId || activeForms[0]?.id;
                  if (!targetFormId) return;
                  const targetFormTitle =
                    activeForms.find(f => f.id === targetFormId)?.title || 'Form';
                  const nextForms = effectiveForms.map(f => {
                    if (f.id !== targetFormId) return f;
                    return {
                      ...f,
                      submissions: [
                        {
                          id: `fsub_${Date.now()}`,
                          formId: f.id,
                          linkedMemberId: selectedMember.id,
                          respondentName: selectedMember.name,
                          respondentPhone: selectedMember.mobile,
                          respondentEmail: selectedMember.email,
                          submittedAt: new Date().toISOString(),
                          answers: {
                            summary: 'Completed & Marked Done via Member Profile',
                          },
                        },
                        ...(f.submissions || []),
                      ],
                    };
                  });
                  onSaveForms?.(nextForms);
                  setFormMarkedNotice(`Marked "${targetFormTitle}" completed.`);
                  window.setTimeout(() => setFormMarkedNotice(null), 2400);
                }}
                className={`${onOpenFormForMember ? 'shrink-0' : 'flex-1'} h-[38px] px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>

          {formMarkedNotice && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{formMarkedNotice}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setFormMarkedNotice(null)}
                className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeForms.length > 0 && onOpenFormForMember && (
            <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                Available Forms
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeForms.slice(0, 6).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onOpenFormForMember(f.id, selectedMember.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3 h-3 text-velaza-600 dark:text-emerald-400" />
                    <span>{f.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
          {memberSubmissions.map(({ form, submission }) => (
            <div
              key={submission.id}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                    {form.title}
                  </p>
                  <ClassicStatusBadge label="Submitted" tone="active" />
                </div>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                  {formatClassicDate(submission.submittedAt, 'short') ||
                    submission.submittedAt}
                  {submission.answers?.summary
                    ? ` · ${submission.answers.summary}`
                    : ''}
                </p>
              </div>
              {onOpenFormForMember ? (
                <button
                  type="button"
                  aria-label={`Open ${form.title}`}
                  title="Open Form"
                  onClick={() =>
                    onOpenFormForMember(form.id, selectedMember.id)
                  }
                  className="w-8 h-8 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <FileText className="w-4 h-4 text-velaza-400 shrink-0" />
              )}
            </div>
          ))}
          {memberSubmissions.length === 0 && (
            <ClassicEmptyState
              icon={<ClipboardList className="w-6 h-6" />}
              title="No form submissions"
              description={`No form submissions recorded for ${selectedMember.name}.`}
              className="border-0 shadow-none"
            />
          )}
        </div>
      </div>
    );
  }

  const memberFollowUps = followUps.filter(
    fu =>
      fu.linkedMemberId === selectedMember.id ||
      fu.convertedMemberId === selectedMember.id ||
      (fu.name || '').toLowerCase() === selectedMember.name.toLowerCase() ||
      (fu.includedFamilyMemberIds || []).includes(selectedMember.id)
  );
  const pendingFollowUpCount = memberFollowUps.filter(
    fu => fu.status !== 'COMPLETED'
  ).length;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[13px] font-bold text-velaza-900 dark:text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
            <span>Follow-Ups</span>
            <ClassicCountBadge
              count={memberFollowUps.length}
              tone={pendingFollowUpCount > 0 ? 'amber' : 'green'}
            />
          </h4>
          <button
            type="button"
            onClick={() => setIsAddFollowUpOpen(prev => !prev)}
            className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isAddFollowUpOpen
                ? 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
            }`}
          >
            {isAddFollowUpOpen ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>{isAddFollowUpOpen ? 'Close' : 'Add Follow-Up'}</span>
          </button>
        </div>

        {isAddFollowUpOpen && (
          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
            {linkedFamilyMembers.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Include Family Members
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {linkedFamilyMembers
                    .filter(fm => fm.id !== selectedMember.id)
                    .map(fm => {
                      const checked = fuFamilyIds.includes(fm.id);
                      return (
                        <button
                          key={fm.id}
                          type="button"
                          onClick={() =>
                            setFuFamilyIds(prev =>
                              prev.includes(fm.id)
                                ? prev.filter(id => id !== fm.id)
                                : [...prev, fm.id]
                            )
                          }
                          className={`h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            checked
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                          <span>{fm.name}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <CustomSelect
                label="Care Stage"
                value={fuStageId || memberCareStages[0]?.id || ''}
                onChange={setFuStageId}
                options={memberCareStages.map(st => ({
                  value: st.id,
                  label: st.name,
                }))}
              />

              <CustomSelect
                label="Action Type"
                value={fuActionType}
                onChange={setFuActionType}
                options={[
                  { value: 'CALL', label: 'Phone Call' },
                  { value: 'VISIT', label: 'Home Visit' },
                  { value: 'WHATSAPP', label: 'WhatsApp / Text' },
                  { value: 'COFFEE', label: 'Coffee / In-Person Meet' },
                  { value: 'INVITE_SERVICE', label: 'Service Invite' },
                ]}
              />

              <CustomSelect
                label="Assigned Leader"
                value={fuLeaderId || allMembers[0]?.id || ''}
                onChange={setFuLeaderId}
                options={allMembers
                  .filter(m => !m.isArchived)
                  .map(m => ({
                    value: m.id,
                    label: m.name,
                  }))}
              />

              <CustomSelect
                label="Frequency"
                value={fuFrequency}
                onChange={setFuFrequency}
                options={[
                  { value: 'ONCE', label: 'Once' },
                  { value: 'WEEKLY', label: 'Weekly' },
                  { value: 'BIWEEKLY', label: 'Every 2 Weeks' },
                  { value: 'MONTHLY', label: 'Monthly' },
                  { value: 'EVERY_SUNDAY', label: 'Every Sunday' },
                  { value: 'EVERY_MONDAY', label: 'Every Monday' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <CustomDatePicker
                label="Follow-Up Date"
                value={fuDate}
                onChange={setFuDate}
              />
              <CustomTimePicker
                label="Start Time"
                value={fuStartTime}
                onChange={setFuStartTime}
              />
              <CustomTimePicker
                label="End Time"
                value={fuEndTime}
                onChange={setFuEndTime}
              />
            </div>

            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700">
              <span className="text-xs font-medium text-velaza-900 dark:text-white flex items-center gap-2 min-w-0">
                <Bell className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400 shrink-0" />
                <span className="truncate">
                  Push Notification Reminder (
                  {fuFrequency === 'ONCE'
                    ? 'On Follow-Up Date'
                    : fuFrequency.replace(/_/g, ' ')}
                  )
                </span>
              </span>
              <StandardToggleSwitch
                checked={fuEnablePush}
                onChange={setFuEnablePush}
                ariaLabel="Push Notification Reminder"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Notes / Prayer Context{' '}
                <span className="text-velaza-400 dark:text-neutral-500 font-normal">
                  (Optional)
                </span>
              </label>
              <textarea
                rows={2}
                value={fuNotes}
                onChange={e => setFuNotes(e.target.value)}
                placeholder="Add notes for this follow-up..."
                className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-800 dark:focus:border-emerald-500 resize-y"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddFollowUpOpen(false)}
                className="h-9 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const leader = allMembers.find(
                    m => m.id === (fuLeaderId || allMembers[0]?.id)
                  );
                  const includedNames = linkedFamilyMembers
                    .filter(fm => fuFamilyIds.includes(fm.id))
                    .map(fm => fm.name);
                  const targetStage =
                    memberCareStages.find(st => st.id === fuStageId) ||
                    memberCareStages[0];
                  const resolvedStageId =
                    targetStage?.id || 'stage_mem_checkin';
                  const resolvedCareReason =
                    targetStage?.name || 'Pastoral Check-In';
                  const dayOfWeekName = new Date(
                    fuDate || Date.now()
                  ).toLocaleDateString('en-US', { weekday: 'long' });

                  const newFu: NewcomerFollowUp = {
                    id: `fu_${Date.now()}`,
                    followUpCategory: 'MEMBER',
                    memberCareReason: resolvedCareReason,
                    linkedMemberId: selectedMember.id,
                    convertedMemberId: selectedMember.id,
                    name: selectedMember.name,
                    phone: selectedMember.mobile,
                    email: selectedMember.email,
                    address: selectedMember.address,
                    city: selectedMember.city,
                    firstVisitDate:
                      selectedMember.joinDate ||
                      new Date().toISOString().slice(0, 10),
                    source: 'MANUAL',
                    stageId: resolvedStageId,
                    followUpActionType: fuActionType,
                    assignedMemberId: leader?.id,
                    assignedMemberName: leader?.name || 'Pastor / Leader',
                    followUpDayOfWeek: dayOfWeekName || 'Friday',
                    nextFollowUpDate: fuDate,
                    followUpStartTime: fuStartTime,
                    followUpEndTime: fuEndTime,
                    followUpFrequency: fuFrequency,
                    enablePushNotification: fuEnablePush,
                    includedFamilyMemberIds: fuFamilyIds,
                    includedFamilyMemberNames: includedNames,
                    notes: fuNotes.trim(),
                    status: 'PENDING',
                    interactions: [
                      {
                        id: `log_${Date.now()}`,
                        date: fuDate,
                        type: 'NOTE',
                        summary: `Scheduled ${fuActionType} (${resolvedCareReason}) from Member Profile.`,
                        loggedBy: leader?.name || 'Admin',
                      },
                    ],
                    createdAt: new Date().toISOString(),
                  };
                  onSaveFollowUps?.([newFu, ...followUps]);
                  setIsAddFollowUpOpen(false);
                  setFuNotes('');
                }}
                className="h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Follow-Up</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-card divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
        {memberFollowUps.map(fu => {
          const isCompleted = fu.status === 'COMPLETED';
          const stageLabel =
            memberCareStages.find(st => st.id === fu.stageId)?.name ||
            fu.memberCareReason ||
            'Pastoral Check-In';
          return (
            <div
              key={fu.id}
              className="px-4 py-3 flex flex-wrap items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <ClassicColorBadge
                    tone={getClassicColorToneForText(
                      fu.followUpActionType || 'FOLLOW-UP'
                    )}
                  >
                    {(fu.followUpActionType || 'FOLLOW-UP').replace(/_/g, ' ')}
                  </ClassicColorBadge>
                  <span className="text-[13px] font-semibold text-velaza-900 dark:text-white">
                    {stageLabel.replace(/_/g, ' ')}
                  </span>
                  <ClassicStatusBadge
                    label={isCompleted ? 'Completed' : 'Pending'}
                    tone={isCompleted ? 'active' : 'pending'}
                  />
                </div>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                  {fu.nextFollowUpDate && (
                    <>
                      {formatClassicDate(fu.nextFollowUpDate, 'short') ||
                        fu.nextFollowUpDate}
                      {fu.followUpStartTime
                        ? ` · ${formatClassicTime12h(fu.followUpStartTime)}${
                            fu.followUpEndTime
                              ? `–${formatClassicTime12h(fu.followUpEndTime)}`
                              : ''
                          }`
                        : ''}
                      {' · '}
                    </>
                  )}
                  Assigned to {fu.assignedMemberName || 'Unassigned'}
                  {fu.followUpFrequency && fu.followUpFrequency !== 'ONCE'
                    ? ` · ${fu.followUpFrequency.replace(/_/g, ' ')}`
                    : ''}
                  {fu.includedFamilyMemberNames &&
                  fu.includedFamilyMemberNames.length > 0
                    ? ` · Family: ${fu.includedFamilyMemberNames.join(', ')}`
                    : ''}
                </p>
                {fu.notes && (
                  <p className="text-xs text-velaza-700 dark:text-neutral-300">
                    {fu.notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onSaveFollowUps?.(
                    followUps.map(item =>
                      item.id === fu.id
                        ? {
                            ...item,
                            status: isCompleted ? 'PENDING' : 'COMPLETED',
                          }
                        : item
                    )
                  )
                }
                className={`h-8 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isCompleted
                    ? 'border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                    : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isCompleted ? 'Reopen' : 'Mark Done'}</span>
              </button>
            </div>
          );
        })}
        {memberFollowUps.length === 0 && (
          <ClassicEmptyState
            icon={<UserCheck className="w-6 h-6" />}
            title="No follow-ups scheduled"
            description={`No follow-ups scheduled for ${selectedMember.name} yet.`}
            className="border-0 shadow-none"
          />
        )}
      </div>
    </div>
  );
};
