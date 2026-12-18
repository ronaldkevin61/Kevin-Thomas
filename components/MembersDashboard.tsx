import React, { useMemo } from 'react';
import {
  Users,
  Home,
  UserPlus,
  Cake,
  Award,
  ArrowUpRight,
  SlidersHorizontal,
  Layers,
  ShieldCheck,
  HeartHandshake,
  QrCode,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Member,
  Transaction,
  CustomMemberFieldDefinition,
} from '../types';
import { getMemberInitials, getMemberAvatarColor } from '../constants';
import { ClassicEmptyState } from './StandardUIControls';

interface MembersDashboardProps {
  members: Member[];
  transactions?: Transaction[];
  customProfileFields?: CustomMemberFieldDefinition[];
  currencySymbol?: string;
  onNavigateTab: (
    tab:
      | 'INDIVIDUALS'
      | 'HOUSEHOLDS'
      | 'GROUPS'
      | 'TEAMS'
      | 'FOLLOW_UPS'
      | 'CONNECTION_CARD'
      | 'CUSTOM_FIELDS'
  ) => void;
  onSelectMember?: (member: Member) => void;
  onQuickAddMember?: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: '#10B981',
  VISITOR: '#3B82F6',
  YOUTH: '#8B5CF6',
  INACTIVE: '#94A3B8',
};

const AGE_BAR_COLORS = [
  '#8B5CF6', // Under 18
  '#3B82F6', // 18-30
  '#10B981', // 31-50
  '#F59E0B', // 51-65
  '#06B6D4', // 65+
  '#94A3B8', // Unlisted
];

