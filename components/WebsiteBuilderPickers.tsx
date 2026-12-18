import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Sparkles } from 'lucide-react';
import { PortalFooterConfig, PortalHeaderConfig, PortalThemeTokens } from '../types';
import {
  CURATED_CHURCH_PALETTES,
  FOOTER_TEMPLATE_OPTIONS,
  HEADER_SCROLL_EFFECT_OPTIONS,
  HEADER_TEMPLATE_OPTIONS,
} from '../utils/websiteBuilderTemplates';

/**
 * Portal-anchored floating dropdown positioned cleanly OUTSIDE the left Studio rail
 * so rich visual previews (headers, footers, scroll effects, palettes, layouts) never clip.
 */
export const StudioPortalPopover: React.FC<{
  trigger: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (props: { close: () => void }) => React.ReactNode;
  widthPx?: number;
  title?: string;
}> = ({ trigger, children, widthPx = 420, title }) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxHeight: number }>({
    top: 80,
    left: 344,
    maxHeight: 560,
  });

  const computePos = () => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const aside = anchorRef.current.closest('aside');
    const railRight = aside ? aside.getBoundingClientRect().right : rect.right;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredLeft = railRight + 12;
    const clampedLeft = Math.min(Math.max(12, desiredLeft), Math.max(12, vw - widthPx - 16));
    const maxHeight = Math.min(vh - 36, 600);
    const desiredTop = Math.min(Math.max(18, rect.top - 24), Math.max(18, vh - maxHeight - 18));
    setPos({ top: desiredTop, left: clampedLeft, maxHeight });
  };

  useEffect(() => {
    if (!open) return;
    computePos();
    const onScrollOrResize = () => computePos();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (anchorRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, widthPx]);

  return (
    <div ref={anchorRef} className="relative">
      {trigger({ open, toggle: () => setOpen(prev => !prev) })}
      {open &&
        createPortal(
          <div
            ref={popRef}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: Math.min(widthPx, window.innerWidth - 24),
              maxHeight: pos.maxHeight,
            }}
            className="z-[240] rounded-2xl border border-velaza-200 dark:border-neutral-700 bg-white/98 dark:bg-neutral-900/98 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col animate-fade-in"
          >
            {title && (
              <div className="px-4 py-2.5 border-b border-velaza-200/70 dark:border-neutral-800 bg-velaza-50/80 dark:bg-neutral-950/60 flex items-center justify-between shrink-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-700 dark:text-neutral-300">
                  {title}
                </span>
                <span className="text-[10px] text-velaza-500 dark:text-neutral-400">
                  Click to apply
                </span>
              </div>
            )}
            <div className="p-3 overflow-y-auto custom-scrollbar">
              {children({ close: () => setOpen(false) })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

/**
 * Odoo-style two-column property row: concise label left, aligned control right.
 */
export const StudioPropertyRow: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <div className="flex items-center justify-between gap-3 py-1.5 min-h-[34px]">
    <div className="shrink-0 max-w-[44%]">
      <span
        title={hint}
        className="text-[12px] font-medium text-velaza-700 dark:text-neutral-300 leading-tight block truncate"
      >
        {label}
      </span>
    </div>
    <div className="flex-1 min-w-0 flex items-center justify-end">{children}</div>
  </div>
);

/**
 * Smooth Horizontal Precision Slider (replaces all +/- steppers).
 * Supports direct horizontal track dragging, keyboard arrows, editable numeric readout,
 * and holding Shift or Ctrl for ultra-fine precision stepping.
 */
export const StudioNumberScrubber: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  compact?: boolean;
  onChange: (next: number) => void;
}> = ({ label, value, min, max, step = 1, unit = 'px', compact = false, onChange }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fineMode, setFineMode] = useState(false);

  const safeVal = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
  const pct = max > min ? ((safeVal - min) / (max - min)) * 100 : 0;

  const clampVal = (v: number, isFine: boolean) => {
    const activeStep = isFine ? Math.max(0.05, Number((step / 4).toFixed(2))) : step;
    const stepped = Math.round(v / activeStep) * activeStep;
    const decimals = activeStep < 1 ? 2 : 0;
    const fixed = Number(stepped.toFixed(decimals));
    return Math.min(max, Math.max(min, fixed));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const startX = e.clientX;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const initialFine = e.shiftKey || e.ctrlKey || e.metaKey;
    const anchorVal = initialFine ? safeVal : clampVal(min + ratio * (max - min), false);
    if (!initialFine) onChange(anchorVal);

    setDragging(true);
    setFineMode(initialFine);

    const onMove = (ev: PointerEvent) => {
      const isFine = ev.shiftKey || ev.ctrlKey || ev.metaKey;
      setFineMode(isFine);
      if (isFine) {
        const dx = ev.clientX - startX;
        const fineRange = (max - min) * 0.22;
        const delta = (dx / Math.max(1, rect.width)) * fineRange;
        onChange(clampVal(anchorVal + delta, true));
      } else {
        const nextRatio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(1, rect.width)));
        onChange(clampVal(min + nextRatio * (max - min), false));
      }
    };

    const onUp = () => {
      setDragging(false);
      setFineMode(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2.5 py-1 min-h-[32px]">
        <span
          title="Drag slider left/right. Hold Shift or Ctrl for fine precision."
          className="text-[12px] font-medium text-velaza-700 dark:text-neutral-300 truncate max-w-[38%] select-none"
        >
          {label}
        </span>
        <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
          <div
            ref={trackRef}
            onPointerDown={handleTrackPointerDown}
            title="Slide left/right · Hold Shift or Ctrl for fine adjustment"
            className="relative flex-1 max-w-[116px] h-5 flex items-center cursor-ew-resize select-none touch-none"
          >
            <div className="w-full h-1.5 rounded-full bg-velaza-200 dark:bg-neutral-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-velaza-800 dark:bg-brand-500 transition-[width] duration-75"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-neutral-900 shadow-sm transition-transform ${
                dragging
                  ? 'scale-125 bg-velaza-900 dark:bg-brand-400'
                  : 'bg-velaza-800 dark:bg-brand-500'
              }`}
              style={{ left: `${pct}%` }}
            />
          </div>
          <div className="flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/80 dark:bg-neutral-900 px-1.5 h-7 w-[64px] shrink-0">
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={safeVal}
              onChange={e => {
                const parsed = Number(e.target.value);
                if (Number.isFinite(parsed)) onChange(clampVal(parsed, false));
              }}
              className="w-full bg-transparent text-right text-[11px] font-semibold text-velaza-900 dark:text-white tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            {unit && (
              <span className="text-[10px] font-mono text-velaza-500 dark:text-neutral-400 pl-0.5 select-none">
                {unit}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-velaza-600 dark:text-neutral-400 select-none flex items-center gap-1.5">
          <span>{label}</span>
          {fineMode && (
            <span className="text-[9px] font-bold text-velaza-700 dark:text-brand-400">
              Fine
            </span>
          )}
        </span>
        <div className="flex items-center rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/80 dark:bg-neutral-900 px-1.5 h-6 min-w-[56px]">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={safeVal}
            onChange={e => {
              const parsed = Number(e.target.value);
              if (Number.isFinite(parsed)) onChange(clampVal(parsed, false));
            }}
            className="w-10 bg-transparent text-right text-[11px] font-semibold text-velaza-900 dark:text-white tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          {unit && (
            <span className="text-[10px] font-mono text-velaza-500 dark:text-neutral-400 pl-0.5 select-none">
              {unit}
            </span>
          )}
        </div>
      </div>
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        title="Slide left/right · Hold Shift or Ctrl for fine precision"
        className="relative w-full h-5 flex items-center cursor-ew-resize select-none touch-none"
      >
        <div className="w-full h-1.5 rounded-full bg-velaza-200 dark:bg-neutral-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-velaza-800 dark:bg-brand-500 transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-neutral-900 shadow-sm transition-transform ${
            dragging
              ? 'scale-125 bg-velaza-900 dark:bg-brand-400'
              : 'bg-velaza-800 dark:bg-brand-500'
          }`}
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
};

