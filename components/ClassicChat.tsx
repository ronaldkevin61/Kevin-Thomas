import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AtSign,
  Paperclip,
  ArrowUp,
  ArrowDown,
  Mic,
  MicOff,
  Square,
  Check,
  CheckCheck,
  AlertCircle,
  Clock,
  X,
  FileText,
  Reply,
  ThumbsUp,
  ThumbsDown,
  SmilePlus,
  Trash2,
  Plus,
} from 'lucide-react';
import { ClassicAvatar } from './StandardUIControls';

export type ClassicChatDeliveryStatus =
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed';

export interface ClassicChatAttachmentItem {
  id: string;
  name: string;
  type: 'image' | 'file';
  url?: string;
  sizeLabel?: string;
}

export interface ClassicChatMentionOption {
  id: string;
  name: string;
  roleLabel?: string;
  photoUrl?: string;
}

export interface ClassicChatReaction {
  emoji: string;
  count: number;
  userIds: string[];
}

export interface ClassicChatBubbleMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderPhotoUrl?: string;
  text: string;
  timestamp: string;
  createdAt?: number;
  isOwn: boolean;
  isSystem?: boolean;
  systemVariant?: 'default' | 'divider' | 'icon';
  systemIcon?: React.ReactNode;
  status?: ClassicChatDeliveryStatus;
  attachments?: ClassicChatAttachmentItem[];
  reactions?: ClassicChatReaction[];
  replyToSender?: string;
  replyToPreview?: string;
  ghost?: boolean;
  customContent?: React.ReactNode;
}

/* ============================================================================
 * 1. ChatSystemMessage (default / divider / icon)
 * ============================================================================ */
