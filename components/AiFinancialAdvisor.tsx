import React, { useState, useMemo } from 'react';
import {
  Transaction,
  Member,
  Fund,
  Budget,
  ChurchGroup,
  ChurchTeam,
  ChurchEvent,
  NewcomerFollowUp,
  PrayerRequestItem,
  ChurchAppointmentItem,
  ChurchTaskItem,
  TransactionType,
} from '../types';
import { generateFinancialAdvice } from '../services/geminiService';
import {
  Sparkles,
  Send,
  Loader2,
  Bot,
  Users,
  HeartHandshake,
  Calendar,
  CheckSquare,
  Wallet,
  Copy,
  Check,
} from 'lucide-react';
import { PageTopActions } from './BulkActionSystem';

interface AiFinancialAdvisorProps {
  transactions: Transaction[];
  members: Member[];
  funds?: Fund[];
  budgets?: Budget[];
  groups?: ChurchGroup[];
  teams?: ChurchTeam[];
  events?: ChurchEvent[];
  newcomerFollowUps?: NewcomerFollowUp[];
  followUps?: NewcomerFollowUp[];
  prayerRequests?: PrayerRequestItem[];
  appointments?: ChurchAppointmentItem[];
  tasks?: ChurchTaskItem[];
  currencySymbol?: string;
  churchName?: string;
}

type AdvisorDomain = 'ALL' | 'PEOPLE' | 'CARE' | 'EVENTS' | 'TEAMS' | 'FINANCE';

const DOMAIN_TABS: {
  id: AdvisorDomain;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  prompts: string[];
}[] = [
  {
    id: 'ALL',
    label: 'All Church',
    icon: Sparkles,
    prompts: [
      'Give me a complete executive health summary across People, Care, Events, Teams, and Finance',
      'What are the top 3 priorities our pastoral & admin team should focus on this week?',
      'Draft a Sunday announcement & bulletin update from our upcoming events and ministry highlights',
      'Analyze how member growth, attendance, and stewardship connect right now',
    ],
  },
  {
    id: 'PEOPLE',
    label: 'People & Growth',
    icon: Users,
    prompts: [
      'Analyze our member directory growth and small group participation',
      'Suggest strategies to connect unconnected members into small groups',
      'Draft a warm welcome email for new church members this month',
      'How can we improve family and youth engagement?',
    ],
  },
  {
    id: 'CARE',
    label: 'Care & Follow-Ups',
    icon: HeartHandshake,
    prompts: [
      'Summarize our newcomer Connection Card follow-ups and pending pastoral care items',
      'Draft a compassionate follow-up message for first-time Sunday visitors',
      'Summarize active prayer requests and suggest a pastoral care plan',
      'Create a 4-week assimilation workflow for new visitors',
    ],
  },
  {
    id: 'EVENTS',
    label: 'Events & Attendance',
    icon: Calendar,
    prompts: [
      'Review our scheduled events, check-in attendance, and volunteer readiness',
      'Draft an engaging WhatsApp & Email reminder for our next church event',
      'How can we boost RSVP and check-in rates for upcoming events?',
      'Suggest a seasonal church calendar plan for the next quarter',
    ],
  },
  {
    id: 'TEAMS',
    label: 'Teams & Tasks',
    icon: CheckSquare,
    prompts: [
      'Summarize our volunteer ministry teams and open tasks',
      'Draft an appreciation note for our serving volunteers and team leaders',
      'How can we prevent volunteer burnout and recruit new team members?',
      'Prioritize our open ministry tasks for this week',
    ],
  },
  {
    id: 'FINANCE',
    label: 'Finance & Stewardship',
    icon: Wallet,
    prompts: [
      'Analyze our income vs. expense trends and net stewardship health',
      'Draft a heartfelt thank-you note for faithful tithers and donors',
      'Where can we optimize church expenses while supporting ministry growth?',
      "Summarize this month's giving and expense categories for the board report",
    ],
  },
];