/** Animated Page Layout Picker for Theme Gallery (Full Width / Boxed / Framed) */
export const PageLayoutAnimatedPicker: React.FC<{
  value: PortalThemeTokens['pageLayout'];
  accent: string;
  onChange: (next: PortalThemeTokens['pageLayout']) => void;
}> = ({ value, accent, onChange }) => {
  const options: Array<{
    id: PortalThemeTokens['pageLayout'];
    label: string;
    hint: string;
  }> = [
    { id: 'FULL', label: 'Full Width', hint: 'Edge-to-edge modern sanctuary layout' },
    { id: 'BOXED', label: 'Boxed Sheet', hint: 'Centered elevated page sheet with breathing margins' },
    { id: 'FRAMED', label: 'Framed Gallery', hint: 'Architectural outer border & soft frame depth' },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map(opt => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            title={opt.hint}
            className={`group p-2 rounded-xl border text-left transition-all duration-200 cursor-pointer ${
              active
                ? 'border-velaza-800 dark:border-brand-500 bg-velaza-50 dark:bg-brand-950/30 ring-1 ring-velaza-800/30 dark:ring-brand-500/40'
                : 'border-velaza-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-velaza-400'
            }`}
          >
            <div className="h-12 w-full rounded-lg bg-velaza-100/90 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 overflow-hidden relative flex items-stretch justify-center p-1">
              <div
                className={`bg-white dark:bg-neutral-800 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col gap-1 p-1 ${
                  opt.id === 'FULL'
                    ? 'w-full rounded-sm group-hover:scale-[1.03]'
                    : opt.id === 'BOXED'
                    ? 'w-[74%] rounded-md shadow-sm border border-velaza-200/80 dark:border-neutral-700 group-hover:w-[78%] group-hover:-translate-y-0.5'
                    : 'w-[82%] my-0.5 rounded-md border-2 border-velaza-400/70 dark:border-brand-500/60 group-hover:scale-[0.96] group-hover:shadow-md'
                }`}
              >
                <div
                  className="h-2.5 w-full rounded-[2px] transition-transform duration-500 group-hover:translate-x-0.5"
                  style={{ backgroundColor: accent }}
                />
                <div className="flex gap-1 flex-1">
                  <div className="flex-1 rounded-[2px] bg-velaza-200/80 dark:bg-neutral-700" />
                  <div className="w-1/3 rounded-[2px] bg-velaza-100 dark:bg-neutral-600" />
                </div>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold text-velaza-900 dark:text-white truncate">
                {opt.label}
              </span>
              {active && <Check className="w-3 h-3 text-velaza-800 dark:text-brand-400 shrink-0" />}
            </div>
          </button>
        );
      })}
    </div>
  );
};