export const ClassicChatSystemMessage: React.FC<{
  text: string;
  variant?: 'default' | 'divider' | 'icon';
  icon?: React.ReactNode;
}> = ({ text, variant = 'default', icon }) => {
  if (variant === 'divider') {
    return (
      <div className="my-3 flex items-center gap-3 px-2 select-none">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-velaza-200 dark:bg-neutral-800"
        />
        <span className="text-[11px] font-medium text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
          {text}
        </span>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-velaza-200 dark:bg-neutral-800"
        />
      </div>
    );
  }

  return (
    <div className="my-2 flex justify-center px-3 select-none">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-velaza-600 dark:text-neutral-400 bg-velaza-100/70 dark:bg-neutral-800/70">
        {variant === 'icon' && icon && (
          <span className="shrink-0 opacity-80">{icon}</span>
        )}
        <span>{text}</span>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. ChatTokenizedText (Inline @mentions & #tags pill rendering)
 * ============================================================================ */
const TAG_PALETTE = [
  'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'bg-purple-500/15 text-purple-700 dark:text-purple-300',
];

const getTagClasses = (token: string, isOwn?: boolean) => {
  if (isOwn) {
    return 'bg-white/20 text-white';
  }
  let hash = 0;
  for (let i = 0; i < token.length; i++) {
    hash = (hash * 31 + token.charCodeAt(i)) | 0;
  }
  return TAG_PALETTE[Math.abs(hash) % TAG_PALETTE.length];
};

export const ClassicChatTokenizedText: React.FC<{
  text: string;
  isOwn?: boolean;
  onTokenClick?: (token: string, kind: 'mention' | 'tag') => void;
}> = ({ text, isOwn = false, onTokenClick }) => {
  const parts = useMemo(() => {
    const regex = /(@[A-Za-z0-9_.-]+|#[A-Za-z0-9_.-]+)/g;
    const out: { value: string; kind: 'text' | 'mention' | 'tag' }[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out.push({ value: text.slice(lastIndex, match.index), kind: 'text' });
      }
      const token = match[0];
      out.push({
        value: token,
        kind: token.startsWith('@') ? 'mention' : 'tag',
      });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      out.push({ value: text.slice(lastIndex), kind: 'text' });
    }
    return out;
  }, [text]);

  return (
    <span className="whitespace-pre-wrap break-words">
      {parts.map((part, idx) => {
        if (part.kind === 'text') {
          return <React.Fragment key={idx}>{part.value}</React.Fragment>;
        }
        const pillCls =
          part.kind === 'mention'
            ? isOwn
              ? 'bg-white/22 text-white'
              : 'bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-300'
            : getTagClasses(part.value, isOwn);
        return (
          <span
            key={idx}
            onClick={
              onTokenClick
                ? e => {
                    e.stopPropagation();
                    onTokenClick(part.value, part.kind as 'mention' | 'tag');
                  }
                : undefined
            }
            className={`inline-block px-1.5 py-0.25 mx-0.5 rounded-full text-[12px] font-semibold leading-tight ${pillCls} ${
              onTokenClick ? 'cursor-pointer hover:opacity-85' : ''
            }`}
          >
            {part.value}
          </span>
        );
      })}
    </span>
  );
};

/* ============================================================================
 * 3. Delivery Status Indicator
 * ============================================================================ */
const DeliveryReceiptIcon: React.FC<{
  status?: ClassicChatDeliveryStatus;
}> = ({ status }) => {
  if (!status) return null;
  if (status === 'sending') {
    return <Clock className="w-3 h-3 opacity-65" aria-label="Sending" />;
  }
  if (status === 'sent') {
    return <Check className="w-3 h-3 opacity-75" aria-label="Sent" />;
  }
  if (status === 'delivered') {
    return (
      <CheckCheck className="w-3 h-3 opacity-75" aria-label="Delivered" />
    );
  }
  if (status === 'read') {
    return (
      <CheckCheck
        className="w-3 h-3 text-emerald-500 dark:text-emerald-400"
        aria-label="Read"
      />
    );
  }
  return (
    <AlertCircle className="w-3 h-3 text-red-500" aria-label="Failed to send" />
  );
};

/* ============================================================================
 * 4. Grouped Chat Message List
 * ============================================================================ */
const QUICK_REACTIONS = ['👍', '❤️', '🙏', '🎉', '👎'];

export interface ClassicChatMessageListProps {
  messages: ClassicChatBubbleMessage[];
  currentUserId: string;
  onReact?: (messageId: string, emoji: string) => void;
  onReply?: (message: ClassicChatBubbleMessage) => void;
  onDeleteMessage?: (messageId: string) => void;
  onAttachmentClick?: (att: ClassicChatAttachmentItem) => void;
  emptyState?: React.ReactNode;
}

export const ClassicChatMessageList: React.FC<ClassicChatMessageListProps> = ({
  messages,
  currentUserId,
  onReact,
  onReply,
  onDeleteMessage,
  onAttachmentClick,
  emptyState,
}) => {
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeActionMsgId) return;
    const close = () => setActiveActionMsgId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveActionMsgId(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [activeActionMsgId]);

  const startLongPress = (msgId: string) => {
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      setActiveActionMsgId(msgId);
    }, 420);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  if (messages.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className="space-y-1 px-1">
      {messages.map((msg, idx) => {
        if (msg.isSystem) {
          return (
            <ClassicChatSystemMessage
              key={msg.id}
              text={msg.text}
              variant={msg.systemVariant || 'default'}
              icon={msg.systemIcon}
            />
          );
        }

        const prev = idx > 0 ? messages[idx - 1] : null;
        const next = idx < messages.length - 1 ? messages[idx + 1] : null;
        const sameAsPrev =
          Boolean(prev) &&
          !prev!.isSystem &&
          prev!.senderId === msg.senderId &&
          prev!.isOwn === msg.isOwn;
        const sameAsNext =
          Boolean(next) &&
          !next!.isSystem &&
          next!.senderId === msg.senderId &&
          next!.isOwn === msg.isOwn;

        const isFirstInGroup = !sameAsPrev;
        const isLastInGroup = !sameAsNext;
        const showActionTray = activeActionMsgId === msg.id;

        const radiusCls = msg.isOwn
          ? `${isFirstInGroup ? 'rounded-tr-2xl' : 'rounded-tr-md'} rounded-br-md rounded-l-2xl`
          : `${isFirstInGroup ? 'rounded-tl-2xl' : 'rounded-tl-md'} rounded-bl-md rounded-r-2xl`;

        const hasReactions = Boolean(msg.reactions && msg.reactions.length > 0);
        const totalReactionCount = (msg.reactions || []).reduce(
          (sum, r) => sum + r.count,
          0
        );

        return (
          <div
            key={msg.id}
            className={`group flex flex-col ${
              msg.isOwn ? 'items-end' : 'items-start'
            } ${isFirstInGroup && idx > 0 ? 'mt-3' : 'mt-0.5'}`}
          >
            {/* Incoming Sender Header */}
            {!msg.isOwn && isFirstInGroup && (
              <div className="flex items-center gap-2 mb-1 pl-1">
                <ClassicAvatar
                  src={msg.senderPhotoUrl}
                  name={msg.senderName}
                  size="sm"
                  className="!w-5 !h-5 !text-[9px]"
                />
                <span className="text-[11px] font-semibold text-velaza-600 dark:text-neutral-300">
                  {msg.senderName}
                </span>
              </div>
            )}

            <div
              className={`relative flex items-end gap-1.5 max-w-[85%] sm:max-w-[74%] ${
                msg.isOwn ? 'flex-row-reverse' : 'flex-row'
              } ${hasReactions ? 'mb-3' : ''}`}
              onTouchStart={() => startLongPress(msg.id)}
              onTouchEnd={cancelLongPress}
              onTouchMove={cancelLongPress}
              onContextMenu={e => {
                if (onReact || onReply) {
                  e.preventDefault();
                  setActiveActionMsgId(msg.id);
                }
              }}
            >
              {/* Bubble */}
              <div
                onDoubleClick={() => {
                  if (onReact) onReact(msg.id, '👍');
                }}
                className={`relative text-[13px] leading-relaxed transition-shadow ${radiusCls} ${
                  msg.ghost
                    ? 'bg-transparent p-0 text-velaza-900 dark:text-white'
                    : msg.isOwn
                    ? 'px-3 py-2 bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                    : 'px-3 py-2 bg-velaza-100/80 dark:bg-neutral-800 text-velaza-900 dark:text-neutral-100'
                }`}
              >
                {/* Quoted Reply Context */}
                {msg.replyToPreview && (
                  <div
                    className={`mb-1.5 px-2.5 py-1.5 rounded-xl border-l-2 text-[11px] leading-snug ${
                      msg.isOwn
                        ? 'bg-white/12 border-white/60 text-white/90'
                        : 'bg-white/70 dark:bg-neutral-900/60 border-velaza-700 dark:border-emerald-500 text-velaza-600 dark:text-neutral-300'
                    }`}
                  >
                    {msg.replyToSender && (
                      <div className="font-semibold text-[10.5px] opacity-85 mb-0.5">
                        {msg.replyToSender}
                      </div>
                    )}
                    <div className="line-clamp-2 opacity-85">
                      {msg.replyToPreview}
                    </div>
                  </div>
                )}

                {/* Attachments */}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-1.5 space-y-1.5">
                    {msg.attachments.some(a => a.type === 'image' && a.url) && (
                      <div className="grid grid-cols-2 gap-1.5">
                        {msg.attachments
                          .filter(a => a.type === 'image' && a.url)
                          .map(img => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => onAttachmentClick?.(img)}
                              className="rounded-xl overflow-hidden border border-black/10 dark:border-white/15 block cursor-pointer"
                            >
                              <img
                                src={img.url}
                                alt={img.name}
                                className="w-full max-h-40 object-cover"
                              />
                            </button>
                          ))}
                      </div>
                    )}
                    {msg.attachments
                      .filter(a => a.type !== 'image' || !a.url)
                      .map(file => (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => onAttachmentClick?.(file)}
                          className={`w-full px-2.5 py-1.5 rounded-xl border flex items-center gap-2 text-left text-[11.5px] font-medium cursor-pointer transition-colors ${
                            msg.isOwn
                              ? 'bg-white/15 border-white/20 text-white hover:bg-white/20'
                              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0 opacity-80" />
                          <span className="truncate flex-1">{file.name}</span>
                          {file.sizeLabel && (
                            <span className="text-[10px] opacity-70 shrink-0 tabular-nums">
                              {file.sizeLabel}
                            </span>
                          )}
                        </button>
                      ))}
                  </div>
                )}

                {msg.text && (
                  <ClassicChatTokenizedText text={msg.text} isOwn={msg.isOwn && !msg.ghost} />
                )}

                {msg.customContent && (
                  <div className={msg.text ? 'mt-2' : ''}>{msg.customContent}</div>
                )}

                {/* Bottom-Corner Reaction Capsule */}
                {hasReactions && (
                  <div
                    onMouseDown={e => e.stopPropagation()}
                    className={`absolute -bottom-3 ${
                      msg.isOwn ? 'right-2' : 'left-2'
                    } z-10 inline-flex items-center gap-1`}
                  >
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setActiveActionMsgId(prevId =>
                          prevId === msg.id ? null : msg.id
                        );
                      }}
                      onDoubleClick={e => {
                        e.stopPropagation();
                        const firstReaction = msg.reactions?.[0];
                        if (firstReaction) {
                          onReact?.(msg.id, firstReaction.emoji);
                        }
                      }}
                      title="Click to view or pick reactions · Double-click to toggle"
                      className={`h-[22px] px-1.5 rounded-full bg-white dark:bg-neutral-900 border shadow-sm inline-flex items-center gap-1 text-[11px] leading-none cursor-pointer hover:brightness-95 transition-all select-none ${
                        (msg.reactions || []).some(r => r.userIds.includes(currentUserId))
                          ? 'border-velaza-700 dark:border-emerald-500'
                          : 'border-velaza-200 dark:border-neutral-700'
                      }`}
                    >
                      {msg.reactions!.slice(0, 3).map(r => (
                        <span key={r.emoji} className="leading-none">
                          {r.emoji}
                        </span>
                      ))}
                      {totalReactionCount > 1 && (
                        <span className="font-semibold text-[10px] text-velaza-600 dark:text-neutral-300 tabular-nums pr-0.5">
                          {totalReactionCount}
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Action Trigger */}
              {(onReact || onReply || (msg.isOwn && onDeleteMessage)) && (
                <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0 pb-1">
                  {onReact && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setActiveActionMsgId(prevId =>
                          prevId === msg.id ? null : msg.id
                        );
                      }}
                      aria-label="React to message"
                      className="w-6 h-6 rounded-full text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center cursor-pointer"
                    >
                      <SmilePlus className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onReply && (
                    <button
                      type="button"
                      onClick={() => onReply(msg)}
                      aria-label="Reply to message"
                      className="w-6 h-6 rounded-full text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Floating Quick Reaction Tray */}
              <AnimatePresence>
                {showActionTray && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: 4 }}
                    transition={{ duration: 0.12 }}
                    onMouseDown={e => e.stopPropagation()}
                    className={`absolute bottom-full mb-1.5 ${
                      msg.isOwn ? 'right-0' : 'left-0'
                    } z-30 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-1.5 flex flex-col gap-1 min-w-[210px]`}
                  >
                    <div className="flex items-center gap-0.5">
                      {onReact &&
                        QUICK_REACTIONS.map(emoji => {
                          const reacted = (msg.reactions || []).some(
                            r =>
                              r.emoji === emoji &&
                              r.userIds.includes(currentUserId)
                          );
                          return (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                onReact(msg.id, emoji);
                                setActiveActionMsgId(null);
                              }}
                              className={`w-7 h-7 rounded-full text-sm inline-flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                                reacted
                                  ? 'bg-velaza-100 dark:bg-emerald-950/60 ring-1 ring-velaza-600/40 dark:ring-emerald-500/40'
                                  : 'hover:bg-velaza-50 dark:hover:bg-neutral-800'
                              }`}
                            >
                              {emoji === '👍' ? (
                                <ThumbsUp className="w-3.5 h-3.5 text-velaza-900 dark:text-white" />
                              ) : emoji === '👎' ? (
                                <ThumbsDown className="w-3.5 h-3.5 text-velaza-900 dark:text-white" />
                              ) : (
                                <span>{emoji}</span>
                              )}
                            </button>
                          );
                        })}
                      {onReply && (
                        <button
                          type="button"
                          onClick={() => {
                            onReply(msg);
                            setActiveActionMsgId(null);
                          }}
                          aria-label="Reply"
                          className="w-7 h-7 rounded-full text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Reply className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {msg.isOwn && onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteMessage(msg.id);
                            setActiveActionMsgId(null);
                          }}
                          aria-label="Delete message"
                          className="w-7 h-7 rounded-full text-red-500 hover:bg-red-500/10 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {hasReactions && (
                      <div className="pt-1 border-t border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center gap-1">
                        {msg.reactions!.map(r => {
                          const mine = r.userIds.includes(currentUserId);
                          return (
                            <button
                              key={r.emoji}
                              type="button"
                              onClick={() => {
                                onReact?.(msg.id, r.emoji);
                                setActiveActionMsgId(null);
                              }}
                              className={`px-2 py-0.5 rounded-full border text-[11px] inline-flex items-center gap-1 cursor-pointer hover:brightness-95 ${
                                mine
                                  ? 'bg-velaza-100 dark:bg-emerald-950/60 border-velaza-700 dark:border-emerald-500'
                                  : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700'
                              }`}
                            >
                              <span>{r.emoji}</span>
                              <span className="font-semibold tabular-nums text-[10px] text-velaza-900 dark:text-white">
                                {r.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Timestamp + Receipt */}
            {isLastInGroup && (
              <div className="mt-0.5 px-1 flex items-center gap-1 text-[10.5px] text-velaza-500 dark:text-neutral-400 tabular-nums select-none">
                <span>{msg.timestamp}</span>
                {msg.isOwn && <DeliveryReceiptIcon status={msg.status} />}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ============================================================================
 * 5. Scroll-to-Bottom Button
 * ============================================================================ */
export const ClassicChatScrollButton: React.FC<{
  visible: boolean;
  unreadCount?: number;
  label?: string;
  onClick: () => void;
}> = ({ visible, unreadCount = 0, label = 'New messages', onClick }) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 10, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.92 }}
          transition={{ duration: 0.15 }}
          onClick={onClick}
          className="mx-auto px-3 py-1.5 rounded-full bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-lg inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-all"
        >
          <ArrowDown className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400" />
          <span>
            {unreadCount > 0 ? `${unreadCount} unread` : label}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
 * 6. ChatComposer
 * ============================================================================ */
export interface ClassicChatComposerProps {
  value: string;
  onChange: (next: string) => void;
  onSend: () => void;
  placeholder?: string;
  elevation?: 'elevated' | 'flat';
  attachments?: ClassicChatAttachmentItem[];
  onAddFiles?: (files: FileList) => void;
  onRemoveAttachment?: (id: string) => void;
  mentionOptions?: ClassicChatMentionOption[];
  replyTo?: { senderName: string; text: string } | null;
  onCancelReply?: () => void;
  validation?: { type: 'error' | 'warning'; message: string } | null;
  uploadProgress?: number | null;
  isStreaming?: boolean;
  onStopStreaming?: () => void;
  footerLeftSlot?: React.ReactNode;
  mobileToolItems?: {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[];
  enableDictation?: boolean;
  disabled?: boolean;
}

export const ClassicChatComposer: React.FC<ClassicChatComposerProps> = ({
  value,
  onChange,
  onSend,
  placeholder = 'Type a message...',
  elevation = 'elevated',
  attachments = [],
  onAddFiles,
  onRemoveAttachment,
  mentionOptions = [],
  replyTo,
  onCancelReply,
  validation,
  uploadProgress,
  isStreaming = false,
  onStopStreaming,
  footerLeftSlot,
  mobileToolItems = [],
  enableDictation = true,
  disabled = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileToolsRef = useRef<HTMLDivElement | null>(null);
  const [mentionsOpen, setMentionsOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [isDictating, setIsDictating] = useState(false);
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!mobileToolsOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        mobileToolsRef.current &&
        !mobileToolsRef.current.contains(e.target as Node)
      ) {
        setMobileToolsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileToolsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    window.addEventListener('keydown', handleEsc, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mobileToolsOpen]);

  const canSend =
    !disabled && (value.trim().length > 0 || attachments.length > 0);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [value]);

  const filteredMentions = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    const list = q
      ? mentionOptions.filter(m => m.name.toLowerCase().includes(q))
      : mentionOptions;
    return list.slice(0, 7);
  }, [mentionOptions, mentionQuery]);

  const insertMention = (name: string) => {
    const token = `@${name.replace(/\s+/g, '')} `;
    const next = value.endsWith('@')
      ? `${value.slice(0, -1)}${token}`
      : value && !/\s$/.test(value)
      ? `${value} ${token}`
      : `${value}${token}`;
    onChange(next);
    setMentionsOpen(false);
    setMentionQuery('');
    textareaRef.current?.focus();
  };

  const toggleDictation = () => {
    if (isDictating) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsDictating(false);
      return;
    }

    const SpeechRec =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (!SpeechRec) {
      setDictationNotice('Voice dictation is not supported in this browser.');
      window.setTimeout(() => setDictationNotice(null), 2800);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          onChange(value ? `${value.trimEnd()} ${transcript.trim()}` : transcript.trim());
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
      };
      rec.onend = () => {
        setIsDictating(false);
      };
      recognitionRef.current = rec;
      setIsDictating(true);
      rec.start();
    } catch {
      setIsDictating(false);
    }
  };

  const hasDrawer = attachments.length > 0 || Boolean(replyTo);

  return (
    <div className="relative w-full">
      {/* Mention Picker Popover */}
      <AnimatePresence>
        {mentionsOpen && mentionOptions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.13 }}
            onMouseDown={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
            className="absolute left-0 bottom-full mb-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-1.5 z-50"
          >
            <div className="px-2 py-1 flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                Mention Member
              </span>
              <button
                type="button"
                onClick={() => setMentionsOpen(false)}
                className="p-0.5 rounded text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <input
              type="text"
              value={mentionQuery}
              onChange={e => setMentionQuery(e.target.value)}
              placeholder="Filter members..."
              className="w-full mb-1 px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white focus:outline-none focus:border-velaza-600 dark:focus:border-emerald-500"
            />
            <div className="max-h-[min(176px,35dvh)] overflow-y-auto space-y-0.5 custom-scrollbar">
              {filteredMentions.length === 0 ? (
                <div className="px-2.5 py-2 text-xs text-velaza-500 dark:text-neutral-400">
                  No members found
                </div>
              ) : (
                filteredMentions.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => insertMention(m.name)}
                    className="w-full px-2 py-1.5 rounded-lg flex items-center gap-2 text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <ClassicAvatar src={m.photoUrl} name={m.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-velaza-900 dark:text-white truncate">
                        {m.name}
                      </p>
                      {m.roleLabel && (
                        <p className="text-[10.5px] text-velaza-500 dark:text-neutral-400 truncate">
                          {m.roleLabel}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Error Validation Tray */}
      {validation?.type === 'error' && (
        <div className="px-3.5 pt-2 pb-4 -mb-3 rounded-t-2xl bg-red-500/12 border border-b-0 border-red-500/25 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{validation.message}</span>
        </div>
      )}

      {/* Collapsible Composer Drawer */}
      <AnimatePresence initial={false}>
        {hasDrawer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15 }}
            className="rounded-t-2xl border border-b-0 border-velaza-200 dark:border-neutral-700 bg-velaza-50/80 dark:bg-neutral-900/80 px-3 pt-2 pb-3.5 -mb-2.5 overflow-hidden"
          >
            <div className="flex justify-center pb-1.5">
              <span className="w-6 h-0.5 rounded-full bg-velaza-300 dark:bg-neutral-700" />
            </div>

            {replyTo && (
              <div className="mb-2 pl-2.5 pr-2 py-2 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 border-l-[3px] border-l-velaza-800 dark:border-l-emerald-500 flex items-center justify-between gap-2 text-xs shadow-2xs">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold text-velaza-800 dark:text-emerald-400 inline-flex items-center gap-1">
                    <Reply className="w-3 h-3 shrink-0" />
                    <span>Replying to {replyTo.senderName}</span>
                  </span>
                  <span className="text-[11.5px] text-velaza-600 dark:text-neutral-300 truncate block mt-0.5">
                    {replyTo.text}
                  </span>
                </div>
                {onCancelReply && (
                  <button
                    type="button"
                    onClick={onCancelReply}
                    aria-label="Cancel reply"
                    className="w-6 h-6 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700 inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {attachments.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {attachments.map(att => (
                  <div
                    key={att.id}
                    className="pl-2 pr-1.5 py-1 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 inline-flex items-center gap-1.5 text-xs font-medium text-velaza-900 dark:text-white max-w-[200px]"
                  >
                    {att.type === 'image' && att.url ? (
                      <img
                        src={att.url}
                        alt={att.name}
                        className="w-5 h-5 rounded object-cover shrink-0"
                      />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                    )}
                    <span className="truncate text-[11.5px]">{att.name}</span>
                    {onRemoveAttachment && (
                      <button
                        type="button"
                        onClick={() => onRemoveAttachment(att.id)}
                        aria-label={`Remove ${att.name}`}
                        className="p-0.5 rounded-full text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-700 cursor-pointer shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Composer Container */}
      <div
        className={`relative z-10 rounded-[24px] bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 px-3 sm:px-3.5 pt-2.5 sm:pt-2 pb-2 sm:pb-1.5 transition-[border-color,box-shadow] duration-150 focus-within:border-velaza-600 dark:focus-within:border-emerald-500 ${
          elevation === 'elevated'
            ? 'shadow-[0_8px_26px_rgba(15,23,42,0.08)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.42)]'
            : ''
        }`}
      >
        {onAddFiles && (
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={e => {
              if (e.target.files && e.target.files.length > 0) {
                onAddFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
        )}

        {typeof uploadProgress === 'number' && (
          <div className="mb-1.5 w-full h-1 rounded-full bg-velaza-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-velaza-800 dark:bg-emerald-500 transition-all"
              style={{ width: `${Math.max(0, Math.min(100, uploadProgress))}%` }}
            />
          </div>
        )}

        {/* Textarea Input */}
        <textarea
          ref={textareaRef}
          rows={1}
          disabled={disabled}
          value={value}
          onChange={e => {
            const nextVal = e.target.value;
            onChange(nextVal);
            if (mentionOptions.length > 0 && /(?:^|\s)@$/.test(nextVal)) {
              setMentionsOpen(true);
              setMentionQuery('');
            }
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent border-0 outline-none resize-none px-1 py-0.5 text-[15px] sm:text-[13px] text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 leading-relaxed max-h-32"
        />

        {/* Bottom Controls */}
        <div className="pt-1.5 sm:pt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            {/* Mobile + Tools Menu */}
            {(mentionOptions.length > 0 || onAddFiles || mobileToolItems.length > 0) && (
              <div ref={mobileToolsRef} className="relative sm:hidden">
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen(v => !v)}
                  title="Tools & attachments"
                  aria-label="Open chat tools"
                  aria-expanded={mobileToolsOpen}
                  className={`w-10 h-10 rounded-full border inline-flex items-center justify-center transition-all cursor-pointer shrink-0 active:scale-95 ${
                    mobileToolsOpen
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                      : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                  }`}
                >
                  <Plus
                    className={`w-4 h-4 transition-transform duration-150 ${
                      mobileToolsOpen ? 'rotate-45' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {mobileToolsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-0 bottom-full mb-2.5 w-60 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-1.5 z-50 space-y-0.5"
                    >
                      {mentionOptions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobileToolsOpen(false);
                            setMentionsOpen(true);
                          }}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <AtSign className="w-4 h-4 text-velaza-800 dark:text-emerald-400 shrink-0" />
                          <span>Mention Member</span>
                        </button>
                      )}
                      {onAddFiles && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobileToolsOpen(false);
                            fileInputRef.current?.click();
                          }}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Paperclip className="w-4 h-4 text-velaza-600 dark:text-neutral-300 shrink-0" />
                          <span>Attach File or Photo</span>
                        </button>
                      )}
                      {mobileToolItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setMobileToolsOpen(false);
                            item.onClick();
                          }}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <span className="shrink-0">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Desktop Inline Actions */}
            <div className="hidden sm:flex items-center gap-1 min-w-0">
              {footerLeftSlot}
              {mentionOptions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMentionsOpen(v => !v)}
                  title="Mention someone (@)"
                  aria-label="Mention someone"
                  className="w-8 h-8 rounded-full text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <AtSign className="w-3.5 h-3.5" />
                </button>
              )}
              {onAddFiles && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach files"
                  aria-label="Attach files"
                  className="w-8 h-8 rounded-full text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {dictationNotice && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 truncate pl-1">
                {dictationNotice}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {enableDictation && (
              <button
                type="button"
                onClick={toggleDictation}
                title={isDictating ? 'Stop voice dictation' : 'Voice dictation'}
                aria-label={isDictating ? 'Stop voice dictation' : 'Voice dictation'}
                className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                  isDictating
                    ? 'bg-red-500/15 text-red-600 dark:text-red-400 animate-pulse'
                    : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800'
                }`}
              >
                {isDictating ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>
            )}

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                aria-label="Stop"
                className="w-10 h-10 sm:w-8 sm:h-8 rounded-full bg-velaza-800 dark:bg-emerald-600 text-white inline-flex items-center justify-center shadow-xs cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canSend}
                onClick={onSend}
                aria-label="Send message"
                className={`w-10 h-10 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center transition-all ${
                  canSend
                    ? 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-xs cursor-pointer active:scale-95'
                    : 'bg-velaza-200 dark:bg-neutral-800 text-velaza-400 dark:text-neutral-600 cursor-not-allowed'
                }`}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Warning Tray */}
      {validation?.type === 'warning' && (
        <div className="px-3.5 pt-4 pb-2 -mt-3 rounded-b-2xl bg-amber-500/12 border border-t-0 border-amber-500/25 text-xs font-medium text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{validation.message}</span>
        </div>
      )}
    </div>
  );
};
