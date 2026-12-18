import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Cake,
  Heart,
  UserPlus,
  PhoneCall,
  Clock,
  Plus,
  ChevronRight,
  Check,
  Trash2,
  Settings,
  Users,
  Wallet,
  Sparkles,
  ArrowLeft,
  Calendar,
} from 'lucide-react';
import {
  Member,
  NewcomerFollowUp,
  FollowUpStageConfig,
  Batch,
  Transaction,
  Budget,
  PrayerRequestItem,
  GlobalCallReminderConfig,
  CustomNotificationReminder,
  NotificationPreferences,
  NotificationFrequency,
  ChurchGroup,
  ChurchTeam,
} from '../types';
import { formatAppDate, formatAppTime } from '../constants';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import { CustomSelect } from './CustomSelect';
import { DEFAULT_NEWCOMER_FOLLOW_UPS } from './FollowUpManager';
import { PageTopActions } from './BulkActionSystem';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  masterEnabled: true,
  followUpsEnabled: true,
  followUpCallReminderEnabled: true,
  followUpPreSundayCall: true,
  followUpNewVisitorAssignedEnabled: true,
  followUpNewAssigned: true,
  followUpScheduledDueEnabled: true,
  followUpScheduledDue: true,
  birthdaysEnabled: true,
  birthdaysFrequency: 'WEEKLY',
  birthdaysWeeklyDay: 'Monday',
  birthdaysMonthlyRule: '1ST',
  birthdaysTime: '09:00',
  anniversariesEnabled: true,
  anniversariesFrequency: 'WEEKLY',
  anniversariesWeeklyDay: 'Monday',
  anniversariesMonthlyRule: '1ST',
  anniversariesTime: '09:00',
  newcomersEnabled: true,
  prayerRequestsEnabled: true,
  groupsEnabled: true,
  groupTeamUpdatesEnabled: true,
  financeAlertsEnabled: true,
};

export const WEEKDAY_OPTIONS = [
  { value: 'Monday', label: 'Every Monday' },
  { value: 'Tuesday', label: 'Every Tuesday' },
  { value: 'Wednesday', label: 'Every Wednesday' },
  { value: 'Thursday', label: 'Every Thursday' },
  { value: 'Friday', label: 'Every Friday' },
  { value: 'Saturday', label: 'Every Saturday' },
  { value: 'Sunday', label: 'Every Sunday' },
];

export const MONTHLY_SCHEDULE_OPTIONS = [
  { value: '1ST', label: '1st Day' },
  { value: '2ND', label: '2nd Day' },
  { value: '5TH', label: '5th Day' },
  { value: '10TH', label: '10th Day' },
  { value: '15TH', label: '15th Day' },
  { value: 'FIRST_MONDAY', label: 'First Monday' },
  { value: 'SECOND_MONDAY', label: 'Second Monday' },
  { value: 'LAST_DAY', label: 'Last Day' },
];

export const getMonthlyRuleLabel = (rule?: string): string => {
  const found = MONTHLY_SCHEDULE_OPTIONS.find(o => o.value === rule);
  return found ? found.label : '1st Day';
};

/**
 * Tactile Android-Style Switch (Left = Off, Right = On)
 */