export const MembersDashboard: React.FC<MembersDashboardProps> = ({
  members,
  customProfileFields = [],
  onNavigateTab,
  onSelectMember,
  onQuickAddMember,
}) => {
  const activeDirectory = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const stats = useMemo(() => {
    const total = activeDirectory.length;
    const active = activeDirectory.filter(
      m => (m.membershipStatus || 'ACTIVE') === 'ACTIVE'
    ).length;
    const visitors = activeDirectory.filter(
      m => m.membershipStatus === 'VISITOR'
    ).length;
    const youth = activeDirectory.filter(
      m =>
        String(m.membershipStatus || '') === 'YOUTH' ||
        m.familyRole === 'CHILD'
    ).length;
    const inactive = activeDirectory.filter(
      m => m.membershipStatus === 'INACTIVE'
    ).length;

    const familySet = new Set(
      activeDirectory
        .map(m => (m.familyName || '').trim().toLowerCase())
        .filter(Boolean)
    );
    const householdsCount = familySet.size;
    const inHouseholdCount = activeDirectory.filter(m =>
      Boolean((m.familyName || '').trim())
    ).length;

    const baptizedCount = activeDirectory.filter(
      m =>
        Boolean(m.baptismDate) ||
        String(m.customFields?.['cf_baptism_date'] || '').trim().length > 0
    ).length;

    const withEnvelope = activeDirectory.filter(m =>
      Boolean((m.envelopeNumber || '').trim())
    ).length;

    return {
      total,
      active,
      visitors,
      youth,
      inactive,
      householdsCount,
      inHouseholdCount,
      baptizedCount,
      withEnvelope,
    };
  }, [activeDirectory]);

  const statusData = useMemo(
    () =>
      [
        { name: 'Active', value: stats.active, color: STATUS_COLORS.ACTIVE },
        { name: 'Visitors', value: stats.visitors, color: STATUS_COLORS.VISITOR },
        { name: 'Youth', value: stats.youth, color: STATUS_COLORS.YOUTH },
        { name: 'Inactive', value: stats.inactive, color: STATUS_COLORS.INACTIVE },
      ].filter(d => d.value > 0),
    [stats]
  );

  const ageGroupData = useMemo(() => {
    const buckets = [
      { label: 'Under 18', count: 0 },
      { label: '18–30', count: 0 },
      { label: '31–50', count: 0 },
      { label: '51–65', count: 0 },
      { label: '65+', count: 0 },
      { label: 'Unlisted', count: 0 },
    ];
    const nowYear = new Date().getFullYear();
    activeDirectory.forEach(m => {
      if (!m.dateOfBirth) {
        buckets[5].count += 1;
        return;
      }
      const yr = Number(m.dateOfBirth.slice(0, 4));
      if (!yr || Number.isNaN(yr)) {
        buckets[5].count += 1;
        return;
      }
      const age = nowYear - yr;
      if (age < 18) buckets[0].count += 1;
      else if (age <= 30) buckets[1].count += 1;
      else if (age <= 50) buckets[2].count += 1;
      else if (age <= 65) buckets[3].count += 1;
      else buckets[4].count += 1;
    });
    return buckets;
  }, [activeDirectory]);

  const upcomingCelebrations = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const list: {
      member: Member;
      type: 'Birthday' | 'Anniversary';
      dateStr: string;
      month: number;
      day: number;
    }[] = [];

    activeDirectory.forEach(m => {
      if (m.dateOfBirth && m.dateOfBirth.length >= 10) {
        const month = Number(m.dateOfBirth.slice(5, 7));
        const day = Number(m.dateOfBirth.slice(8, 10));
        if (month && day) {
          list.push({
            member: m,
            type: 'Birthday',
            dateStr: m.dateOfBirth,
            month,
            day,
          });
        }
      }
      if (m.anniversaryDate && m.anniversaryDate.length >= 10) {
        const month = Number(m.anniversaryDate.slice(5, 7));
        const day = Number(m.anniversaryDate.slice(8, 10));
        if (month && day) {
          list.push({
            member: m,
            type: 'Anniversary',
            dateStr: m.anniversaryDate,
            month,
            day,
          });
        }
      }
    });

    return list
      .sort((a, b) => {
        const aDiff = (a.month - currentMonth + 12) % 12;
        const bDiff = (b.month - currentMonth + 12) % 12;
        if (aDiff !== bDiff) return aDiff - bDiff;
        return a.day - b.day;
      })
      .slice(0, 6);
  }, [activeDirectory]);

  const recentMembers = useMemo(() => {
    return [...activeDirectory]
      .sort((a, b) => (b.joinDate || '').localeCompare(a.joinDate || ''))
      .slice(0, 5);
  }, [activeDirectory]);

  const dataCustomFields = useMemo(
    () => customProfileFields.filter(f => f.type !== 'SECTION'),
    [customProfileFields]
  );

  const quickShortcuts = [
    {
      id: 'INDIVIDUALS' as const,
      title: 'Individuals',
      desc: `${stats.total} profiles`,
      icon: Users,
      tone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'HOUSEHOLDS' as const,
      title: 'Families',
      desc: `${stats.householdsCount} households`,
      icon: Home,
      tone: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
    },
    {
      id: 'GROUPS' as const,
      title: 'Groups',
      desc: 'Fellowship circles',
      icon: Layers,
      tone: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
    },
    {
      id: 'TEAMS' as const,
      title: 'Ministry Teams',
      desc: 'Serving rosters',
      icon: ShieldCheck,
      tone: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
    },
    {
      id: 'FOLLOW_UPS' as const,
      title: 'Follow-Ups',
      desc: 'Newcomers & care',
      icon: HeartHandshake,
      tone: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
    },
    {
      id: 'CONNECTION_CARD' as const,
      title: 'Connection Card',
      desc: 'QR & visitor intake',
      icon: QrCode,
      tone: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-5 pb-6 animate-fade-in">
      {/* Classic Velaza Header Card */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-velaza-500 dark:text-emerald-400">
            Congregation Analytics
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-velaza-900 dark:text-white text-balance">
            People Dashboard
          </h2>
          <p className="text-xs sm:text-[13px] text-velaza-500 dark:text-neutral-400 tabular-nums">
            {stats.total} active directory profiles · {stats.householdsCount} linked households · {stats.baptizedCount} baptized
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onQuickAddMember && (
            <button
              type="button"
              onClick={onQuickAddMember}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('INDIVIDUALS')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Directory</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('INDIVIDUALS')}
          className="text-left rounded-2xl bg-velaza-800 dark:bg-neutral-900 border border-velaza-700/40 dark:border-neutral-800 shadow-lg shadow-velaza-800/15 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-white/80 dark:text-neutral-300 truncate">
              Total Members
            </span>
            <span className="w-8 h-8 rounded-xl bg-white/15 dark:bg-emerald-500/15 text-white dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-white tracking-tight leading-none">
              {stats.total}
            </p>
            <p className="text-xs text-emerald-200 dark:text-emerald-400 font-medium mt-2 tabular-nums">
              {stats.active} Active · {stats.visitors} Visitors
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('HOUSEHOLDS')}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
              Households &amp; Families
            </span>
            <span className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 group-hover:bg-blue-500/18 transition-colors flex items-center justify-center shrink-0">
              <Home className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-velaza-900 dark:text-white tracking-tight leading-none">
              {stats.householdsCount}
            </p>
            <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-2 tabular-nums">
              {stats.inHouseholdCount} members linked to families
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('INDIVIDUALS')}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
              Baptized &amp; Covenanted
            </span>
            <span className="w-8 h-8 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 group-hover:bg-violet-500/18 transition-colors flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-velaza-900 dark:text-white tracking-tight leading-none">
              {stats.baptizedCount}
            </p>
            <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-2 tabular-nums">
              {stats.withEnvelope} assigned giving envelopes
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('CUSTOM_FIELDS')}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
              Custom Profile Fields
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/18 transition-colors flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold font-mono tabular-nums text-velaza-900 dark:text-white tracking-tight leading-none">
              {dataCustomFields.length}
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium mt-2">
              Configure profile fields
            </p>
          </div>
        </button>
      </div>

      {/* Quick People Workspace Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {quickShortcuts.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 hover:shadow-md p-3.5 flex items-center gap-3 min-w-0 transition-all cursor-pointer"
            >
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                <Icon className="w-4 h-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                  {item.title}
                </span>
                <span className="block text-[11px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5 tabular-nums">
                  {item.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Membership Status Donut */}
        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Membership Status Breakdown
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Active, Visitor, Youth, and Inactive distribution
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-5">
            <div className="relative h-48 select-none [&_svg]:outline-none [&_svg_*]:outline-none [&_.recharts-sector]:outline-none [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart style={{ outline: 'none' }}>
                  <Pie
                    data={statusData.length > 0 ? statusData : [{ name: 'None', value: 1, color: '#e5e7eb' }]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    stroke="none"
                    isAnimationActive={false}
                    style={{ outline: 'none' }}
                  >
                    {(statusData.length > 0 ? statusData : [{ name: 'None', value: 1, color: '#e5e7eb' }]).map(
                      (entry, idx) => (
                        <Cell
                          key={`status_cell_${idx}`}
                          fill={entry.color}
                          style={{ outline: 'none' }}
                        />
                      )
                    )}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0];
                      const dotColor = item.payload?.color || '#10B981';
                      const countVal = Number(item.value || 0);
                      const pct =
                        stats.total > 0 ? Math.round((countVal / stats.total) * 100) : 0;
                      return (
                        <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-lg min-w-[148px]">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: dotColor }}
                            />
                            <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300">
                              {item.name}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                              {countVal} {countVal === 1 ? 'Member' : 'Members'}
                            </span>
                            <span className="text-xs font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] text-velaza-500 dark:text-neutral-400">Total</span>
                <span className="text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                  {stats.total}
                </span>
              </div>
            </div>

            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {[
                { label: 'Active Members', val: stats.active, color: STATUS_COLORS.ACTIVE },
                { label: 'Visitors', val: stats.visitors, color: STATUS_COLORS.VISITOR },
                { label: 'Youth', val: stats.youth, color: STATUS_COLORS.YOUTH },
                { label: 'Inactive', val: stats.inactive, color: STATUS_COLORS.INACTIVE },
              ].map(row => {
                const pct = stats.total > 0 ? Math.round((row.val / stats.total) * 100) : 0;
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="font-medium text-velaza-900 dark:text-white truncate">
                        {row.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                      <span className="text-velaza-500 dark:text-neutral-400">{pct}%</span>
                      <span className="font-semibold text-velaza-900 dark:text-white w-6 text-right">
                        {row.val}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Age & Generation Distribution Bar Chart */}
        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Age &amp; Generation Distribution
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Congregation members grouped by age bracket
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
          </div>

          <div className="h-48 select-none [&_svg]:outline-none [&_svg_*]:outline-none [&_.recharts-sector]:outline-none [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageGroupData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} style={{ outline: 'none' }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload.length) return null;
                    const countVal = Number(payload[0]?.value || 0);
                    const pct =
                      stats.total > 0 ? Math.round((countVal / stats.total) * 100) : 0;
                    return (
                      <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-lg min-w-[148px]">
                        <div className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 mb-1">
                          Age {label}
                        </div>
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-sm font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                            {countVal} {countVal === 1 ? 'Person' : 'People'}
                          </span>
                          <span className="text-xs font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400">
                            {pct}%
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36} style={{ outline: 'none' }}>
                  {ageGroupData.map((_, idx) => (
                    <Cell
                      key={`age_bar_${idx}`}
                      fill={AGE_BAR_COLORS[idx % AGE_BAR_COLORS.length]}
                      style={{ outline: 'none' }}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Celebrations & Recent Members Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Cake className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight truncate">
                  Upcoming Birthdays &amp; Anniversaries
                </h3>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                  Celebrations and pastoral touchpoints
                </p>
              </div>
            </div>
          </div>

          {upcomingCelebrations.length === 0 ? (
            <ClassicEmptyState
              icon={<Cake className="w-5 h-5" />}
              title="No upcoming celebrations"
              description="Add birth dates or wedding anniversaries on member profiles to see upcoming reminders."
              className="py-6"
            />
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {upcomingCelebrations.map((item, idx) => (
                <button
                  key={`${item.member.id}_${item.type}_${idx}`}
                  type="button"
                  onClick={() => onSelectMember && onSelectMember(item.member)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 hover:bg-velaza-50 dark:hover:bg-neutral-800/60 -mx-2 px-2 rounded-xl cursor-pointer transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full border font-semibold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                        item.member.name
                      )}`}
                    >
                      {getMemberInitials(item.member.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                        {item.member.name}
                      </p>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums truncate">
                        <span
                          className={
                            item.type === 'Birthday'
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : 'text-rose-600 dark:text-rose-400 font-medium'
                          }
                        >
                          {item.type}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{item.dateStr}</span>
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-velaza-400 dark:text-neutral-500 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight truncate">
                  Recently Joined &amp; Directory Additions
                </h3>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                  Latest members added to the congregation
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('INDIVIDUALS')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentMembers.length === 0 ? (
            <ClassicEmptyState
              icon={<UserPlus className="w-5 h-5" />}
              title="No members added yet"
              description="Add your first member profile to begin building your church directory."
              action={
                onQuickAddMember ? (
                  <button
                    type="button"
                    onClick={onQuickAddMember}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Add Member
                  </button>
                ) : undefined
              }
              className="py-6"
            />
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {recentMembers.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMember && onSelectMember(m)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 hover:bg-velaza-50 dark:hover:bg-neutral-800/60 -mx-2 px-2 rounded-xl cursor-pointer transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full border font-semibold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                        m.name
                      )}`}
                    >
                      {getMemberInitials(m.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                        {m.name}
                      </p>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                        {m.familyName || 'Individual'} · {m.mobile || m.email || 'No contact'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-velaza-500 dark:text-neutral-400 shrink-0">
                    {m.joinDate || 'Active'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
