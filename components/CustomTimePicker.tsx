import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Check } from 'lucide-react';
import { formatAppTime } from '../constants';

const parseTypedTimeInput = (raw: string): string | null => {
  const s = raw.trim();
  if (!s) return '';

  const periodMatch = /\b(a|am|p|pm)$/i.exec(s) || /(a|am|p|pm)$/i.exec(s);
  const explicitPeriod: 'AM' | 'PM' | null = periodMatch
    ? periodMatch[1].toLowerCase().startsWith('p')
      ? 'PM'
      : 'AM'
    : null;
  const cleaned = s.replace(/\s*(am|pm|a|p)\s*$/i, '').trim();
  if (!cleaned) return null;

  let hour: number | null = null;
  let minute = 0;

  const sepMatch = /^(\d{1,2})[:.](\d{1,2})$/.exec(cleaned);
  if (sepMatch) {
    hour = Number(sepMatch[1]);
    minute = Number(sepMatch[2]);
  } else if (/^\d{3,4}$/.test(cleaned)) {
    const padded = cleaned.padStart(4, '0');
    hour = Number(padded.slice(0, 2));
    minute = Number(padded.slice(2, 4));
  } else if (/^\d{1,2}$/.test(cleaned)) {
    hour = Number(cleaned);
    minute = 0;
  } else {
    return null;
  }

  if (hour === null || Number.isNaN(hour) || Number.isNaN(minute)) return null;
  if (minute < 0 || minute > 59) return null;

  if (explicitPeriod) {
    if (hour < 1 || hour > 12) return null;
    if (explicitPeriod === 'AM') {
      hour = hour === 12 ? 0 : hour;
    } else {
      hour = hour === 12 ? 12 : hour + 12;
    }
  } else {
    if (hour < 0 || hour > 23) return null;
  }

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

interface CustomTimePickerProps {
  label?: string;
  value: string; // HH:mm (24-hour string e.g. '09:30' or 12-hour '09:30 AM')
  onChange: (time24: string) => void;
  className?: string;
  buttonClassName?: string;
}

const DIAL_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const DIAL_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const QUICK_TIMES = [
  { label: '08:00 AM', value: '08:00' },
  { label: '09:00 AM', value: '09:00' },
  { label: '09:30 AM', value: '09:30' },
  { label: '10:00 AM', value: '10:00' },
  { label: '10:30 AM', value: '10:30' },
  { label: '11:00 AM', value: '11:00' },
  { label: '05:00 PM', value: '17:00' },
  { label: '06:00 PM', value: '18:00' },
  { label: '06:30 PM', value: '18:30' },
  { label: '07:00 PM', value: '19:00' },
];

function parse24To12(time24: string): {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} {
  const clean = (time24 || '09:00').trim();
  const ampmMatch = clean.match(/\b(AM|PM)\b/i);
  const timePart = clean.replace(/\s*(AM|PM)\s*/i, '');
  const [rawH, rawM] = timePart.split(':');
  let h = parseInt(rawH || '9', 10);
  let m = parseInt(rawM || '0', 10);
  if (isNaN(h)) h = 9;
  if (isNaN(m) || m < 0 || m > 59) m = 0;

  if (ampmMatch) {
    const explicitPeriod = ampmMatch[1].toUpperCase() as 'AM' | 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      hour12: h12,
      minute: m,
      period: explicitPeriod,
    };
  }

  if (h < 0 || h > 23) h = 9;
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;

  return {
    hour12: h12,
    minute: m,
    period,
  };
}

