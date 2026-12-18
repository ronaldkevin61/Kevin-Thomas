import React from 'react';
import { Info, X } from 'lucide-react';
import SwipeableBottomSheet from './SwipeableBottomSheet';

/**
 * Unified Push-Notification Style Toggle Switch
 * Crisp, familiar sliding switch used consistently across Follow-Ups,
 * Connection Card, Blog Editor, Mobile App Builder, and Portal Studio.
 */
export const StandardToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  activeColorClass?: string;
  ariaLabel?: string;
  id?: string;
}> = ({
  checked,
  onChange,
  disabled = false,
  size = 'md',
  activeColorClass = 'bg-emerald-600 dark:bg-emerald-500',
  ariaLabel,
  id,
}) => {
  const isSm = size === 'sm';
  const trackSize = isSm ? 'w-9 h-5' : 'w-11 h-6';
  const thumbSize = isSm ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const thumbTranslate = checked
    ? isSm
      ? 'translate-x-[18px]'
      : 'translate-x-[22px]'
    : 'translate-x-[3px]';

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={e => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velaza-600 dark:focus-visible:ring-emerald-400 focus-visible:ring-offset-1 cursor-pointer select-none touch-manipulation ${trackSize} ${
        checked
          ? activeColorClass
          : 'bg-velaza-200 dark:bg-neutral-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      <span
        className={`pointer-events-none inline-block rounded-full bg-white shadow-sm transform transition-transform duration-150 ease-out ${thumbSize} ${thumbTranslate}`}
      />
    </button>
  );
};

/**
 * Mobile Slide-Up Bottom Sheet ("Bottom Shelf") for Detail Cards
 * Used across Sunday School, Groups, Events, Follow-Ups, and Member Profile.
 */
export const MobileDetailBottomSheet: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, subtitle, icon, children }) => {
  return (
    <SwipeableBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      variant="overview"
      maxWidthClass="max-w-lg"
    >
      <div className="flex flex-col max-h-[84dvh]">
        <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <span className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                {icon}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                {title}
              </h3>
              {subtitle && (
                <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto custom-scrollbar space-y-4">
          {children}
        </div>
      </div>
    </SwipeableBottomSheet>
  );
};

/**
 * Consistent trigger button for opening MobileDetailBottomSheet on mobile/tablet
 */
export const MobileDetailTriggerButton: React.FC<{
  onClick: () => void;
  label?: string;
  className?: string;
}> = ({ onClick, label = 'Details', className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer ${className}`}
  >
    <Info className="w-3.5 h-3.5 text-velaza-600 dark:text-emerald-400 shrink-0" />
    <span>{label}</span>
  </button>
);

/**
 * Uppercase Section Title matching Add Church Member form styling
 */
export const UppercaseSectionTitle: React.FC<{
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ icon, children, className = '' }) => (
  <h3
    className={`text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-slate-400 flex items-center gap-1.5 ${className}`}
  >
    {icon}
    <span>{children}</span>
  </h3>
);

const AVATAR_TONES = [
  'bg-velaza-800 text-white dark:bg-emerald-700',
  'bg-emerald-700 text-white dark:bg-emerald-600',
  'bg-amber-600 text-white',
  'bg-sky-700 text-white',
  'bg-rose-700 text-white',
  'bg-teal-700 text-white',
];

function getAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ClassicAvatar: React.FC<{
  src?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: 'online' | 'busy' | 'away' | 'offline';
  shape?: 'circle' | 'rounded';
  className?: string;
}> = ({
  src,
  name = '',
  size = 'md',
  status,
  shape = 'circle',
  className = '',
}) => {
  const sizeCls =
    size === 'xs'
      ? 'w-6 h-6 text-[10px]'
      : size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
      ? 'w-12 h-12 text-sm'
      : size === 'xl'
      ? 'w-16 h-16 text-lg'
      : 'w-10 h-10 text-xs';
  const radiusCls = shape === 'rounded' ? 'rounded-xl' : 'rounded-full';
  const statusDotColor =
    status === 'online'
      ? 'bg-emerald-500'
      : status === 'busy'
      ? 'bg-rose-500'
      : status === 'away'
      ? 'bg-amber-500'
      : 'bg-neutral-400';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 font-bold select-none ${sizeCls} ${radiusCls} ${
        src ? 'bg-velaza-100 dark:bg-neutral-800' : getAvatarTone(name)
      } ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          className={`w-full h-full object-cover ${radiusCls}`}
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
      {status && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-neutral-900 ${statusDotColor}`}
        />
      )}
    </div>
  );
};

export const ClassicAvatarGroup: React.FC<{
  members: Array<{ id?: string; name: string; src?: string; photoUrl?: string }>;
  max?: number;
  overflowCount?: number;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}> = ({ members, max = 4, overflowCount, size = 'sm', className = '' }) => {
  const visible = members.slice(0, max);
  const extra =
    overflowCount !== undefined
      ? overflowCount
      : Math.max(0, members.length - visible.length);
  const chipSize =
    size === 'xs'
      ? 'w-6 h-6 text-[9px]'
      : size === 'md'
      ? 'w-8 h-8 text-[11px]'
      : 'w-7 h-7 text-[10px]';

  return (
    <div className={`inline-flex items-center -space-x-1.5 ${className}`}>
      {visible.map((m, i) => (
        <ClassicAvatar
          key={m.id || `${m.name}-${i}`}
          src={m.src || m.photoUrl}
          name={m.name}
          size={size === 'md' ? 'sm' : 'xs'}
          className={`${chipSize} ring-2 ring-white dark:ring-neutral-900`}
        />
      ))}
      {extra > 0 && (
        <span
          className={`${chipSize} rounded-full bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 font-bold inline-flex items-center justify-center ring-2 ring-white dark:ring-neutral-900 tabular-nums`}
        >
          +{extra}
        </span>
      )}
    </div>
  );
};