const AiFinancialAdvisor: React.FC<AiFinancialAdvisorProps> = ({
  transactions,
  members,
  groups = [],
  teams = [],
  events = [],
  newcomerFollowUps,
  followUps = [],
  prayerRequests = [],
  appointments = [],
  tasks = [],
}) => {
  const effectiveFollowUps = newcomerFollowUps || followUps;
  const [activeDomain, setActiveDomain] = useState<AdvisorDomain>('ALL');
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const activeMembers = members.filter(m => !m.isArchived);
    const activeTx = transactions.filter(t => !t.isArchived);
    const totalIncome = activeTx
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = activeTx
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);
    const pendingFollowUps = effectiveFollowUps.filter(
      f => f.stageId !== 'INTEGRATED' && f.status !== 'COMPLETED'
    );
    const openPrayers = prayerRequests.filter(
      p => p.status === 'ACTIVE'
    );
    const openTasks = tasks.filter(t => t.status !== 'COMPLETED');

    return {
      membersCount: activeMembers.length,
      groupsCount: groups.length,
      teamsCount: teams.length,
      eventsCount: events.length,
      followUpsCount: effectiveFollowUps.length,
      pendingFollowUpsCount: pendingFollowUps.length,
      prayerRequestsCount: prayerRequests.length,
      openPrayerRequestsCount: openPrayers.length,
      appointmentsCount: appointments.length,
      openTasksCount: openTasks.length,
      netBalance: totalIncome - totalExpense,
    };
  }, [
    members,
    transactions,
    groups,
    teams,
    events,
    effectiveFollowUps,
    prayerRequests,
    appointments,
    tasks,
  ]);

  const currentDomainConfig =
    DOMAIN_TABS.find(d => d.id === activeDomain) || DOMAIN_TABS[0];

  const handleAskAi = async (customPrompt?: string) => {
    const promptToRun = (customPrompt ?? query).trim();
    if (!promptToRun) return;
    if (customPrompt) setQuery(customPrompt);

    setIsLoading(true);
    setResponse(null);
    try {
      const eventNames = events
        .slice(0, 5)
        .map(e => `${e.title} (${e.date})`)
        .join(', ');
      const teamNames = teams
        .slice(0, 5)
        .map(t => `${t.name} (${(t.members || t.memberIds || []).length} members)`)
        .join(', ');
      const result = await generateFinancialAdvice(
        transactions,
        members,
        `[${currentDomainConfig.label}] ${promptToRun}`,
        {
          groupsCount: stats.groupsCount,
          teamsCount: stats.teamsCount,
          eventsCount: stats.eventsCount,
          followUpsCount: stats.followUpsCount,
          pendingFollowUpsCount: stats.pendingFollowUpsCount,
          prayerRequestsCount: stats.prayerRequestsCount,
          openPrayerRequestsCount: stats.openPrayerRequestsCount,
          appointmentsCount: stats.appointmentsCount,
          openTasksCount: stats.openTasksCount,
          summaryNotes: `Upcoming Events: ${eventNames || 'None'}; Teams: ${teamNames || 'None'}`,
        }
      );
      setResponse(result);
    } catch {
      setResponse("Sorry, I couldn't reach the AI service. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-20">
      {/* Top Header Row + Right-Aligned Second-Row Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="hidden lg:flex items-center gap-2.5">
          <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white tracking-tight">
            AI Church Advisor
          </h2>
        </div>
        <PageTopActions includeThreeDotMenu />
      </div>

      {/* Live Whole-Church Snapshot Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              People
            </p>
            <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white tabular-nums">
              {stats.membersCount} · {stats.groupsCount} Groups
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Care &amp; Follow-Up
            </p>
            <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white tabular-nums">
              {stats.pendingFollowUpsCount} Active · {stats.openPrayerRequestsCount} Prayers
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Events
            </p>
            <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white tabular-nums">
              {stats.eventsCount} Scheduled
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <CheckSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Teams &amp; Tasks
            </p>
            <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white tabular-nums">
              {stats.teamsCount} Teams · {stats.openTasksCount} Tasks
            </p>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
          <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Ledger Entries
            </p>
            <p className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white tabular-nums">
              {transactions.filter(t => !t.isArchived).length} Records
            </p>
          </div>
        </div>
      </div>

      {/* Main Advisor Card */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-6 border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
        {/* Domain Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {DOMAIN_TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeDomain === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDomain(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Prompt Input */}
        <div className="bg-velaza-50 dark:bg-neutral-800 p-1.5 rounded-xl flex items-center border border-velaza-200 dark:border-neutral-700">
          <input
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-xs sm:text-sm text-velaza-800 dark:text-white placeholder-velaza-400 px-3 py-2"
            placeholder={`Ask about ${currentDomainConfig.label.toLowerCase()}...`}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAskAi()}
          />
          <button
            type="button"
            onClick={() => handleAskAi()}
            disabled={isLoading || !query.trim()}
            className="bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-lg hover:bg-velaza-900 dark:hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Ask Advisor</span>
          </button>
        </div>

        {/* Quick Prompts for Active Domain */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {currentDomainConfig.prompts.map((q, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleAskAi(q)}
              className="text-left text-xs bg-velaza-50/70 dark:bg-neutral-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-velaza-800 dark:text-slate-200 px-3 py-2.5 rounded-xl border border-velaza-200/80 dark:border-neutral-700 hover:border-emerald-500/40 transition-colors flex items-start gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="font-semibold leading-snug">{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Advisor Response */}
      {response && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xs border border-velaza-200 dark:border-neutral-800 p-4 sm:p-6 animate-fade-in space-y-3">
          <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <span className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-white">
                Advisor Insight · {currentDomainConfig.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(response);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="px-2.5 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <div className="prose prose-slate dark:prose-invert max-w-none">
            <p className="whitespace-pre-wrap text-xs sm:text-sm text-velaza-800 dark:text-slate-200 leading-relaxed">
              {response}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiFinancialAdvisor;