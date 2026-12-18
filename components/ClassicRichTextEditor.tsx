import React, { useEffect, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Link2,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ChevronDown,
  Pilcrow,
  Check,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface ClassicRichTextEditorProps {
  label?: string;
  description?: string;
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  minHeightClass?: string;
  textAlign?: 'left' | 'center' | 'right';
  onChangeTextAlign?: (align: 'left' | 'center' | 'right') => void;
  rightToolbarSlot?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

const BLOCK_OPTIONS: { id: string; label: string; tag: string }[] = [
  { id: 'p', label: 'Paragraph', tag: 'P' },
  { id: 'h2', label: 'Heading 1', tag: 'H2' },
  { id: 'h3', label: 'Heading 2', tag: 'H3' },
  { id: 'blockquote', label: 'Quote', tag: 'BLOCKQUOTE' },
];

const normalizeValueToHtml = (val: string): string => {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  if (/<[a-z][\s\S]*>/i.test(val)) return val;
  return val
    .split(/\n/)
    .map(line => (line.trim() === '' ? '<br />' : `<p>${line}</p>`))
    .join('');
};

export const ClassicRichTextEditor: React.FC<ClassicRichTextEditorProps> = ({
  label,
  description,
  value,
  onChange,
  placeholder = 'Write an update...',
  minHeightClass = 'min-h-[170px] sm:min-h-[210px]',
  textAlign = 'left',
  onChangeTextAlign,
  rightToolbarSlot,
  disabled = false,
  className = '',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>('');
  const savedRangeRef = useRef<Range | null>(null);

  const [blockOpen, setBlockOpen] = useState(false);
  const [activeBlockLabel, setActiveBlockLabel] = useState('Paragraph');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [activeFormats, setActiveFormats] = useState<{
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strike: boolean;
    ul: boolean;
    ol: boolean;
  }>({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    ul: false,
    ol: false,
  });

  const blockDropdownRef = useRef<HTMLDivElement | null>(null);
  const linkPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastEmittedRef.current) {
      const nextHtml = normalizeValueToHtml(value);
      if (el.innerHTML !== nextHtml) {
        el.innerHTML = nextHtml;
      }
      lastEmittedRef.current = value;
    }
  }, [value]);

  useEffect(() => {
    if (!blockOpen && !linkOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node | null;
      if (blockOpen && blockDropdownRef.current && !blockDropdownRef.current.contains(t)) {
        setBlockOpen(false);
      }
      if (linkOpen && linkPopoverRef.current && !linkPopoverRef.current.contains(t)) {
        setLinkOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [blockOpen, linkOpen]);

  const refreshActiveFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
      });
      const block = (document.queryCommandValue('formatBlock') || '').toLowerCase();
      if (block.includes('h2')) setActiveBlockLabel('Heading 1');
      else if (block.includes('h3')) setActiveBlockLabel('Heading 2');
      else if (block.includes('blockquote')) setActiveBlockLabel('Quote');
      else setActiveBlockLabel('Paragraph');
    } catch {
      // Ignore queryCommandState errors in detached DOM
    }
  };

  const syncFromDom = () => {
    const el = editorRef.current;
    if (!el) return;
    const rawHtml = el.innerHTML;
    const isEmpty =
      !el.textContent?.trim() &&
      !/<img\b/i.test(rawHtml) &&
      rawHtml.replace(/<br\s*\/?>/gi, '').replace(/<\/?p>/gi, '').trim() === '';
    const nextVal = isEmpty ? '' : rawHtml;
    lastEmittedRef.current = nextVal;
    onChange(nextVal);
    refreshActiveFormats();
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const execCommand = (command: string, commandVal?: string) => {
    if (disabled) return;
    editorRef.current?.focus();
    try {
      document.execCommand(command, false, commandVal);
    } catch {
      // ignore
    }
    syncFromDom();
  };

  const handleApplyInlineCode = () => {
    if (disabled) return;
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const text = range.toString();
    const code = document.createElement('code');
    code.className =
      'px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 font-mono text-[12px]';
    code.textContent = text || 'code';
    range.deleteContents();
    range.insertNode(code);
    range.setStartAfter(code);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    syncFromDom();
  };

  const handleApplyLink = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = linkUrl.trim();
    if (!clean) {
      setLinkOpen(false);
      return;
    }
    const safeUrl = /^(https?:\/\/|mailto:|tel:)/i.test(clean)
      ? clean
      : `https://${clean}`;
    restoreSelection();
    execCommand('createLink', safeUrl);
    setLinkUrl('');
    setLinkOpen(false);
  };

  const toolBtnCls = (active = false) =>
    `w-7 h-7 rounded-md inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
      active
        ? 'bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-400'
        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/80 dark:hover:bg-neutral-800'
    }`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || description) && (
        <div className="space-y-0.5">
          {label && (
            <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug">
              {label}
            </label>
          )}
          {description && (
            <p className="text-xs text-velaza-500 dark:text-neutral-400 leading-snug">
              {description}
            </p>
          )}
        </div>
      )}

      <div
        className={`rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 transition-[border-color] duration-150 focus-within:border-velaza-600 dark:focus-within:border-emerald-500 ${
          disabled ? 'opacity-60 pointer-events-none' : ''
        }`}
      >
        {/* Top Toolbar */}
        <div className="px-2 py-1.5 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-0.5 min-w-0">
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('undo')}
              title="Undo"
              aria-label="Undo"
              className={toolBtnCls(false)}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('redo')}
              title="Redo"
              aria-label="Redo"
              className={toolBtnCls(false)}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            <span
              aria-hidden="true"
              className="w-px h-4 mx-1 shrink-0 bg-velaza-200 dark:bg-neutral-800"
            />

            {/* Paragraph / Heading Format Dropdown */}
            <div ref={blockDropdownRef} className="relative">
              <button
                type="button"
                onMouseDown={e => {
                  e.preventDefault();
                  saveSelection();
                }}
                onClick={() => setBlockOpen(v => !v)}
                className="h-7 px-2 rounded-md inline-flex items-center gap-1.5 text-xs font-medium text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/80 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <Pilcrow className="w-3.5 h-3.5 opacity-75" />
                <span>{activeBlockLabel}</span>
                <ChevronDown className="w-3 h-3 opacity-65" />
              </button>

              <AnimatePresence>
                {blockOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 top-full mt-1 w-40 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-1 z-50"
                  >
                    {BLOCK_OPTIONS.map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => {
                          restoreSelection();
                          execCommand('formatBlock', opt.tag);
                          setActiveBlockLabel(opt.label);
                          setBlockOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          activeBlockLabel === opt.label
                            ? 'bg-velaza-100 dark:bg-neutral-800 font-semibold text-velaza-900 dark:text-white'
                            : 'text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {activeBlockLabel === opt.label && (
                          <Check className="w-3 h-3 text-velaza-800 dark:text-emerald-400" />
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <span
              aria-hidden="true"
              className="w-px h-4 mx-1 shrink-0 bg-velaza-200 dark:bg-neutral-800"
            />

            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('bold')}
              title="Bold"
              aria-label="Bold"
              className={toolBtnCls(activeFormats.bold)}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('italic')}
              title="Italic"
              aria-label="Italic"
              className={toolBtnCls(activeFormats.italic)}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('underline')}
              title="Underline"
              aria-label="Underline"
              className={toolBtnCls(activeFormats.underline)}
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('strikeThrough')}
              title="Strikethrough"
              aria-label="Strikethrough"
              className={toolBtnCls(activeFormats.strike)}
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>

            <span
              aria-hidden="true"
              className="w-px h-4 mx-1 shrink-0 bg-velaza-200 dark:bg-neutral-800"
            />

            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('insertUnorderedList')}
              title="Bullet List"
              aria-label="Bullet List"
              className={toolBtnCls(activeFormats.ul)}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={() => execCommand('insertOrderedList')}
              title="Numbered List"
              aria-label="Numbered List"
              className={toolBtnCls(activeFormats.ol)}
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onMouseDown={e => e.preventDefault()}
              onClick={handleApplyInlineCode}
              title="Inline Code"
              aria-label="Inline Code"
              className={toolBtnCls(false)}
            >
              <Code className="w-3.5 h-3.5" />
            </button>

            {/* Inline Link Popover */}
            <div ref={linkPopoverRef} className="relative">
              <button
                type="button"
                onMouseDown={e => {
                  e.preventDefault();
                  saveSelection();
                }}
                onClick={() => setLinkOpen(v => !v)}
                title="Insert Link"
                aria-label="Insert Link"
                className={toolBtnCls(linkOpen)}
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>

              <AnimatePresence>
                {linkOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 2, scale: 0.98 }}
                    transition={{ duration: 0.12 }}
                    className="absolute left-0 sm:right-0 sm:left-auto top-full mt-1 w-64 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-2 z-50 flex items-center gap-1.5"
                  >
                    <input
                      type="url"
                      autoFocus
                      value={linkUrl}
                      onChange={e => setLinkUrl(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyLink();
                        } else if (e.key === 'Escape') {
                          setLinkOpen(false);
                        }
                      }}
                      placeholder="https://example.org"
                      className="flex-1 min-w-0 h-7 px-2 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-velaza-600 dark:focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyLink()}
                      aria-label="Apply link"
                      className="w-7 h-7 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinkOpen(false)}
                      aria-label="Cancel link"
                      className="w-7 h-7 rounded-lg text-velaza-500 dark:text-neutral-400 hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {onChangeTextAlign && (
              <>
                <span
                  aria-hidden="true"
                  className="w-px h-4 mx-1 shrink-0 bg-velaza-200 dark:bg-neutral-800"
                />
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    onChangeTextAlign('left');
                    execCommand('justifyLeft');
                  }}
                  title="Align Left"
                  aria-label="Align Left"
                  className={toolBtnCls(textAlign === 'left')}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    onChangeTextAlign('center');
                    execCommand('justifyCenter');
                  }}
                  title="Align Center"
                  aria-label="Align Center"
                  className={toolBtnCls(textAlign === 'center')}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => {
                    onChangeTextAlign('right');
                    execCommand('justifyRight');
                  }}
                  title="Align Right"
                  aria-label="Align Right"
                  className={toolBtnCls(textAlign === 'right')}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {rightToolbarSlot && (
            <div className="flex items-center gap-1.5 shrink-0">
              {rightToolbarSlot}
            </div>
          )}
        </div>

        {/* ContentEditable Body */}
        <div className="relative">
          {!value && (
            <div
              style={{ textAlign }}
              className="pointer-events-none select-none absolute inset-x-3.5 top-3 text-[13px] text-velaza-400 dark:text-neutral-500"
            >
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={syncFromDom}
            onBlur={syncFromDom}
            onKeyUp={refreshActiveFormats}
            onMouseUp={refreshActiveFormats}
            style={{ textAlign }}
            className={`w-full ${minHeightClass} resize-y overflow-y-auto px-3.5 py-3 text-[13px] text-velaza-900 dark:text-neutral-100 leading-relaxed focus:outline-none [&_h2]:text-base [&_h2]:font-bold [&_h2]:my-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:border-velaza-300 dark:[&_blockquote]:border-neutral-600 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-velaza-600 dark:[&_blockquote]:text-neutral-400 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-velaza-800 dark:[&_a]:text-emerald-400 [&_a]:underline [&_code]:font-mono [&_code]:text-[12px]`}
          />
        </div>
      </div>
    </div>
  );
};
