import React, { useRef } from 'react';
import { Image as ImageIcon, FileText, Paperclip, X, Download } from 'lucide-react';
import { ComposerAttachment } from '../types';

interface ComposerAttachmentsBarProps {
  attachments: ComposerAttachment[];
  onChange: (next: ComposerAttachment[]) => void;
  compact?: boolean;
}

export const formatAttachmentListForBody = (
  bodyOrAttachments: string | ComposerAttachment[],
  maybeAttachments?: ComposerAttachment[]
): string => {
  if (Array.isArray(bodyOrAttachments)) {
    const attachments = bodyOrAttachments;
    if (!attachments || attachments.length === 0) return '';
    const attachmentLines = attachments
      .map(a => `📎 [${a.type === 'PDF' ? 'PDF' : 'Photo'}] ${a.name}`)
      .join('\n');
    return `\n\nAttachments:\n${attachmentLines}`;
  }
  const body = bodyOrAttachments || '';
  const attachments = maybeAttachments || [];
  if (!attachments || attachments.length === 0) return body;
  const attachmentLines = attachments
    .map(a => `📎 [${a.type === 'PDF' ? 'PDF' : 'Photo'}] ${a.name}`)
    .join('\n');
  return `${body.trim()}\n\nAttachments:\n${attachmentLines}`;
};

export const ComposerAttachmentsBar: React.FC<ComposerAttachmentsBarProps> = ({
  attachments,
  onChange,
  compact = false,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelected = (
    e: React.ChangeEvent<HTMLInputElement>,
    forceType?: 'IMAGE' | 'PDF'
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    Array.from(fileList).forEach(file => {
      const isPdf =
        forceType === 'PDF' ||
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const item: ComposerAttachment = {
            id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            type: isPdf ? 'PDF' : 'IMAGE',
            mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
            size: file.size,
            dataUrl: reader.result,
          };
          onChange([...attachments, item]);
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/70 dark:bg-neutral-900/70 px-3 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-velaza-500 dark:text-neutral-400 mr-1">
            <Paperclip className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400" />
            <span>Attachments</span>
          </span>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={e => handleFilesSelected(e, 'IMAGE')}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            title="Upload Photo"
            aria-label="Upload Photo"
            className={`${
              compact ? 'h-7 px-2' : 'h-8 px-2.5'
            } rounded-[9px] bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-100 hover:border-velaza-600 dark:hover:border-emerald-500 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer`}
          >
            <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Photo</span>
          </button>

          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={e => handleFilesSelected(e, 'PDF')}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            title="Upload PDF File"
            aria-label="Upload PDF File"
            className={`${
              compact ? 'h-7 px-2' : 'h-8 px-2.5'
            } rounded-[9px] bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-100 hover:border-velaza-600 dark:hover:border-emerald-500 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer`}
          >
            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>PDF</span>
          </button>
        </div>

        {attachments.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            Clear ({attachments.length})
          </button>
        )}
      </div>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-0.5">
          {attachments.map(att => (
            <div
              key={att.id}
              className="group relative flex items-center gap-2 pl-2 pr-2 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 max-w-xs"
            >
              {att.type === 'IMAGE' ? (
                <img
                  src={att.dataUrl}
                  alt={att.name}
                  className="w-8 h-8 rounded-lg object-cover border border-velaza-200 dark:border-neutral-700 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-velaza-900 dark:text-white truncate">
                  {att.name}
                </p>
                <p className="text-[10px] text-velaza-500 dark:text-neutral-400 font-mono tabular-nums">
                  {att.type} · {formatSize(att.size)}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={att.dataUrl}
                  download={att.name}
                  title="Download attachment"
                  className="p-1 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-800 dark:hover:text-emerald-400 hover:bg-velaza-100 dark:hover:bg-neutral-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => onChange(attachments.filter(a => a.id !== att.id))}
                  title="Remove attachment"
                  className="p-1 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
