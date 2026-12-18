import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  GripVertical,
  Repeat,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  PortalMemberProfileEditRequest,
  PortalPageToggles,
  PortalPushNotificationItem,
  PortalSiteConfig,
} from '../types';
import { StandardToggleSwitch } from './StandardUIControls';

export const APP_NAV_TAB_CATALOG: Array<{
  key: keyof PortalPageToggles;
  label: string;
}> = [
  { key: 'home', label: 'Home' },
  { key: 'sermons', label: 'Media' },
  { key: 'bible', label: 'Bible' },
  { key: 'events', label: 'Events' },
  { key: 'giving', label: 'Giving' },
  { key: 'prayer', label: 'Prayer' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'profile', label: 'Profile' },
  { key: 'settings', label: 'Settings' },
  { key: 'blogs', label: 'Blogs' },
  { key: 'articles', label: 'Articles' },
  { key: 'media', label: 'Drive' },
];

export const getOrderedAppTabKeys = (siteConfig: PortalSiteConfig): Array<keyof PortalPageToggles> => {
  const defaultKeys = APP_NAV_TAB_CATALOG.map(t => t.key);
  const stored = (siteConfig.appTabsOrder || []) as Array<keyof PortalPageToggles>;
  const validStored = stored.filter(k => defaultKeys.includes(k));
  const missing = defaultKeys.filter(k => !validStored.includes(k));
  return [...validStored, ...missing];
};

/* ============================================================================
   1. TABS ORDERING & ROLE VISIBILITY PANEL
   ============================================================================ */