export const AndroidSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
  ariaLabel?: string;
}> = ({ checked, onChange, disabled = false, label, ariaLabel }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || label || 'Toggle switch'}
      disabled={disabled}
      onClick={e => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none touch-manipulation ${
        disabled ? 'opacity-45 cursor-not-allowed' : ''
      } ${
        checked
          ? 'bg-emerald-600 dark:bg-emerald-500'
          : 'bg-velaza-300 dark:bg-neutral-700'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
};

export interface NotificationSettingsPanelProps {
  embedded?: boolean;
  notificationPreferences?: NotificationPreferences;
  onSaveNotificationPreferences?: (next: NotificationPreferences) => void;
  globalCallReminder?: GlobalCallReminderConfig;
  onSaveGlobalCallReminder?: (next: GlobalCallReminderConfig) => void;
  customReminders?: CustomNotificationReminder[];
  onSaveCustomReminders?: (reminders: CustomNotificationReminder[]) => void;
  onBackToFeed?: () => void;
  createSectionRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Full-Screen (Page-Inline) Notification Settings & Custom Reminder Builder
 * Never covers the top bar or mobile hamburger menu.
 */
export const NotificationSettingsPanel: React.FC<
  NotificationSettingsPanelProps
> = ({
  notificationPreferences,
  onSaveNotificationPreferences,
  globalCallReminder,
  onSaveGlobalCallReminder,
  customReminders,
  onSaveCustomReminders,
  onBackToFeed,
  createSectionRef,
}) => {
  const [localPrefs, setLocalPrefs] = useState<NotificationPreferences>(() => {
    if (notificationPreferences) {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...notificationPreferences };
    }
    try {
      const raw = localStorage.getItem('cfb_notification_prefs_v1');
      if (raw) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(raw) };
      }
    } catch {}
    return DEFAULT_NOTIFICATION_PREFERENCES;
  });

  const prefs: NotificationPreferences = notificationPreferences
    ? { ...DEFAULT_NOTIFICATION_PREFERENCES, ...notificationPreferences }
    : localPrefs;

  const updatePrefs = (patch: Partial<NotificationPreferences>) => {
    const next: NotificationPreferences = { ...prefs, ...patch };
    setLocalPrefs(next);
    try {
      localStorage.setItem('cfb_notification_prefs_v1', JSON.stringify(next));
    } catch {}
    onSaveNotificationPreferences?.(next);
  };

  const [localCallReminder, setLocalCallReminder] =
    useState<GlobalCallReminderConfig>(() => {
      if (globalCallReminder) return globalCallReminder;
      try {
        const raw = localStorage.getItem('cfb_global_call_reminder_v1');
        if (raw) return JSON.parse(raw);
      } catch {}
      return { enabled: true, dayOfWeek: 'Friday', time: '18:30' };
    });

  const effectiveGlobalCallReminder = globalCallReminder ?? localCallReminder;

  const updateGlobalCallReminder = (patch: Partial<GlobalCallReminderConfig>) => {
    const next = { ...effectiveGlobalCallReminder, ...patch };
    setLocalCallReminder(next);
    try {
      localStorage.setItem('cfb_global_call_reminder_v1', JSON.stringify(next));
    } catch {}
    onSaveGlobalCallReminder?.(next);
  };

  const [localCustomReminders, setLocalCustomReminders] = useState<
    CustomNotificationReminder[]
  >(() => {
    if (customReminders) return customReminders;
    try {
      const raw = localStorage.getItem('cfb_custom_reminders_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const effectiveReminders = customReminders ?? localCustomReminders;

  const saveReminders = (next: CustomNotificationReminder[]) => {
    setLocalCustomReminders(next);
    try {
      localStorage.setItem('cfb_custom_reminders_v1', JSON.stringify(next));
    } catch {}
    onSaveCustomReminders?.(next);
  };

  // Create Notification Reminder State (Located at the bottom of Notification Settings)
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [remTime, setRemTime] = useState('18:00');
  const [remRepeat, setRemRepeat] =
    useState<NonNullable<CustomNotificationReminder['repeatFrequency']>>('ONCE');
  const [remTargetTab, setRemTargetTab] =
    useState<NonNullable<CustomNotificationReminder['targetTab']>>('FOLLOW_UPS');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const handleAddCustomReminder = (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    const cleanTitle = remTitle.trim();
    if (!cleanTitle) return;
    const created: CustomNotificationReminder = {
      id: `rem_${Date.now().toString(36)}`,
      title: cleanTitle,
      date: remDate,
      time: remTime,
      repeatFrequency: remRepeat,
      targetTab: remTargetTab,
      createdAt: new Date().toISOString(),
    };
    saveReminders([created, ...effectiveReminders]);
    setRemTitle('');
    setSavedBanner('Notification reminder created');
    window.setTimeout(() => setSavedBanner(null), 2600);
  };

  const callReminderEnabled =
    (prefs.followUpCallReminderEnabled ?? prefs.followUpPreSundayCall ?? true) &&
    effectiveGlobalCallReminder.enabled;
  const scheduledDueEnabled =
    prefs.followUpScheduledDueEnabled ?? prefs.followUpScheduledDue ?? true;
  const newAssignedEnabled =
    prefs.followUpNewVisitorAssignedEnabled ?? prefs.followUpNewAssigned ?? true;
  const groupsRosterEnabled =
    prefs.groupsEnabled ?? prefs.groupTeamUpdatesEnabled ?? true;

  return (
    <div className="space-y-4 animate-fade-in">
      {onBackToFeed && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToFeed}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Notifications</span>
          </button>

          {savedBanner && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Check className="w-3.5 h-3.5" />
              <span>{savedBanner}</span>
            </span>
          )}
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 px-4 py-3.5 shadow-2xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
            All Notifications
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <AndroidSwitch
            checked={prefs.masterEnabled}
            onChange={val => updatePrefs({ masterEnabled: val })}
            label="All Notifications Toggle"
          />
        </div>
      </div>

      {/* 1. Follow-Up Reminders */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4" />
            </div>
            <h4 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white">
              Follow-Up Reminders
            </h4>
          </div>

          <AndroidSwitch
            checked={prefs.followUpsEnabled}
            onChange={val => updatePrefs({ followUpsEnabled: val })}
            label="Follow-Up Reminders Toggle"
          />
        </div>

        {prefs.followUpsEnabled && (
          <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
            {/* Sub-toggle 1: Pre-Sunday Call Reminder */}
            <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                  Pre-Sunday Call Reminder
                </p>
                <AndroidSwitch
                  checked={callReminderEnabled}
                  onChange={val => {
                    updatePrefs({
                      followUpCallReminderEnabled: val,
                      followUpPreSundayCall: val,
                    });
                    updateGlobalCallReminder({ enabled: val });
                  }}
                  label="Pre-Sunday Call Reminder"
                />
              </div>

              {callReminderEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Reminder Day of Week
                    </label>
                    <CustomSelect
                      value={effectiveGlobalCallReminder.dayOfWeek}
                      onChange={day =>
                        updateGlobalCallReminder({ dayOfWeek: day })
                      }
                      options={WEEKDAY_OPTIONS}
                    />
                  </div>
                  <div>
                    <CustomTimePicker
                      label="Reminder Time"
                      value={effectiveGlobalCallReminder.time}
                      onChange={time => updateGlobalCallReminder({ time })}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Sub-toggle 2: Scheduled Follow-Up Due */}
            <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                Scheduled Follow-Up Due Date Alerts
              </p>
              <AndroidSwitch
                checked={scheduledDueEnabled}
                onChange={val =>
                  updatePrefs({
                    followUpScheduledDueEnabled: val,
                    followUpScheduledDue: val,
                  })
                }
                label="Scheduled Follow-Up Due Date Alerts"
              />
            </div>

            {/* Sub-toggle 3: New Visitor Assigned */}
            <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                New Visitor Assigned to Member
              </p>
              <AndroidSwitch
                checked={newAssignedEnabled}
                onChange={val =>
                  updatePrefs({
                    followUpNewVisitorAssignedEnabled: val,
                    followUpNewAssigned: val,
                  })
                }
                label="New Visitor Assigned to Member"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Member Birthdays & 3. Wedding Anniversaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Member Birthdays Card */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center shrink-0">
                <Cake className="w-4 h-4" />
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Member Birthdays
              </h4>
            </div>
            <AndroidSwitch
              checked={prefs.birthdaysEnabled}
              onChange={val => updatePrefs({ birthdaysEnabled: val })}
              label="Member Birthdays Toggle"
            />
          </div>

          {prefs.birthdaysEnabled && (
            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                  Reminder Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'DAILY', label: 'Daily' },
                      { id: 'WEEKLY', label: 'Weekly' },
                      { id: 'MONTHLY', label: 'Monthly' },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrefs({ birthdaysFrequency: opt.id })}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all ${
                        prefs.birthdaysFrequency === opt.id
                          ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600 shadow-2xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:border-emerald-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {prefs.birthdaysFrequency === 'WEEKLY' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Which Day of the Week
                    </label>
                    <CustomSelect
                      value={prefs.birthdaysWeeklyDay || 'Monday'}
                      onChange={val => updatePrefs({ birthdaysWeeklyDay: val })}
                      options={WEEKDAY_OPTIONS}
                    />
                  </div>
                )}

                {prefs.birthdaysFrequency === 'MONTHLY' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Which Day of the Month
                    </label>
                    <CustomSelect
                      value={prefs.birthdaysMonthlyRule || '1ST'}
                      onChange={val => updatePrefs({ birthdaysMonthlyRule: val })}
                      options={MONTHLY_SCHEDULE_OPTIONS}
                    />
                  </div>
                )}

                <div
                  className={
                    prefs.birthdaysFrequency === 'DAILY' ? 'sm:col-span-2' : ''
                  }
                >
                  <CustomTimePicker
                    label="Notification Time"
                    value={prefs.birthdaysTime || '09:00'}
                    onChange={val => updatePrefs({ birthdaysTime: val })}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wedding Anniversaries Card */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Wedding Anniversaries
              </h4>
            </div>
            <AndroidSwitch
              checked={prefs.anniversariesEnabled}
              onChange={val => updatePrefs({ anniversariesEnabled: val })}
              label="Wedding Anniversaries Toggle"
            />
          </div>

          {prefs.anniversariesEnabled && (
            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                  Reminder Frequency
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'DAILY', label: 'Daily' },
                      { id: 'WEEKLY', label: 'Weekly' },
                      { id: 'MONTHLY', label: 'Monthly' },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updatePrefs({ anniversariesFrequency: opt.id })
                      }
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition-all ${
                        prefs.anniversariesFrequency === opt.id
                          ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600 shadow-2xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:border-emerald-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {prefs.anniversariesFrequency === 'WEEKLY' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Which Day of the Week
                    </label>
                    <CustomSelect
                      value={prefs.anniversariesWeeklyDay || 'Monday'}
                      onChange={val =>
                        updatePrefs({ anniversariesWeeklyDay: val })
                      }
                      options={WEEKDAY_OPTIONS}
                    />
                  </div>
                )}

                {prefs.anniversariesFrequency === 'MONTHLY' && (
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Which Day of the Month
                    </label>
                    <CustomSelect
                      value={prefs.anniversariesMonthlyRule || '1ST'}
                      onChange={val =>
                        updatePrefs({ anniversariesMonthlyRule: val })
                      }
                      options={MONTHLY_SCHEDULE_OPTIONS}
                    />
                  </div>
                )}

                <div
                  className={
                    prefs.anniversariesFrequency === 'DAILY'
                      ? 'sm:col-span-2'
                      : ''
                  }
                >
                  <CustomTimePicker
                    label="Notification Time"
                    value={prefs.anniversariesTime || '09:00'}
                    onChange={val => updatePrefs({ anniversariesTime: val })}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Additional Alert Categories with Android Switches */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-2xs space-y-3">
        <h4 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
          Ministry &amp; Finance Alert Categories
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserPlus className="w-4 h-4 text-blue-600 shrink-0" />
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                Newcomers &amp; Connection Cards
              </p>
            </div>
            <AndroidSwitch
              checked={prefs.newcomersEnabled}
              onChange={val => updatePrefs({ newcomersEnabled: val })}
              label="Newcomers and Connection Cards"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Heart className="w-4 h-4 text-rose-500 shrink-0" />
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                Active Prayer Requests
              </p>
            </div>
            <AndroidSwitch
              checked={prefs.prayerRequestsEnabled}
              onChange={val => updatePrefs({ prayerRequestsEnabled: val })}
              label="Active Prayer Requests"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                Group &amp; Serving Team Rosters
              </p>
            </div>
            <AndroidSwitch
              checked={groupsRosterEnabled}
              onChange={val =>
                updatePrefs({
                  groupsEnabled: val,
                  groupTeamUpdatesEnabled: val,
                })
              }
              label="Group and Serving Team Rosters"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Wallet className="w-4 h-4 text-purple-600 shrink-0" />
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                Finance &amp; Batch Alerts
              </p>
            </div>
            <AndroidSwitch
              checked={prefs.financeAlertsEnabled}
              onChange={val => updatePrefs({ financeAlertsEnabled: val })}
              label="Finance and Batch Alerts"
            />
          </div>
        </div>
      </div>

      {/* 5. Bottom Section: Create Notification Reminder Inside Notification Settings */}
      <div
        ref={createSectionRef as React.LegacyRef<HTMLDivElement>}
        className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-6 shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-velaza-100 dark:border-neutral-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <h4 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
              Create Notification Reminder
            </h4>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1">
                Reminder Note <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={remTitle}
                onChange={e => setRemTitle(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomReminder();
                  }
                }}
                placeholder="e.g. Call newcomers before Sunday service"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1">
                Date
              </label>
              <CustomDatePicker value={remDate} onChange={setRemDate} />
            </div>

            <div className="sm:col-span-3">
              <CustomTimePicker
                label="Time"
                value={remTime}
                onChange={setRemTime}
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1">
                Repeat Schedule
              </label>
              <CustomSelect
                value={remRepeat}
                onChange={val =>
                  setRemRepeat(
                    val as NonNullable<
                      CustomNotificationReminder['repeatFrequency']
                    >
                  )
                }
                options={[
                  { value: 'ONCE', label: 'One-Time' },
                  { value: 'DAILY', label: 'Daily' },
                  { value: 'WEEKLY', label: 'Weekly' },
                  { value: 'MONTHLY', label: 'Monthly' },
                ]}
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1">
                Target Page
              </label>
              <CustomSelect
                value={remTargetTab}
                onChange={val =>
                  setRemTargetTab(
                    val as NonNullable<CustomNotificationReminder['targetTab']>
                  )
                }
                options={[
                  { value: 'FOLLOW_UPS', label: 'Follow-Ups' },
                  { value: 'INDIVIDUALS', label: 'Members' },
                  { value: 'PRAYER_REQUESTS', label: 'Prayer Requests' },
                  { value: 'GROUPS', label: 'Groups' },
                  { value: 'TEAMS', label: 'Serving Teams' },
                  { value: 'COMMUNICATION', label: 'Communication' },
                ]}
              />
            </div>

            <div className="sm:col-span-4 flex items-end">
              <button
                type="button"
                onClick={handleAddCustomReminder}
                className="w-full py-2.5 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Reminder</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Custom Reminders List */}
        {effectiveReminders.length > 0 && (
          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Scheduled Custom Reminders ({effectiveReminders.length})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {effectiveReminders.map(rem => (
                <div
                  key={rem.id}
                  className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                      {rem.title}
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                      <Calendar className="w-3 h-3 inline mr-1 text-emerald-600" />
                      {formatAppDate(rem.date)}
                      {rem.time ? ` · ${formatAppTime(rem.time)}` : ''}
                      {rem.repeatFrequency && rem.repeatFrequency !== 'ONCE'
                        ? ` · ${rem.repeatFrequency}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveReminders(
                        effectiveReminders.filter(r => r.id !== rem.id)
                      )
                    }
                    title="Delete custom reminder"
                    className="p-1.5 rounded-lg text-velaza-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface NotificationsManagerProps {
  members: Member[];
  newcomerFollowUps?: NewcomerFollowUp[];
  followUpStages?: FollowUpStageConfig[];
  prayerRequests?: PrayerRequestItem[];
  globalCallReminder?: GlobalCallReminderConfig;
  onSaveGlobalCallReminder?: (next: GlobalCallReminderConfig) => void;
  notificationPreferences?: NotificationPreferences;
  onSaveNotificationPreferences?: (next: NotificationPreferences) => void;
  customReminders?: CustomNotificationReminder[];
  onSaveCustomReminders?: (reminders: CustomNotificationReminder[]) => void;
  customGroups?: ChurchGroup[];
  customTeams?: ChurchTeam[];
  batches: Batch[];
  transactions: Transaction[];
  budgets: Budget[];
  churchName?: string;
  currencySymbol?: string;
  onNavigateMembersTab: (
    tab:
      | 'DASHBOARD'
      | 'INDIVIDUALS'
      | 'HOUSEHOLDS'
      | 'GROUPS'
      | 'TEAMS'
      | 'FOLLOW_UPS'
      | 'CONNECTION_CARD'
      | 'PRAYER_REQUESTS'
      | 'COMMUNICATION'
      | 'CUSTOM_FIELDS'
  ) => void;
  onNavigateFinanceView: (
    view: 'BATCHES' | 'RECONCILIATION' | 'BUDGETS' | 'TRANSACTIONS'
  ) => void;
}

const getDaysUntilMonthDay = (ymd?: string): number | null => {
  if (!ymd || ymd.length < 8) return null;
  const parts = ymd.split('-');
  if (parts.length !== 3) return null;
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(month) || isNaN(day)) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextDate = new Date(now.getFullYear(), month, day);
  if (nextDate < today) {
    nextDate = new Date(now.getFullYear() + 1, month, day);
  }
  return Math.round(
    (nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
};

const getNextOccurrenceIso = (ymd?: string): string => {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  if (!ymd) return todayIso;
  const parts = ymd.split('-');
  if (parts.length !== 3) return todayIso;
  const month = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(month) || isNaN(day)) return todayIso;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let nextDate = new Date(now.getFullYear(), month, day);
  if (nextDate < today) {
    nextDate = new Date(now.getFullYear() + 1, month, day);
  }
  const y = nextDate.getFullYear();
  const m = String(nextDate.getMonth() + 1).padStart(2, '0');
  const d = String(nextDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const maxDaysForFrequency = (freq: NotificationFrequency): number => {
  if (freq === 'DAILY') return 1;
  if (freq === 'WEEKLY') return 7;
  return 31;
};

export const NotificationsManager: React.FC<NotificationsManagerProps> = ({
  members,
  newcomerFollowUps,
  prayerRequests,
  globalCallReminder,
  onSaveGlobalCallReminder,
  notificationPreferences,
  onSaveNotificationPreferences,
  customReminders,
  onSaveCustomReminders,
  customGroups = [],
  customTeams = [],
  batches,
  transactions,
  onNavigateMembersTab,
  onNavigateFinanceView,
}) => {
  // Full-Page Inline View Mode: 'FEED' vs 'SETTINGS' (Never covers hamburger menu)
  const [activeViewMode, setActiveViewMode] = useState<'FEED' | 'SETTINGS'>(
    'FEED'
  );
  const createReminderRef = useRef<HTMLDivElement | null>(null);

  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_dismissed_notifications_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const [localPrefs, setLocalPrefs] = useState<NotificationPreferences>(() => {
    if (notificationPreferences) {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...notificationPreferences };
    }
    try {
      const raw = localStorage.getItem('cfb_notification_prefs_v1');
      if (raw) {
        return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(raw) };
      }
    } catch {}
    return DEFAULT_NOTIFICATION_PREFERENCES;
  });

  const prefs: NotificationPreferences = notificationPreferences
    ? { ...DEFAULT_NOTIFICATION_PREFERENCES, ...notificationPreferences }
    : localPrefs;

  const updatePrefs = (patch: Partial<NotificationPreferences>) => {
    const next: NotificationPreferences = { ...prefs, ...patch };
    setLocalPrefs(next);
    try {
      localStorage.setItem('cfb_notification_prefs_v1', JSON.stringify(next));
    } catch {}
    onSaveNotificationPreferences?.(next);
  };

  const [localCustomReminders, setLocalCustomReminders] = useState<
    CustomNotificationReminder[]
  >(() => {
    if (customReminders) return customReminders;
    try {
      const raw = localStorage.getItem('cfb_custom_reminders_v1');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  const effectiveReminders = customReminders ?? localCustomReminders;

  const saveReminders = (next: CustomNotificationReminder[]) => {
    setLocalCustomReminders(next);
    try {
      localStorage.setItem('cfb_custom_reminders_v1', JSON.stringify(next));
    } catch {}
    onSaveCustomReminders?.(next);
  };

  const dismissNotification = (id: string) => {
    const next = [...dismissedIds, id];
    setDismissedIds(next);
    try {
      localStorage.setItem(
        'cfb_dismissed_notifications_v1',
        JSON.stringify(next)
      );
    } catch {}
  };

  const effectiveFollowUps = useMemo(() => {
    if (newcomerFollowUps && newcomerFollowUps.length > 0)
      return newcomerFollowUps;
    try {
      const raw = localStorage.getItem('cfb_newcomer_followups_v1');
      if (raw) return JSON.parse(raw) as NewcomerFollowUp[];
    } catch {}
    return DEFAULT_NEWCOMER_FOLLOW_UPS;
  }, [newcomerFollowUps]);

  const [localCallReminder, setLocalCallReminder] =
    useState<GlobalCallReminderConfig>(() => {
      if (globalCallReminder) return globalCallReminder;
      try {
        const raw = localStorage.getItem('cfb_global_call_reminder_v1');
        if (raw) return JSON.parse(raw);
      } catch {}
      return { enabled: true, dayOfWeek: 'Friday', time: '18:30' };
    });

  const effectiveGlobalCallReminder = globalCallReminder ?? localCallReminder;

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Build ChMeetings-style notifications with date segregation
  const feedItems = useMemo(() => {
    if (!prefs.masterEnabled) return [];

    const items: {
      id: string;
      type:
        | 'BIRTHDAY'
        | 'ANNIVERSARY'
        | 'NEWCOMER'
        | 'PRAYER'
        | 'CALL_REMINDER'
        | 'FOLLOW_UP_DUE'
        | 'GROUP_UPDATE'
        | 'FINANCE'
        | 'CUSTOM';
      title: string;
      subtitle: string;
      badge: string;
      dateKey: string; // YYYY-MM-DD for grouping by date
      sectionGroup: 'TODAY' | 'THIS_WEEK' | 'UPCOMING';
      targetTab?:
        | 'INDIVIDUALS'
        | 'FOLLOW_UPS'
        | 'PRAYER_REQUESTS'
        | 'GROUPS'
        | 'TEAMS'
        | 'COMMUNICATION';
      financeView?: 'BATCHES' | 'RECONCILIATION';
      customReminderId?: string;
    }[] = [];

    // 1. Custom Reminders created by user
    effectiveReminders.forEach(rem => {
      const repeatLabel =
        rem.repeatFrequency && rem.repeatFrequency !== 'ONCE'
          ? ` · Repeats ${rem.repeatFrequency.toLowerCase()}`
          : '';
      const isToday = rem.date === todayIso;
      items.push({
        id: `custom_rem_${rem.id}`,
        type: 'CUSTOM',
        title: rem.title,
        subtitle: `Scheduled ${formatAppDate(rem.date)}${
          rem.time ? ` at ${formatAppTime(rem.time)}` : ''
        }${repeatLabel}`,
        badge: rem.time ? formatAppTime(rem.time) : formatAppDate(rem.date),
        dateKey: rem.date || todayIso,
        sectionGroup: isToday ? 'TODAY' : 'THIS_WEEK',
        targetTab: rem.targetTab || 'FOLLOW_UPS',
        customReminderId: rem.id,
      });
    });

    // 2. Follow-Ups Category (Master Toggle + Sub-Toggles)
    if (prefs.followUpsEnabled) {
      const callEnabled =
        (prefs.followUpCallReminderEnabled ??
          prefs.followUpPreSundayCall ??
          true) &&
        effectiveGlobalCallReminder.enabled;
      if (callEnabled) {
        const activeNewcomersCount = effectiveFollowUps.filter(
          f => !f.convertedMemberId && !f.doNotCallOrMessage
        ).length;
        if (activeNewcomersCount > 0) {
          items.push({
            id: `global_call_rem_${effectiveGlobalCallReminder.dayOfWeek}`,
            type: 'CALL_REMINDER',
            title: `Pre-Sunday Newcomer Call Reminder (${effectiveGlobalCallReminder.dayOfWeek})`,
            subtitle: `Call ${activeNewcomersCount} newcomer${
              activeNewcomersCount === 1 ? '' : 's'
            } before Sunday service · ${
              effectiveGlobalCallReminder.dayOfWeek
            } at ${formatAppTime(effectiveGlobalCallReminder.time)}`,
            badge: `${effectiveGlobalCallReminder.dayOfWeek} · ${formatAppTime(
              effectiveGlobalCallReminder.time
            )}`,
            dateKey: todayIso,
            sectionGroup: 'TODAY',
            targetTab: 'FOLLOW_UPS',
          });
        }
      }

      const dueEnabled =
        prefs.followUpScheduledDueEnabled ?? prefs.followUpScheduledDue ?? true;
      if (dueEnabled) {
        effectiveFollowUps.forEach(fu => {
          if (fu.nextFollowUpDate && !fu.convertedMemberId) {
            const isTodayOrPast = fu.nextFollowUpDate <= todayIso;
            items.push({
              id: `fu_due_${fu.id}_${fu.nextFollowUpDate}`,
              type: 'FOLLOW_UP_DUE',
              title: `Follow-Up Due: ${fu.name}`,
              subtitle: `Scheduled for ${formatAppDate(fu.nextFollowUpDate)}${
                fu.assignedMemberName ? ` · ${fu.assignedMemberName}` : ''
              }`,
              badge: formatAppDate(fu.nextFollowUpDate),
              dateKey: fu.nextFollowUpDate,
              sectionGroup: isTodayOrPast ? 'TODAY' : 'THIS_WEEK',
              targetTab: 'FOLLOW_UPS',
            });
          }
        });
      }

      const assignedEnabled =
        prefs.followUpNewVisitorAssignedEnabled ??
        prefs.followUpNewAssigned ??
        true;
      if (assignedEnabled) {
        effectiveFollowUps
          .filter(fu => Boolean(fu.assignedMemberName) && !fu.convertedMemberId)
          .slice(0, 4)
          .forEach(fu => {
            items.push({
              id: `fu_assigned_${fu.id}`,
              type: 'FOLLOW_UP_DUE',
              title: `Visitor Assigned: ${fu.name}`,
              subtitle: `Assigned to ${fu.assignedMemberName} · Visited ${formatAppDate(
                fu.firstVisitDate
              )}`,
              badge: fu.followUpDayOfWeek || 'Assigned',
              dateKey: fu.firstVisitDate || todayIso,
              sectionGroup: 'THIS_WEEK',
              targetTab: 'FOLLOW_UPS',
            });
          });
      }
    }

    // 3. Birthdays (Daily / Weekly with Day / Monthly with Rule)
    if (prefs.birthdaysEnabled) {
      const maxDays = maxDaysForFrequency(prefs.birthdaysFrequency);
      const bdayTimeLabel = prefs.birthdaysTime
        ? ` at ${formatAppTime(prefs.birthdaysTime)}`
        : '';
      const freqNote =
        prefs.birthdaysFrequency === 'DAILY'
          ? `Daily${bdayTimeLabel}`
          : prefs.birthdaysFrequency === 'WEEKLY'
          ? `Weekly (${prefs.birthdaysWeeklyDay || 'Monday'})${bdayTimeLabel}`
          : `Monthly (${getMonthlyRuleLabel(prefs.birthdaysMonthlyRule)})${bdayTimeLabel}`;

      activeMembers.forEach(m => {
        if (m.dateOfBirth) {
          const days = getDaysUntilMonthDay(m.dateOfBirth);
          if (days !== null && days >= 0 && days <= maxDays) {
            const nextIso = getNextOccurrenceIso(m.dateOfBirth);
            items.push({
              id: `bday_${m.id}_${nextIso}`,
              type: 'BIRTHDAY',
              title: `${m.name}'s Birthday is ${
                days === 0
                  ? 'Today!'
                  : days === 1
                  ? 'Tomorrow'
                  : `on ${formatAppDate(nextIso)}`
              }`,
              subtitle: `Tap to open Members and wish ${m.name} · ${freqNote}`,
              badge: days === 0 ? 'Today' : formatAppDate(nextIso),
              dateKey: nextIso,
              sectionGroup: days === 0 ? 'TODAY' : 'THIS_WEEK',
              targetTab: 'INDIVIDUALS',
            });
          }
        }
      });
    }

    // 4. Wedding Anniversaries (Daily / Weekly with Day / Monthly with Rule)
    if (prefs.anniversariesEnabled) {
      const maxDays = maxDaysForFrequency(prefs.anniversariesFrequency);
      const annivTimeLabel = prefs.anniversariesTime
        ? ` at ${formatAppTime(prefs.anniversariesTime)}`
        : '';
      const freqNote =
        prefs.anniversariesFrequency === 'DAILY'
          ? `Daily${annivTimeLabel}`
          : prefs.anniversariesFrequency === 'WEEKLY'
          ? `Weekly (${prefs.anniversariesWeeklyDay || 'Monday'})${annivTimeLabel}`
          : `Monthly (${getMonthlyRuleLabel(prefs.anniversariesMonthlyRule)})${annivTimeLabel}`;

      activeMembers.forEach(m => {
        if (m.anniversaryDate) {
          const days = getDaysUntilMonthDay(m.anniversaryDate);
          if (days !== null && days >= 0 && days <= maxDays) {
            const nextIso = getNextOccurrenceIso(m.anniversaryDate);
            items.push({
              id: `anniv_${m.id}_${nextIso}`,
              type: 'ANNIVERSARY',
              title: `${m.name}'s Wedding Anniversary is ${
                days === 0
                  ? 'Today!'
                  : days === 1
                  ? 'Tomorrow'
                  : `on ${formatAppDate(nextIso)}`
              }`,
              subtitle: `Tap to congratulate ${m.name} · ${freqNote}`,
              badge: days === 0 ? 'Today' : formatAppDate(nextIso),
              dateKey: nextIso,
              sectionGroup: days === 0 ? 'TODAY' : 'THIS_WEEK',
              targetTab: 'INDIVIDUALS',
            });
          }
        }
      });
    }

    // 5. Newcomers / Connection Cards Added
    if (prefs.newcomersEnabled) {
      effectiveFollowUps.slice(0, 5).forEach(fu => {
        items.push({
          id: `newcomer_added_${fu.id}`,
          type: 'NEWCOMER',
          title: `Newcomer Added: ${fu.name}`,
          subtitle: `Visited ${formatAppDate(fu.firstVisitDate)}${
            fu.assignedMemberName
              ? ` · Assigned to ${fu.assignedMemberName}`
              : ' · Tap to follow up'
          }`,
          badge: formatAppDate(fu.firstVisitDate),
          dateKey: fu.firstVisitDate || todayIso,
          sectionGroup:
            fu.firstVisitDate === todayIso ? 'TODAY' : 'THIS_WEEK',
          targetTab: 'FOLLOW_UPS',
        });
      });
    }

    // 6. Prayer Requests (Active)
    if (prefs.prayerRequestsEnabled) {
      effectiveFollowUps.forEach(fu => {
        const hasCats = fu.prayerCategories && fu.prayerCategories.length > 0;
        const hasText = Boolean(fu.prayerRequest && fu.prayerRequest.trim());
        if (hasCats || hasText) {
          const summary = [
            ...(fu.prayerCategories || []),
            fu.prayerRequest || '',
          ]
            .filter(Boolean)
            .join(' — ');
          items.push({
            id: `prayer_notif_${fu.id}`,
            type: 'PRAYER',
            title: `Prayer Request from ${fu.name}`,
            subtitle: summary || 'Tap to view in Prayer Requests',
            badge: formatAppDate(fu.firstVisitDate),
            dateKey: fu.firstVisitDate || todayIso,
            sectionGroup: 'THIS_WEEK',
            targetTab: 'PRAYER_REQUESTS',
          });
        }
      });

      (prayerRequests || []).forEach(pr => {
        const isInactive =
          pr.status === 'INACTIVE' || pr.status === 'ANSWERED';
        if (!isInactive && !pr.sourceFollowUpId) {
          items.push({
            id: `prayer_standalone_${pr.id}`,
            type: 'PRAYER',
            title: `Prayer Request from ${pr.requesterName}`,
            subtitle:
              pr.requestText ||
              pr.categories.join(', ') ||
              'Tap to view in Prayer Requests',
            badge: formatAppDate(pr.date),
            dateKey: pr.date || todayIso,
            sectionGroup: pr.date === todayIso ? 'TODAY' : 'THIS_WEEK',
            targetTab: 'PRAYER_REQUESTS',
          });
        }
      });
    }

    // 7. Group & Team Updates (Duty Rosters & Active Groups)
    if (prefs.groupsEnabled ?? prefs.groupTeamUpdatesEnabled ?? true) {
      customTeams.forEach(team => {
        (team.schedules || []).slice(0, 2).forEach(sched => {
          items.push({
            id: `team_sched_${team.id}_${sched.id}`,
            type: 'GROUP_UPDATE',
            title: `${team.name}: ${sched.serviceName}`,
            subtitle: `Serving roster for ${formatAppDate(
              sched.serviceDate
            )} at ${formatAppTime(sched.serviceTime || '09:30')} (${
              sched.assignments.length
            } volunteers)`,
            badge: formatAppDate(sched.serviceDate),
            dateKey: sched.serviceDate || todayIso,
            sectionGroup:
              sched.serviceDate === todayIso ? 'TODAY' : 'THIS_WEEK',
            targetTab: 'TEAMS',
          });
        });
      });
    }

    // 8. Finance Alerts (Open Batches & Unreconciled Transactions)
    if (prefs.financeAlertsEnabled) {
      const openBatches = batches.filter(
        b => !b.isArchived && b.status !== 'CLOSED'
      );
      if (openBatches.length > 0) {
        items.push({
          id: `fin_open_batches_${openBatches.length}`,
          type: 'FINANCE',
          title: `${openBatches.length} Open Offering Batch${
            openBatches.length === 1 ? '' : 'es'
          } Pending Closure`,
          subtitle: `Review and post open batches to finalize ledger records`,
          badge: `${openBatches.length} Open`,
          dateKey: todayIso,
          sectionGroup: 'TODAY',
          financeView: 'BATCHES',
        });
      }
      const unreconciledCount = transactions.filter(
        t => !t.isArchived && !t.isReconciled
      ).length;
      if (unreconciledCount > 0) {
        items.push({
          id: `fin_unreconciled_tx`,
          type: 'FINANCE',
          title: `${unreconciledCount} Unreconciled Transaction${
            unreconciledCount === 1 ? '' : 's'
          }`,
          subtitle: `Tap to open Bank Reconciliation and verify statements`,
          badge: 'Reconcile',
          dateKey: todayIso,
          sectionGroup: 'THIS_WEEK',
          financeView: 'RECONCILIATION',
        });
      }
    }

    return items.filter(item => !dismissedIds.includes(item.id));
  }, [
    prefs,
    effectiveGlobalCallReminder,
    effectiveReminders,
    activeMembers,
    effectiveFollowUps,
    prayerRequests,
    customTeams,
    batches,
    transactions,
    dismissedIds,
    todayIso,
  ]);

  // Group feed items by date sections (Today vs Date headers)
  const groupedSections = useMemo(() => {
    const todayItems = feedItems.filter(i => i.sectionGroup === 'TODAY');
    const otherItems = feedItems.filter(i => i.sectionGroup !== 'TODAY');

    const byDateMap = new Map<string, typeof feedItems>();
    otherItems.forEach(item => {
      const label = formatAppDate(item.dateKey);
      const list = byDateMap.get(label) || [];
      list.push(item);
      byDateMap.set(label, list);
    });

    const sections: { title: string; items: typeof feedItems }[] = [];
    if (todayItems.length > 0) {
      sections.push({
        title: `Today · ${formatAppDate(todayIso)}`,
        items: todayItems,
      });
    }
    byDateMap.forEach((list, dateLabel) => {
      sections.push({
        title: dateLabel,
        items: list,
      });
    });
    return sections;
  }, [feedItems, todayIso]);

  if (activeViewMode === 'SETTINGS') {
    return (
      <div className="max-w-4xl mx-auto space-y-5 pb-24 animate-fade-in">
        <div className="hidden lg:flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-2xl font-extrabold text-velaza-900 dark:text-white">
            Notification Settings
          </h2>
          <PageTopActions includeThreeDotMenu />
        </div>

        <NotificationSettingsPanel
          notificationPreferences={notificationPreferences}
          onSaveNotificationPreferences={onSaveNotificationPreferences}
          globalCallReminder={globalCallReminder}
          onSaveGlobalCallReminder={onSaveGlobalCallReminder}
          customReminders={customReminders}
          onSaveCustomReminders={onSaveCustomReminders}
          onBackToFeed={() => setActiveViewMode('FEED')}
          createSectionRef={createReminderRef}
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-24 animate-fade-in">
      {/* Top Header adapted to App UI Design */}
      <div className="hidden lg:flex items-center justify-between gap-2 flex-nowrap">
        <div className="hidden lg:flex items-center gap-2 min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white truncate">
            Notifications
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-velaza-100 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 text-xs font-mono font-bold shrink-0">
            {feedItems.length}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          {dismissedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDismissedIds([]);
                try {
                  localStorage.removeItem('cfb_dismissed_notifications_v1');
                } catch {}
              }}
              className="h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-600 dark:text-neutral-300"
            >
              Restore ({dismissedIds.length})
            </button>
          )}

          {/* Full-Screen Notification Settings Button (Does NOT cover hamburger menu) */}
          <button
            type="button"
            onClick={() => setActiveViewMode('SETTINGS')}
            className="h-9 px-3 sm:px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors"
            title="Open Full-Page Notification Settings & Reminders"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notification Settings</span>
          </button>
        </PageTopActions>
      </div>

      {/* Paused Banner */}
      {!prefs.masterEnabled && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-3">
          <p className="text-xs font-extrabold text-amber-900 dark:text-amber-300">
            All Notifications Are Paused
          </p>
          <AndroidSwitch
            checked={prefs.masterEnabled}
            onChange={val => updatePrefs({ masterEnabled: val })}
            label="Resume Notifications"
          />
        </div>
      )}

      {/* Segregated Date Sections Feed */}
      {groupedSections.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-velaza-400 mx-auto" />
          <p className="text-sm font-bold text-velaza-900 dark:text-white">
            All caught up!
          </p>
          <p className="text-xs text-velaza-500 dark:text-neutral-400">
            Upcoming birthdays, anniversaries, follow-up call reminders, prayer requests, and custom reminders appear here segregated by date.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map(section => (
            <div key={section.title} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  {section.title}
                </span>
                <span className="text-[10px] font-mono font-bold text-velaza-400">
                  {section.items.length}{' '}
                  {section.items.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="space-y-2">
                {section.items.map(item => {
                  const Icon =
                    item.type === 'BIRTHDAY'
                      ? Cake
                      : item.type === 'ANNIVERSARY'
                      ? Sparkles
                      : item.type === 'PRAYER'
                      ? Heart
                      : item.type === 'CALL_REMINDER' ||
                        item.type === 'FOLLOW_UP_DUE'
                      ? PhoneCall
                      : item.type === 'NEWCOMER'
                      ? UserPlus
                      : item.type === 'GROUP_UPDATE'
                      ? Users
                      : item.type === 'FINANCE'
                      ? Wallet
                      : Clock;

                  const iconBg =
                    item.type === 'BIRTHDAY' || item.type === 'ANNIVERSARY'
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
                      : item.type === 'PRAYER'
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60'
                      : item.type === 'CALL_REMINDER' ||
                        item.type === 'FOLLOW_UP_DUE'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60'
                      : item.type === 'FINANCE'
                      ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/60'
                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60';

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.financeView) {
                          onNavigateFinanceView(item.financeView);
                        } else if (item.targetTab) {
                          onNavigateMembersTab(item.targetTab);
                        }
                      }}
                      className="group bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500 p-3.5 shadow-2xs flex items-center justify-between gap-3 cursor-pointer transition-all active:scale-[0.99]"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBg}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                              {item.title}
                            </p>
                            <span className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 text-[10px] font-bold">
                              {item.badge}
                            </span>
                          </div>
                          <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        {item.customReminderId ? (
                          <button
                            type="button"
                            onClick={() =>
                              saveReminders(
                                effectiveReminders.filter(
                                  r => r.id !== item.customReminderId
                                )
                              )
                            }
                            title="Delete reminder"
                            className="p-1.5 rounded-lg text-velaza-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => dismissNotification(item.id)}
                            title="Mark as done"
                            className="p-1.5 rounded-lg text-velaza-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <ChevronRight className="w-4 h-4 text-velaza-400 group-hover:text-emerald-600" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsManager;