function build24From12(
  hour12: number,
  minute: number,
  period: 'AM' | 'PM'
): string {
  let h = hour12;
  if (isNaN(h) || h < 1 || h > 12) h = 9;
  if (period === 'AM') {
    if (h === 12) h = 0;
  } else {
    if (h !== 12) h += 12;
  }
  const m = Math.max(0, Math.min(59, minute));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const DIAL_SIZE = 216;
const DIAL_CENTER = DIAL_SIZE / 2; // 108
const DIAL_RADIUS = 80;

export const CustomTimePicker: React.FC<CustomTimePickerProps> = ({
  label,
  value,
  onChange,
  className = '',
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [dialMode, setDialMode] = useState<'HOUR' | 'MINUTE'>('HOUR');
  const [isDragging, setIsDragging] = useState(false);
  const [dragAngleDeg, setDragAngleDeg] = useState<number | null>(null);
  const inputId = React.useId();

  const parsedProp = parse24To12(value);
  const [localHour12, setLocalHour12] = useState<number>(parsedProp.hour12);
  const [localMinute, setLocalMinute] = useState<number>(parsedProp.minute);
  const [localPeriod, setLocalPeriod] = useState<'AM' | 'PM'>(parsedProp.period);

  const formattedDisplay = value ? formatAppTime(value) : '';
  const [typedDraft, setTypedDraft] = useState(formattedDisplay);
  const pendingCommitRef = useRef<string | null>(null);

  useEffect(() => {
    const next = parse24To12(value);
    setLocalHour12(next.hour12);
    setLocalMinute(next.minute);
    setLocalPeriod(next.period);
    if (pendingCommitRef.current !== null && pendingCommitRef.current === value) {
      pendingCommitRef.current = null;
      return;
    }
    if (!isFocused) {
      setTypedDraft(value ? formatAppTime(value) : '');
    }
  }, [value, isFocused]);

  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({
    top: 0,
    left: 0,
    width: 312,
  });

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const popWidth = Math.min(312, viewportW - 24);
    const estimatedHeight = Math.min(440, viewportH - 24);

    let left = rect.left;
    if (left + popWidth > viewportW - 12) {
      left = Math.max(12, viewportW - popWidth - 12);
    }
    left = Math.max(12, left);

    let top = rect.bottom + 6;
    if (top + estimatedHeight > viewportH - 12 && rect.top > estimatedHeight) {
      top = Math.max(12, rect.top - estimatedHeight - 6);
    } else if (top + estimatedHeight > viewportH - 12) {
      top = Math.max(12, viewportH - estimatedHeight - 12);
    }

    setCoords({ top, left, width: popWidth });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setDialMode('HOUR');
    setDragAngleDeg(null);
    updatePosition();
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('orientationchange', updatePosition, {
      passive: true,
    });
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleOutside, { passive: true });
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('orientationchange', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen, updatePosition]);

  const commitTime = useCallback(
    (
      nextH: number = localHour12,
      nextM: number = localMinute,
      nextP: 'AM' | 'PM' = localPeriod
    ) => {
      setLocalHour12(nextH);
      setLocalMinute(nextM);
      setLocalPeriod(nextP);
      onChange(build24From12(nextH, nextM, nextP));
    },
    [localHour12, localMinute, localPeriod, onChange]
  );

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number, isRelease: boolean) => {
      if (!dialRef.current) return;
      const rect = dialRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      if (deg < 0) deg += 360;

      // Update continuous angle during drag for 60fps silky-smooth hand tracking
      setDragAngleDeg(isRelease ? null : deg);

      if (dialMode === 'HOUR') {
        const index = Math.round(deg / 30) % 12;
        const selectedHour = index === 0 ? 12 : index;
        setLocalHour12(selectedHour);
        if (isRelease) {
          onChange(build24From12(selectedHour, localMinute, localPeriod));
          setDialMode('MINUTE');
        }
      } else {
        // Exact 1-by-1 minute stepping (0, 1, 2, 3, 4, 5, 6... 59) with zero skipping
        const finalMin = Math.round(deg / 6) % 60;
        setLocalMinute(finalMin);
        onChange(build24From12(localHour12, finalMin, localPeriod));
      }
    },
    [dialMode, localHour12, localMinute, localPeriod, onChange]
  );

  const handleWheelStep = useCallback(
    (e: React.WheelEvent, targetMode?: 'HOUR' | 'MINUTE') => {
      e.preventDefault();
      e.stopPropagation();
      const dir = e.deltaY > 0 ? 1 : -1;
      const mode = targetMode || dialMode;
      if (mode === 'HOUR') {
        const nextHour = ((localHour12 - 1 + dir + 12) % 12) + 1;
        commitTime(nextHour, localMinute, localPeriod);
      } else {
        const nextMin = (localMinute + dir + 60) % 60;
        commitTime(localHour12, nextMin, localPeriod);
      }
    },
    [dialMode, localHour12, localMinute, localPeriod, commitTime]
  );

  // Compute exact (x, y) of the active selection on the circle
  const snappedDeg =
    dialMode === 'HOUR' ? (localHour12 % 12) * 30 : (localMinute % 60) * 6;
  const effectiveDeg = snappedDeg;
  const activeRad = ((effectiveDeg - 90) * Math.PI) / 180;
  const activeX = DIAL_CENTER + DIAL_RADIUS * Math.cos(activeRad);
  const activeY = DIAL_CENTER + DIAL_RADIUS * Math.sin(activeRad);

  const commitTypedInput = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setTypedDraft(formattedDisplay);
      return;
    }
    const parsedTime = parseTypedTimeInput(trimmed);
    if (parsedTime) {
      pendingCommitRef.current = parsedTime;
      onChange(parsedTime);
      setTypedDraft(formatAppTime(parsedTime));
    } else {
      setTypedDraft(formattedDisplay);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 mb-1.5"
        >
          {label}
        </label>
      )}

      <div
        ref={triggerRef}
        className={`w-full min-h-[38px] px-2 rounded-xl border bg-white dark:bg-neutral-900 flex items-center gap-1.5 transition-colors ${
          isOpen || isFocused
            ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/10 dark:ring-emerald-500/20'
            : 'border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
        } ${buttonClassName}`}
      >
        <button
          type="button"
          aria-label="Open time picker"
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          onClick={() => setIsOpen(prev => !prev)}
          className="p-1 rounded-md text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer shrink-0 transition-colors"
        >
          <Clock className="w-3.5 h-3.5" />
        </button>

        <span
          aria-hidden="true"
          className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 shrink-0"
        />

        <input
          id={inputId}
          type="text"
          value={typedDraft}
          placeholder="HH:MM AM/PM"
          onFocus={() => setIsFocused(true)}
          onChange={e => setTypedDraft(e.target.value)}
          onBlur={() => {
            setIsFocused(false);
            commitTypedInput(typedDraft);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitTypedInput(typedDraft);
            } else if (e.key === 'ArrowDown' && !isOpen) {
              e.preventDefault();
              setIsOpen(true);
            }
          }}
          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] sm:text-sm font-medium tabular-nums text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 placeholder:font-normal"
        />
      </div>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            data-time-popover="true"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxWidth: 'calc(100vw - 1.5rem)',
              maxHeight: 'calc(100dvh - 1.5rem)',
              zIndex: 10080,
            }}
            className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl p-3.5 space-y-2.5 select-none overflow-y-auto dropdown-scroll animate-fade-in"
          >
            {/* Top Digital Display Header */}
            <div className="flex items-center justify-between gap-2 bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 rounded-xl p-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDialMode('HOUR')}
                  onWheel={e => handleWheelStep(e, 'HOUR')}
                  title="Click or scroll to adjust hour"
                  className={`px-2.5 py-1 rounded-lg font-mono tabular-nums text-xl font-bold transition-colors cursor-pointer ${
                    dialMode === 'HOUR'
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700'
                  }`}
                >
                  {String(localHour12).padStart(2, '0')}
                </button>
                <span className="text-lg font-bold text-velaza-400 dark:text-neutral-500">
                  :
                </span>
                <button
                  type="button"
                  onClick={() => setDialMode('MINUTE')}
                  onWheel={e => handleWheelStep(e, 'MINUTE')}
                  title="Click or scroll to adjust minute (00–59)"
                  className={`px-2.5 py-1 rounded-lg font-mono tabular-nums text-xl font-bold transition-colors cursor-pointer ${
                    dialMode === 'MINUTE'
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-900 dark:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700'
                  }`}
                >
                  {String(localMinute).padStart(2, '0')}
                </button>
              </div>

              {/* AM / PM Switcher */}
              <div className="inline-flex rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 p-0.5">
                {(['AM', 'PM'] as const).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => commitTime(localHour12, localMinute, p)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      localPeriod === p
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                        : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Circular Clock Face */}
            <div className="flex flex-col items-center pt-1">
              <div
                ref={dialRef}
                style={{
                  width: DIAL_SIZE,
                  height: DIAL_SIZE,
                }}
                onWheel={e => handleWheelStep(e)}
                onPointerDown={e => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setIsDragging(true);
                  updateFromPointer(e.clientX, e.clientY, false);
                }}
                onPointerMove={e => {
                  if (!isDragging) return;
                  updateFromPointer(e.clientX, e.clientY, false);
                }}
                onPointerUp={e => {
                  if (!isDragging) return;
                  setIsDragging(false);
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  updateFromPointer(e.clientX, e.clientY, true);
                }}
                onPointerCancel={() => {
                  setIsDragging(false);
                  setDragAngleDeg(null);
                }}
                className="relative rounded-full bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 cursor-grab active:cursor-grabbing touch-none select-none"
              >
                <svg
                  width={DIAL_SIZE}
                  height={DIAL_SIZE}
                  viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
                  className="absolute inset-0 pointer-events-none"
                >
                  <line
                    x1={DIAL_CENTER}
                    y1={DIAL_CENTER}
                    x2={activeX}
                    y2={activeY}
                    stroke="var(--app-cta, #1F3B34)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r="4"
                    fill="var(--app-cta, #1F3B34)"
                  />
                  <circle cx={activeX} cy={activeY} r="15.5" fill="var(--app-cta, #1F3B34)" />
                </svg>

                {(dialMode === 'HOUR' ? DIAL_HOURS : DIAL_MINUTES).map(
                  (num, idx) => {
                    const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
                    const x = DIAL_CENTER + DIAL_RADIUS * Math.cos(angleRad);
                    const y = DIAL_CENTER + DIAL_RADIUS * Math.sin(angleRad);
                    const isSelected =
                      dialMode === 'HOUR'
                        ? localHour12 === num
                        : localMinute === num;

                    return (
                      <div
                        key={num}
                        style={{
                          left: `${x}px`,
                          top: `${y}px`,
                        }}
                        className={`absolute w-8 h-8 -ml-4 -mt-4 rounded-full font-mono tabular-nums text-xs font-semibold flex items-center justify-center pointer-events-none transition-colors ${
                          isSelected
                            ? 'text-white'
                            : 'text-velaza-900 dark:text-neutral-200'
                        }`}
                      >
                        {dialMode === 'MINUTE'
                          ? String(num).padStart(2, '0')
                          : num}
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Quick Time Presets Row */}
            <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Quick presets
                </span>
                <button
                  type="button"
                  onClick={() => {
                    commitTime(localHour12, localMinute, localPeriod);
                    setIsOpen(false);
                  }}
                  className="px-3 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <Check className="w-3 h-3" />
                  <span>Done</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {QUICK_TIMES.map(qt => {
                  const active = value === qt.value || value === qt.label;
                  return (
                    <button
                      key={qt.value}
                      type="button"
                      onClick={() => {
                        onChange(qt.value);
                        setIsOpen(false);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-mono tabular-nums font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                          : 'bg-velaza-50/70 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:border-velaza-400 dark:hover:border-neutral-600'
                      }`}
                    >
                      {qt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
export default CustomTimePicker;
