import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Reorder, useDragControls } from 'framer-motion';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  List,
  Heading1,
  Type,
  Columns,
  Square,
  Minus,
  Video,
  Share2,
  Code,
  Table as TableIcon,
  Timer,
  Monitor,
  Smartphone,
  Copy,
  Trash2,
  Plus,
  Send,
  Clock,
  Printer,
  GripVertical,
  Sparkles,
  Check,
  X,
  Upload,
  ChevronUp,
  ChevronDown,
  Mail,
  LayoutTemplate,
  Eye,
  EyeOff,
  ExternalLink,
  Calendar,
  MapPin,
  Maximize2,
} from 'lucide-react';
import { ChurchEvent } from '../types';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import { ActionMenu } from './ActionMenu';
import { formatAppDate, triggerHaptic } from '../constants';

const SENDER_EMAILS_STORAGE_KEY = 'cfb_custom_sender_emails_v1';
export const SAVED_DESIGNER_TEMPLATES_KEY = 'cfb_email_designer_templates_v1';

// ============================================================================
// 1. REUSABLE SENDER (FROM) + TO / BCC HEADER CONTROLS FOR ALL EMAIL COMPOSERS
// ============================================================================
export interface EmailHeaderConfig {
  fromEmail: string;
  deliveryMode: 'BCC' | 'TO';
  extraToEmails: string;
  extraBccEmails: string;
}

export const RichEmailHeaderControls: React.FC<{
  churchName: string;
  defaultReplyToEmail?: string;
  config?: EmailHeaderConfig;
  value?: EmailHeaderConfig;
  onChange: (next: EmailHeaderConfig) => void;
  recipientSummaryLabel?: string;
  recipientCount?: number;
  recipientPreviewNames?: string[];
}> = () => {
  // Sender & reply-to email is configured globally in Settings; header block removed per user preference
  return null;
};

const CUSTOM_COMM_VARS_STORAGE_KEY = 'cfb_custom_comm_vars_v1';

export interface CustomCommVariableItem {
  key: string;
  label: string;
}