export const ClassicEmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ icon, title, description, action, className = '' }) => (
  <div
    className={`bg-white dark:bg-neutral-900 rounded-2xl border border-dashed border-velaza-200 dark:border-neutral-800 p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-3 ${className}`}
  >
    <div className="w-12 h-12 rounded-2xl bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-emerald-400 flex items-center justify-center border border-velaza-100 dark:border-neutral-700">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm">
      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">{title}</h4>
      {description && (
        <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {action && <div className="pt-1">{action}</div>}
  </div>
);

export const ClassicStatusBadge: React.FC<{
  tone?:
    | 'neutral'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'active'
    | 'pending'
    | 'review'
    | 'inactive'
    | 'archived'
    | 'failed'
    | 'draft'
    | 'youth';
  label?: string;
  children?: React.ReactNode;
  className?: string;
}> = ({ tone = 'neutral', label, children, className = '' }) => {
  const toneCls =
    tone === 'success' || tone === 'active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60'
      : tone === 'warning' || tone === 'pending'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60'
      : tone === 'danger' || tone === 'failed'
      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60'
      : tone === 'info' || tone === 'review'
      ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60'
      : tone === 'youth'
      ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60'
      : 'bg-velaza-50 text-velaza-700 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold leading-tight whitespace-nowrap shrink-0 ${toneCls} ${className}`}
    >
      {label ?? children}
    </span>
  );
};

export type ClassicColorBadgeTone =
  | 'blue'
  | 'sky'
  | 'green'
  | 'pink'
  | 'violet'
  | 'teal'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'neutral';

const CLASSIC_BADGE_TONE_CLASSES: Record<ClassicColorBadgeTone, string> = {
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  pink: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-800/60',
  violet: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60',
  teal: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
  orange: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/60',
  red: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  yellow: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  neutral: 'bg-velaza-50 text-velaza-700 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
};

const TONE_KEYS: ClassicColorBadgeTone[] = [
  'blue',
  'green',
  'violet',
  'teal',
  'sky',
  'orange',
  'pink',
  'yellow',
];

export function getClassicColorToneForText(text?: string): ClassicColorBadgeTone {
  const clean = (text || '').trim();
  if (!clean) return 'neutral';
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return TONE_KEYS[Math.abs(hash) % TONE_KEYS.length];
}

export const ClassicColorBadge: React.FC<{
  tone?: ClassicColorBadgeTone;
  icon?: React.ReactNode;
  endContent?: React.ReactNode;
  onRemove?: () => void;
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({
  tone = 'neutral',
  icon,
  endContent,
  onRemove,
  onClick,
  disabled = false,
  children,
  className = '',
}) => {
  const Comp = onClick ? 'button' : 'span';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold leading-tight whitespace-nowrap shrink-0 transition-colors ${
        onClick && !disabled ? 'cursor-pointer hover:brightness-95 dark:hover:brightness-110' : ''
      } ${CLASSIC_BADGE_TONE_CLASSES[tone]} ${className}`}
    >
      {icon && <span className="inline-flex items-center shrink-0 opacity-80">{icon}</span>}
      <span>{children}</span>
      {endContent && <span className="inline-flex items-center shrink-0">{endContent}</span>}
      {onRemove && (
        <span
          role="button"
          tabIndex={0}
          aria-label="Remove"
          onClick={e => {
            e.stopPropagation();
            if (!disabled) onRemove();
          }}
          onKeyDown={e => {
            if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          className="ml-0.5 -mr-0.5 w-3.5 h-3.5 rounded inline-flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer"
        >
          <X className="w-2.5 h-2.5" />
        </span>
      )}
    </Comp>
  );
};

export const ClassicCountBadge: React.FC<{
  count: number | string;
  tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue';
  capAt99?: boolean;
  className?: string;
}> = ({ count, tone = 'neutral', capAt99 = true, className = '' }) => {
  const display =
    typeof count === 'number' && capAt99 && count > 99 ? '99+' : String(count);
  const cls =
    tone === 'green'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60'
      : tone === 'amber'
      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60'
      : tone === 'red'
      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60'
      : tone === 'blue'
      ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60'
      : 'bg-velaza-100 text-velaza-700 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md border text-[10.5px] font-bold tabular-nums ${cls} ${className}`}
    >
      {display}
    </span>
  );
};

export function formatClassicDate(
  iso?: string,
  style: 'short' | 'long' = 'short'
): string {
  if (!iso) return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const dt = new Date(year, month, day);
  if (Number.isNaN(dt.getTime())) return iso;
  if (year === 1900 || iso.startsWith('0000')) {
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return dt.toLocaleDateString('en-US', {
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatClassicTime12h(timeStr?: string): string {
  if (!timeStr) return '';
  if (/\b(am|pm)\b/i.test(timeStr)) return timeStr;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0] || '0', 10);
  const m = parseInt(parts[1] || '0', 10);
  if (Number.isNaN(h)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(Number.isNaN(m) ? 0 : m).padStart(2, '0')} ${period}`;
}
