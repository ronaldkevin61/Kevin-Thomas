import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ClassicColorBadge,
  ClassicColorBadgeTone,
  ClassicCountBadge,
  getClassicColorToneForText,
} from './StandardUIControls';

const TEXT_COLOR_BY_TONE: Record<ClassicColorBadgeTone, string> = {
  blue: 'text-blue-600 dark:text-blue-400',
  sky: 'text-sky-600 dark:text-sky-400',
  green: 'text-emerald-600 dark:text-emerald-400',
  pink: 'text-pink-600 dark:text-pink-400',
  violet: 'text-violet-600 dark:text-violet-400',
  teal: 'text-teal-600 dark:text-teal-400',
  orange: 'text-orange-600 dark:text-orange-400',
  red: 'text-rose-600 dark:text-rose-400',
  yellow: 'text-amber-600 dark:text-amber-400',
  neutral: 'text-velaza-600 dark:text-neutral-300',
};

const DOT_COLOR_BY_TONE: Record<ClassicColorBadgeTone, string> = {
  blue: 'bg-blue-500',
  sky: 'bg-sky-500',
  green: 'bg-emerald-500',
  pink: 'bg-pink-500',
  violet: 'bg-violet-500',
  teal: 'bg-teal-500',
  orange: 'bg-orange-500',
  red: 'bg-rose-500',
  yellow: 'bg-amber-500',
  neutral: 'bg-velaza-400 dark:bg-neutral-500',
};

export interface MemberTagsTriggerPopoverProps {
  tags: string[];
  primaryTag?: string;
  variant?: 'text' | 'badge';
  layout?: 'row' | 'stacked';
  maxInline?: number;
  emptyFallback?: React.ReactNode;
  className?: string;
}

export const MemberTagsTriggerPopover: React.FC<MemberTagsTriggerPopoverProps> = ({
  tags,
  primaryTag,
  variant = 'badge',
  layout = 'row',
  maxInline = 1,
  emptyFallback = null,
  className = '',
}) => {
  const cleanTags = tags.filter(t => t && t.trim().length > 0);
  const leadTag = primaryTag?.trim() || cleanTags[0] || '';
  const orderedTags = leadTag
    ? [
        leadTag,
        ...cleanTags.filter(t => t.toLowerCase() !== leadTag.toLowerCase()),
      ]
    : cleanTags;

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: 'bottom' | 'top';
  }>({ top: 0, left: 0, placement: 'bottom' });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 120);
  }, [clearCloseTimer]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 230;
    const estimatedHeight = Math.min(240, 44 + orderedTags.length * 28);
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement: 'bottom' | 'top' =
      spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight + 16
        ? 'top'
        : 'bottom';

    const top =
      placement === 'bottom'
        ? rect.bottom + 6
        : Math.max(8, rect.top - 6);
    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popoverWidth - 8)
    );

    setCoords({ top, left, placement });
  }, [orderedTags.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleScrollOrResize = () => {
      updatePosition();
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    window.addEventListener('keydown', handleEsc, { passive: true });
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  if (orderedTags.length === 0) {
    return <>{emptyFallback}</>;
  }

  const primaryTone = getClassicColorToneForText(orderedTags[0]);
  const visibleLimit = Math.max(1, maxInline);
  const visibleTags = orderedTags.slice(0, visibleLimit);
  const extraCount = Math.max(0, orderedTags.length - visibleTags.length);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={`Tags: ${orderedTags.join(', ')}`}
        onMouseEnter={() => {
          clearCloseTimer();
          updatePosition();
          setIsOpen(true);
        }}
        onMouseLeave={scheduleClose}
        onTouchStart={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          clearCloseTimer();
          if (!isOpen) updatePosition();
          setIsOpen(prev => !prev);
        }}
        className={`inline-flex ${
          layout === 'stacked' ? 'flex-col items-start gap-1' : 'items-center gap-1'
        } min-w-0 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-velaza-700 dark:focus-visible:ring-emerald-500 rounded ${className}`}
      >
        {variant === 'text' ? (
          <>
            <span
              className={`text-[11px] font-medium leading-tight opacity-85 truncate max-w-[110px] ${TEXT_COLOR_BY_TONE[primaryTone]}`}
            >
              {orderedTags[0]}
            </span>
            {extraCount > 0 && (
              <span className="text-[10.5px] font-medium text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
                +{extraCount}
              </span>
            )}
          </>
        ) : layout === 'stacked' ? (
          <>
            {visibleTags.map((tag, idx) => {
              const isLastVisible = idx === visibleTags.length - 1;
              const tone = getClassicColorToneForText(tag);
              return (
                <span key={tag} className="inline-flex items-center gap-1 max-w-full">
                  <ClassicColorBadge tone={tone} className="max-w-[155px] truncate">
                    <span className="truncate">{tag}</span>
                  </ClassicColorBadge>
                  {isLastVisible && extraCount > 0 && (
                    <ClassicCountBadge
                      count={`+${extraCount}`}
                      tone="neutral"
                      capAt99={false}
                    />
                  )}
                </span>
              );
            })}
          </>
        ) : (
          <>
            <ClassicColorBadge tone={primaryTone}>
              {orderedTags[0]}
            </ClassicColorBadge>
            {extraCount > 0 && (
              <ClassicCountBadge
                count={`+${extraCount}`}
                tone="neutral"
                capAt99={false}
              />
            )}
          </>
        )}
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Member tags"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClose}
            onClick={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
            style={{
              top: coords.top,
              left: coords.left,
              transform:
                coords.placement === 'top' ? 'translateY(-100%)' : undefined,
            }}
            className="fixed z-[10050] w-[230px] max-w-[calc(100vw-16px)] rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-2.5 animate-fade-in"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-velaza-100 dark:border-neutral-800">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-velaza-500 dark:text-neutral-400">
                Assigned Tags
              </span>
              <span className="text-[10.5px] font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums">
                {orderedTags.length}
              </span>
            </div>
            <ul className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
              {orderedTags.map(tag => {
                const tone = getClassicColorToneForText(tag);
                return (
                  <li
                    key={tag}
                    className="flex items-center gap-2 py-0.5 text-xs font-medium text-velaza-900 dark:text-white"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLOR_BY_TONE[tone]}`}
                    />
                    <span className={`truncate ${TEXT_COLOR_BY_TONE[tone]}`}>
                      {tag}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
};
