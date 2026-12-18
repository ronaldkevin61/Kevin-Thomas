import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical, Archive, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface ActionMenuItem {
  label: string;
  icon?: React.ElementType | React.ReactNode;
  onClick: () => void;
  variant?: 'default' | 'danger';
  skipConfirm?: boolean;
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  align?: 'right' | 'left';
  buttonClassName?: string;
}

const ActionMenu: React.FC<ActionMenuProps> = ({
  items,
  align = 'right',
  buttonClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmingItem, setConfirmingItem] = useState<ActionMenuItem | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUpward: boolean }>({
    top: 0,
    left: 0,
    openUpward: false,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current || typeof window === 'undefined') return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 180;
    const estimatedMenuHeight = Math.max(items.length * 38 + 16, 90);
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    const spaceBelow = viewportH - rect.bottom;
    const openUpward = spaceBelow < estimatedMenuHeight + 12 && rect.top > estimatedMenuHeight + 12;

    const top = openUpward
      ? Math.max(8, rect.top - estimatedMenuHeight - 6)
      : Math.min(viewportH - estimatedMenuHeight - 8, rect.bottom + 6);

    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(8, Math.min(left, viewportW - menuWidth - 8));

    setCoords({ top, left, openUpward });
  }, [align, items.length]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    const handleScrollOrResize = () => {
      updatePosition();
    };

    document.addEventListener('mousedown', handleClickOutside, { passive: true });
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    document.addEventListener('keydown', handleEscape, { passive: true });
    window.addEventListener('scroll', handleScrollOrResize, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('orientationchange', handleScrollOrResize, {
      passive: true,
    });

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('orientationchange', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  if (items.length === 0) return null;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen(prev => !prev);
  };

  const isRestoreAction = confirmingItem
    ? /\brestore\b/i.test(confirmingItem.label)
    : false;

  return (
    <div
      className="relative inline-block text-left touch-manipulation"
      data-no-select="true"
      onTouchStart={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      <button
        ref={buttonRef}
        type="button"
        data-no-select="true"
        onTouchStart={e => e.stopPropagation()}
        onClick={handleToggle}
        className={`min-w-[36px] min-h-[36px] p-1.5 rounded-xl inline-flex items-center justify-center text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors focus:outline-none touch-manipulation cursor-pointer ${buttonClassName}`}
        aria-label="More options"
        aria-expanded={isOpen}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                data-no-select="true"
                initial={{ opacity: 0, scale: 0.95, y: coords.openUpward ? 4 : -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: coords.openUpward ? 4 : -4 }}
                transition={{ duration: 0.12 }}
                style={{
                  position: 'fixed',
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                  width: '196px',
                }}
                onTouchStart={e => e.stopPropagation()}
                onClick={e => e.stopPropagation()}
                className="z-[280] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-1.5rem)] overflow-y-auto dropdown-scroll rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-1.5 touch-manipulation"
              >
                {items.map((item, idx) => {
                  const rawIcon = item.icon;
                  const IconComp =
                    typeof rawIcon === 'function' ||
                    (typeof rawIcon === 'object' &&
                      rawIcon !== null &&
                      !React.isValidElement(rawIcon))
                      ? (rawIcon as React.ElementType)
                      : null;
                  const isDanger = item.variant === 'danger';
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setIsOpen(false);
                        if (
                          !item.skipConfirm &&
                          /\b(archive|restore)\b/i.test(item.label)
                        ) {
                          setConfirmingItem(item);
                          return;
                        }
                        item.onClick();
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors touch-manipulation cursor-pointer ${
                        isDanger
                          ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                          : 'text-velaza-900 dark:text-neutral-100 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {IconComp ? (
                        <IconComp
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isDanger
                              ? 'text-rose-500 dark:text-rose-400'
                              : 'text-velaza-500 dark:text-neutral-400'
                          }`}
                        />
                      ) : React.isValidElement(rawIcon) ? (
                        rawIcon
                      ) : null}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {confirmingItem && (
              <div
                className="fixed inset-0 z-[290] bg-black/35 dark:bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
                onClick={e => {
                  e.stopPropagation();
                  setConfirmingItem(null);
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  onClick={e => e.stopPropagation()}
                  className="bg-white dark:bg-neutral-900 rounded-2xl max-w-sm w-full p-5 border border-velaza-200 dark:border-neutral-700 shadow-2xl space-y-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isRestoreAction
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isRestoreAction ? (
                        <RotateCcw className="w-5 h-5" />
                      ) : (
                        <Archive className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                        {isRestoreAction ? 'Restore from Archive?' : 'Move to Archive?'}
                      </h3>
                      <p className="text-xs text-velaza-600 dark:text-neutral-300 mt-1 leading-relaxed">
                        {isRestoreAction
                          ? 'Do you really want to restore this item back to the active view?'
                          : 'Do you really want to move this item to the archive? You can restore it anytime from Archive.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setConfirmingItem(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        const toRun = confirmingItem;
                        setConfirmingItem(null);
                        toRun.onClick();
                      }}
                      className={`px-4 py-2 rounded-xl text-white text-xs font-semibold transition-colors cursor-pointer ${
                        isRestoreAction
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-amber-600 hover:bg-amber-700'
                      }`}
                    >
                      Confirm
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export { ActionMenu };
export default ActionMenu;