/** Miniature wireframe preview for each of the 9 Header templates — matched accurately to canvas geometry */
const HeaderWireframeThumb: React.FC<{
  template: PortalHeaderConfig['template'];
  accent: string;
}> = ({ template, accent }) => {
  return (
    <div className="h-14 w-full rounded-lg bg-velaza-100/70 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 p-1.5 flex flex-col justify-center overflow-hidden relative">
      {template === 'FLOATING' && (
        <div className="mx-1.5 h-7 rounded-full bg-white dark:bg-neutral-800 shadow-sm border border-velaza-200/80 dark:border-neutral-700 px-2.5 flex items-center justify-between">
          <span className="w-4 h-2 rounded-full" style={{ backgroundColor: accent }} />
          <div className="flex gap-1.5">
            <span className="w-4 h-1 rounded-full bg-slate-400/70" />
            <span className="w-4 h-1 rounded-full bg-slate-400/70" />
            <span className="w-4 h-1 rounded-full bg-slate-400/70" />
          </div>
          <span className="w-6 h-3 rounded-full" style={{ backgroundColor: accent }} />
        </div>
      )}
      {template === 'STANDARD' && (
        <div className="w-full h-8 rounded-none bg-white dark:bg-neutral-800 border border-velaza-300/80 dark:border-neutral-700 px-2 flex items-center justify-between">
          <span className="w-5 h-2.5 rounded-none" style={{ backgroundColor: accent }} />
          <div className="flex gap-1.5">
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
          </div>
          <span className="w-6 h-3.5 rounded-sm" style={{ backgroundColor: accent }} />
        </div>
      )}
      {template === 'CENTERED' && (
        <div className="w-full h-9 rounded-none bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 px-2 flex items-center justify-between">
          <div className="flex gap-1">
            <span className="w-3.5 h-1 rounded bg-slate-400/70" />
            <span className="w-3.5 h-1 rounded bg-slate-400/70" />
          </div>
          <span className="w-5 h-5 rounded-full" style={{ backgroundColor: accent }} />
          <div className="flex gap-1 items-center">
            <span className="w-3.5 h-1 rounded bg-slate-400/70" />
            <span className="w-5 h-3 rounded-sm" style={{ backgroundColor: accent }} />
          </div>
        </div>
      )}
      {template === 'BORDERED_GRID' && (
        <div className="w-full h-8 bg-white dark:bg-neutral-800 border border-slate-400/60 grid grid-cols-4 divide-x divide-slate-400/40">
          <div className="flex items-center justify-center"><span className="w-5 h-2 rounded-none" style={{ backgroundColor: accent }} /></div>
          <div className="col-span-2 flex items-center justify-center gap-1.5">
            <span className="w-3.5 h-1 bg-slate-400/80" />
            <span className="w-3.5 h-1 bg-slate-400/80" />
            <span className="w-3.5 h-1 bg-slate-400/80" />
          </div>
          <div className="flex items-center justify-center"><span className="w-5 h-3 rounded-none" style={{ backgroundColor: accent }} /></div>
        </div>
      )}
      {template === 'SPLIT' && (
        <div className="w-full h-8 rounded-none bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 px-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded-md" style={{ backgroundColor: accent }} />
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
          </div>
          <div className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            <span className="w-6 h-3.5 rounded-sm" style={{ backgroundColor: accent }} />
          </div>
        </div>
      )}
      {template === 'STACKED_CENTER' && (
        <div className="w-full h-11 rounded-none bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 px-2 flex flex-col items-center justify-center gap-1.5">
          <span className="w-8 h-2.5 rounded-sm" style={{ backgroundColor: accent }} />
          <div className="flex gap-2">
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
            <span className="w-4 h-1 bg-slate-400/70" />
          </div>
        </div>
      )}
      {template === 'UTILITY_BAR' && (
        <div className="w-full rounded-none overflow-hidden border border-velaza-200/70 dark:border-neutral-700">
          <div className="h-3 px-2 flex items-center justify-between" style={{ backgroundColor: accent }}>
            <span className="w-6 h-1 rounded bg-white/70" />
            <span className="w-4 h-1 rounded bg-white/70" />
          </div>
          <div className="h-7 bg-white dark:bg-neutral-800 px-2 flex items-center justify-between">
            <span className="w-5 h-2 bg-slate-700 dark:bg-white" />
            <div className="flex gap-1.5">
              <span className="w-3.5 h-1 bg-slate-400/80" />
              <span className="w-3.5 h-1 bg-slate-400/80" />
              <span className="w-3.5 h-1 bg-slate-400/80" />
            </div>
          </div>
        </div>
      )}
      {template === 'TWO_ROW_BOLD' && (
        <div className="w-full rounded-none overflow-hidden bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700">
          <div className="h-5 px-2 flex items-center justify-between border-b border-velaza-200/60 dark:border-neutral-700">
            <span className="w-7 h-2" style={{ backgroundColor: accent }} />
            <span className="w-6 h-2.5 rounded-sm" style={{ backgroundColor: accent }} />
          </div>
          <div className="h-5 px-2 flex items-center gap-2">
            <span className="w-4 h-1 bg-slate-400/80" />
            <span className="w-4 h-1 bg-slate-400/80" />
            <span className="w-4 h-1 bg-slate-400/80" />
          </div>
        </div>
      )}
      {(template === 'MINIMAL' || template === 'MINIMAL_DRAWER') && (
        <div className="w-full h-8 rounded-none bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 px-2.5 flex items-center justify-between">
          <span className="w-6 h-2.5 rounded-sm" style={{ backgroundColor: accent }} />
          <div className="flex flex-col gap-0.5">
            <span className="w-4 h-0.5 bg-slate-500" />
            <span className="w-4 h-0.5 bg-slate-500" />
            <span className="w-3 h-0.5 bg-slate-500 ml-auto" />
          </div>
        </div>
      )}
    </div>
  );
};

