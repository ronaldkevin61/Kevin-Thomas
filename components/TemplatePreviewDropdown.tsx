import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, LayoutTemplate, Search, Sparkles, X } from 'lucide-react';
import { PortalWebsiteTemplateId } from '../types';
import {
  CHURCH_WEBSITE_TEMPLATES,
  ChurchWebsiteTemplatePreset,
  resolveWebsiteTemplate,
} from '../utils/websiteBuilderTemplates';

interface TemplatePreviewDropdownProps {
  value: PortalWebsiteTemplateId;
  onSelect: (template: ChurchWebsiteTemplatePreset) => void;
  compact?: boolean;
  align?: 'left' | 'right';
  triggerLabel?: string;
}

const STYLE_FILTERS = ['All', 'Worship', 'Editorial', 'Modern', 'Warm', 'Classic'] as const;

export const TemplatePreviewDropdown: React.FC<TemplatePreviewDropdownProps> = ({
  value,
  onSelect,
  compact = false,
  triggerLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [filterCat, setFilterCat] = useState<(typeof STYLE_FILTERS)[number]>('All');
  const [query, setQuery] = useState('');

  const activeTemplate = resolveWebsiteTemplate(value);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const filtered = CHURCH_WEBSITE_TEMPLATES.filter(t => {
    if (filterCat !== 'All' && t.category !== filterCat) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.accentFeatureLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${
          compact ? 'h-9 px-2.5' : 'h-10 px-3'
        } rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center gap-2 text-xs font-bold text-velaza-900 dark:text-white whitespace-nowrap transition-colors cursor-pointer shadow-2xs`}
      >
        <span className="flex items-center -space-x-1 shrink-0">
          {activeTemplate.palette.slice(0, 3).map((hex, idx) => (
            <span
              key={idx}
              className="w-3.5 h-3.5 rounded-full border border-white dark:border-neutral-900"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
        <span className="truncate max-w-[130px] sm:max-w-[160px]">
          {triggerLabel || activeTemplate.name}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
      </button>

      {/* FULL-SCREEN "PICK A THEME" VISUAL GALLERY MODAL (App-Themed) */}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[500] bg-black/55 backdrop-blur-md flex flex-col p-3 sm:p-6 animate-fade-in"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-[1440px] mx-auto flex-1 min-h-0 rounded-3xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Modal Top Bar */}
              <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-velaza-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <LayoutTemplate className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
                      Pick a Church Theme
                    </h2>
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                      10 curated modern church layouts — every header, font, color, and section stays 100% editable.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <div className="relative w-52 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      placeholder="Search 10 church themes..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-9 h-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
                    aria-label="Close theme gallery"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Filter Tabs Row */}
              <div className="px-5 sm:px-7 py-2.5 border-b border-velaza-200/70 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {STYLE_FILTERS.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFilterCat(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        filterCat === cat
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                          : 'text-velaza-600 dark:text-neutral-400 hover:bg-velaza-200/60 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="hidden sm:inline text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
                  Showing {filtered.length} of {CHURCH_WEBSITE_TEMPLATES.length} themes
                </span>
              </div>

              {/* 4-Column Rich Visual Website Preview Grid */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-7 custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filtered.map(tpl => {
                    const isSelected = tpl.id === activeTemplate.id;
                    const [cPrimary, cAccent, cSoft, cPage, cInk] = tpl.palette;
                    const isDarkPage = cPage === '#0B0D10' || cPage === '#09090B' || cPage === '#0F172A';
                    return (
                      <div
                        key={tpl.id}
                        onClick={() => {
                          onSelect(tpl);
                          setOpen(false);
                        }}
                        className={`group rounded-2xl border overflow-hidden flex flex-col bg-white dark:bg-neutral-900 transition-all duration-200 cursor-pointer hover:-translate-y-1 hover:shadow-xl ${
                          isSelected
                            ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/20 dark:ring-emerald-500/30 shadow-lg'
                            : 'border-velaza-200 dark:border-neutral-800 shadow-xs'
                        }`}
                      >
                        {/* Large Multi-Section Live Miniature Website Preview */}
                        <div
                          className="relative h-64 flex flex-col overflow-hidden border-b border-black/10"
                          style={{ backgroundColor: cPage }}
                        >
                          {/* Simulated Browser Header / Nav */}
                          <div
                            className="h-7 px-3 flex items-center justify-between shrink-0 z-10"
                            style={{
                              backgroundColor: tpl.headerConfig.background.startsWith('rgba')
                                ? isDarkPage
                                  ? '#14161B'
                                  : '#FFFFFF'
                                : tpl.headerConfig.background,
                              borderBottom: '1px solid rgba(128,128,128,0.14)',
                            }}
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{ backgroundColor: cAccent }}
                              />
                              <span
                                className="w-12 h-1.5 rounded-full opacity-80"
                                style={{
                                  backgroundColor: isDarkPage ? '#FFFFFF' : cPrimary,
                                }}
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="w-4 h-1 rounded-full bg-current opacity-25" style={{ color: isDarkPage ? '#FFF' : cInk }} />
                              <span className="w-4 h-1 rounded-full bg-current opacity-25" style={{ color: isDarkPage ? '#FFF' : cInk }} />
                              <span
                                className="px-1.5 py-0.5 rounded text-[7px] font-bold text-white"
                                style={{ backgroundColor: cAccent }}
                              >
                                {tpl.headerConfig.ctaLabel || 'Give'}
                              </span>
                            </div>
                          </div>

                          {/* Simulated Photographic Hero Section */}
                          <div className="relative h-32 w-full overflow-hidden shrink-0">
                            <img
                              src={tpl.heroPhoto}
                              alt={tpl.name}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background: isDarkPage
                                  ? 'linear-gradient(180deg, rgba(11,13,16,0.38) 0%, rgba(11,13,16,0.88) 100%)'
                                  : 'linear-gradient(180deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.72) 100%)',
                              }}
                            />
                            <div className="absolute inset-0 p-3 flex flex-col justify-end text-white">
                              <span className="text-[9px] font-bold uppercase tracking-wider opacity-85">
                                {tpl.accentFeatureLabel}
                              </span>
                              <div
                                className="text-base font-bold leading-tight mt-0.5 line-clamp-2"
                                style={{ fontFamily: tpl.themeTokens.headingFont }}
                              >
                                {tpl.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-2">
                                <span
                                  className="px-2 py-0.5 rounded-md text-[8px] font-bold text-white"
                                  style={{ backgroundColor: cAccent }}
                                >
                                  Plan Visit
                                </span>
                                <span className="px-2 py-0.5 rounded-md text-[8px] font-semibold border border-white/50 text-white/95 backdrop-blur-xs">
                                  Give Online
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Simulated Lower Content Section (Bento / Editorial Strip) */}
                          <div
                            className="flex-1 p-3 flex flex-col justify-between"
                            style={{ backgroundColor: cSoft, color: isDarkPage ? '#FAFAFA' : cInk }}
                          >
                            <div className="grid grid-cols-3 gap-1.5">
                              {['Sundays', 'Sermons', 'Groups'].map((lbl, idx) => (
                                <div
                                  key={lbl}
                                  className="rounded-lg p-1.5 border"
                                  style={{
                                    backgroundColor: idx === 1 ? cPrimary : isDarkPage ? '#1C1F26' : '#FFFFFF',
                                    color: idx === 1 ? '#FFFFFF' : isDarkPage ? '#F4F4F5' : cInk,
                                    borderColor: isDarkPage ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                                  }}
                                >
                                  <div className="text-[8px] font-extrabold truncate">{lbl}</div>
                                  <div className="h-1 w-2/3 rounded-full bg-current opacity-25 mt-1" />
                                  <div className="h-1 w-1/2 rounded-full bg-current opacity-15 mt-0.5" />
                                </div>
                              ))}
                            </div>

                            <div className="flex items-center justify-between pt-1.5">
                              <span
                                className="text-[8px] font-semibold opacity-70 truncate"
                                style={{ fontFamily: tpl.themeTokens.bodyFont }}
                              >
                                {tpl.themeTokens.headingFont.split(',')[0].replace(/"/g, '')}
                              </span>
                              <div className="flex items-center gap-1">
                                {tpl.palette.slice(0, 4).map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-2.5 h-2.5 rounded-full border border-black/15"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Hover CTA Overlay */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center p-4">
                            <span className="px-4 py-2 rounded-xl bg-white text-velaza-900 text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{isSelected ? 'Currently Active' : 'Use This Theme'}</span>
                            </span>
                          </div>

                          {isSelected && (
                            <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md z-20">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>

                        {/* Card Footer Details */}
                        <div className="p-3.5 space-y-1 bg-white dark:bg-neutral-900">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                              {tpl.name}
                            </h3>
                            <span className="text-[10px] font-bold text-velaza-500 dark:text-neutral-400 shrink-0">
                              {tpl.category}
                            </span>
                          </div>
                          <p className="text-xs text-velaza-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">
                            {tpl.tagline}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