export const AppTabsOrderAndGatingPanel: React.FC<{
  siteConfig: PortalSiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<PortalSiteConfig>>;
}> = ({ siteConfig, setSiteConfig }) => {
  const orderedKeys = getOrderedAppTabKeys(siteConfig);
  const labelMap = Object.fromEntries(APP_NAV_TAB_CATALOG.map(t => [t.key, t.label]));
  const [draggedKey, setDraggedKey] = useState<keyof PortalPageToggles | null>(null);
  const [dragOverKey, setDragOverKey] = useState<keyof PortalPageToggles | null>(null);

  const reorderTab = (sourceKey: keyof PortalPageToggles, targetKey: keyof PortalPageToggles) => {
    if (sourceKey === targetKey) return;
    const next = [...orderedKeys];
    const fromIdx = next.indexOf(sourceKey);
    const toIdx = next.indexOf(targetKey);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setSiteConfig(prev => ({ ...prev, appTabsOrder: next }));
  };

  const moveTabByOffset = (key: keyof PortalPageToggles, delta: -1 | 1) => {
    const idx = orderedKeys.indexOf(key);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= orderedKeys.length) return;
    const next = [...orderedKeys];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setSiteConfig(prev => ({ ...prev, appTabsOrder: next }));
  };

  return (
    <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-2.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-velaza-900 dark:text-white">
          Navigation Tabs
        </div>
        <span className="text-[10px] font-medium text-velaza-500 dark:text-neutral-400">
          Drag grip or use arrows to reorder
        </span>
      </div>

      <div className="space-y-1.5">
        {orderedKeys.map((key, idx) => {
          const enabled =
            key === 'profile' || key === 'settings' || key === 'notifications'
              ? siteConfig.enabledAppTabs?.[key] !== false
              : Boolean(siteConfig.enabledAppTabs?.[key]);
          const visibility = siteConfig.appTabVisibility?.[key] || (key === 'profile' ? 'MEMBER' : 'ALL');

          return (
            <div
              key={key}
              draggable
              onDragStart={e => {
                setDraggedKey(key);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(key));
              }}
              onDragOver={e => {
                e.preventDefault();
                if (dragOverKey !== key) setDragOverKey(key);
              }}
              onDragLeave={() => {
                if (dragOverKey === key) setDragOverKey(null);
              }}
              onDrop={e => {
                e.preventDefault();
                if (draggedKey) reorderTab(draggedKey, key);
                setDraggedKey(null);
                setDragOverKey(null);
              }}
              onDragEnd={() => {
                setDraggedKey(null);
                setDragOverKey(null);
              }}
              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 py-2 px-2.5 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                dragOverKey === key
                  ? 'border-velaza-700 dark:border-brand-400 bg-velaza-100/70 dark:bg-brand-950/30 ring-1 ring-velaza-700/40'
                  : 'border-velaza-200/75 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-950/50'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <GripVertical className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
                <div className="flex items-center gap-0.5 sm:hidden">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTabByOffset(key, -1)}
                    aria-label={`Move ${labelMap[key] || key} up`}
                    className="w-7 h-7 rounded-lg border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-center text-velaza-600 dark:text-neutral-300 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedKeys.length - 1}
                    onClick={() => moveTabByOffset(key, 1)}
                    aria-label={`Move ${labelMap[key] || key} down`}
                    className="w-7 h-7 rounded-lg border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-center text-velaza-600 dark:text-neutral-300 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
                <span className="text-xs font-semibold text-velaza-900 dark:text-neutral-100 truncate">
                  {labelMap[key] || key}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <div className="inline-flex items-center rounded-lg p-0.5 bg-velaza-100/90 dark:bg-neutral-800">
                  {([
                    { id: 'ALL', label: 'All' },
                    { id: 'GUEST', label: 'Guests' },
                    { id: 'MEMBER', label: 'Members' },
                  ] as const).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSiteConfig(prev => ({
                          ...prev,
                          appTabVisibility: {
                            ...(prev.appTabVisibility || {}),
                            [key]: opt.id,
                          },
                        }))
                      }
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                        visibility === opt.id
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                          : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-neutral-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <StandardToggleSwitch
                  checked={enabled}
                  disabled={key === 'home'}
                  onChange={() =>
                    setSiteConfig(prev => ({
                      ...prev,
                      enabledAppTabs: {
                        ...prev.enabledAppTabs,
                        [key]: !enabled,
                      },
                    }))
                  }
                  size="sm"
                  ariaLabel={`Toggle ${labelMap[key] || key} tab`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   2. DOCK, LIQUID GLASS, EVENTS & BIBLE STYLE PANEL
   ============================================================================ */
export const AppStyleAndDockPanel: React.FC<{
  siteConfig: PortalSiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<PortalSiteConfig>>;
}> = ({ siteConfig, setSiteConfig }) => {
  const pillBtn = (active: boolean) =>
    `p-2 rounded-xl border text-left transition-all ${
      active
        ? 'border-velaza-900 dark:border-white bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 shadow-xs'
        : 'border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
    }`;

  return (
    <div className="glass-surface rounded-2xl p-4 space-y-4 shadow-xs">
      {/* Navigation Dock Style */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-velaza-900 dark:text-white">Navigation Dock Style</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'FLOATING_GLASS', label: 'Floating Glass' },
            { id: 'CLASSIC_BAR', label: 'Classic Bar' },
            { id: 'MINIMAL_DOCK', label: 'Minimal Pill' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appDockStyle: opt.id }))}
              className={pillBtn((siteConfig.appDockStyle || 'FLOATING_GLASS') === opt.id)}
            >
              <div className="text-[11px] font-bold text-center">{opt.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Dock Size, Shape & Align */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">Dock Size</div>
          <div className="grid grid-cols-3 gap-1">
            {(['COMPACT', 'REGULAR', 'LARGE'] as const).map(sz => (
              <button
                key={sz}
                type="button"
                onClick={() => setSiteConfig(prev => ({ ...prev, appDockSize: sz }))}
                className={`h-7 rounded-lg text-[10px] font-semibold border ${
                  (siteConfig.appDockSize || 'REGULAR') === sz
                    ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900'
                    : 'border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                }`}
              >
                {sz === 'COMPACT' ? 'Sm' : sz === 'LARGE' ? 'Lg' : 'Med'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">Dock Alignment</div>
          <div className="grid grid-cols-2 gap-1">
            {([
              { id: 'CENTER', label: 'Centered' },
              { id: 'FULL', label: 'Full Width' },
            ] as const).map(al => (
              <button
                key={al.id}
                type="button"
                onClick={() => setSiteConfig(prev => ({ ...prev, appDockAlign: al.id }))}
                className={`h-7 rounded-lg text-[10px] font-semibold border ${
                  (siteConfig.appDockAlign || 'FULL') === al.id
                    ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900'
                    : 'border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                }`}
              >
                {al.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dock Shape */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">Dock Shape</div>
        <div className="grid grid-cols-4 gap-1">
          {(['PILL', 'ROUNDED', 'CIRCLE', 'BOX'] as const).map(sh => (
            <button
              key={sh}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appDockShape: sh }))}
              className={`h-7 rounded-lg text-[10px] font-semibold border ${
                (siteConfig.appDockShape || 'ROUNDED') === sh
                  ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900'
                  : 'border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
              }`}
            >
              {sh.charAt(0) + sh.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Glass Mode & Card Surface */}
      <div className="space-y-2 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
        <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">App Glass Mode</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'NONE', label: 'Solid' },
            { id: 'FROSTED', label: 'Frosted' },
            { id: 'LIQUID_GLASS', label: 'Liquid Glass' },
          ] as const).map(gm => (
            <button
              key={gm.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appGlassMode: gm.id }))}
              className={pillBtn((siteConfig.appGlassMode || 'FROSTED') === gm.id)}
            >
              <div className="text-[10px] font-bold text-center">{gm.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
        <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">Card Surface & Hero Buttons</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'LIQUID_GLASS', label: 'Glass Cards' },
            { id: 'TONAL_M3', label: 'M3 Tonal' },
            { id: 'CRISP_FLAT', label: 'Crisp Flat' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appSurfaceStyle: opt.id }))}
              className={pillBtn((siteConfig.appSurfaceStyle || 'LIQUID_GLASS') === opt.id)}
            >
              <div className="text-[10px] font-bold text-center">{opt.label}</div>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            { id: 'SOLID', label: 'Solid Hero CTA' },
            { id: 'LIQUID_GLASS', label: 'Glass Hero CTA' },
            { id: 'M3_TONAL', label: 'Tonal Hero CTA' },
            { id: 'OUTLINE_PILL', label: 'Outline Pill CTA' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appHeroButtonStyle: opt.id }))}
              className={pillBtn((siteConfig.appHeroButtonStyle || 'SOLID') === opt.id)}
            >
              <div className="text-[10px] font-bold text-center">{opt.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Events Layout Style & Bible Reader Style */}
      <div className="space-y-2 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
        <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">App Events View</div>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            { id: 'MODERN_CARDS', label: 'Modern Cards' },
            { id: 'TIMELINE_LIST', label: 'Timeline List' },
            { id: 'POSTER_CAROUSEL', label: 'Poster Carousel' },
            { id: 'MINIMAL_ROWS', label: 'Minimal Rows' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appEventsStyle: opt.id }))}
              className={pillBtn((siteConfig.appEventsStyle || 'MODERN_CARDS') === opt.id)}
            >
              <div className="text-[10px] font-bold text-center">{opt.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
        <div className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200">Bible Reader Theme</div>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            { id: 'YOUVERSION_CLEAN', label: 'Clean Reader' },
            { id: 'EDITORIAL_SERIF', label: 'Editorial Serif' },
            { id: 'NIGHT_STUDY', label: 'Night Study' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSiteConfig(prev => ({ ...prev, appBibleStyle: opt.id }))}
              className={pillBtn((siteConfig.appBibleStyle || 'YOUVERSION_CLEAN') === opt.id)}
            >
              <div className="text-[10px] font-bold text-center">{opt.label}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. SCHEDULED & RECURRING PUSH NOTIFICATIONS + PROFILE EDIT APPROVAL QUEUE
   ============================================================================ */
export const PushSchedulerAndApprovalsPanel: React.FC<{
  siteConfig: PortalSiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<PortalSiteConfig>>;
  onApproveMemberEdit?: (req: PortalMemberProfileEditRequest) => void;
  showToast: (msg: string) => void;
}> = ({ siteConfig, setSiteConfig, onApproveMemberEdit, showToast }) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [deliveryMode, setDeliveryMode] = useState<'NOW' | 'SCHEDULED' | 'RECURRING'>('NOW');
  const [scheduledFor, setScheduledFor] = useState('');
  const [recurrence, setRecurrence] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [audience, setAudience] = useState<'ALL' | 'MEMBERS' | 'GUESTS' | 'GROUPS'>('ALL');
  const [reqFilter, setReqFilter] = useState<'PENDING' | 'ALL'>('PENDING');

  const requests = siteConfig.memberProfileEditRequests || [];
  const pendingCount = requests.filter(r => r.status === 'PENDING').length;
  const visibleRequests =
    reqFilter === 'PENDING' ? requests.filter(r => r.status === 'PENDING') : requests;

  const handleDispatchPush = () => {
    if (!title.trim() || !message.trim()) return;
    const status: PortalPushNotificationItem['status'] =
      deliveryMode === 'NOW'
        ? 'SENT'
        : deliveryMode === 'RECURRING'
        ? 'ACTIVE_RECURRING'
        : 'SCHEDULED';

    const entry: PortalPushNotificationItem = {
      id: `push-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      sentAt:
        deliveryMode === 'NOW'
          ? new Date().toLocaleString()
          : scheduledFor
          ? new Date(scheduledFor).toLocaleString()
          : 'Next Sunday 8:30 AM',
      deliveryMode,
      scheduledFor: scheduledFor || undefined,
      recurrence: deliveryMode === 'RECURRING' ? recurrence : undefined,
      audience,
      status,
    };

    setSiteConfig(prev => ({
      ...prev,
      pushNotificationsLog: [entry, ...(prev.pushNotificationsLog || [])],
    }));
    setTitle('');
    setMessage('');
    showToast(
      deliveryMode === 'NOW'
        ? 'Push notification sent'
        : deliveryMode === 'RECURRING'
        ? `Recurring ${recurrence.toLowerCase()} push scheduled`
        : 'Scheduled push notification saved'
    );
  };

  const handleResolveRequest = (req: PortalMemberProfileEditRequest, nextStatus: 'APPROVED' | 'REJECTED') => {
    setSiteConfig(prev => ({
      ...prev,
      memberProfileEditRequests: (prev.memberProfileEditRequests || []).map(r =>
        r.id === req.id ? { ...r, status: nextStatus } : r
      ),
    }));
    if (nextStatus === 'APPROVED') {
      onApproveMemberEdit?.(req);
      showToast(`Approved profile update for ${req.memberName}`);
    } else {
      showToast(`Declined profile update for ${req.memberName}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* PUSH SCHEDULER */}
      <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-velaza-900 dark:text-white">
            <Bell className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400" />
            <span>Push Notifications &amp; Scheduling</span>
          </div>
          <span className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
            {(siteConfig.pushNotificationsLog || []).length} total
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {([
            { id: 'NOW', label: 'Send Now', icon: Send },
            { id: 'SCHEDULED', label: 'Schedule', icon: CalendarClock },
            { id: 'RECURRING', label: 'Recurring', icon: Repeat },
          ] as const).map(m => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setDeliveryMode(m.id)}
                className={`h-9 rounded-xl text-[11px] font-semibold border inline-flex items-center justify-center gap-1 cursor-pointer ${
                  deliveryMode === m.id
                    ? 'bg-velaza-800 dark:bg-velaza-100 text-white dark:text-velaza-900 border-velaza-800 dark:border-velaza-100'
                    : 'border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Notification title (e.g. Sunday Service Reminder)"
          className="w-full h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
        />
        <textarea
          rows={2}
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Write your announcement or encouragement..."
          className="w-full p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white outline-none focus:border-velaza-700"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
              Target Audience
            </label>
            <select
              value={audience}
              onChange={e => setAudience(e.target.value as any)}
              className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
            >
              <option value="ALL">All App Users</option>
              <option value="MEMBERS">Signed-in Members</option>
              <option value="GUESTS">Guests &amp; Visitors</option>
              <option value="GROUPS">Small Groups</option>
            </select>
          </div>

          {deliveryMode === 'SCHEDULED' && (
            <div>
              <label className="block text-[10px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={e => setScheduledFor(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-[11px] text-velaza-900 dark:text-white"
              />
            </div>
          )}

          {deliveryMode === 'RECURRING' && (
            <div>
              <label className="block text-[10px] font-semibold text-velaza-500 dark:text-neutral-400 mb-1">
                Repeat Cadence
              </label>
              <select
                value={recurrence}
                onChange={e => setRecurrence(e.target.value as any)}
                className="w-full h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-950 text-xs text-velaza-900 dark:text-white"
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleDispatchPush}
          className="w-full h-10 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-velaza-100 dark:hover:bg-white text-white dark:text-velaza-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>
            {deliveryMode === 'NOW'
              ? 'Send Push Immediately'
              : deliveryMode === 'RECURRING'
              ? `Activate ${recurrence} Push`
              : 'Schedule Notification'}
          </span>
        </button>

        {(siteConfig.pushNotificationsLog || []).length > 0 && (
          <div className="pt-2 space-y-2 border-t border-velaza-100 dark:border-neutral-800 max-h-56 overflow-y-auto">
            {(siteConfig.pushNotificationsLog || []).map(n => (
              <div
                key={n.id}
                className="p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-velaza-900 dark:text-white truncate">{n.title}</div>
                  <div className="text-[11px] text-velaza-600 dark:text-neutral-400">{n.message}</div>
                  <div className="text-[10px] text-velaza-500 dark:text-neutral-500 mt-1 tabular-nums">
                    {n.status === 'ACTIVE_RECURRING'
                      ? `Recurring (${n.recurrence || 'WEEKLY'})`
                      : n.status === 'SCHEDULED'
                      ? `Scheduled · ${n.sentAt}`
                      : `Sent · ${n.sentAt}`}
                    {' · '}
                    Audience: {n.audience || 'ALL'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSiteConfig(prev => ({
                      ...prev,
                      pushNotificationsLog: (prev.pushNotificationsLog || []).filter(x => x.id !== n.id),
                    }))
                  }
                  className="p-1.5 text-velaza-400 hover:text-rose-500 shrink-0 cursor-pointer"
                  title="Remove notification"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MEMBER PROFILE EDIT APPROVAL QUEUE */}
      <div className="rounded-2xl border border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-velaza-900 dark:text-white">
            <UserCheck className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400" />
            <span>Profile Edit Approvals</span>
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-velaza-100 dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => setReqFilter('PENDING')}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                reqFilter === 'PENDING'
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                  : 'text-velaza-600 dark:text-neutral-400'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setReqFilter('ALL')}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                reqFilter === 'ALL'
                  ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                  : 'text-velaza-600 dark:text-neutral-400'
              }`}
            >
              All ({requests.length})
            </button>
          </div>
        </div>

        {visibleRequests.length === 0 ? (
          <div className="p-4 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 text-center text-xs text-velaza-500 dark:text-neutral-400 space-y-1">
            <ShieldCheck className="w-5 h-5 mx-auto opacity-50" />
            <div>No {reqFilter === 'PENDING' ? 'pending ' : ''}member profile edit requests yet.</div>
            <div className="text-[10px] opacity-75">
              Members can submit changes from the Profile tab inside the live Mobile App preview.
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {visibleRequests.map(req => (
              <div
                key={req.id}
                className="p-3 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-950/60 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-velaza-900 dark:text-white">{req.memberName}</div>
                  <span
                    className={`text-[10px] font-bold ${
                      req.status === 'APPROVED'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : req.status === 'REJECTED'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {req.status === 'APPROVED'
                      ? 'Approved'
                      : req.status === 'REJECTED'
                      ? 'Declined'
                      : 'Pending Review'}
                  </span>
                </div>
                <div className="text-[11px] text-velaza-600 dark:text-neutral-400 space-y-0.5">
                  {req.email && <div>Email: {req.email}</div>}
                  {req.mobile && <div>Mobile: {req.mobile}</div>}
                  {req.address && <div>Address: {req.address}</div>}
                  {req.bio && <div>Bio: {req.bio}</div>}
                </div>
                <div className="flex items-center justify-between pt-1.5">
                  <span className="text-[10px] text-velaza-400 dark:text-neutral-500 tabular-nums">{req.submittedAt}</span>
                  {req.status === 'PENDING' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResolveRequest(req, 'APPROVED')}
                        className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolveRequest(req, 'REJECTED')}
                        className="h-7 px-2.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" /> Decline
                      </button>
                    </div>
                  )}
                  {req.status === 'APPROVED' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> Synced
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