export const HeaderTemplateVisualPicker: React.FC<{
  value: PortalHeaderConfig['template'];
  accent: string;
  onChange: (next: PortalHeaderConfig['template']) => void;
}> = ({ value, accent, onChange }) => {
  const current =
    HEADER_TEMPLATE_OPTIONS.find(h => h.id === value) || HEADER_TEMPLATE_OPTIONS[0];
  return (
    <StudioPortalPopover
      title="Header Layout Templates (9)"
      widthPx={460}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`w-full p-2 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
            open
              ? 'border-velaza-700 dark:border-brand-400 ring-2 ring-brand-500/20 bg-velaza-50/80 dark:bg-neutral-900'
              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-900 hover:border-velaza-400'
          }`}
        >
          <div className="w-20 shrink-0 pointer-events-none">
            <HeaderWireframeThumb template={current.id} accent={accent} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
              {current.name}
            </div>
            <div className="text-[10px] text-velaza-500 dark:text-neutral-400 truncate">
              {current.description}
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-velaza-500 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}
    >
      {({ close }) => (
        <div className="grid grid-cols-2 gap-2.5">
          {HEADER_TEMPLATE_OPTIONS.map(opt => {
            const active = value === opt.id || (value === 'MINIMAL_DRAWER' && opt.id === 'MINIMAL');
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  close();
                }}
                className={`p-2 rounded-xl border text-left transition-all space-y-1.5 cursor-pointer ${
                  active
                    ? 'border-velaza-800 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-800 ring-1 ring-velaza-800 dark:ring-brand-400'
                    : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 bg-white dark:bg-neutral-900'
                }`}
              >
                <HeaderWireframeThumb template={opt.id} accent={accent} />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                    {opt.name}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-velaza-500 dark:text-neutral-400 leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </StudioPortalPopover>
  );
};

/** Visual Scroll Effect Picker with live animated hover preview */
export const HeaderScrollEffectPicker: React.FC<{
  value: PortalHeaderConfig['scrollEffect'];
  accent: string;
  onChange: (next: PortalHeaderConfig['scrollEffect']) => void;
}> = ({ value, accent, onChange }) => {
  const normalizedVal = value === 'STICKY' || value === 'FLOATING' ? 'FIXED' : value;
  const current =
    HEADER_SCROLL_EFFECT_OPTIONS.find(o => o.id === normalizedVal) ||
    HEADER_SCROLL_EFFECT_OPTIONS[0];
  return (
    <StudioPortalPopover
      title="Header Scroll Effect (Hover to Preview)"
      widthPx={380}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`w-full h-8 px-2.5 rounded-lg border flex items-center justify-between text-xs font-semibold transition-all cursor-pointer ${
            open
              ? 'border-velaza-700 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-900'
              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 hover:border-velaza-400'
          }`}
        >
          <span className="truncate text-velaza-900 dark:text-white">{current.name}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-velaza-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="grid grid-cols-2 gap-2">
          {HEADER_SCROLL_EFFECT_OPTIONS.map(opt => {
            const active = normalizedVal === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  close();
                }}
                className={`group p-2.5 rounded-xl border text-left transition-all space-y-2 cursor-pointer ${
                  active
                    ? 'border-velaza-800 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-800'
                    : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 bg-white dark:bg-neutral-900'
                }`}
              >
                <div className="h-14 rounded-lg bg-velaza-100/70 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 overflow-hidden relative p-1.5">
                  <div
                    className={`h-3.5 rounded-sm w-full transition-all duration-500 ${
                      opt.id === 'STANDARD'
                        ? 'group-hover:-translate-y-4'
                        : opt.id === 'DISAPPEAR'
                        ? 'group-hover:-translate-y-6 group-hover:opacity-0'
                        : opt.id === 'FADE_OUT'
                        ? 'group-hover:opacity-35 group-hover:scale-95'
                        : 'group-hover:shadow-md'
                    }`}
                    style={{ backgroundColor: accent }}
                  />
                  <div className="mt-2 space-y-1.5 transition-transform duration-500 group-hover:-translate-y-3">
                    <div className="h-2 w-3/4 rounded bg-velaza-300/70 dark:bg-neutral-700" />
                    <div className="h-2 w-1/2 rounded bg-velaza-200/80 dark:bg-neutral-800" />
                    <div className="h-2 w-2/3 rounded bg-velaza-200/80 dark:bg-neutral-800" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-velaza-900 dark:text-white">{opt.name}</span>
                    {active && <Check className="w-3 h-3 text-velaza-700 dark:text-brand-400" />}
                  </div>
                  <div className="text-[10px] text-velaza-500 dark:text-neutral-400 leading-snug mt-0.5">
                    {opt.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </StudioPortalPopover>
  );
};

/** Miniature wireframe preview for each of the 8 Footer templates (Odoo-inspired visual clarity) */
const FooterWireframeThumb: React.FC<{
  template: PortalFooterConfig['template'];
  accent: string;
}> = ({ template, accent }) => {
  return (
    <div className="h-14 w-full rounded-lg bg-velaza-100/70 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 p-1.5 flex items-end overflow-hidden">
      {template === 'MULTI_COLUMN' && (
        <div className="w-full h-11 rounded bg-white dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 p-1.5 flex flex-col justify-between">
          <div className="grid grid-cols-4 gap-1.5 items-start">
            {[0, 1, 2].map(i => (
              <div key={i} className="space-y-0.5">
                <div className="h-1 w-4 rounded bg-slate-600 dark:bg-neutral-300" />
                <div className="h-0.5 w-full rounded bg-slate-300" />
                <div className="h-0.5 w-3/4 rounded bg-slate-300" />
              </div>
            ))}
            <div className="flex justify-end">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: accent }} />
            </div>
          </div>
          <div className="flex items-center justify-between pt-0.5 border-t border-velaza-200/60 dark:border-neutral-700">
            <div className="flex gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            </div>
            <span className="w-6 h-1 rounded bg-slate-300" />
          </div>
        </div>
      )}
      {template === 'BENTO_CARDS' && (
        <div className="w-full h-11 grid grid-cols-3 gap-1">
          <div className="rounded-md bg-white dark:bg-neutral-800 border border-velaza-200/70 p-1 space-y-1">
            <div className="h-1.5 w-5 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full rounded bg-slate-300" />
          </div>
          <div className="rounded-md bg-white dark:bg-neutral-800 border border-velaza-200/70 p-1 space-y-1">
            <div className="h-1 w-4 rounded bg-slate-500" />
            <div className="h-1 w-full rounded bg-slate-300" />
          </div>
          <div className="rounded-md p-1 space-y-1" style={{ backgroundColor: `${accent}24` }}>
            <div className="h-1.5 w-5 rounded" style={{ backgroundColor: accent }} />
            <div className="flex gap-0.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
            </div>
          </div>
        </div>
      )}
      {template === 'DIAGONAL_SPLIT' && (
        <div className="w-full h-11 rounded overflow-hidden relative bg-white dark:bg-neutral-800 border border-velaza-200/70 flex items-center justify-between px-2">
          <div
            className="absolute inset-y-0 left-0 w-1/2"
            style={{
              backgroundColor: accent,
              clipPath: 'polygon(0 0, 100% 0, 75% 100%, 0 100%)',
            }}
          />
          <div className="relative z-10 space-y-1">
            <div className="h-1.5 w-6 rounded bg-white" />
            <div className="h-1 w-8 rounded bg-white/70" />
          </div>
          <div className="relative z-10 space-y-1">
            <div className="h-1 w-7 rounded bg-slate-500" />
            <div className="h-1 w-5 rounded bg-slate-300" />
          </div>
        </div>
      )}
      {template === 'CENTERED' && (
        <div className="w-full h-11 rounded bg-white dark:bg-neutral-800 border border-velaza-200/70 flex flex-col items-center justify-center gap-1">
          <div className="h-2 w-8 rounded" style={{ backgroundColor: accent }} />
          <div className="flex gap-1.5">
            <span className="w-3.5 h-1 rounded bg-slate-400" />
            <span className="w-3.5 h-1 rounded bg-slate-400" />
            <span className="w-3.5 h-1 rounded bg-slate-400" />
          </div>
          <div className="flex gap-1">
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            <span className="w-2 h-2 rounded-full bg-slate-300" />
            <span className="w-2 h-2 rounded-full bg-slate-300" />
          </div>
        </div>
      )}
      {(template === 'ROUNDED_CONTAINER' || template === 'ROUNDED_CARD') && (
        <div className="w-full h-11 px-1 pb-0.5 flex items-center">
          <div className="w-full h-9 rounded-t-2xl border border-velaza-300/70 bg-white dark:bg-neutral-800 p-1.5 flex items-center justify-between">
            <div className="space-y-1">
              <div className="h-1.5 w-7 rounded" style={{ backgroundColor: accent }} />
              <div className="h-1 w-10 rounded bg-slate-400/70" />
            </div>
            <div className="h-3 w-7 rounded-full" style={{ backgroundColor: accent }} />
          </div>
        </div>
      )}
      {template === 'MINIMAL' && (
        <div className="w-full h-6 rounded bg-white dark:bg-neutral-800 border border-velaza-200/70 px-2 flex items-center justify-between">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
          <div className="flex gap-1">
            <span className="w-3 h-1 rounded bg-slate-400" />
            <span className="w-3 h-1 rounded bg-slate-400" />
            <span className="w-3 h-1 rounded bg-slate-400" />
          </div>
          <div className="flex gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          </div>
        </div>
      )}
      {template === 'CONTACT_MAP' && (
        <div className="w-full h-11 rounded bg-white dark:bg-neutral-800 border border-velaza-200/70 p-1.5 grid grid-cols-3 gap-1.5">
          <div className="col-span-2 space-y-1">
            <div className="h-1.5 w-7 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full rounded bg-slate-300" />
            <div className="h-1 w-2/3 rounded bg-slate-300" />
          </div>
          <div className="rounded bg-velaza-100 dark:bg-neutral-700 border border-velaza-300/60 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
          </div>
        </div>
      )}
      {(template === 'EDITORIAL_CARDS' || template === 'EDITORIAL_GRID') && (
        <div className="w-full h-11 rounded bg-white dark:bg-neutral-800 border border-velaza-200/70 p-1.5 flex flex-col justify-between">
          <div className="grid grid-cols-3 gap-1">
            {[0, 1, 2].map(i => (
              <div key={i} className="h-4 rounded bg-velaza-100 dark:bg-neutral-700" />
            ))}
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-velaza-200/60">
            <span className="w-8 h-1.5 rounded" style={{ backgroundColor: accent }} />
            <span className="w-6 h-1 rounded bg-slate-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export const FooterTemplateVisualPicker: React.FC<{
  value: PortalFooterConfig['template'];
  accent: string;
  onChange: (next: PortalFooterConfig['template']) => void;
}> = ({ value, accent, onChange }) => {
  const current =
    FOOTER_TEMPLATE_OPTIONS.find(
      f =>
        f.id === value ||
        (value === 'ROUNDED_CARD' && f.id === 'ROUNDED_CONTAINER') ||
        (value === 'EDITORIAL_GRID' && f.id === 'EDITORIAL_CARDS')
    ) || FOOTER_TEMPLATE_OPTIONS[0];

  return (
    <StudioPortalPopover
      title="Footer Layout Templates (8)"
      widthPx={420}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`w-full p-2 rounded-xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
            open
              ? 'border-velaza-700 dark:border-brand-400 ring-2 ring-brand-500/20 bg-velaza-50/80 dark:bg-neutral-900'
              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50/40 dark:bg-neutral-900 hover:border-velaza-400'
          }`}
        >
          <div className="w-20 shrink-0 pointer-events-none">
            <FooterWireframeThumb template={current.id} accent={accent} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-velaza-900 dark:text-white truncate">
              {current.name}
            </div>
            <div className="text-[10px] text-velaza-500 dark:text-neutral-400 truncate">
              {current.description}
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-velaza-500 shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      )}
    >
      {({ close }) => (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FOOTER_TEMPLATE_OPTIONS.map(opt => {
            const active = current.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onChange(opt.id);
                  close();
                }}
                className={`p-2 rounded-xl border text-left transition-all space-y-1.5 cursor-pointer ${
                  active
                    ? 'border-velaza-800 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-800 ring-1 ring-velaza-800 dark:ring-brand-400'
                    : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 bg-white dark:bg-neutral-900'
                }`}
              >
                <FooterWireframeThumb template={opt.id} accent={accent} />
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                    {opt.name}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-velaza-700 dark:text-brand-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-velaza-500 dark:text-neutral-400 leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </StudioPortalPopover>
  );
};

/** Outside-rail Palette Preset Dropdown */
export const PalettePresetDropdown: React.FC<{
  palette: [string, string, string, string, string];
  onSelect: (swatches: [string, string, string, string, string]) => void;
}> = ({ palette, onSelect }) => {
  const matched = CURATED_CHURCH_PALETTES.find(
    p => p.swatches[0].toLowerCase() === palette[0].toLowerCase() && p.swatches[1].toLowerCase() === palette[1].toLowerCase()
  );

  return (
    <StudioPortalPopover
      title="Curated Church Color Palettes"
      widthPx={380}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
            open
              ? 'border-velaza-700 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-900'
              : 'border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-900 hover:border-velaza-400'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-4 w-16 rounded-md overflow-hidden border border-black/10 shrink-0">
              {palette.map((c, idx) => (
                <span key={idx} className="flex-1" style={{ backgroundColor: c }} />
              ))}
            </div>
            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
              {matched ? matched.name : 'Custom Palette'}
            </span>
          </div>
          <ChevronDown className={`w-3.5 h-3.5 text-velaza-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    >
      {({ close }) => (
        <div className="grid grid-cols-2 gap-2">
          {CURATED_CHURCH_PALETTES.map(p => {
            const active = matched?.name === p.name;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  onSelect(p.swatches);
                  close();
                }}
                className={`p-2.5 rounded-xl border text-left space-y-2 transition-all cursor-pointer ${
                  active
                    ? 'border-velaza-800 dark:border-brand-400 bg-velaza-50 dark:bg-neutral-800'
                    : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 bg-white dark:bg-neutral-900'
                }`}
              >
                <div className="flex h-5 rounded-lg overflow-hidden border border-black/10">
                  {p.swatches.map((c, idx) => (
                    <span key={idx} className="flex-1" style={{ backgroundColor: c }} />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                    {p.name}
                  </span>
                  {active && <Sparkles className="w-3 h-3 text-velaza-700 dark:text-brand-400 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </StudioPortalPopover>
  );
};