export const VariableInsertDropdown: React.FC<{
  builtInVariables: { label: string; token: string }[];
  onInsert: (token: string) => void;
  buttonLabel?: string;
}> = ({ builtInVariables, onInsert, buttonLabel = 'Insert Variable' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [newVarLabel, setNewVarLabel] = useState('');
  const [customVars, setCustomVars] = useState<CustomCommVariableItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_COMM_VARS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      { key: 'PastorName', label: 'Pastor Name' },
      { key: 'MinistryLeader', label: 'Ministry Leader' },
    ];
  });
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem(CUSTOM_COMM_VARS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCustomVars(parsed);
      }
    } catch {
      // ignore
    }
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsAddingCustom(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const saveCustomVars = (next: CustomCommVariableItem[]) => {
    setCustomVars(next);
    try {
      localStorage.setItem(CUSTOM_COMM_VARS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddCustomVariable = () => {
    const trimmed = newVarLabel.trim();
    if (!trimmed) return;
    const key = trimmed.replace(/[^a-zA-Z0-9]/g, '');
    if (!key) return;
    if (!customVars.some(v => v.key.toLowerCase() === key.toLowerCase())) {
      saveCustomVars([...customVars, { key, label: trimmed }]);
    }
    onInsert(`{${key}}`);
    setNewVarLabel('');
    setIsAddingCustom(false);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="px-2.5 py-1 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
      >
        <Sparkles className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        <span>{buttonLabel}</span>
        <ChevronDown className="w-3 h-3 opacity-70" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-60 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-2 z-50 space-y-1">
          <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-neutral-500">
            Click to insert variable
          </p>
          <div className="max-h-52 overflow-y-auto space-y-0.5 pr-0.5">
            {builtInVariables.map(v => (
              <button
                key={v.label}
                type="button"
                onClick={() => {
                  onInsert(v.token);
                  setIsOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-velaza-800 dark:text-neutral-200 hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="truncate">{v.label}</span>
                <span className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500 ml-2 truncate max-w-[95px]">
                  {v.token}
                </span>
              </button>
            ))}

            {customVars.map(v => (
              <div
                key={v.key}
                className="flex items-center justify-between rounded-lg hover:bg-emerald-500/10 px-2.5 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    onInsert(`{${v.key}}`);
                    setIsOpen(false);
                  }}
                  className="flex-1 text-left text-xs font-bold text-velaza-800 dark:text-neutral-200 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center justify-between pr-2 cursor-pointer"
                >
                  <span className="truncate">+ {v.label}</span>
                  <span className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500">
                    {`{${v.key}}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    saveCustomVars(customVars.filter(c => c.key !== v.key));
                  }}
                  className="p-0.5 text-velaza-400 hover:text-rose-500 cursor-pointer"
                  title="Remove custom variable"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-1.5 mt-1 border-t border-velaza-100 dark:border-neutral-800">
            {!isAddingCustom ? (
              <button
                type="button"
                onClick={() => setIsAddingCustom(true)}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add Custom Variable
              </button>
            ) : (
              <div className="space-y-1.5 p-1">
                <input
                  type="text"
                  value={newVarLabel}
                  onChange={e => setNewVarLabel(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomVariable();
                    }
                  }}
                  placeholder="e.g. Service Time"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCustom(false);
                      setNewVarLabel('');
                    }}
                    className="px-2 py-1 rounded-md text-[10px] font-bold text-velaza-500 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomVariable}
                    className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    Add & Insert
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. WORD / GOOGLE DOCS-STYLE WYSIWYG RICH TEXT EDITOR & TOOLBAR FOR EMAILS
// ============================================================================
export function htmlToPlainText(raw: string): string {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|blockquote|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n────────────────────────\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeValueToHtml(val: string): string {
  if (!val) return '';
  // If it already contains HTML tags, return as-is
  if (/<(b|strong|i|em|u|ul|ol|li|h1|h2|h3|div|p|br|a|img|span|blockquote)\b/i.test(val)) {
    return val;
  }
  // Otherwise convert plain text & basic markdown to rich HTML
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/\n/g, '<br/>');
}

export interface RichTextFormattingToolbarProps {
  value?: string;
  onChange?: (next: string) => void;
  onInsertSnippet?: (snippet: string) => void;
  textAlign?: 'left' | 'center' | 'right';
  onChangeAlign?: (align: 'left' | 'center' | 'right') => void;
  onChangeTextAlign?: (align: 'left' | 'center' | 'right') => void;
  editorRef?: React.RefObject<HTMLDivElement | null>;
  onAfterCommand?: () => void;
}

export const RichTextFormattingToolbar: React.FC<RichTextFormattingToolbarProps> = ({
  value = '',
  onChange,
  onInsertSnippet,
  textAlign = 'left',
  onChangeAlign,
  onChangeTextAlign,
  editorRef,
  onAfterCommand,
}) => {
  const [promptMode, setPromptMode] = useState<'NONE' | 'LINK' | 'IMAGE'>(
    'NONE'
  );
  const [promptUrl, setPromptUrl] = useState('');
  const [promptLabel, setPromptLabel] = useState('');
  const [activeFormats, setActiveFormats] = useState<{
    bold: boolean;
    italic: boolean;
    underline: boolean;
    unorderedList: boolean;
    heading: boolean;
  }>({
    bold: false,
    italic: false,
    underline: false,
    unorderedList: false,
    heading: false,
  });

  const savedSelectionRef = useRef<Range | null>(null);
  const handleAlign = onChangeAlign || onChangeTextAlign;

  const refreshActiveFormats = () => {
    if (typeof document === 'undefined') return;
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (
          !editorRef?.current ||
          editorRef.current.contains(range.commonAncestorContainer)
        ) {
          savedSelectionRef.current = range.cloneRange();
        }
      }
      const formatBlockVal = String(
        document.queryCommandValue('formatBlock') || ''
      ).toLowerCase();
      setActiveFormats({
        bold: Boolean(document.queryCommandState('bold')),
        italic: Boolean(document.queryCommandState('italic')),
        underline: Boolean(document.queryCommandState('underline')),
        unorderedList: Boolean(
          document.queryCommandState('insertUnorderedList')
        ),
        heading:
          formatBlockVal === 'h2' ||
          formatBlockVal === 'h3' ||
          formatBlockVal === 'h1',
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const handleSelectionChange = () => {
      refreshActiveFormats();
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () =>
      document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  const restoreSelection = () => {
    if (!editorRef?.current) return;
    editorRef.current.focus();
    const sel = window.getSelection();
    if (sel && savedSelectionRef.current) {
      try {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      } catch {
        // ignore
      }
    }
  };

  const execRichCommand = (command: string, arg?: string) => {
    if (editorRef?.current) {
      editorRef.current.focus();
      try {
        document.execCommand(command, false, arg);
      } catch {
        // ignore
      }
      refreshActiveFormats();
      onAfterCommand?.();
      return;
    }

    // Fallback if used without a contentEditable ref
    const fallbackSnippet =
      command === 'bold'
        ? '<b>Bold Text</b>'
        : command === 'italic'
          ? '<i>Italic Text</i>'
          : command === 'underline'
            ? '<u>Underlined Text</u>'
            : arg || '';
    if (onChange) {
      const next = value ? `${value}\n${fallbackSnippet}` : fallbackSnippet;
      onChange(next);
    } else if (onInsertSnippet) {
      onInsertSnippet(fallbackSnippet);
    }
  };

  const toggleHeading = () => {
    if (editorRef?.current) {
      editorRef.current.focus();
      const currentBlock = String(
        document.queryCommandValue('formatBlock') || ''
      ).toLowerCase();
      if (currentBlock === 'h3' || currentBlock === 'h2') {
        document.execCommand('formatBlock', false, 'div');
      } else {
        document.execCommand('formatBlock', false, 'h3');
      }
      refreshActiveFormats();
      onAfterCommand?.();
    } else {
      execRichCommand('insertHTML', '<h3>Section Heading</h3>');
    }
  };

  const imageUploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      restoreSelection();
      const alt = promptLabel.trim() || file.name || 'Uploaded Image';
      execRichCommand(
        'insertHTML',
        `<div><img src="${dataUrl}" alt="${alt}" style="max-width:100%;border-radius:10px;margin:6px 0;" /></div>`
      );
      setPromptUrl('');
      setPromptLabel('');
      setPromptMode('NONE');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const cycleMobileAlignment = () => {
    const nextAlign: 'left' | 'center' | 'right' =
      textAlign === 'left'
        ? 'center'
        : textAlign === 'center'
          ? 'right'
          : 'left';
    handleAlign?.(nextAlign);
    const cmd =
      nextAlign === 'left'
        ? 'justifyLeft'
        : nextAlign === 'center'
          ? 'justifyCenter'
          : 'justifyRight';
    execRichCommand(cmd);
  };

  const MobileAlignIcon =
    textAlign === 'center'
      ? AlignCenter
      : textAlign === 'right'
        ? AlignRight
        : AlignLeft;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800">
        {/* Bold, Italic, Underline (Word / Google Docs style with active state highlights) */}
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand('bold');
          }}
          title="Bold (Ctrl+B)"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeFormats.bold
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
              : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand('italic');
          }}
          title="Italic (Ctrl+I)"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeFormats.italic
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
              : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand('underline');
          }}
          title="Underline (Ctrl+U)"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeFormats.underline
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
              : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
          }`}
        >
          <Underline className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 mx-0.5" />

        {/* Heading, Paragraph & Bullet List (Icon-only everywhere) */}
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            toggleHeading();
          }}
          title="Toggle Heading"
          className={`p-1.5 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
            activeFormats.heading
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
              : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
          }`}
        >
          <Heading1 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand('formatBlock', 'div');
          }}
          title="Normal Paragraph Text"
          className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <Type className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand('insertUnorderedList');
          }}
          title="Bullet List"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            activeFormats.unorderedList
              ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
              : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
          }`}
        >
          <List className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 mx-0.5" />

        {/* Mobile Single-Button Alignment Cycle (Left -> Center -> Right) */}
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            cycleMobileAlignment();
          }}
          title={`Align ${textAlign} (tap to switch)`}
          className="sm:hidden p-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 text-velaza-800 dark:text-emerald-400 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <MobileAlignIcon className="w-3.5 h-3.5" />
        </button>

        {/* Desktop Separate Alignment Buttons: Left, Center, Right */}
        <div className="hidden sm:inline-flex items-center gap-1">
          {(['left', 'center', 'right'] as const).map(align => {
            const Icon =
              align === 'left'
                ? AlignLeft
                : align === 'center'
                  ? AlignCenter
                  : AlignRight;
            const active = textAlign === align;
            return (
              <button
                key={align}
                type="button"
                onMouseDown={e => {
                  e.preventDefault();
                  handleAlign?.(align);
                  const cmd =
                    align === 'left'
                      ? 'justifyLeft'
                      : align === 'center'
                        ? 'justifyCenter'
                        : 'justifyRight';
                  execRichCommand(cmd);
                }}
                title={`Align ${align}`}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                    : 'hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        <div className="w-px h-4 bg-velaza-200 dark:bg-neutral-700 mx-0.5" />

        {/* Insert Link, Insert Image (Upload or URL), Insert Callout Block (Icon-only everywhere) */}
        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            refreshActiveFormats();
            const selText = window.getSelection()?.toString() || '';
            if (selText) setPromptLabel(selText);
            setPromptMode(prev => (prev === 'LINK' ? 'NONE' : 'LINK'));
          }}
          title="Insert Link"
          className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
        >
          <LinkIcon className="w-3.5 h-3.5 text-emerald-600" />
        </button>

        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            refreshActiveFormats();
            setPromptMode(prev => (prev === 'IMAGE' ? 'NONE' : 'IMAGE'));
          }}
          title="Insert Image (Upload or URL)"
          className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
        </button>

        <button
          type="button"
          onMouseDown={e => {
            e.preventDefault();
            execRichCommand(
              'insertHTML',
              '<div style="padding:10px 14px;margin:8px 0;border-radius:10px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.3);font-weight:600;">Announcement / Scripture Callout</div><div><br/></div>'
            );
          }}
          title="Insert Callout Block"
          className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-300 inline-flex items-center justify-center cursor-pointer"
        >
          <Square className="w-3.5 h-3.5 text-emerald-600" />
        </button>
      </div>

      {/* Inline Link or Image Inserter Bar (Supports Device File Upload + Image URL) */}
      {promptMode !== 'NONE' && (
        <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center gap-2">
          {promptMode === 'IMAGE' && (
            <>
              <input
                ref={imageUploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageUploadInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
              </button>
            </>
          )}
          <input
            type="text"
            value={promptLabel}
            onChange={e => setPromptLabel(e.target.value)}
            placeholder={
              promptMode === 'LINK'
                ? 'Link text (e.g. Register Here)'
                : 'Caption / alt text (optional)'
            }
            className="flex-1 min-w-[130px] px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white"
          />
          <input
            type="url"
            value={promptUrl}
            onChange={e => setPromptUrl(e.target.value)}
            placeholder={
              promptMode === 'LINK'
                ? 'https://example.com'
                : 'Or paste image URL (https://...)'
            }
            className="flex-1 min-w-[150px] px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              if (!promptUrl.trim()) return;
              restoreSelection();
              if (promptMode === 'LINK') {
                const label = promptLabel.trim() || promptUrl.trim();
                execRichCommand(
                  'insertHTML',
                  `<a href="${promptUrl.trim()}" target="_blank" rel="noopener noreferrer" style="color:#059669;text-decoration:underline;font-weight:600;">${label}</a>&nbsp;`
                );
              } else {
                const alt = promptLabel.trim() || 'Email Image';
                execRichCommand(
                  'insertHTML',
                  `<div><img src="${promptUrl.trim()}" alt="${alt}" style="max-width:100%;border-radius:10px;margin:6px 0;" /></div>`
                );
              }
              setPromptUrl('');
              setPromptLabel('');
              setPromptMode('NONE');
            }}
            className="px-3 py-1.5 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
          >
            Insert URL
          </button>
          <button
            type="button"
            onClick={() => setPromptMode('NONE')}
            className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export const RichEmailBodyEditor: React.FC<{
  value: string;
  onChange: (nextHtml: string) => void;
  textAlign?: 'left' | 'center' | 'right';
  onChangeTextAlign?: (align: 'left' | 'center' | 'right') => void;
  placeholder?: string;
  minHeightClass?: string;
}> = ({
  value,
  onChange,
  textAlign = 'left',
  onChangeTextAlign,
  placeholder = 'Write your email message here...',
  minHeightClass = 'min-h-[190px] sm:min-h-[230px]',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>('');

  // Keep DOM synchronized when value changes from outside (e.g., template selection or variable chip insertion)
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

  const syncFromDom = () => {
    const el = editorRef.current;
    if (!el) return;
    const rawHtml = el.innerHTML;
    const isEmpty =
      !el.textContent?.trim() &&
      !/<img\b/i.test(rawHtml) &&
      rawHtml.replace(/<br\s*\/?>/gi, '').trim() === '';
    const nextVal = isEmpty ? '' : rawHtml;
    lastEmittedRef.current = nextVal;
    onChange(nextVal);
  };

  return (
    <div className="space-y-2">
      <RichTextFormattingToolbar
        value={value}
        onChange={onChange}
        textAlign={textAlign}
        onChangeTextAlign={onChangeTextAlign}
        editorRef={editorRef}
        onAfterCommand={syncFromDom}
      />

      <div className="relative">
        {!value && (
          <div
            style={{ textAlign }}
            className="pointer-events-none select-none absolute inset-x-3.5 top-2.5 text-xs sm:text-sm text-velaza-400 dark:text-neutral-500"
          >
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromDom}
          onBlur={syncFromDom}
          style={{ textAlign }}
          className={`w-full ${minHeightClass} resize-y overflow-y-auto px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-900/90 text-xs sm:text-sm text-velaza-900 dark:text-white leading-relaxed focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 [&_h3]:text-base [&_h3]:font-black [&_h3]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-emerald-600 [&_a]:underline`}
        />
      </div>
    </div>
  );
};

// ============================================================================
// 3. CHMEETINGS-STYLE DRAG-AND-DROP VISUAL EMAIL DESIGNER BUILDER
// ============================================================================
export type DesignerBlockType =
  | 'HEADING'
  | 'PARAGRAPH'
  | 'PHOTO'
  | 'CAROUSEL'
  | 'BUTTON'
  | 'DIVIDER'
  | 'COLUMNS'
  | 'VIDEO'
  | 'SOCIAL'
  | 'TABLE'
  | 'TIMER'
  | 'EVENT'
  | 'HTML';

export type RowLayoutPreset =
  | '100'
  | '50_50'
  | '33_33_33'
  | '25_25_25_25'
  | '33_67'
  | '67_33';

export interface EmailDesignerBlock {
  id: string;
  type: DesignerBlockType;
  rowLayout?: RowLayoutPreset;
  align?: 'left' | 'center' | 'right';
  headingText?: string;
  bodyText?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  imageUrl?: string;
  imageFit?: 'cover' | 'contain';
  captionPosition?: 'bottom-left' | 'bottom-right';
  carouselImages?: { url: string; caption: string }[];
  carouselSlides?: { imageUrl: string; caption?: string; linkUrl?: string }[];
  columnsData?: { title: string; text: string; imageUrl?: string }[];
  videoUrl?: string;
  countdownTarget?: string;
  countdownLabel?: string;
  countdownEventId?: string;
  countdownDays?: string;
  countdownHours?: string;
  countdownMins?: string;
  countdownSecs?: string;
  eventId?: string;
  eventHidePhoto?: boolean;
  eventHideDescription?: boolean;
  eventHideDate?: boolean;
  eventHideLocation?: boolean;
  tableRows?: string[][];
  htmlContent?: string;
  socialLinks?: {
    facebook?: string;
    youtube?: string;
    instagram?: string;
    x?: string;
    whatsapp?: string;
    website?: string;
  };
  socialLinksHidden?: {
    facebook?: boolean;
    youtube?: boolean;
    instagram?: boolean;
    x?: boolean;
    whatsapp?: boolean;
    website?: boolean;
  };
}

interface EventCountdownState {
  status: 'UPCOMING' | 'STARTED' | 'FINISHED';
  statusLabel: string;
  days: string;
  hours: string;
  mins: string;
  secs: string;
  formatted: string;
}

function getEventCountdownState(
  event?: ChurchEvent,
  nowMs: number = Date.now()
): EventCountdownState {
  if (!event || !event.date) {
    return {
      status: 'UPCOMING',
      statusLabel: '',
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      formatted: '00 : 00 : 00 : 00',
    };
  }
  const timePart = (event.startTime || event.time || '09:00').trim();
  const hhmm = timePart.match(/^(\d{1,2}):(\d{2})/);
  const startDate = new Date(
    `${event.date}T${hhmm ? `${hhmm[1].padStart(2, '0')}:${hhmm[2]}` : '09:00'}:00`
  );
  if (Number.isNaN(startDate.getTime())) {
    return {
      status: 'UPCOMING',
      statusLabel: '',
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      formatted: '00 : 00 : 00 : 00',
    };
  }

  let endMs = startDate.getTime() + 2 * 60 * 60 * 1000;
  if (event.endTime) {
    const endMatch = event.endTime.trim().match(/^(\d{1,2}):(\d{2})/);
    if (endMatch) {
      const parsedEnd = new Date(
        `${event.date}T${endMatch[1].padStart(2, '0')}:${endMatch[2]}:00`
      );
      if (!Number.isNaN(parsedEnd.getTime()) && parsedEnd.getTime() > startDate.getTime()) {
        endMs = parsedEnd.getTime();
      }
    }
  }

  if (nowMs >= endMs) {
    return {
      status: 'FINISHED',
      statusLabel: 'Event Finished',
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      formatted: 'Event Finished',
    };
  }

  if (nowMs >= startDate.getTime()) {
    return {
      status: 'STARTED',
      statusLabel: 'Event Started',
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      formatted: 'Event Started',
    };
  }

  const diffSec = Math.floor((startDate.getTime() - nowMs) / 1000);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const dStr = String(days).padStart(2, '0');
  const hStr = String(hours).padStart(2, '0');
  const mStr = String(mins).padStart(2, '0');
  const sStr = String(secs).padStart(2, '0');
  return {
    status: 'UPCOMING',
    statusLabel: '',
    days: dStr,
    hours: hStr,
    mins: mStr,
    secs: sStr,
    formatted: `${dStr} Days : ${hStr} Hrs : ${mStr} Mins : ${sStr} Secs`,
  };
}

function formatEventCountdown(event?: ChurchEvent, nowMs: number = Date.now()): string {
  return getEventCountdownState(event, nowMs).formatted;
}

function getManualCountdownParts(block: EmailDesignerBlock): {
  days: string;
  hours: string;
  mins: string;
  secs: string;
} {
  if (
    block.countdownDays !== undefined ||
    block.countdownHours !== undefined ||
    block.countdownMins !== undefined ||
    block.countdownSecs !== undefined
  ) {
    return {
      days: block.countdownDays ?? '00',
      hours: block.countdownHours ?? '00',
      mins: block.countdownMins ?? '00',
      secs: block.countdownSecs ?? '00',
    };
  }
  const nums = (block.countdownTarget || '').match(/\d+/g) || [];
  return {
    days: (nums[0] || '00').padStart(2, '0'),
    hours: (nums[1] || '00').padStart(2, '0'),
    mins: (nums[2] || '00').padStart(2, '0'),
    secs: (nums[3] || '00').padStart(2, '0'),
  };
}

type SocialPlatformKey = 'facebook' | 'youtube' | 'instagram' | 'x' | 'whatsapp' | 'website';

const SocialBrandIcon: React.FC<{ platform: SocialPlatformKey; size?: 'sm' | 'md' }> = ({
  platform,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const iconDim = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  if (platform === 'facebook') {
    return (
      <span
        className={`${dim} rounded-full inline-flex items-center justify-center text-white shadow-sm transition-transform hover:scale-105`}
        style={{ backgroundColor: '#1877F2' }}
        title="Facebook"
      >
        <svg viewBox="0 0 24 24" className={iconDim} fill="currentColor" aria-hidden="true">
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      </span>
    );
  }
  if (platform === 'youtube') {
    return (
      <span
        className={`${dim} rounded-full inline-flex items-center justify-center text-white shadow-sm transition-transform hover:scale-105`}
        style={{ backgroundColor: '#FF0000' }}
        title="YouTube"
      >
        <svg viewBox="0 0 24 24" className={iconDim} fill="currentColor" aria-hidden="true">
          <path d="M21.58 7.19a2.51 2.51 0 0 0-1.77-1.78C18.25 5 12 5 12 5s-6.25 0-7.81.41A2.51 2.51 0 0 0 2.42 7.19 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.51 2.51 0 0 0 1.77 1.78C5.75 19 12 19 12 19s6.25 0 7.81-.41a2.51 2.51 0 0 0 1.77-1.78A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81zM10 15.2V8.8l5.2 3.2-5.2 3.2z" />
        </svg>
      </span>
    );
  }
  if (platform === 'instagram') {
    return (
      <span
        className={`${dim} rounded-full inline-flex items-center justify-center text-white shadow-sm transition-transform hover:scale-105`}
        style={{
          background:
            'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
        }}
        title="Instagram"
      >
        <svg
          viewBox="0 0 24 24"
          className={iconDim}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </span>
    );
  }
  if (platform === 'x') {
    return (
      <span
        className={`${dim} rounded-full inline-flex items-center justify-center text-white bg-neutral-900 dark:bg-black border border-neutral-700/60 shadow-sm transition-transform hover:scale-105`}
        title="X"
      >
        <svg viewBox="0 0 24 24" className={iconDim} fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </span>
    );
  }
  if (platform === 'whatsapp') {
    return (
      <span
        className={`${dim} rounded-full inline-flex items-center justify-center text-white shadow-sm transition-transform hover:scale-105`}
        style={{ backgroundColor: '#25D366' }}
        title="WhatsApp"
      >
        <svg viewBox="0 0 24 24" className={iconDim} fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.84 9.84 0 0 0 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.27-5.04-4.47-.14-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.15.12.33.02.53-.1.2-.15.32-.3.49-.14.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.45.29.15.46.12.63-.07.17-.2.74-.86.94-1.15.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.08.13.08.72-.16 1.4z" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className={`${dim} rounded-full inline-flex items-center justify-center text-white bg-velaza-800 dark:bg-emerald-600 shadow-sm transition-transform hover:scale-105`}
      title="Website"
    >
      <svg
        viewBox="0 0 24 24"
        className={iconDim}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    </span>
  );
};

export interface EmailDesignerTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  description: string;
  blocks: EmailDesignerBlock[];
}

const ACTIVE_DESIGNER_STATE_KEY = 'cfb_email_designer_active_state_v1';

export const STARTER_DESIGNER_TEMPLATES: EmailDesignerTemplate[] = [
  {
    id: 'tpl_1col_announcement',
    name: '1-Column Announcement',
    category: '1-Column',
    subject: 'Special Announcement from {ChurchName}',
    description:
      'Clean single-column layout with header banner, pastoral message, and action button.',
    blocks: [
      {
        id: 'b_head_1',
        type: 'HEADING',
        align: 'center',
        headingText: 'Welcome & Weekly Church Announcement',
      },
      {
        id: 'b_par_1',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Dear {MemberName},\n\nWe are excited to invite you and your household to our upcoming Sunday gathering at {ChurchName}. Join us for a powerful time of worship, prayer, and fellowship.',
      },
      {
        id: 'b_btn_1',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'RSVP for This Sunday',
        buttonUrl: 'https://',
      },
      {
        id: 'b_div_1',
        type: 'DIVIDER',
      },
      {
        id: 'b_soc_1',
        type: 'SOCIAL',
        align: 'center',
      },
    ],
  },
  {
    id: 'tpl_1col_carousel',
    name: '1-Column with Image Carousel',
    category: 'Carousel',
    subject: 'Ministry Highlights & Photo Gallery — {ChurchName}',
    description:
      'Single-column showcase featuring a multi-slide photo carousel and event highlights.',
    blocks: [
      {
        id: 'b_head_c1',
        type: 'HEADING',
        align: 'center',
        headingText: 'Ministry Moments & Upcoming Gatherings',
      },
      {
        id: 'b_car_1',
        type: 'CAROUSEL',
        align: 'center',
        carouselImages: [
          {
            url: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=900&q=80',
            caption: 'Sunday Morning Worship Gathering',
          },
          {
            url: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80',
            caption: 'Community Fellowship & Small Groups',
          },
          {
            url: 'https://images.unsplash.com/photo-1529070538774-1843cb3265df?auto=format&fit=crop&w=900&q=80',
            caption: 'Youth & Young Adults Night',
          },
        ],
      },
      {
        id: 'b_par_c1',
        type: 'PARAGRAPH',
        align: 'center',
        bodyText:
          'Dear {MemberName}, thank you to everyone in {AudienceName} who served and participated this past week! Browse the highlights above and register for our next community outreach.',
      },
      {
        id: 'b_btn_c1',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'View Church Calendar',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_2col_image',
    name: '2-Column with Image',
    category: '2-Column',
    subject: 'This Week at {ChurchName} — Groups & Events',
    description:
      'Balanced 50/50 two-column feature cards with ministry spotlights and service times.',
    blocks: [
      {
        id: 'b_head_2c',
        type: 'HEADING',
        align: 'center',
        headingText: 'This Week in Our Church Community',
      },
      {
        id: 'b_cols_2c',
        type: 'COLUMNS',
        rowLayout: '50_50',
        columnsData: [
          {
            title: 'Midweek Prayer Night',
            text: 'Join us Wednesday at 7:00 PM in the Fellowship Hall for corporate intercession and acoustic worship.',
          },
          {
            title: 'Youth Ministry Friday',
            text: 'All teens and young adults are invited this Friday at 6:30 PM for games, worship, and small groups.',
          },
        ],
      },
      {
        id: 'b_div_2c',
        type: 'DIVIDER',
      },
      {
        id: 'b_btn_2c',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Join a Ministry Group',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_summary_recap',
    name: 'Sunday Summary Recap',
    category: 'Summary Recap',
    subject: 'Sunday Message Recap & Reflection Notes — {ChurchName}',
    description:
      'Sermon notes, scripture reading table, video replay link, and small group discussion prompts.',
    blocks: [
      {
        id: 'b_head_sr',
        type: 'HEADING',
        align: 'left',
        headingText: 'Sunday Sermon Recap & Study Notes',
      },
      {
        id: 'b_vid_sr',
        type: 'VIDEO',
        align: 'center',
        videoUrl: 'https://www.youtube.com/',
        headingText: 'Watch the Full Sunday Service Replay',
      },
      {
        id: 'b_par_sr',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Hello {MemberName},\n\nKey Takeaway: Walking in faith, gratitude, and unity as a church family throughout the week. Reflect on the scriptures below during your family devotion.',
      },
      {
        id: 'b_tbl_sr',
        type: 'TABLE',
        tableRows: [
          ['Day', 'Scripture Reading', 'Prayer Focus'],
          ['Monday', 'Psalm 23:1-6', 'Peace & Guidance'],
          ['Wednesday', 'Colossians 3:12-17', 'Unity in the Church'],
          ['Friday', 'Hebrews 10:24-25', 'Encouraging One Another'],
        ],
      },
    ],
  },
  {
    id: 'tpl_weekly_newsletter',
    name: 'Weekly Church Newsletter',
    category: 'Newsletter',
    subject: '{ChurchName} Weekly Newsletter & Countdown',
    description:
      'Full church newsletter with countdown timer, 3-column ministry grid, and upcoming schedule.',
    blocks: [
      {
        id: 'b_head_wn',
        type: 'HEADING',
        align: 'center',
        headingText: 'Weekly Grace Newsletter',
      },
      {
        id: 'b_tmr_wn',
        type: 'TIMER',
        align: 'center',
        countdownLabel: 'Countdown to Sunday Morning Worship',
        countdownTarget: '03 Days : 14 Hrs : 30 Mins',
      },
      {
        id: 'b_par_wn',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Hello {MemberName}, here is everything happening across {ChurchName} this week. We cannot wait to worship with you!',
      },
      {
        id: 'b_cols_wn',
        type: 'COLUMNS',
        rowLayout: '33_33_33',
        columnsData: [
          {
            title: 'Sunday Worship',
            text: '09:30 AM & 11:30 AM in the Main Sanctuary.',
          },
          {
            title: 'Kids & Youth',
            text: 'Classes open 15 minutes before service.',
          },
          {
            title: 'Outreach Team',
            text: 'Saturday community food drive at 10:00 AM.',
          },
        ],
      },
      {
        id: 'b_soc_wn',
        type: 'SOCIAL',
        align: 'center',
      },
    ],
  },
  {
    id: 'tpl_pastoral_welcome',
    name: 'Pastoral Welcome & Newcomer Care',
    category: 'Pastoral Care',
    subject: 'Warm Welcome to the {ChurchName} Family, {MemberName}!',
    description:
      'Personal pastoral welcome letter for first-time guests, newcomers, and newly registered households.',
    blocks: [
      {
        id: 'b_head_pw',
        type: 'HEADING',
        align: 'center',
        headingText: 'Welcome Home to {ChurchName}',
      },
      {
        id: 'b_par_pw',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Dear {MemberName},\n\nIt was a true joy welcoming you to {ChurchName}! Our pastoral team and {AudienceName} leaders would love to connect with you over coffee this Sunday after worship and help you find your place in our church family.',
      },
      {
        id: 'b_cols_pw',
        type: 'COLUMNS',
        rowLayout: '50_50',
        columnsData: [
          {
            title: 'Next Steps & Fellowship',
            text: 'Meet our pastors in the Welcome Lounge right after the 9:30 AM service.',
          },
          {
            title: 'Small Groups & Care',
            text: 'Discover a neighborhood fellowship group or request pastoral prayer anytime.',
          },
        ],
      },
      {
        id: 'b_btn_pw',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Complete Connection Card',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_stewardship_thanks',
    name: 'Stewardship & Giving Appreciation',
    category: 'Stewardship',
    subject: 'Thank You for Your Faithful Generosity — {ChurchName}',
    description:
      'Heartfelt stewardship impact update and giving appreciation note for church donors.',
    blocks: [
      {
        id: 'b_head_st',
        type: 'HEADING',
        align: 'center',
        headingText: 'Thank You for Partnering in Ministry',
      },
      {
        id: 'b_par_st',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Dear {MemberName},\n\nBecause of your faithful tithes and offerings at {ChurchName}, lives are being touched through our Sunday worship, children’s classes, and local community outreach. Thank you for sowing generously into God’s Kingdom.',
      },
      {
        id: 'b_tbl_st',
        type: 'TABLE',
        tableRows: [
          ['Ministry Initiative', 'Impact This Quarter', 'Status'],
          ['Community Food Pantry', '140 Families Served', 'Active'],
          ['Sunday School & Youth', '85 Students Enrolled', 'Growing'],
          ['Missions & Benevolence', '4 Regional Partners Supported', 'Ongoing'],
        ],
      },
      {
        id: 'b_div_st',
        type: 'DIVIDER',
      },
      {
        id: 'b_soc_st',
        type: 'SOCIAL',
        align: 'center',
      },
    ],
  },
  {
    id: 'tpl_volunteer_roster',
    name: 'Volunteer Team Schedule & Appreciation',
    category: 'Ministry Teams',
    subject: '{AudienceName} Serving Schedule & Call Times — {ChurchName}',
    description:
      'Service readiness briefing, call times table, and rehearsal reminder for ministry teams.',
    blocks: [
      {
        id: 'b_head_vr',
        type: 'HEADING',
        align: 'center',
        headingText: '{AudienceName} — Upcoming Service Briefing',
      },
      {
        id: 'b_par_vr',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Hi {MemberName},\n\nThank you for serving on our {AudienceName} roster at {ChurchName}! Please review the call times below and let your team leader know if you have any blockout dates.',
      },
      {
        id: 'b_tbl_vr',
        type: 'TABLE',
        tableRows: [
          ['Time', 'Schedule Item', 'Location'],
          ['08:30 AM', 'Sound Check & Team Prayer', 'Main Sanctuary'],
          ['09:15 AM', 'Doors Open & Welcome Team Huddle', 'Main Foyer'],
          ['09:30 AM', 'Main Worship Service Begins', 'Sanctuary'],
        ],
      },
      {
        id: 'b_btn_vr',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Confirm Serving Assignment',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_special_holiday',
    name: 'Special Festival / Easter & Christmas Invite',
    category: 'Special Event',
    subject: 'You Are Invited! Special Celebration Service at {ChurchName}',
    description:
      'Festive invitation with countdown timer, hero photo, and family service schedule.',
    blocks: [
      {
        id: 'b_head_sh',
        type: 'HEADING',
        align: 'center',
        headingText: 'Celebrate With Us at {ChurchName}',
      },
      {
        id: 'b_pho_sh',
        type: 'PHOTO',
        align: 'center',
        imageUrl:
          'https://images.unsplash.com/photo-1510590337019-5ef8d3d32116?auto=format&fit=crop&w=900&q=80',
        headingText: 'Special Family Worship Celebration',
      },
      {
        id: 'b_tmr_sh',
        type: 'TIMER',
        align: 'center',
        countdownLabel: 'Countdown to Celebration Service',
        countdownTarget: '05 Days : 10 Hrs : 00 Mins',
      },
      {
        id: 'b_par_sh',
        type: 'PARAGRAPH',
        align: 'center',
        bodyText:
          'Dear {MemberName}, bring your family, friends, and neighbors for a joyful celebration of hope, special choir music, and fellowship lunch!',
      },
      {
        id: 'b_btn_sh',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Reserve Family Seats',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_one_col_devotional',
    name: 'Clean One-Column Weekly Devotional',
    category: 'One Column',
    subject: 'Midweek Word & Prayer Encouragement — {ChurchName}',
    description:
      'Focused single-column devotional letter with scripture highlight and clean call to prayer.',
    blocks: [
      {
        id: 'b_head_oc1',
        type: 'HEADING',
        align: 'center',
        headingText: 'Midweek Encouragement',
      },
      {
        id: 'b_div_oc1',
        type: 'DIVIDER',
      },
      {
        id: 'b_par_oc1',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Dear {MemberName},\n\n“The Lord is my shepherd; I shall not want.” As you walk through this week, remember that our church family is standing with you in prayer. Join us Wednesday at 7:00 PM for midweek Bible study.',
      },
      {
        id: 'b_btn_oc1',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Share a Prayer Request',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_one_col_baptism',
    name: 'One-Column Baptism & Membership Class',
    category: 'One Column',
    subject: 'Next Steps: Water Baptism & Membership at {ChurchName}',
    description:
      'Clean one-column invitation for baptism preparation, believers class, and covenant membership.',
    blocks: [
      {
        id: 'b_head_bap',
        type: 'HEADING',
        align: 'center',
        headingText: 'Take Your Next Step in Faith',
      },
      {
        id: 'b_par_bap',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Hello {MemberName},\n\nWe are excited to announce our upcoming Water Baptism & Believers Class at {ChurchName}. Whether you are ready to be baptized or want to learn more about our church family, we would love to welcome you.',
      },
      {
        id: 'b_btn_bap',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Register for Next Class',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_carousel_ministry_gallery',
    name: 'Ministry Highlights Carousel Showcase',
    category: 'Carousel',
    subject: 'See What God Is Doing Across {ChurchName}!',
    description:
      'Interactive photo carousel spotlighting worship, youth camp, and community outreach.',
    blocks: [
      {
        id: 'b_head_cg',
        type: 'HEADING',
        align: 'center',
        headingText: 'Moments from Our Church Family',
      },
      {
        id: 'b_car_cg',
        type: 'CAROUSEL',
        align: 'center',
        carouselSlides: [
          {
            imageUrl:
              'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=900&q=80',
            caption: 'Sunday Morning Worship Gathering',
          },
          {
            imageUrl:
              'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80',
            caption: 'Small Groups & Fellowship Dinner',
          },
          {
            imageUrl:
              'https://images.unsplash.com/photo-1529070538774-1843cb3265df?auto=format&fit=crop&w=900&q=80',
            caption: 'Youth & Sunday School Celebration',
          },
        ],
      },
      {
        id: 'b_par_cg',
        type: 'PARAGRAPH',
        align: 'center',
        bodyText:
          'Swipe through highlights from recent Sundays and ministry outreach events at {ChurchName}.',
      },
      {
        id: 'b_btn_cg',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'View Full Photo Gallery',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_youth_sunday_school',
    name: 'Youth & Sunday School Family Digest',
    category: 'Youth & Kids',
    subject: 'Kids & Youth Ministry Update — {ChurchName}',
    description:
      'Two-column parent briefing covering Sunday School lessons, memory verse, and Friday Youth Night.',
    blocks: [
      {
        id: 'b_head_ys',
        type: 'HEADING',
        align: 'center',
        headingText: 'NextGen Kids & Youth Update',
      },
      {
        id: 'b_cols_ys',
        type: 'COLUMNS',
        rowLayout: '50_50',
        columnsData: [
          {
            title: 'Sunday School Lesson',
            text: 'This Sunday we are exploring David & Goliath (1 Samuel 17). Check-in opens at 9:15 AM.',
          },
          {
            title: 'Friday Youth Night',
            text: 'Games, live worship, and small group discussion from 6:30 PM – 8:30 PM in the Fellowship Hall.',
          },
        ],
      },
      {
        id: 'b_btn_ys',
        type: 'BUTTON',
        align: 'center',
        buttonLabel: 'Register Youth & Kids',
        buttonUrl: 'https://',
      },
    ],
  },
  {
    id: 'tpl_prayer_chain',
    name: 'Weekly Prayer Chain & Fasting Call',
    category: 'Pastoral Care',
    subject: 'Join Us in Prayer This Week — {ChurchName}',
    description:
      'Clean structured prayer points table and devotional invitation for intercessors.',
    blocks: [
      {
        id: 'b_head_pc',
        type: 'HEADING',
        align: 'center',
        headingText: 'Church Prayer Focus',
      },
      {
        id: 'b_par_pc',
        type: 'PARAGRAPH',
        align: 'left',
        bodyText:
          'Dear {MemberName},\n\nThank you for lifting up our congregation and community in prayer. Here are our key intercession focus points for this week.',
      },
      {
        id: 'b_tbl_pc',
        type: 'TABLE',
        tableRows: [
          ['Focus Area', 'Prayer Point'],
          ['Families & Healing', 'Strength and peace for households facing illness'],
          ['Youth & Students', 'Wisdom and protection during exams and school'],
          ['Missions & City', 'Open doors for local outreach and compassion'],
        ],
      },
    ],
  },
];

const EmailCanvasBlockWrapper: React.FC<{
  block: EmailDesignerBlock;
  isSelected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}> = ({
  block,
  isSelected,
  onSelect,
  onDuplicate,
  onDelete,
  children,
}) => {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={block}
      dragListener={false}
      dragControls={dragControls}
      transition={{ type: 'spring', stiffness: 520, damping: 38 }}
      whileDrag={{
        scale: 1.01,
        boxShadow: '0 16px 32px -8px rgba(0, 0, 0, 0.18)',
        zIndex: 40,
      }}
      onFocusCapture={() => {
        onSelect();
      }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`group relative rounded-xl transition-all duration-200 bg-white dark:bg-neutral-900 cursor-pointer p-3.5 ${
        isSelected
          ? 'border border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
          : 'border border-velaza-200/70 dark:border-neutral-800/80 hover:border-velaza-300 dark:hover:border-neutral-700'
      }`}
    >
      {/* Block Controls Toolbar — Smooth CSS Grid-Row Expand/Collapse on Mobile & Desktop */}
      <div
        onClick={e => e.stopPropagation()}
        aria-hidden={!isSelected}
        className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSelected
            ? 'grid-rows-[1fr] opacity-100 mb-2.5 pointer-events-auto'
            : 'grid-rows-[0fr] opacity-0 mb-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border bg-velaza-50/90 dark:bg-emerald-950/40 border-velaza-300/70 dark:border-emerald-500/50">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onPointerDown={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  dragControls.start(e);
                }}
                onClick={e => e.stopPropagation()}
                title="Drag 6-dot handle to reorder block"
                aria-label="Drag 6-dot handle to reorder block"
                className="p-1 -ml-1 rounded hover:bg-velaza-200/70 dark:hover:bg-neutral-700 text-velaza-500 hover:text-velaza-900 dark:hover:text-white touch-none select-none cursor-grab active:cursor-grabbing transition-colors"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-black uppercase tracking-wider text-velaza-800 dark:text-emerald-400 select-none">
                {block.type}
                {block.rowLayout
                  ? ` (${block.rowLayout.replace(/_/g, '/')})`
                  : ''}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onDuplicate}
                className="p-1.5 sm:p-1 rounded hover:bg-velaza-200/60 dark:hover:bg-neutral-700 text-velaza-600 dark:text-neutral-300 cursor-pointer transition-colors"
                title="Duplicate Block"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="p-1.5 sm:p-1 rounded hover:bg-rose-500/10 text-rose-500 cursor-pointer transition-colors"
                title="Delete Block"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
      {children}
    </Reorder.Item>
  );
};

export const EmailDesignerBuilder: React.FC<{
  churchName: string;
  replyToEmail?: string;
  events?: ChurchEvent[];
  recipientEmails: string[];
  recipientCount: number;
  recipientNames?: string[];
  audienceLabel?: string;
  onSendDesignedEmail: (payload: {
    subject: string;
    plainBody: string;
    fromEmail: string;
    deliveryMode: 'BCC' | 'TO';
    extraToEmails: string;
    extraBccEmails: string;
    scheduledDate?: string;
    scheduledTime?: string;
  }) => void;
}> = ({
  churchName,
  replyToEmail,
  events = [],
  recipientEmails,
  recipientCount,
  recipientNames = [],
  audienceLabel = 'Church Family',
  onSendDesignedEmail,
}) => {
  const activeChurchEvents = React.useMemo(
    () => (events || []).filter(e => !e.isArchived),
    [events]
  );
  const [countdownNow, setCountdownNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setCountdownNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);
  const [savedTemplates, setSavedTemplates] = useState<EmailDesignerTemplate[]>(
    () => {
      try {
        const raw = localStorage.getItem(SAVED_DESIGNER_TEMPLATES_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const existingIds = new Set(parsed.map((t: EmailDesignerTemplate) => t.id));
            const merged = [
              ...parsed,
              ...STARTER_DESIGNER_TEMPLATES.filter(t => !existingIds.has(t.id)),
            ];
            return merged;
          }
        }
      } catch {
        // ignore
      }
      return STARTER_DESIGNER_TEMPLATES;
    }
  );

  const initialSyncedState = React.useMemo(() => {
    try {
      const raw = localStorage.getItem(ACTIVE_DESIGNER_STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
          return parsed as {
            activeTemplateId: string;
            subject: string;
            blocks: EmailDesignerBlock[];
          };
        }
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    initialSyncedState?.activeTemplateId ||
      savedTemplates[0]?.id ||
      'tpl_1col_announcement'
  );
  const [subject, setSubject] = useState<string>(
    initialSyncedState?.subject ||
      (savedTemplates[0]?.subject || 'Newsletter from {ChurchName}').replace(
        /\{ChurchName\}/g,
        churchName
      )
  );
  const [blocks, setBlocks] = useState<EmailDesignerBlock[]>(
    initialSyncedState?.blocks ||
      savedTemplates[0]?.blocks ||
      STARTER_DESIGNER_TEMPLATES[0].blocks
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'DESKTOP' | 'MOBILE'>(
    'DESKTOP'
  );
  const [paletteTab, setPaletteTab] = useState<'BLOCKS' | 'ROWS' | 'TEMPLATES'>(
    'BLOCKS'
  );
  const [gripReadyPaletteType, setGripReadyPaletteType] =
    useState<DesignerBlockType | null>(null);
  const [gripReadyRowPreset, setGripReadyRowPreset] =
    useState<RowLayoutPreset | null>(null);
  const [pendingBlockConfirm, setPendingBlockConfirm] = useState<{
    type: 'DUPLICATE' | 'DELETE';
    block: EmailDesignerBlock;
  } | null>(null);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState(false);
  const [isFullScreenPreviewOpen, setIsFullScreenPreviewOpen] = useState(false);
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState('');
  const [saveTemplateCategory, setSaveTemplateCategory] = useState('One Column');
  const [saveTemplateMode, setSaveTemplateMode] = useState<'UPDATE' | 'NEW'>('UPDATE');
  const [isTemplateGalleryOpen, setIsTemplateGalleryOpen] = useState(false);
  const [galleryCategory, setGalleryCategory] = useState<string>('ALL');
  const [galleryPreviewTplId, setGalleryPreviewTplId] = useState<string>(
    () => savedTemplates[0]?.id || STARTER_DESIGNER_TEMPLATES[0].id
  );
  const computeFitDesktopZoom = () => {
    if (typeof window === 'undefined') return 100;
    const avail = window.innerWidth - 24;
    if (avail >= 680) return 100;
    return Math.max(42, Math.min(98, Math.floor((avail / 680) * 100)));
  };
  const [desktopPreviewZoom, setDesktopPreviewZoom] = useState<number>(() =>
    computeFitDesktopZoom()
  );
  const previewInnerRef = useRef<HTMLDivElement | null>(null);
  const [previewInnerHeight, setPreviewInnerHeight] = useState<number | null>(null);
  const [dragOverInsertIndex, setDragOverInsertIndex] = useState<number | null>(
    null
  );
  const [activeCarouselIdx, setActiveCarouselIdx] = useState<
    Record<string, number>
  >({});

  // Sender & To/BCC config
  const [headerConfig, setHeaderConfig] = useState<EmailHeaderConfig>({
    fromEmail: replyToEmail || '',
    deliveryMode: 'BCC',
    extraToEmails: '',
    extraBccEmails: '',
  });

  // Schedule state
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Sync active designer state to localStorage so Communication -> Email Designer and Operations -> Email Builder stay 100% synced
  useEffect(() => {
    try {
      localStorage.setItem(
        ACTIVE_DESIGNER_STATE_KEY,
        JSON.stringify({ activeTemplateId, subject, blocks })
      );
    } catch {
      // ignore
    }
  }, [activeTemplateId, subject, blocks]);

  const persistTemplates = (next: EmailDesignerTemplate[]) => {
    setSavedTemplates(next);
    try {
      localStorage.setItem(SAVED_DESIGNER_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const adaptTemplateText = (text?: string): string => {
    if (!text) return '';
    const resolvedRecipientLabel =
      recipientNames.length === 1
        ? recipientNames[0]
        : recipientNames.length > 1
          ? `${recipientNames[0]} & ${recipientNames.length - 1} others`
          : '{MemberName}';
    return text
      .replace(/\{ChurchName\}/g, churchName || 'Our Church')
      .replace(/\{AudienceName\}/g, audienceLabel || 'Church Family')
      .replace(
        /\{MemberName\}|\{RecipientName\}/g,
        recipientNames.length === 1 ? resolvedRecipientLabel : '{MemberName}'
      );
  };

  const handleLoadTemplate = (tpl: EmailDesignerTemplate) => {
    setActiveTemplateId(tpl.id);
    setSubject(adaptTemplateText(tpl.subject));
    const clonedBlocks: EmailDesignerBlock[] = JSON.parse(
      JSON.stringify(tpl.blocks)
    ).map((b: EmailDesignerBlock) => ({
      ...b,
      headingText: adaptTemplateText(b.headingText),
      bodyText: adaptTemplateText(b.bodyText),
      columnsData: b.columnsData?.map(col => ({
        ...col,
        title: adaptTemplateText(col.title),
        text: adaptTemplateText(col.text),
      })),
    }));
    setBlocks(clonedBlocks);
    setSelectedBlockId(null);
    setStatusBanner(`Loaded template "${tpl.name}"`);
    setTimeout(() => setStatusBanner(null), 2500);
  };

  const handleCloneCurrentTemplate = () => {
    const current = savedTemplates.find(t => t.id === activeTemplateId);
    const cloned: EmailDesignerTemplate = {
      id: `tpl_custom_${Date.now()}`,
      name: `${current?.name || 'Custom Template'} (Copy)`,
      category: 'Custom',
      subject,
      description: 'Cloned custom email designer template',
      blocks: JSON.parse(JSON.stringify(blocks)),
    };
    const next = [cloned, ...savedTemplates];
    persistTemplates(next);
    setActiveTemplateId(cloned.id);
    setStatusBanner(`Cloned as "${cloned.name}"`);
    setTimeout(() => setStatusBanner(null), 2500);
  };

  const handleSaveCurrentToTemplate = () => {
    const activeTpl = savedTemplates.find(t => t.id === activeTemplateId);
    setSaveTemplateName(activeTpl?.name || subject || 'Custom Church Template');
    setSaveTemplateCategory(activeTpl?.category || 'One Column');
    setSaveTemplateMode(activeTpl ? 'UPDATE' : 'NEW');
    setIsSaveTemplateModalOpen(true);
  };

  const executeConfirmSaveTemplate = () => {
    const cleanName = saveTemplateName.trim() || 'Custom Church Template';
    if (saveTemplateMode === 'UPDATE' && activeTemplateId) {
      const next = savedTemplates.map(t =>
        t.id === activeTemplateId
          ? {
              ...t,
              name: cleanName,
              category: saveTemplateCategory || t.category,
              subject,
              blocks: JSON.parse(JSON.stringify(blocks)),
            }
          : t
      );
      persistTemplates(next);
      setStatusBanner(`Updated template "${cleanName}"`);
    } else {
      const created: EmailDesignerTemplate = {
        id: `tpl_saved_${Date.now()}`,
        name: cleanName,
        category: saveTemplateCategory || 'Custom',
        subject,
        description: `${blocks.length} content blocks saved from Email Designer`,
        blocks: JSON.parse(JSON.stringify(blocks)),
      };
      const next = [created, ...savedTemplates];
      persistTemplates(next);
      setActiveTemplateId(created.id);
      setStatusBanner(`Saved new template "${cleanName}"`);
    }
    setIsSaveTemplateModalOpen(false);
    setTimeout(() => setStatusBanner(null), 2800);
  };

  useEffect(() => {
    if (!isFullScreenPreviewOpen) return;
    const syncFit = () => {
      if (previewDevice === 'DESKTOP') {
        setDesktopPreviewZoom(computeFitDesktopZoom());
      } else {
        setDesktopPreviewZoom(100);
      }
    };
    syncFit();
    window.addEventListener('resize', syncFit);
    return () => window.removeEventListener('resize', syncFit);
  }, [isFullScreenPreviewOpen, previewDevice]);

  useEffect(() => {
    if (!isFullScreenPreviewOpen || previewDevice !== 'DESKTOP') {
      setPreviewInnerHeight(null);
      return;
    }
    const el = previewInnerRef.current;
    if (!el) return;
    const measure = () => setPreviewInnerHeight(el.scrollHeight || null);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [isFullScreenPreviewOpen, previewDevice, blocks, subject, desktopPreviewZoom]);

  useEffect(() => {
    const onDesignerAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action?: string }>).detail;
      if (!detail?.action) return;
      if (detail.action === 'CLONE') {
        handleCloneCurrentTemplate();
      } else if (detail.action === 'SAVE_TEMPLATE') {
        handleSaveCurrentToTemplate();
      } else if (detail.action === 'PREVIEW') {
        if (previewDevice === 'DESKTOP') {
          setDesktopPreviewZoom(computeFitDesktopZoom());
        }
        setIsFullScreenPreviewOpen(true);
      } else if (detail.action === 'PREVIEW_DESKTOP') {
        setPreviewDevice('DESKTOP');
        setDesktopPreviewZoom(computeFitDesktopZoom());
      } else if (detail.action === 'PREVIEW_MOBILE') {
        setPreviewDevice('MOBILE');
        setDesktopPreviewZoom(100);
      } else if (detail.action === 'TOGGLE_DEVICE') {
        setPreviewDevice(prev => {
          const next = prev === 'DESKTOP' ? 'MOBILE' : 'DESKTOP';
          setDesktopPreviewZoom(next === 'DESKTOP' ? computeFitDesktopZoom() : 100);
          return next;
        });
      }
    };
    window.addEventListener('cfb:email-designer-action', onDesignerAction);
    return () =>
      window.removeEventListener('cfb:email-designer-action', onDesignerAction);
  });

  const addBlock = (
    type: DesignerBlockType,
    rowLayout?: RowLayoutPreset,
    insertAtIndex?: number
  ) => {
    const newId = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let newBlock: EmailDesignerBlock = {
      id: newId,
      type,
      align: 'left',
    };

    if (type === 'HEADING') {
      newBlock.headingText = 'New Section Heading';
      newBlock.align = 'center';
    } else if (type === 'PARAGRAPH') {
      newBlock.bodyText =
        'Write your paragraph message here. Click to edit text, alignment, and formatting.';
    } else if (type === 'BUTTON') {
      newBlock.buttonLabel = 'Click Here';
      newBlock.buttonUrl = 'https://';
      newBlock.align = 'center';
    } else if (type === 'PHOTO') {
      newBlock.imageUrl =
        'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=900&q=80';
      newBlock.headingText = 'Church Gathering Photo';
      newBlock.align = 'center';
    } else if (type === 'CAROUSEL') {
      newBlock.carouselImages = [
        {
          url: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=900&q=80',
          caption: 'Slide 1 — Sunday Worship',
        },
        {
          url: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80',
          caption: 'Slide 2 — Fellowship Groups',
        },
      ];
    } else if (type === 'COLUMNS') {
      const preset = rowLayout || '50_50';
      newBlock.rowLayout = preset;
      const colCount =
        preset === '100'
          ? 1
          : preset === '33_33_33'
            ? 3
            : preset === '25_25_25_25'
              ? 4
              : 2;
      newBlock.columnsData = Array.from({ length: colCount }).map((_, idx) => ({
        title: `Column ${idx + 1}`,
        text: 'Add ministry details, schedule times, or announcement notes here.',
      }));
    } else if (type === 'VIDEO') {
      newBlock.headingText = 'Watch Weekly Message Video';
      newBlock.videoUrl = 'https://www.youtube.com/';
      newBlock.align = 'center';
    } else if (type === 'TIMER') {
      const nextEvt = activeChurchEvents[0];
      newBlock.countdownEventId = nextEvt?.id || '';
      newBlock.countdownLabel = nextEvt
        ? `Countdown to ${nextEvt.title}`
        : 'Countdown to Special Event';
      newBlock.countdownTarget = nextEvt
        ? formatEventCountdown(nextEvt)
        : '05 Days : 08 Hrs : 45 Mins';
      newBlock.align = 'center';
    } else if (type === 'EVENT') {
      const nextEvt = activeChurchEvents[0];
      newBlock.eventId = nextEvt?.id || '';
      newBlock.eventHidePhoto = false;
      newBlock.eventHideDescription = false;
      newBlock.eventHideDate = false;
      newBlock.eventHideLocation = false;
      newBlock.align = 'left';
    } else if (type === 'TABLE') {
      newBlock.tableRows = [
        ['Time', 'Ministry Activity', 'Room'],
        ['09:30 AM', 'Main Worship Service', 'Sanctuary'],
        ['11:15 AM', 'Fellowship Coffee', 'Main Lobby'],
      ];
    } else if (type === 'SOCIAL') {
      newBlock.align = 'center';
      newBlock.socialLinks = {
        facebook: 'https://facebook.com/',
        youtube: 'https://youtube.com/',
        instagram: 'https://instagram.com/',
        x: 'https://x.com/',
        website: 'https://',
      };
      newBlock.socialLinksHidden = {};
    } else if (type === 'HTML') {
      newBlock.htmlContent =
        '<div style="padding:12px;background:#ecfdf5;border-radius:8px;color:#065f46;font-weight:bold;">Custom HTML Callout Block</div>';
    }

    setBlocks(prev => {
      if (
        typeof insertAtIndex === 'number' &&
        insertAtIndex >= 0 &&
        insertAtIndex <= prev.length
      ) {
        const next = [...prev];
        next.splice(insertAtIndex, 0, newBlock);
        return next;
      }
      return [...prev, newBlock];
    });
    setSelectedBlockId(newId);
  };

  const updateBlock = (id: string, patch: Partial<EmailDesignerBlock>) => {
    setBlocks(prev => prev.map(b => (b.id === id ? { ...b, ...patch } : b)));
  };

  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex(b => b.id === id);
    if (idx === -1) return;
    const copy: EmailDesignerBlock = {
      ...JSON.parse(JSON.stringify(blocks[idx])),
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    setBlocks(next);
    setSelectedBlockId(copy.id);
  };

  const deleteBlock = (id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
    if (selectedBlockId === id) {
      setSelectedBlockId(null);
    }
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    const idx = blocks.findIndex(b => b.id === id);
    if (idx === -1) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    setBlocks(next);
  };

  const compilePlainBody = (): string => {
    return blocks
      .map(b => {
        switch (b.type) {
          case 'HEADING':
            return `\n=== ${b.headingText || ''} ===\n`;
          case 'PARAGRAPH':
            return `${b.bodyText || ''}\n`;
          case 'BUTTON':
            return `[ ${b.buttonLabel || 'Button'}: ${b.buttonUrl || ''} ]\n`;
          case 'COLUMNS':
            return (b.columnsData || [])
              .map(c => `• ${c.title}: ${c.text}`)
              .join('\n');
          case 'TIMER':
            return `[${b.countdownLabel || 'Countdown'}: ${b.countdownTarget || ''}]\n`;
          case 'VIDEO':
            return `Watch Video (${b.headingText || 'Video'}): ${b.videoUrl || ''}\n`;
          case 'TABLE':
            return (b.tableRows || []).map(r => r.join(' | ')).join('\n');
          case 'DIVIDER':
            return '────────────────────────────────────────';
          default:
            return '';
        }
      })
      .filter(Boolean)
      .join('\n');
  };

  const handlePrintEmail = () => {
    window.print();
  };

  const handleSendOrSchedule = () => {
    const compiledBody = compilePlainBody();
    onSendDesignedEmail({
      subject,
      plainBody: compiledBody,
      fromEmail: headerConfig.fromEmail,
      deliveryMode: headerConfig.deliveryMode,
      extraToEmails: headerConfig.extraToEmails,
      extraBccEmails: headerConfig.extraBccEmails,
      scheduledDate: isScheduling ? scheduleDate : undefined,
      scheduledTime: isScheduling ? scheduleTime : undefined,
    });
    setStatusBanner(
      isScheduling
        ? `Scheduled designed email for ${scheduleDate} at ${scheduleTime}`
        : `Prepared designed email for ${recipientCount} recipient(s)`
    );
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const selectedBlock = blocks.find(b => b.id === selectedBlockId) || null;

  return (
    <div className="space-y-4">
      {statusBanner && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
          <span>{statusBanner}</span>
          <button type="button" onClick={() => setStatusBanner(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Email Subject & Active Preset Bar (Zero duplicated top action bar) */}
      <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-8">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
            Email Subject Line
          </label>
          <input
            type="text"
            value={subject}
            onChange={e => setSubject(e.target.value)}
            placeholder="Enter email subject..."
            className="w-full px-3.5 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="sm:col-span-4">
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Load Saved Template
            </label>
            <button
              type="button"
              onClick={() => {
                setGalleryPreviewTplId(activeTemplateId || savedTemplates[0]?.id || '');
                setIsTemplateGalleryOpen(true);
              }}
              className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Browse Gallery
            </button>
          </div>
          <CustomSelect
            value={activeTemplateId}
            onChange={id => {
              const found = savedTemplates.find(t => t.id === id);
              if (found) handleLoadTemplate(found);
            }}
            options={savedTemplates.map(t => ({
              value: t.id,
              label: `${t.name} (${t.category})`,
            }))}
          />
        </div>
      </div>

      {/* Main 2-Column Builder Workspace: Center Email Preview Canvas + Right Content Blocks & Rows Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CENTER CANVAS (Col-Span-8) — Full width on Desktop, 375px on Mobile preview */}
        <div
          onClick={() => setSelectedBlockId(null)}
          onDragOver={e => {
            e.preventDefault();
            if (dragOverInsertIndex === null) {
              setDragOverInsertIndex(blocks.length);
            }
          }}
          onDragLeave={e => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDragOverInsertIndex(null);
            }
          }}
          onDrop={e => {
            e.preventDefault();
            const targetIdx =
              dragOverInsertIndex !== null
                ? dragOverInsertIndex
                : blocks.length;
            setDragOverInsertIndex(null);
            const rowPreset = e.dataTransfer.getData(
              'application/x-email-row-layout'
            ) as RowLayoutPreset;
            if (rowPreset) {
              addBlock('COLUMNS', rowPreset, targetIdx);
              return;
            }
            const paletteType = e.dataTransfer.getData(
              'application/x-email-block-type'
            ) as DesignerBlockType;
            if (paletteType) {
              addBlock(paletteType, undefined, targetIdx);
            }
          }}
          className="lg:col-span-8 lg:sticky lg:top-4 max-h-[calc(100dvh-132px)] overflow-y-auto overscroll-contain custom-scrollbar bg-velaza-100/70 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 sm:p-5 flex flex-col items-center"
        >
          <div
            className={`w-full shrink-0 transition-[max-width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-lg overflow-hidden ${
              previewDevice === 'MOBILE' ? 'max-w-[375px]' : 'max-w-[740px]'
            }`}
          >
            {/* Church Branded Email Header Banner */}
            <div className="px-6 py-4 bg-velaza-800 dark:bg-emerald-700 text-white text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">
                Official Church Communication
              </p>
              <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                {churchName}
              </h2>
            </div>

            {/* Drag-and-Drop Email Blocks List */}
            <div className="p-4 sm:p-6">
              {blocks.length === 0 ? (
                <div className="py-12 text-center border-2 border-dashed border-velaza-200 dark:border-neutral-800 rounded-2xl">
                  <p className="text-xs font-bold text-velaza-500 dark:text-neutral-400">
                    Canvas is empty. Drag a block by its 6-dot handle or click +
                    on the right to add it.
                  </p>
                </div>
              ) : (
                <Reorder.Group
                  axis="y"
                  values={blocks}
                  onReorder={setBlocks}
                  className="space-y-3"
                >
                  {blocks.map((block, bIdx) => {
                    const isSelected = selectedBlockId === block.id;
                    const alignClass =
                      block.align === 'center'
                        ? 'text-center'
                        : block.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                    return (
                      <div
                        key={block.id}
                        onDragOver={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          const midY = rect.top + rect.height / 2;
                          const nextIdx = e.clientY < midY ? bIdx : bIdx + 1;
                          if (dragOverInsertIndex !== nextIdx) {
                            setDragOverInsertIndex(nextIdx);
                          }
                        }}
                        className="relative"
                      >
                        {dragOverInsertIndex === bIdx && (
                          <div className="h-1.5 -mt-2 mb-1.5 rounded-full bg-emerald-500 shadow-xs flex items-center justify-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider">
                              Drop Here
                            </span>
                          </div>
                        )}
                        <EmailCanvasBlockWrapper
                          block={block}
                          isSelected={isSelected}
                          onSelect={() => setSelectedBlockId(block.id)}
                          onMoveUp={() => moveBlock(block.id, -1)}
                          onMoveDown={() => moveBlock(block.id, 1)}
                          onDuplicate={() =>
                            setPendingBlockConfirm({ type: 'DUPLICATE', block })
                          }
                          onDelete={() =>
                            setPendingBlockConfirm({ type: 'DELETE', block })
                          }
                        >

                        {/* BLOCK RENDERERS */}
                        {block.type === 'HEADING' && (
                          <input
                            type="text"
                            value={block.headingText || ''}
                            onChange={e =>
                              updateBlock(block.id, {
                                headingText: e.target.value,
                              })
                            }
                            className={`w-full bg-transparent text-base sm:text-lg font-black text-velaza-900 dark:text-white focus:outline-none ${alignClass}`}
                            placeholder="Heading text..."
                          />
                        )}

                        {block.type === 'PARAGRAPH' && (
                          <div
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedBlockId(block.id);
                            }}
                          >
                            <RichEmailBodyEditor
                              value={block.bodyText || ''}
                              onChange={val =>
                                updateBlock(block.id, { bodyText: val })
                              }
                              textAlign={block.align || 'left'}
                              onChangeTextAlign={align =>
                                updateBlock(block.id, { align })
                              }
                              placeholder="Write paragraph text..."
                              minHeightClass="min-h-[96px]"
                            />
                          </div>
                        )}

                        {block.type === 'PHOTO' && (
                          <div className={`space-y-2 ${alignClass}`}>
                            {block.imageUrl && (
                              <div className="relative rounded-xl overflow-hidden bg-velaza-100/40 dark:bg-neutral-950">
                                <img
                                  src={block.imageUrl}
                                  alt={block.headingText || 'Email Photo'}
                                  className={
                                    block.imageFit === 'cover'
                                      ? 'w-full max-h-64 object-cover block'
                                      : 'w-full h-auto object-contain block'
                                  }
                                />
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="url"
                                value={block.imageUrl || ''}
                                onChange={e =>
                                  updateBlock(block.id, {
                                    imageUrl: e.target.value,
                                  })
                                }
                                placeholder="Paste image URL or upload..."
                                className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlock(block.id, {
                                    imageFit:
                                      block.imageFit === 'cover'
                                        ? 'contain'
                                        : 'cover',
                                  })
                                }
                                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                  block.imageFit !== 'cover'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-700'
                                }`}
                                title="Toggle Full Photo vs Cropped Frame"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                                <span>
                                  {block.imageFit === 'cover'
                                    ? 'Cropped'
                                    : 'Full Photo'}
                                </span>
                              </button>
                              <label className="px-2.5 py-1.5 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1">
                                <Upload className="w-3.5 h-3.5" />
                                Upload Photo
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      if (typeof reader.result === 'string') {
                                        updateBlock(block.id, {
                                          imageUrl: reader.result,
                                        });
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        )}

                        {block.type === 'CAROUSEL' && (
                          <div className="space-y-2.5">
                            {(() => {
                              const slides = block.carouselImages || [];
                              const curIdx =
                                (activeCarouselIdx[block.id] || 0) %
                                Math.max(1, slides.length);
                              const activeSlide = slides[curIdx];
                              const captionPos =
                                block.captionPosition || 'bottom-left';
                              return (
                                <>
                                  {activeSlide && (
                                    <div className="relative rounded-xl overflow-hidden bg-velaza-100/70 dark:bg-neutral-950">
                                      <img
                                        src={activeSlide.url}
                                        alt={activeSlide.caption}
                                        className={`w-full ${
                                          block.imageFit === 'contain'
                                            ? 'max-h-72 object-contain'
                                            : 'h-52 object-cover'
                                        }`}
                                      />
                                      {activeSlide.caption?.trim() && (
                                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 pt-8 pb-3">
                                          <p
                                            className={`text-xs font-bold text-white drop-shadow-xs ${
                                              captionPos === 'bottom-right'
                                                ? 'text-right'
                                                : 'text-left'
                                            }`}
                                          >
                                            {activeSlide.caption}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  {activeSlide && isSelected && (
                                    <input
                                      type="text"
                                      value={activeSlide.caption || ''}
                                      onChange={e => {
                                        const nextSlides = slides.map(
                                          (sl, idx) =>
                                            idx === curIdx
                                              ? {
                                                  ...sl,
                                                  caption: e.target.value,
                                                }
                                              : sl
                                        );
                                        updateBlock(block.id, {
                                          carouselImages: nextSlides,
                                        });
                                      }}
                                      placeholder="Optional caption overlaid inside photo..."
                                      className="w-full px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                                    />
                                  )}
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1 flex-wrap">
                                      {slides.map((_, sIdx) => (
                                        <button
                                          key={sIdx}
                                          type="button"
                                          onClick={() =>
                                            setActiveCarouselIdx(prev => ({
                                              ...prev,
                                              [block.id]: sIdx,
                                            }))
                                          }
                                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                            curIdx === sIdx
                                              ? 'bg-emerald-600 text-white'
                                              : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                                          }`}
                                        >
                                          #{sIdx + 1}
                                        </button>
                                      ))}
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(block.id, {
                                            captionPosition:
                                              captionPos === 'bottom-left'
                                                ? 'bottom-right'
                                                : 'bottom-left',
                                          })
                                        }
                                        className="px-2 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 text-[11px] font-bold cursor-pointer"
                                        title="Switch overlay caption corner"
                                      >
                                        Text:{' '}
                                        {captionPos === 'bottom-right'
                                          ? 'Bottom Right'
                                          : 'Bottom Left'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(block.id, {
                                            imageFit:
                                              block.imageFit === 'contain'
                                                ? 'cover'
                                                : 'contain',
                                          })
                                        }
                                        className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                          block.imageFit === 'contain'
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                        }`}
                                        title="Toggle Fit full photo vs Fill"
                                      >
                                        <Maximize2 className="w-3 h-3" />
                                        <span>
                                          {block.imageFit === 'contain'
                                            ? 'Fit to Screen'
                                            : 'Fit Photo'}
                                        </span>
                                      </button>
                                      <label className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                                        <Plus className="w-3 h-3" />
                                        Add Slide
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={e => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            const reader = new FileReader();
                                            reader.onload = () => {
                                              if (
                                                typeof reader.result === 'string'
                                              ) {
                                                updateBlock(block.id, {
                                                  carouselImages: [
                                                    ...(block.carouselImages ||
                                                      []),
                                                    {
                                                      url: reader.result,
                                                      caption: `Slide ${
                                                        (block.carouselImages
                                                          ?.length || 0) + 1
                                                      }`,
                                                    },
                                                  ],
                                                });
                                              }
                                            };
                                            reader.readAsDataURL(file);
                                          }}
                                        />
                                      </label>
                                    </div>
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {block.type === 'BUTTON' && (
                          <div className={`space-y-2 ${alignClass}`}>
                            <div>
                              <span className="inline-block px-5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold shadow-xs">
                                {block.buttonLabel || 'Button'}
                              </span>
                            </div>
                            {isSelected && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                <input
                                  type="text"
                                  value={block.buttonLabel || ''}
                                  onChange={e =>
                                    updateBlock(block.id, {
                                      buttonLabel: e.target.value,
                                    })
                                  }
                                  placeholder="Button label..."
                                  className="px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                                />
                                <input
                                  type="url"
                                  value={block.buttonUrl || ''}
                                  onChange={e =>
                                    updateBlock(block.id, {
                                      buttonUrl: e.target.value,
                                    })
                                  }
                                  placeholder="Button link URL..."
                                  className="px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {block.type === 'COLUMNS' && (
                          <div
                            className={`grid gap-3 ${
                              block.rowLayout === '100'
                                ? 'grid-cols-1'
                                : block.rowLayout === '33_33_33'
                                  ? 'grid-cols-1 sm:grid-cols-3'
                                  : block.rowLayout === '25_25_25_25'
                                    ? 'grid-cols-2 sm:grid-cols-4'
                                    : 'grid-cols-1 sm:grid-cols-2'
                            }`}
                          >
                            {(block.columnsData || []).map((col, cIdx) => (
                              <div
                                key={cIdx}
                                onClick={e => {
                                  e.stopPropagation();
                                  setSelectedBlockId(block.id);
                                }}
                                className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-950/70 border border-velaza-200/70 dark:border-neutral-800 space-y-1.5"
                              >
                                <input
                                  type="text"
                                  value={col.title}
                                  onFocus={() => setSelectedBlockId(block.id)}
                                  onChange={e => {
                                    const nextCols = [
                                      ...(block.columnsData || []),
                                    ];
                                    nextCols[cIdx] = {
                                      ...nextCols[cIdx],
                                      title: e.target.value,
                                    };
                                    updateBlock(block.id, {
                                      columnsData: nextCols,
                                    });
                                  }}
                                  className="w-full bg-transparent text-xs font-black text-velaza-900 dark:text-white focus:outline-none"
                                />
                                <textarea
                                  rows={2}
                                  value={col.text}
                                  onFocus={() => setSelectedBlockId(block.id)}
                                  onChange={e => {
                                    const nextCols = [
                                      ...(block.columnsData || []),
                                    ];
                                    nextCols[cIdx] = {
                                      ...nextCols[cIdx],
                                      text: e.target.value,
                                    };
                                    updateBlock(block.id, {
                                      columnsData: nextCols,
                                    });
                                    e.currentTarget.style.height = 'auto';
                                    e.currentTarget.style.height = `${Math.max(48, e.currentTarget.scrollHeight)}px`;
                                  }}
                                  className="w-full min-h-[48px] bg-transparent text-[11px] text-velaza-600 dark:text-neutral-300 focus:outline-none resize-y"
                                />
                              </div>
                            ))}
                          </div>
                        )}

                        {block.type === 'DIVIDER' && (
                          <div className="py-2.5">
                            <hr className="border-t-2 border-velaza-300 dark:border-neutral-600" />
                          </div>
                        )}

                        {block.type === 'TIMER' && (
                          <div className="p-3.5 rounded-xl bg-velaza-50/90 dark:bg-emerald-950/25 border border-velaza-200 dark:border-emerald-500/30 text-center space-y-2.5">
                            {(() => {
                              const linkedEvt = activeChurchEvents.find(
                                e => e.id === block.countdownEventId
                              );
                              const evtState = linkedEvt
                                ? getEventCountdownState(linkedEvt, countdownNow)
                                : null;
                              const manualParts = getManualCountdownParts(block);
                              const updateManualPart = (
                                field: 'countdownDays' | 'countdownHours' | 'countdownMins' | 'countdownSecs',
                                raw: string
                              ) => {
                                const cleaned = raw.replace(/\D/g, '').slice(0, field === 'countdownDays' ? 3 : 2);
                                const nextParts = {
                                  days: field === 'countdownDays' ? cleaned : manualParts.days,
                                  hours: field === 'countdownHours' ? cleaned : manualParts.hours,
                                  mins: field === 'countdownMins' ? cleaned : manualParts.mins,
                                  secs: field === 'countdownSecs' ? cleaned : manualParts.secs,
                                };
                                updateBlock(block.id, {
                                  [field]: cleaned,
                                  countdownTarget: `${(nextParts.days || '00').padStart(2, '0')} Days : ${(nextParts.hours || '00').padStart(2, '0')} Hrs : ${(nextParts.mins || '00').padStart(2, '0')} Mins : ${(nextParts.secs || '00').padStart(2, '0')} Secs`,
                                });
                              };
                              return (
                                <>
                                  <input
                                    type="text"
                                    value={block.countdownLabel || ''}
                                    placeholder="Countdown Title..."
                                    onChange={e =>
                                      updateBlock(block.id, {
                                        countdownLabel: e.target.value,
                                      })
                                    }
                                    className="w-full bg-transparent text-center text-[11px] font-bold uppercase tracking-wider text-velaza-700 dark:text-emerald-300 focus:outline-none"
                                  />

                                  {linkedEvt && evtState ? (
                                    evtState.status === 'UPCOMING' ? (
                                      <div className="inline-flex items-center justify-center gap-1.5 sm:gap-2">
                                        {[
                                          { val: evtState.days, lbl: 'Days' },
                                          { val: evtState.hours, lbl: 'Hrs' },
                                          { val: evtState.mins, lbl: 'Mins' },
                                          { val: evtState.secs, lbl: 'Secs' },
                                        ].map((unit, idx) => (
                                          <React.Fragment key={unit.lbl}>
                                            <div className="min-w-[50px] px-2 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xs">
                                              <span className="block font-mono text-lg font-black text-velaza-900 dark:text-white tabular-nums leading-none">
                                                {unit.val}
                                              </span>
                                              <span className="block text-[9px] font-bold uppercase text-velaza-500 mt-1">
                                                {unit.lbl}
                                              </span>
                                            </div>
                                            {idx < 3 && (
                                              <span className="font-mono text-base font-black text-velaza-400">
                                                :
                                              </span>
                                            )}
                                          </React.Fragment>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700">
                                        <span
                                          className={`text-sm font-black uppercase tracking-wider ${
                                            evtState.status === 'STARTED'
                                              ? 'text-emerald-700 dark:text-emerald-400'
                                              : 'text-velaza-600 dark:text-neutral-400'
                                          }`}
                                        >
                                          {evtState.statusLabel}
                                        </span>
                                      </div>
                                    )
                                  ) : (
                                    <div
                                      onClick={e => e.stopPropagation()}
                                      className="inline-flex items-center justify-center gap-1 sm:gap-1.5 flex-wrap"
                                    >
                                      {(
                                        [
                                          {
                                            field: 'countdownDays' as const,
                                            val: manualParts.days,
                                            lbl: 'Days',
                                          },
                                          {
                                            field: 'countdownHours' as const,
                                            val: manualParts.hours,
                                            lbl: 'Hrs',
                                          },
                                          {
                                            field: 'countdownMins' as const,
                                            val: manualParts.mins,
                                            lbl: 'Mins',
                                          },
                                          {
                                            field: 'countdownSecs' as const,
                                            val: manualParts.secs,
                                            lbl: 'Secs',
                                          },
                                        ] as const
                                      ).map((unit, idx) => (
                                        <React.Fragment key={unit.field}>
                                          <div className="w-[54px] px-1.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xs focus-within:ring-2 focus-within:ring-velaza-500/40">
                                            <input
                                              type="text"
                                              inputMode="numeric"
                                              value={unit.val}
                                              placeholder="00"
                                              onFocus={e => e.currentTarget.select()}
                                              onChange={e =>
                                                updateManualPart(unit.field, e.target.value)
                                              }
                                              className="w-full bg-transparent text-center font-mono text-lg font-black text-velaza-900 dark:text-white focus:outline-none tabular-nums leading-none"
                                            />
                                            <span className="block text-[9px] font-bold uppercase text-velaza-500 mt-1">
                                              {unit.lbl}
                                            </span>
                                          </div>
                                          {idx < 3 && (
                                            <span className="font-mono text-base font-black text-velaza-400">
                                              :
                                            </span>
                                          )}
                                        </React.Fragment>
                                      ))}
                                    </div>
                                  )}

                                  {activeChurchEvents.length > 0 && (
                                    <div
                                      onClick={e => e.stopPropagation()}
                                      className="max-w-xs mx-auto pt-1"
                                    >
                                      <CustomSelect
                                        value={block.countdownEventId || ''}
                                        onChange={evtId => {
                                          const picked =
                                            activeChurchEvents.find(
                                              ev => ev.id === evtId
                                            );
                                          updateBlock(block.id, {
                                            countdownEventId: evtId,
                                            ...(picked
                                              ? {
                                                  countdownLabel: `Countdown to ${picked.title}`,
                                                  countdownTarget:
                                                    formatEventCountdown(
                                                      picked,
                                                      countdownNow
                                                    ),
                                                }
                                              : {
                                                  countdownDays:
                                                    block.countdownDays ?? '00',
                                                  countdownHours:
                                                    block.countdownHours ?? '00',
                                                  countdownMins:
                                                    block.countdownMins ?? '00',
                                                  countdownSecs:
                                                    block.countdownSecs ?? '00',
                                                  countdownTarget:
                                                    '00 Days : 00 Hrs : 00 Mins : 00 Secs',
                                                }),
                                          });
                                        }}
                                        options={[
                                          {
                                            value: '',
                                            label: 'Manual Countdown (00:00:00:00)',
                                          },
                                          ...activeChurchEvents.map(ev => ({
                                            value: ev.id,
                                            label: `${ev.title} (${formatAppDate(
                                              ev.date
                                            )})`,
                                          })),
                                        ]}
                                      />
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {block.type === 'EVENT' && (
                          <div
                            onClick={e => e.stopPropagation()}
                            className="space-y-3"
                          >
                            {(() => {
                              const evt =
                                activeChurchEvents.find(
                                  e => e.id === block.eventId
                                ) || activeChurchEvents[0];
                              return (
                                <>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex-1 min-w-[180px]">
                                      <CustomSelect
                                        value={block.eventId || evt?.id || ''}
                                        onChange={val =>
                                          updateBlock(block.id, {
                                            eventId: val,
                                          })
                                        }
                                        options={
                                          activeChurchEvents.length > 0
                                            ? activeChurchEvents.map(ev => ({
                                                value: ev.id,
                                                label: `${ev.title} (${formatAppDate(
                                                  ev.date
                                                )})`,
                                              }))
                                            : [
                                                {
                                                  value: '',
                                                  label: 'No Church Events Found',
                                                },
                                              ]
                                        }
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 flex-wrap">
                                      {(
                                        [
                                          {
                                            key: 'eventHidePhoto' as const,
                                            label: 'Photo',
                                          },
                                          {
                                            key: 'eventHideDescription' as const,
                                            label: 'Description',
                                          },
                                          {
                                            key: 'eventHideDate' as const,
                                            label: 'Date/Time',
                                          },
                                          {
                                            key: 'eventHideLocation' as const,
                                            label: 'Location',
                                          },
                                        ]
                                      ).map(t => {
                                        const hidden = Boolean(block[t.key]);
                                        return (
                                          <button
                                            key={t.key}
                                            type="button"
                                            onClick={() =>
                                              updateBlock(block.id, {
                                                [t.key]: !hidden,
                                              })
                                            }
                                            className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border cursor-pointer ${
                                              hidden
                                                ? 'bg-velaza-100 dark:bg-neutral-800 text-velaza-400 border-velaza-200 dark:border-neutral-700 line-through'
                                                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                            }`}
                                          >
                                            {hidden ? (
                                              <EyeOff className="w-3 h-3" />
                                            ) : (
                                              <Eye className="w-3 h-3" />
                                            )}
                                            <span>{t.label}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {evt ? (
                                    <div className="rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-xs">
                                      {!block.eventHidePhoto && evt.posterUrl && (
                                        <div className="w-full bg-velaza-50/70 dark:bg-neutral-950">
                                          <img
                                            src={evt.posterUrl}
                                            alt={evt.title}
                                            className="w-full h-auto object-contain block"
                                          />
                                        </div>
                                      )}
                                      <div className="p-4 sm:p-5 space-y-3.5 text-left">
                                        <h4 className="text-base sm:text-lg font-black tracking-tight text-velaza-900 dark:text-white leading-snug">
                                          {evt.title}
                                        </h4>

                                        {(!block.eventHideDate ||
                                          (!block.eventHideLocation &&
                                            (evt.location ||
                                              evt.allocatedRoomName))) && (
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            {!block.eventHideDate && (
                                              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                                                <div className="w-9 h-9 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                                  <Calendar className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                  <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                                    Date &amp; Time
                                                  </span>
                                                  <span className="block text-sm font-extrabold text-velaza-900 dark:text-white tabular-nums leading-snug">
                                                    {formatAppDate(evt.date)}
                                                  </span>
                                                  {(evt.startTime ||
                                                    evt.endTime) && (
                                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                                                      <Clock className="w-3 h-3 shrink-0" />
                                                      <span>
                                                        {evt.startTime || ''}
                                                        {evt.endTime
                                                          ? ` – ${evt.endTime}`
                                                          : ''}
                                                      </span>
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            )}

                                            {!block.eventHideLocation &&
                                              (evt.location ||
                                                evt.allocatedRoomName) && (
                                                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                                                  <div className="w-9 h-9 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                    <MapPin className="w-4 h-4" />
                                                  </div>
                                                  <div className="min-w-0">
                                                    <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                                      Location
                                                    </span>
                                                    <span className="block text-sm font-extrabold text-velaza-900 dark:text-white leading-snug">
                                                      {evt.location ||
                                                        evt.allocatedRoomName}
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                          </div>
                                        )}

                                        {!block.eventHideDescription &&
                                          evt.description && (
                                            <p className="text-xs sm:text-sm text-velaza-700 dark:text-neutral-300 leading-relaxed pt-1 border-t border-velaza-100 dark:border-neutral-800">
                                              {evt.description}
                                            </p>
                                          )}
                                      </div>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-velaza-500 text-center py-4">
                                      Create an event in Calendar &amp; Events to feature it here.
                                    </p>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}

                        {block.type === 'VIDEO' && (
                          <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 space-y-2 text-center">
                            <Video className="w-6 h-6 text-emerald-600 mx-auto" />
                            <input
                              type="text"
                              value={block.headingText || ''}
                              onChange={e =>
                                updateBlock(block.id, {
                                  headingText: e.target.value,
                                })
                              }
                              className="w-full bg-transparent text-center text-xs font-bold text-velaza-900 dark:text-white focus:outline-none"
                            />
                            <input
                              type="url"
                              value={block.videoUrl || ''}
                              onChange={e =>
                                updateBlock(block.id, {
                                  videoUrl: e.target.value,
                                })
                              }
                              placeholder="https://youtube.com/..."
                              className="w-full px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-700 dark:text-neutral-300"
                            />
                          </div>
                        )}

                        {block.type === 'TABLE' && (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <tbody>
                                {(block.tableRows || []).map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx === 0
                                        ? 'bg-velaza-100 dark:bg-neutral-800 font-bold'
                                        : 'border-t border-velaza-100 dark:border-neutral-800'
                                    }
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="p-1.5">
                                        <input
                                          type="text"
                                          value={cell}
                                          onChange={e => {
                                            const nextRows = (
                                              block.tableRows || []
                                            ).map(r => [...r]);
                                            nextRows[rIdx][cIdx] =
                                              e.target.value;
                                            updateBlock(block.id, {
                                              tableRows: nextRows,
                                            });
                                          }}
                                          className="w-full bg-transparent text-velaza-900 dark:text-white focus:outline-none"
                                        />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {block.type === 'SOCIAL' && (
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-center gap-3 py-2">
                              {(
                                [
                                  {
                                    key: 'facebook' as const,
                                    label: 'Facebook',
                                    url: block.socialLinks?.facebook,
                                  },
                                  {
                                    key: 'youtube' as const,
                                    label: 'YouTube',
                                    url: block.socialLinks?.youtube,
                                  },
                                  {
                                    key: 'instagram' as const,
                                    label: 'Instagram',
                                    url: block.socialLinks?.instagram,
                                  },
                                  {
                                    key: 'x' as const,
                                    label: 'X',
                                    url: block.socialLinks?.x,
                                  },
                                  {
                                    key: 'whatsapp' as const,
                                    label: 'WhatsApp',
                                    url: block.socialLinks?.whatsapp,
                                  },
                                  {
                                    key: 'website' as const,
                                    label: 'Website',
                                    url: block.socialLinks?.website,
                                  },
                                ]
                              )
                                .filter(soc => !block.socialLinksHidden?.[soc.key])
                                .map(soc => (
                                  <div
                                    key={soc.key}
                                    className="inline-flex flex-col items-center gap-1"
                                    title={soc.url || soc.label}
                                  >
                                    <SocialBrandIcon platform={soc.key} size="sm" />
                                  </div>
                                ))}
                            </div>

                            {isSelected && (
                              <div
                                onClick={e => e.stopPropagation()}
                                className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800"
                              >
                                {(
                                  [
                                    {
                                      key: 'facebook' as const,
                                      label: 'Facebook URL',
                                      placeholder: 'https://facebook.com/yourchurch',
                                    },
                                    {
                                      key: 'youtube' as const,
                                      label: 'YouTube URL',
                                      placeholder: 'https://youtube.com/@yourchurch',
                                    },
                                    {
                                      key: 'instagram' as const,
                                      label: 'Instagram URL',
                                      placeholder: 'https://instagram.com/yourchurch',
                                    },
                                    {
                                      key: 'x' as const,
                                      label: 'X (x.com) URL',
                                      placeholder: 'https://x.com/yourchurch',
                                    },
                                    {
                                      key: 'whatsapp' as const,
                                      label: 'WhatsApp URL',
                                      placeholder: 'https://wa.me/1234567890',
                                    },
                                    {
                                      key: 'website' as const,
                                      label: 'Church Website URL',
                                      placeholder: 'https://yourchurch.org',
                                    },
                                  ]
                                ).map(field => {
                                  const isHidden = Boolean(
                                    block.socialLinksHidden?.[field.key]
                                  );
                                  return (
                                    <div key={field.key}>
                                      <div className="flex items-center justify-between mb-0.5">
                                        <label className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                          {field.label}
                                        </label>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(block.id, {
                                              socialLinksHidden: {
                                                ...(block.socialLinksHidden || {}),
                                                [field.key]: !isHidden,
                                              },
                                            })
                                          }
                                          className={`text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                            isHidden
                                              ? 'text-velaza-400'
                                              : 'text-emerald-600 dark:text-emerald-400'
                                          }`}
                                          title={
                                            isHidden
                                              ? `Show ${field.label}`
                                              : `Hide ${field.label}`
                                          }
                                        >
                                          {isHidden ? (
                                            <>
                                              <EyeOff className="w-3 h-3" />
                                              <span>Hidden</span>
                                            </>
                                          ) : (
                                            <>
                                              <Eye className="w-3 h-3" />
                                              <span>Visible</span>
                                            </>
                                          )}
                                        </button>
                                      </div>
                                      <input
                                        type="url"
                                        disabled={isHidden}
                                        value={
                                          block.socialLinks?.[field.key] || ''
                                        }
                                        onChange={e =>
                                          updateBlock(block.id, {
                                            socialLinks: {
                                              ...(block.socialLinks || {}),
                                              [field.key]: e.target.value,
                                            },
                                          })
                                        }
                                        placeholder={field.placeholder}
                                        className={`w-full px-2.5 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-xs text-velaza-900 dark:text-white ${
                                          isHidden ? 'opacity-45' : ''
                                        }`}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                        {block.type === 'HTML' && (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={block.htmlContent || ''}
                              onChange={e => {
                                updateBlock(block.id, {
                                  htmlContent: e.target.value,
                                });
                                e.currentTarget.style.height = 'auto';
                                e.currentTarget.style.height = `${Math.max(56, e.currentTarget.scrollHeight)}px`;
                              }}
                              className="w-full min-h-[56px] p-2 rounded-lg bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 font-mono text-[11px] text-velaza-800 dark:text-neutral-200 resize-y"
                            />
                          </div>
                        )}
                        </EmailCanvasBlockWrapper>
                        {dragOverInsertIndex === bIdx + 1 &&
                          bIdx === blocks.length - 1 && (
                            <div className="h-1.5 mt-2 rounded-full bg-emerald-500 shadow-xs flex items-center justify-center">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider">
                                Drop Here
                              </span>
                            </div>
                          )}
                      </div>
                    );
                  })}
                </Reorder.Group>
              )}
            </div>

            {/* Email Footer + Save as Preset Action */}
            <div className="px-6 py-3 bg-velaza-50 dark:bg-neutral-950 border-t border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-velaza-500 dark:text-neutral-400">
              <span>
                Sent by {churchName} • Reply-To:{' '}
                {headerConfig.fromEmail || replyToEmail || 'Church Office'}
              </span>
              <button
                type="button"
                onClick={handleSaveCurrentToTemplate}
                className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span>Save as Preset</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PALETTE: Content Blocks, Row Layouts & Starter Templates (Col-Span-4, Canva-Mobile Collapsible Tool Sheet on <1024px) */}
        <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 shadow-xs space-y-4">
          {/* Canva-Mobile Style Tool Sheet Header & Quick Tabs (<1024px) */}
          <div className="lg:hidden space-y-2.5 pb-2 border-b border-velaza-100 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setIsMobilePaletteOpen(prev => !prev);
                }}
                className="inline-flex items-center gap-2 text-xs font-black text-velaza-900 dark:text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>Email Designer Tool Sheet</span>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-400 transition-transform duration-200 ${
                    isMobilePaletteOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setIsMobilePaletteOpen(prev => !prev);
                }}
                className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
              >
                {isMobilePaletteOpen ? 'Collapse Sheet' : 'Expand Tools'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'BLOCKS', label: '+ Content Blocks' },
                  { id: 'ROWS', label: 'Rows & Cols' },
                  { id: 'TEMPLATES', label: 'Templates' },
                ] as const
              ).map(t => {
                const active = paletteTab === t.id && isMobilePaletteOpen;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      setPaletteTab(t.id);
                      setIsMobilePaletteOpen(true);
                    }}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                        : 'bg-velaza-50 dark:bg-neutral-950 text-velaza-600 dark:text-neutral-400 border border-velaza-200/70 dark:border-neutral-800'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`${
              isMobilePaletteOpen ? 'block' : 'hidden'
            } lg:block space-y-4`}
          >
            {/* Desktop Palette Switcher Tabs */}
            <div className="hidden lg:grid grid-cols-3 gap-1 bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 p-1 rounded-xl">
              {(
                [
                  { id: 'BLOCKS', label: 'Blocks' },
                  { id: 'ROWS', label: 'Rows / Cols' },
                  { id: 'TEMPLATES', label: 'Templates' },
                ] as const
              ).map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPaletteTab(t.id)}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    paletteTab === t.id
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: CHMEETINGS CONTENT BLOCKS (Strict 6-dot drag handle on left + Plus button on right) */}
            {paletteTab === 'BLOCKS' && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Add Content Block
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  {(
                    [
                      {
                        type: 'COLUMNS',
                        label: 'Columns',
                        icon: Columns,
                      },
                      {
                        type: 'BUTTON',
                        label: 'Button',
                        icon: Square,
                      },
                      {
                        type: 'DIVIDER',
                        label: 'Divider',
                        icon: Minus,
                      },
                      {
                        type: 'HEADING',
                        label: 'Heading',
                        icon: Heading1,
                      },
                      {
                        type: 'PARAGRAPH',
                        label: 'Paragraph',
                        icon: Type,
                      },
                      {
                        type: 'PHOTO',
                        label: 'Photo',
                        icon: ImageIcon,
                      },
                      {
                        type: 'CAROUSEL',
                        label: 'Carousel',
                        icon: Sparkles,
                      },
                      {
                        type: 'VIDEO',
                        label: 'Video',
                        icon: Video,
                      },
                      {
                        type: 'SOCIAL',
                        label: 'Social',
                        icon: Share2,
                      },
                      {
                        type: 'HTML',
                        label: 'HTML',
                        icon: Code,
                      },
                      {
                        type: 'TABLE',
                        label: 'Table',
                        icon: TableIcon,
                      },
                      {
                        type: 'TIMER',
                        label: 'Timer',
                        icon: Timer,
                      },
                      {
                        type: 'EVENT',
                        label: 'Event',
                        icon: Calendar,
                      },
                    ] as const
                  ).map(item => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.type}
                        draggable={gripReadyPaletteType === item.type}
                        onDragStart={e => {
                          if (gripReadyPaletteType !== item.type) {
                            e.preventDefault();
                            return;
                          }
                          e.dataTransfer.setData(
                            'application/x-email-block-type',
                            item.type
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onDragEnd={() => {
                          setGripReadyPaletteType(null);
                          setDragOverInsertIndex(null);
                        }}
                        className="p-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/50 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 flex items-center justify-between gap-2 text-left transition-all select-none"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            onMouseEnter={() =>
                              setGripReadyPaletteType(item.type)
                            }
                            onMouseLeave={() => setGripReadyPaletteType(null)}
                            onMouseDown={e => {
                              e.stopPropagation();
                              setGripReadyPaletteType(item.type);
                            }}
                            onMouseUp={() => setGripReadyPaletteType(null)}
                            onTouchStart={e => {
                              e.stopPropagation();
                              setGripReadyPaletteType(item.type);
                            }}
                            onTouchEnd={() => setGripReadyPaletteType(null)}
                            title="Drag 6-dot handle to drop block onto canvas"
                            className="inline-flex p-1 -ml-1 rounded text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-grab active:cursor-grabbing shrink-0"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>
                          <div className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {item.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            addBlock(item.type);
                            setIsMobilePaletteOpen(false);
                          }}
                          title={`Add ${item.label}`}
                          className="w-6 h-6 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: ROW & COLUMN STRUCTURES (Strict 6-dot drag handle on left + Plus button on right) */}
            {paletteTab === 'ROWS' && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Add Row / Column Layout
                </p>
                <div className="space-y-2">
                  {(
                    [
                      {
                        id: '100',
                        label: 'Blank / 100% Full Width',
                        bars: ['w-full'],
                      },
                      {
                        id: '50_50',
                        label: '50% / 50% Two Columns',
                        bars: ['w-1/2', 'w-1/2'],
                      },
                      {
                        id: '33_33_33',
                        label: '33% / 33% / 33% Three Columns',
                        bars: ['w-1/3', 'w-1/3', 'w-1/3'],
                      },
                      {
                        id: '25_25_25_25',
                        label: '25% × 4 Four Columns',
                        bars: ['w-1/4', 'w-1/4', 'w-1/4', 'w-1/4'],
                      },
                      {
                        id: '33_67',
                        label: '33% / 67% Left Narrow',
                        bars: ['w-1/3', 'w-2/3'],
                      },
                      {
                        id: '67_33',
                        label: '67% / 33% Right Narrow',
                        bars: ['w-2/3', 'w-1/3'],
                      },
                    ] as const
                  ).map(row => (
                    <div
                      key={row.id}
                      draggable={gripReadyRowPreset === row.id}
                      onDragStart={e => {
                        if (gripReadyRowPreset !== row.id) {
                          e.preventDefault();
                          return;
                        }
                        e.dataTransfer.setData(
                          'application/x-email-row-layout',
                          row.id
                        );
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onDragEnd={() => {
                        setGripReadyRowPreset(null);
                        setDragOverInsertIndex(null);
                      }}
                      className="w-full p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-950/50 hover:border-emerald-500/50 text-left space-y-2 transition-all select-none"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            onMouseEnter={() => setGripReadyRowPreset(row.id)}
                            onMouseLeave={() => setGripReadyRowPreset(null)}
                            onMouseDown={e => {
                              e.stopPropagation();
                              setGripReadyRowPreset(row.id);
                            }}
                            onMouseUp={() => setGripReadyRowPreset(null)}
                            onTouchStart={e => {
                              e.stopPropagation();
                              setGripReadyRowPreset(row.id);
                            }}
                            onTouchEnd={() => setGripReadyRowPreset(null)}
                            title="Drag 6-dot handle to drop row layout onto canvas"
                            className="inline-flex p-1 -ml-1 rounded text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-grab active:cursor-grabbing shrink-0"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {row.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            addBlock('COLUMNS', row.id);
                            setIsMobilePaletteOpen(false);
                          }}
                          title={`Add ${row.label}`}
                          className="w-6 h-6 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 pl-5">
                        {row.bars.map((wClass, idx) => (
                          <div
                            key={idx}
                            className={`${wClass} h-3 rounded bg-emerald-500/25 border border-emerald-500/40`}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: PRE-MADE STARTER TEMPLATES GALLERY */}
            {paletteTab === 'TEMPLATES' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Starter &amp; Saved Templates ({savedTemplates.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGalleryPreviewTplId(activeTemplateId || savedTemplates[0]?.id || '');
                      setIsTemplateGalleryOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                  >
                    Open Full Gallery
                  </button>
                </div>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1 custom-scrollbar">
                  {savedTemplates.map(tpl => {
                    const active = tpl.id === activeTemplateId;
                    return (
                      <div
                        key={tpl.id}
                        className={`p-3 rounded-xl border transition-all ${
                          active
                            ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-500/50'
                            : 'bg-velaza-50/50 dark:bg-neutral-950/50 border-velaza-200 dark:border-neutral-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                              {tpl.category}
                            </span>
                            <h4 className="text-xs font-black text-velaza-900 dark:text-white mt-1 truncate">
                              {tpl.name}
                            </h4>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                              {tpl.description}
                            </p>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                handleLoadTemplate(tpl);
                                setIsMobilePaletteOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Use
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setGalleryPreviewTplId(tpl.id);
                                setGalleryCategory('ALL');
                                setIsTemplateGalleryOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 text-[10px] font-bold cursor-pointer"
                            >
                              Preview
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Schedule & Send Action Box at Bottom of Right Palette */}
          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isScheduling}
                onChange={e => setIsScheduling(e.target.checked)}
                className="rounded border-velaza-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-velaza-800 dark:text-white flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                Schedule Email Delivery
              </span>
            </label>

            {isScheduling && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <CustomDatePicker
                  label="Date"
                  value={scheduleDate}
                  onChange={setScheduleDate}
                />
                <CustomTimePicker
                  label="Time"
                  value={scheduleTime}
                  onChange={setScheduleTime}
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleSendOrSchedule}
              className="w-full py-2.5 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              {isScheduling ? (
                <>
                  <Clock className="w-4 h-4" />
                  Schedule Designed Email
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Designed Email ({recipientCount})
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Duplicate or Delete Block — Portaled to document.body to prevent mobile black rectangle artifact */}
      {pendingBlockConfirm &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setPendingBlockConfirm(null)}
            className="fixed inset-0 z-[240] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-black text-velaza-900 dark:text-white">
                  {pendingBlockConfirm.type === 'DELETE'
                    ? 'Delete Block?'
                    : 'Duplicate Block?'}
                </h4>
                <button
                  type="button"
                  onClick={() => setPendingBlockConfirm(null)}
                  className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-velaza-600 dark:text-neutral-400">
                {pendingBlockConfirm.type === 'DELETE'
                  ? `Are you sure you want to delete this ${pendingBlockConfirm.block.type.toLowerCase()} block from the email canvas?`
                  : `Are you sure you want to duplicate this ${pendingBlockConfirm.block.type.toLowerCase()} block?`}
              </p>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setPendingBlockConfirm(null)}
                  className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pendingBlockConfirm.type === 'DELETE') {
                      deleteBlock(pendingBlockConfirm.block.id);
                    } else {
                      duplicateBlock(pendingBlockConfirm.block.id);
                    }
                    setPendingBlockConfirm(null);
                  }}
                  className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs cursor-pointer ${
                    pendingBlockConfirm.type === 'DELETE'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                  }`}
                >
                  {pendingBlockConfirm.type === 'DELETE' ? 'Delete' : 'Duplicate'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Save as Template Confirmation Modal */}
      {isSaveTemplateModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setIsSaveTemplateModalOpen(false)}
            className="fixed inset-0 z-[260] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                    CONFIRM SAVE TEMPLATE
                  </p>
                  <h4 className="text-base font-extrabold text-velaza-900 dark:text-white mt-0.5">
                    Save as Template
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSaveTemplateModalOpen(false)}
                  className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800 gap-1">
                <button
                  type="button"
                  onClick={() => setSaveTemplateMode('UPDATE')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    saveTemplateMode === 'UPDATE'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                      : 'text-velaza-600 dark:text-neutral-400'
                  }`}
                >
                  Update Current
                </button>
                <button
                  type="button"
                  onClick={() => setSaveTemplateMode('NEW')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    saveTemplateMode === 'NEW'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                      : 'text-velaza-600 dark:text-neutral-400'
                  }`}
                >
                  Save as New
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={saveTemplateName}
                    onChange={e => setSaveTemplateName(e.target.value)}
                    placeholder="e.g., Sunday Worship Bulletin"
                    className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 mb-1">
                    Category
                  </label>
                  <CustomSelect
                    value={saveTemplateCategory}
                    onChange={setSaveTemplateCategory}
                    options={[
                      { value: 'One Column', label: 'One Column' },
                      { value: 'Carousel', label: 'Carousel' },
                      { value: 'Newsletter', label: 'Newsletter' },
                      { value: 'Pastoral Care', label: 'Pastoral Care' },
                      { value: 'Stewardship', label: 'Stewardship' },
                      { value: 'Ministry Teams', label: 'Ministry Teams' },
                      { value: 'Special Event', label: 'Special Event' },
                      { value: 'Youth & Kids', label: 'Youth & Kids' },
                      { value: 'Custom', label: 'Custom' },
                    ]}
                  />
                </div>
                <div className="rounded-xl bg-velaza-50/70 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800 p-3 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-velaza-500 dark:text-neutral-400">Subject</span>
                    <span className="font-bold text-velaza-900 dark:text-white truncate max-w-[220px]">
                      {subject || '(No Subject)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-velaza-500 dark:text-neutral-400">Content Blocks</span>
                    <span className="font-mono font-bold text-velaza-900 dark:text-white tabular-nums">
                      {blocks.length} blocks
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsSaveTemplateModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmSaveTemplate}
                  className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  {saveTemplateMode === 'UPDATE' ? 'Confirm Update' : 'Confirm & Save'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Categorized Template Gallery Modal with Centered Non-Scrolling Single-Page Preview & Use Template Button */}
      {isTemplateGalleryOpen &&
        typeof document !== 'undefined' &&
        (() => {
          const allCats = [
            'ALL',
            ...Array.from(new Set(savedTemplates.map(t => t.category))),
          ];
          const visibleTemplates =
            galleryCategory === 'ALL'
              ? savedTemplates
              : savedTemplates.filter(t => t.category === galleryCategory);
          const previewTpl =
            savedTemplates.find(t => t.id === galleryPreviewTplId) ||
            visibleTemplates[0] ||
            savedTemplates[0];
          return createPortal(
            <div
              onClick={() => setIsTemplateGalleryOpen(false)}
              className="fixed inset-0 z-[270] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in"
            >
              <div
                onClick={e => e.stopPropagation()}
                className="w-full max-w-6xl h-[88vh] bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              >
                {/* Modal Top Bar */}
                <div className="px-5 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3 shrink-0">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                      EMAIL TEMPLATE GALLERY
                    </p>
                    <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                      Choose &amp; Preview Template
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {previewTpl && (
                      <button
                        type="button"
                        onClick={() => {
                          handleLoadTemplate(previewTpl);
                          setIsTemplateGalleryOpen(false);
                          setIsMobilePaletteOpen(false);
                        }}
                        className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Use Template</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsTemplateGalleryOpen(false)}
                      className="w-9 h-9 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 flex items-center justify-center hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Body: Left Categories + Template List | Right Centered Non-Scrolling Single-Page Preview */}
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                  {/* Left Sidebar: Categories & Templates */}
                  <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-velaza-100 dark:border-neutral-800 flex flex-col min-h-0 bg-velaza-50/40 dark:bg-neutral-950/40">
                    <div className="p-3 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap gap-1.5">
                      {allCats.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setGalleryCategory(cat);
                            const nextList =
                              cat === 'ALL'
                                ? savedTemplates
                                : savedTemplates.filter(t => t.category === cat);
                            if (nextList[0]) setGalleryPreviewTplId(nextList[0].id);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            galleryCategory === cat
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100/60'
                          }`}
                        >
                          {cat === 'ALL' ? 'All Templates' : cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                      {visibleTemplates.map(tpl => {
                        const isSelected = previewTpl?.id === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setGalleryPreviewTplId(tpl.id)}
                            className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white dark:bg-neutral-900 border-emerald-600 ring-2 ring-emerald-500/20 shadow-xs'
                                : 'bg-white/70 dark:bg-neutral-900/60 border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                {tpl.category}
                              </span>
                              <span className="text-[10px] font-mono text-velaza-400 tabular-nums">
                                {tpl.blocks.length} blocks
                              </span>
                            </div>
                            <h4 className="text-xs font-extrabold text-velaza-900 dark:text-white mt-1.5">
                              {tpl.name}
                            </h4>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 line-clamp-2">
                              {tpl.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Stage: Centered Non-Scrolling Single-Page Preview */}
                  <div className="lg:col-span-7 bg-velaza-100/60 dark:bg-neutral-950 p-4 sm:p-6 flex flex-col items-center justify-center overflow-hidden">
                    {previewTpl ? (
                      <div className="w-full max-w-[460px] max-h-full bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-lg overflow-hidden flex flex-col">
                        <div className="px-4 py-2.5 bg-velaza-50 dark:bg-neutral-800/80 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-velaza-400">
                              SUBJECT PREVIEW
                            </p>
                            <p className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                              {adaptTemplateText(previewTpl.subject)}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
                            {previewTpl.category}
                          </span>
                        </div>

                        {/* Compact Scaled Single-Page Email Sheet (No Scrolling Needed) */}
                        <div className="p-4 space-y-2.5 text-[11px] leading-snug text-velaza-800 dark:text-neutral-200 overflow-hidden">
                          {previewTpl.blocks.map(b => {
                            if (b.type === 'HEADING') {
                              return (
                                <h4
                                  key={b.id}
                                  className={`text-sm font-black text-velaza-900 dark:text-white ${
                                    b.align === 'center' ? 'text-center' : 'text-left'
                                  }`}
                                >
                                  {adaptTemplateText(b.headingText)}
                                </h4>
                              );
                            }
                            if (b.type === 'PARAGRAPH') {
                              return (
                                <p
                                  key={b.id}
                                  className={`text-[11px] text-velaza-600 dark:text-neutral-300 line-clamp-3 ${
                                    b.align === 'center' ? 'text-center' : 'text-left'
                                  }`}
                                >
                                  {adaptTemplateText(b.bodyText)}
                                </p>
                              );
                            }
                            if (b.type === 'PHOTO' && b.imageUrl) {
                              return (
                                <div
                                  key={b.id}
                                  className="w-full h-24 rounded-xl overflow-hidden bg-velaza-100 dark:bg-neutral-800"
                                >
                                  <img
                                    src={b.imageUrl}
                                    alt={b.headingText || 'Preview'}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              );
                            }
                            if (b.type === 'CAROUSEL') {
                              const slides = b.carouselSlides || [];
                              return (
                                <div key={b.id} className="grid grid-cols-3 gap-1.5">
                                  {slides.slice(0, 3).map((sl, i) => (
                                    <div
                                      key={i}
                                      className="h-20 rounded-lg overflow-hidden bg-velaza-100 dark:bg-neutral-800 relative"
                                    >
                                      <img
                                        src={sl.imageUrl}
                                        alt={sl.caption || ''}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                            if (b.type === 'COLUMNS') {
                              return (
                                <div
                                  key={b.id}
                                  className={`grid gap-2 ${
                                    (b.columnsData?.length || 2) >= 3
                                      ? 'grid-cols-3'
                                      : 'grid-cols-2'
                                  }`}
                                >
                                  {(b.columnsData || []).map((col, idx) => (
                                    <div
                                      key={idx}
                                      className="p-2 rounded-lg bg-velaza-50 dark:bg-neutral-800/70 border border-velaza-200/70 dark:border-neutral-700"
                                    >
                                      <p className="font-extrabold text-[10px] text-velaza-900 dark:text-white truncate">
                                        {adaptTemplateText(col.title)}
                                      </p>
                                      <p className="text-[9.5px] text-velaza-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                                        {adaptTemplateText(col.text)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                            if (b.type === 'TIMER') {
                              return (
                                <div
                                  key={b.id}
                                  className="px-3 py-2 rounded-xl bg-velaza-900 dark:bg-emerald-950 text-white text-center"
                                >
                                  <p className="text-[9px] uppercase tracking-wider opacity-80">
                                    {b.countdownLabel}
                                  </p>
                                  <p className="text-xs font-mono font-black tracking-wider mt-0.5">
                                    {b.countdownTarget}
                                  </p>
                                </div>
                              );
                            }
                            if (b.type === 'TABLE') {
                              return (
                                <div
                                  key={b.id}
                                  className="rounded-lg border border-velaza-200 dark:border-neutral-700 overflow-hidden text-[9.5px]"
                                >
                                  {(b.tableRows || []).slice(0, 3).map((row, rIdx) => (
                                    <div
                                      key={rIdx}
                                      className={`grid grid-cols-3 gap-1 px-2 py-1 ${
                                        rIdx === 0
                                          ? 'bg-velaza-100 dark:bg-neutral-800 font-bold'
                                          : 'border-t border-velaza-100 dark:border-neutral-800'
                                      }`}
                                    >
                                      {row.slice(0, 3).map((cell, cIdx) => (
                                        <span key={cIdx} className="truncate">
                                          {cell}
                                        </span>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                            if (b.type === 'BUTTON') {
                              return (
                                <div key={b.id} className="text-center pt-1">
                                  <span className="inline-block px-4 py-1.5 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[10px] font-extrabold">
                                    {b.buttonLabel || 'Action'}
                                  </span>
                                </div>
                              );
                            }
                            if (b.type === 'DIVIDER') {
                              return (
                                <hr
                                  key={b.id}
                                  className="border-velaza-200 dark:border-neutral-800"
                                />
                              );
                            }
                            return null;
                          })}
                        </div>

                        <div className="px-4 py-3 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-900 flex items-center justify-between gap-2 shrink-0">
                          <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 truncate">
                            {previewTpl.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              handleLoadTemplate(previewTpl);
                              setIsTemplateGalleryOpen(false);
                              setIsMobilePaletteOpen(false);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer shrink-0"
                          >
                            Use Template
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}

      {/* Full-Screen Email Preview & Print Modal — Portaled to document.body so it is 100% full-screen and scrollable */}
      {isFullScreenPreviewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[230] h-[100dvh] bg-white sm:bg-velaza-100 dark:bg-neutral-950 flex flex-col overflow-hidden safe-top safe-bottom safe-x">
            {/* Full-Screen Preview Top Bar — Clean Single-Row Header on Mobile & Desktop */}
            <div className="px-3 sm:px-6 py-2.5 glass-bar border-b border-velaza-200 dark:border-neutral-800 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-emerald-400">
                    Full-Screen Email Preview
                  </p>
                  <h4 className="text-xs sm:text-base font-black text-velaza-900 dark:text-white truncate">
                    {subject || 'Email Preview'}
                  </h4>
                </div>

                {/* Aligned Single-Row Controls: Zoom (Desktop) + Desktop/Mobile Switch + Print + Close X */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-nowrap">
                  {/* Zoom Controls (Desktop / Tablet only so mobile header stays crisp single-row) */}
                  <div className="hidden md:inline-flex h-9 items-center gap-1 bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 px-1.5 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setDesktopPreviewZoom(z => Math.max(45, z - 15))
                      }
                      title="Zoom Out"
                      className="w-6 h-6 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-black text-velaza-800 dark:text-white flex items-center justify-center cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDesktopPreviewZoom(z => (z === 100 ? 70 : 100))
                      }
                      title="Toggle 100% / Fit"
                      className="px-1.5 text-[11px] font-mono font-bold text-velaza-800 dark:text-neutral-200 tabular-nums cursor-pointer"
                    >
                      {desktopPreviewZoom}%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDesktopPreviewZoom(z => Math.min(140, z + 15))
                      }
                      title="Zoom In"
                      className="w-6 h-6 rounded-lg bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-black text-velaza-800 dark:text-white flex items-center justify-center cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {/* Smooth Desktop / Mobile Switcher */}
                  <div className="h-9 inline-flex items-center bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDevice('DESKTOP');
                        setDesktopPreviewZoom(computeFitDesktopZoom());
                      }}
                      title="Desktop View"
                      className={`h-7 px-2 sm:px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all duration-200 cursor-pointer ${
                        previewDevice === 'DESKTOP'
                          ? 'bg-velaza-800 dark:bg-brand-600 text-white shadow-2xs'
                          : 'text-velaza-600 dark:text-neutral-400'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDevice('MOBILE');
                        setDesktopPreviewZoom(100);
                      }}
                      title="Mobile View"
                      className={`h-7 px-2 sm:px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-all duration-200 cursor-pointer ${
                        previewDevice === 'MOBILE'
                          ? 'bg-velaza-800 dark:bg-brand-600 text-white shadow-2xs'
                          : 'text-velaza-600 dark:text-neutral-400'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Mobile</span>
                    </button>
                  </div>

                  {/* Print Button */}
                  <button
                    type="button"
                    onClick={handlePrintEmail}
                    title="Print Email"
                    className="h-9 px-2.5 sm:px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-brand-600 dark:hover:bg-brand-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Print</span>
                  </button>

                  {/* Close X */}
                  <button
                    type="button"
                    onClick={() => setIsFullScreenPreviewOpen(false)}
                    title="Close Preview"
                    aria-label="Close Preview"
                    className="h-9 w-9 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-700 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Full-Screen Scrollable Preview Body — Auto-Fitted on Mobile First Open, Framed on Desktop */}
            <div
              className={`flex-1 overflow-y-auto overflow-x-hidden flex justify-center items-start ${
                previewDevice === 'MOBILE'
                  ? 'p-0 sm:p-8 bg-white sm:bg-velaza-100/80 dark:bg-neutral-900 sm:dark:bg-neutral-950'
                  : 'p-3 sm:p-8 bg-velaza-100/80 dark:bg-neutral-950'
              }`}
            >
              <div
                style={
                  previewDevice === 'DESKTOP'
                    ? {
                        width: `${Math.round(680 * (desktopPreviewZoom / 100))}px`,
                        height:
                          previewInnerHeight && desktopPreviewZoom !== 100
                            ? `${Math.ceil(previewInnerHeight * (desktopPreviewZoom / 100))}px`
                            : undefined,
                        position: 'relative',
                        flexShrink: 0,
                      }
                    : { width: '100%', maxWidth: '390px' }
                }
              >
                <div
                  ref={previewInnerRef}
                  style={
                    previewDevice === 'DESKTOP'
                      ? {
                          width: '680px',
                          transform:
                            desktopPreviewZoom !== 100
                              ? `scale(${desktopPreviewZoom / 100})`
                              : undefined,
                          transformOrigin: 'top left',
                        }
                      : undefined
                  }
                  className={`bg-white dark:bg-neutral-900 overflow-hidden h-fit ${
                    previewDevice === 'MOBILE'
                      ? 'w-full sm:max-w-[390px] border-0 sm:border border-velaza-200 dark:border-neutral-800 rounded-none sm:rounded-2xl sm:shadow-xl'
                      : 'w-[680px] border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-xl'
                  }`}
                >
                  <div className="px-6 py-5 bg-velaza-800 dark:bg-brand-700 text-white text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">
                    Official Church Communication
                  </p>
                  <h2 className="text-lg font-black tracking-tight mt-0.5">
                    {churchName}
                  </h2>
                </div>

                <div className="p-6 space-y-4">
                  {blocks.map(block => {
                    const alignClass =
                      block.align === 'center'
                        ? 'text-center'
                        : block.align === 'right'
                          ? 'text-right'
                          : 'text-left';
                    return (
                      <div key={block.id} className={alignClass}>
                        {block.type === 'HEADING' && (
                          <h3 className="text-base sm:text-lg font-black text-velaza-900 dark:text-white">
                            {block.headingText}
                          </h3>
                        )}
                        {block.type === 'PARAGRAPH' && (
                          <div
                            className="text-xs sm:text-sm text-velaza-800 dark:text-neutral-200 leading-relaxed whitespace-pre-line"
                            dangerouslySetInnerHTML={{
                              __html: normalizeValueToHtml(block.bodyText || ''),
                            }}
                          />
                        )}
                        {block.type === 'PHOTO' && block.imageUrl && (
                          <div className="rounded-xl overflow-hidden bg-velaza-100/40 dark:bg-neutral-950">
                            <img
                              src={block.imageUrl}
                              alt={block.headingText || 'Photo'}
                              className={
                                block.imageFit === 'cover'
                                  ? 'w-full max-h-64 object-cover block'
                                  : 'w-full h-auto object-contain block'
                              }
                            />
                          </div>
                        )}
                        {block.type === 'CAROUSEL' &&
                          (block.carouselImages || []).length > 0 && (
                            <div
                              className={`grid gap-2.5 ${
                                previewDevice === 'MOBILE'
                                  ? 'grid-cols-1'
                                  : 'grid-cols-2'
                              }`}
                            >
                              {(block.carouselImages || []).map((sl, idx) => (
                                <div
                                  key={idx}
                                  className="relative rounded-xl overflow-hidden bg-velaza-100/60 dark:bg-neutral-950"
                                >
                                  <img
                                    src={sl.url}
                                    alt={sl.caption}
                                    className={`w-full ${
                                      block.imageFit === 'contain'
                                        ? 'max-h-56 object-contain'
                                        : 'h-40 object-cover'
                                    }`}
                                  />
                                  {sl.caption?.trim() && (
                                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pt-7 pb-2.5">
                                      <p
                                        className={`text-[11px] font-bold text-white ${
                                          block.captionPosition === 'bottom-right'
                                            ? 'text-right'
                                            : 'text-left'
                                        }`}
                                      >
                                        {sl.caption}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        {block.type === 'BUTTON' && (
                          <div className="py-1">
                            <a
                              href={block.buttonUrl || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block px-5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                            >
                              {block.buttonLabel || 'Button'}
                            </a>
                          </div>
                        )}
                        {block.type === 'COLUMNS' && (
                          <div
                            className={`grid gap-3 ${
                              previewDevice === 'MOBILE' ||
                              block.rowLayout === '100'
                                ? 'grid-cols-1'
                                : block.rowLayout === '33_33_33'
                                  ? 'grid-cols-3'
                                  : block.rowLayout === '25_25_25_25'
                                    ? 'grid-cols-4'
                                    : 'grid-cols-2'
                            }`}
                          >
                            {(block.columnsData || []).map((col, cIdx) => (
                              <div
                                key={cIdx}
                                className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/70 dark:border-neutral-800 text-left space-y-1"
                              >
                                <p className="text-xs font-black text-velaza-900 dark:text-white">
                                  {col.title}
                                </p>
                                <p className="text-[11px] text-velaza-600 dark:text-neutral-300 whitespace-pre-line">
                                  {col.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        {block.type === 'DIVIDER' && (
                          <hr className="border-t-2 border-velaza-200 dark:border-neutral-700 my-2" />
                        )}
                        {block.type === 'TIMER' && (
                          <div className="p-4 rounded-xl bg-velaza-50/90 dark:bg-emerald-950/25 border border-velaza-200 dark:border-emerald-500/30 text-center space-y-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-700 dark:text-emerald-300">
                              {block.countdownLabel}
                            </p>
                            {(() => {
                              const linkedEvt = block.countdownEventId
                                ? activeChurchEvents.find(
                                    e => e.id === block.countdownEventId
                                  )
                                : undefined;
                              if (linkedEvt) {
                                const st = getEventCountdownState(linkedEvt, countdownNow);
                                if (st.status !== 'UPCOMING') {
                                  return (
                                    <p className="text-sm font-black uppercase tracking-wider text-velaza-900 dark:text-white">
                                      {st.statusLabel}
                                    </p>
                                  );
                                }
                                return (
                                  <div className="inline-flex items-center justify-center gap-1.5">
                                    {[
                                      { val: st.days, lbl: 'Days' },
                                      { val: st.hours, lbl: 'Hrs' },
                                      { val: st.mins, lbl: 'Mins' },
                                      { val: st.secs, lbl: 'Secs' },
                                    ].map((u, i) => (
                                      <React.Fragment key={u.lbl}>
                                        <div className="min-w-[46px] px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700">
                                          <span className="block font-mono text-base font-black text-velaza-900 dark:text-white tabular-nums leading-none">
                                            {u.val}
                                          </span>
                                          <span className="block text-[9px] font-bold uppercase text-velaza-500 mt-0.5">
                                            {u.lbl}
                                          </span>
                                        </div>
                                        {i < 3 && (
                                          <span className="font-mono font-black text-velaza-400">:</span>
                                        )}
                                      </React.Fragment>
                                    ))}
                                  </div>
                                );
                              }
                              const manual = getManualCountdownParts(block);
                              return (
                                <div className="inline-flex items-center justify-center gap-1.5">
                                  {[
                                    { val: (manual.days || '00').padStart(2, '0'), lbl: 'Days' },
                                    { val: (manual.hours || '00').padStart(2, '0'), lbl: 'Hrs' },
                                    { val: (manual.mins || '00').padStart(2, '0'), lbl: 'Mins' },
                                    { val: (manual.secs || '00').padStart(2, '0'), lbl: 'Secs' },
                                  ].map((u, i) => (
                                    <React.Fragment key={u.lbl}>
                                      <div className="min-w-[46px] px-2 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700">
                                        <span className="block font-mono text-base font-black text-velaza-900 dark:text-white tabular-nums leading-none">
                                          {u.val}
                                        </span>
                                        <span className="block text-[9px] font-bold uppercase text-velaza-500 mt-0.5">
                                          {u.lbl}
                                        </span>
                                      </div>
                                      {i < 3 && (
                                        <span className="font-mono font-black text-velaza-400">:</span>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </div>
                              );
                            })()}
                          </div>
                        )}
                        {block.type === 'EVENT' &&
                          (() => {
                            const evt =
                              activeChurchEvents.find(
                                e => e.id === block.eventId
                              ) || activeChurchEvents[0];
                            if (!evt) return null;
                            return (
                              <div className="rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-left shadow-xs">
                                {!block.eventHidePhoto && evt.posterUrl && (
                                  <div className="w-full bg-velaza-50/70 dark:bg-neutral-950">
                                    <img
                                      src={evt.posterUrl}
                                      alt={evt.title}
                                      className="w-full h-auto object-contain block"
                                    />
                                  </div>
                                )}
                                <div className="p-4 sm:p-5 space-y-3.5">
                                  <h4 className="text-base sm:text-lg font-black tracking-tight text-velaza-900 dark:text-white leading-snug">
                                    {evt.title}
                                  </h4>

                                  {(!block.eventHideDate ||
                                    (!block.eventHideLocation &&
                                      (evt.location ||
                                        evt.allocatedRoomName))) && (
                                    <div
                                      className={`grid gap-2.5 ${
                                        previewDevice === 'MOBILE'
                                          ? 'grid-cols-1'
                                          : 'grid-cols-1 sm:grid-cols-2'
                                      }`}
                                    >
                                      {!block.eventHideDate && (
                                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                                          <div className="w-9 h-9 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                            <Calendar className="w-4 h-4" />
                                          </div>
                                          <div className="min-w-0">
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                              Date &amp; Time
                                            </span>
                                            <span className="block text-sm font-extrabold text-velaza-900 dark:text-white tabular-nums leading-snug">
                                              {formatAppDate(evt.date)}
                                            </span>
                                            {(evt.startTime || evt.endTime) && (
                                              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                                                <Clock className="w-3 h-3 shrink-0" />
                                                <span>
                                                  {evt.startTime || ''}
                                                  {evt.endTime
                                                    ? ` – ${evt.endTime}`
                                                    : ''}
                                                </span>
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      )}

                                      {!block.eventHideLocation &&
                                        (evt.location ||
                                          evt.allocatedRoomName) && (
                                          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                                            <div className="w-9 h-9 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                              <MapPin className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0">
                                              <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                                Location
                                              </span>
                                              <span className="block text-sm font-extrabold text-velaza-900 dark:text-white leading-snug">
                                                {evt.location ||
                                                  evt.allocatedRoomName}
                                              </span>
                                            </div>
                                          </div>
                                        )}
                                    </div>
                                  )}

                                  {!block.eventHideDescription &&
                                    evt.description && (
                                      <p className="text-xs sm:text-sm text-velaza-700 dark:text-neutral-300 leading-relaxed pt-1 border-t border-velaza-100 dark:border-neutral-800">
                                        {evt.description}
                                      </p>
                                    )}
                                </div>
                              </div>
                            );
                          })()}
                        {block.type === 'VIDEO' && (
                          <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-950 border border-velaza-200 dark:border-neutral-800 text-center space-y-1">
                            <Video className="w-5 h-5 text-emerald-600 mx-auto" />
                            <p className="text-xs font-bold text-velaza-900 dark:text-white">
                              {block.headingText}
                            </p>
                            {block.videoUrl && (
                              <a
                                href={block.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-emerald-600 underline break-all"
                              >
                                {block.videoUrl}
                              </a>
                            )}
                          </div>
                        )}
                        {block.type === 'TABLE' && (
                          <div className="overflow-x-auto">
                            <table className="w-full text-xs border-collapse">
                              <tbody>
                                {(block.tableRows || []).map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx === 0
                                        ? 'bg-velaza-100 dark:bg-neutral-800 font-bold'
                                        : 'border-t border-velaza-100 dark:border-neutral-800'
                                    }
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className="p-2 text-velaza-900 dark:text-white"
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                        {block.type === 'SOCIAL' && (
                          <div className="flex flex-wrap items-center justify-center gap-3 py-2.5">
                            {(
                              [
                                {
                                  key: 'facebook' as const,
                                  label: 'Facebook',
                                  url: block.socialLinks?.facebook,
                                },
                                {
                                  key: 'youtube' as const,
                                  label: 'YouTube',
                                  url: block.socialLinks?.youtube,
                                },
                                {
                                  key: 'instagram' as const,
                                  label: 'Instagram',
                                  url: block.socialLinks?.instagram,
                                },
                                {
                                  key: 'x' as const,
                                  label: 'X',
                                  url: block.socialLinks?.x,
                                },
                                {
                                  key: 'whatsapp' as const,
                                  label: 'WhatsApp',
                                  url: block.socialLinks?.whatsapp,
                                },
                                {
                                  key: 'website' as const,
                                  label: 'Website',
                                  url: block.socialLinks?.website,
                                },
                              ]
                            )
                              .filter(soc => !block.socialLinksHidden?.[soc.key])
                              .map(soc => (
                                <a
                                  key={soc.label}
                                  href={soc.url || '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={soc.label}
                                  title={soc.label}
                                  className="inline-flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-velaza-500"
                                >
                                  <SocialBrandIcon platform={soc.key} size="md" />
                                </a>
                              ))}
                          </div>
                        )}
                        {block.type === 'HTML' && block.htmlContent && (
                          <div
                            dangerouslySetInnerHTML={{
                              __html: block.htmlContent,
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="px-6 py-3 bg-velaza-50 dark:bg-neutral-950 border-t border-velaza-100 dark:border-neutral-800 text-center text-[11px] text-velaza-500 dark:text-neutral-400">
                  Sent by {churchName} • Reply-To:{' '}
                  {headerConfig.fromEmail || replyToEmail || 'Church Office'}
                </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
export default EmailDesignerBuilder;
