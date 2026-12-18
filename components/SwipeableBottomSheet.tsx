import React, { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, PanInfo, useDragControls } from 'framer-motion';

export const ModalAdaptiveContext = createContext<boolean>(false);
export const useModalAdaptive = () => useContext(ModalAdaptiveContext);

let activeOpenSheetsCount = 0;

interface SwipeableBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  initialExpanded?: boolean;
  zIndexClass?: string;
  variant?: 'form' | 'overview';
}

export const SwipeableBottomSheet: React.FC<SwipeableBottomSheetProps> = ({
  isOpen,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
  initialExpanded = false,
  zIndexClass = 'z-[100]',
  variant = 'form',
}) => {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [canExpand, setCanExpand] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  const evaluateCanExpand = useCallback((): boolean => {
    const scrollEl = scrollContainerRef.current;
    const sheetEl = sheetRef.current;
    if (!scrollEl || typeof window === 'undefined') return false;

    if (scrollEl.scrollHeight > scrollEl.clientHeight + 6) {
      return true;
    }

    if (!isExpanded && sheetEl) {
      const rect = sheetEl.getBoundingClientRect();
      if (rect.height >= window.innerHeight * 0.72) {
        return true;
      }
    }
    return false;
  }, [isExpanded]);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setIsExpanded(initialExpanded);
    }
  }, [isOpen, initialExpanded]);

  useEffect(() => {
    if (!isOpen || !isMobile || variant === 'form') return;
    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) return;

    const updateOverflow = () => {
      setCanExpand(evaluateCanExpand());
    };

    const raf = window.requestAnimationFrame(updateOverflow);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateOverflow) : null;
    resizeObserver?.observe(scrollEl);

    window.addEventListener('resize', updateOverflow, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateOverflow);
    };
  }, [isOpen, isMobile, variant, evaluateCanExpand]);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      if (activeOpenSheetsCount <= 0 && typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
      return;
    }
    activeOpenSheetsCount += 1;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown, { passive: true });
    return () => {
      activeOpenSheetsCount = Math.max(0, activeOpenSheetsCount - 1);
      if (activeOpenSheetsCount === 0) {
        document.body.style.overflow = '';
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offsetY = info.offset.y;
    const velocityY = info.velocity.y;

    // Swipe Up -> smoothly expand sheet when expandable or already tall
    if (offsetY < -36 || velocityY < -260) {
      setIsExpanded(true);
      return;
    }

    // Fast/deep Swipe Down -> dismiss immediately
    if (offsetY > 140 || velocityY > 560) {
      onClose();
      return;
    }

    // Gentle Swipe Down -> collapse expanded sheet first, or dismiss if already at peek height
    if (offsetY > 58 || velocityY > 280) {
      if (isExpanded) {
        setIsExpanded(false);
      } else {
        onClose();
      }
    }
  };

  const handleHandleClick = () => {
    if (isExpanded) {
      setIsExpanded(false);
    } else if (evaluateCanExpand()) {
      setIsExpanded(true);
    }
  };

  const isCompactDialog = /\bmax-w-(?:xs|sm|md)\b/.test(maxWidthClass);

  const content = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="swipeable-sheet-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 ${zIndexClass} flex ${
            isCompactDialog ? 'items-center p-4' : 'items-end sm:items-center sm:p-4'
          } justify-center`}
        >
          {/* Full-screen Edge-to-Edge Subtle Soft-Blur Backdrop */}
          <div
            onClick={onClose}
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 bg-black/25 dark:bg-black/45 backdrop-blur-[2px]"
          />

          {isMobile && !isCompactDialog ? (
            variant === 'form' ? (
              <motion.div
                ref={sheetRef}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 36, mass: 0.85 }}
                onClick={e => e.stopPropagation()}
                className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] bg-white dark:bg-neutral-900 rounded-none shadow-2xl flex flex-col overflow-hidden will-change-transform"
              >
                <div
                  ref={scrollContainerRef}
                  className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain"
                >
                  <ModalAdaptiveContext.Provider value={true}>
                    {children}
                  </ModalAdaptiveContext.Provider>
                </div>
              </motion.div>
            ) : (
              <motion.div
                ref={sheetRef}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.8 }}
                drag="y"
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: isExpanded ? 0 : -48, bottom: 0 }}
                dragElastic={{ top: isExpanded ? 0.04 : 0.18, bottom: 0.32 }}
                onDragEnd={handleDragEnd}
                onClick={e => e.stopPropagation()}
                style={{
                  maxHeight: isExpanded ? '93dvh' : '80dvh',
                }}
                className={`relative w-full ${maxWidthClass} ${
                  isExpanded ? 'min-h-[82dvh]' : ''
                } bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-t-3xl shadow-2xl border-t border-x flex flex-col overflow-hidden will-change-transform transition-[max-height] duration-200 ease-out pb-[env(safe-area-inset-bottom,0px)]`}
              >
                {/* Generous Mobile Swipe Handle Zone */}
                <div
                  onClick={handleHandleClick}
                  onPointerDown={e => dragControls.start(e)}
                  className="shrink-0 pt-3 pb-3 px-6 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none"
                  title={
                    isExpanded
                      ? 'Swipe down to collapse'
                      : canExpand
                      ? 'Swipe up to expand, swipe down to close'
                      : 'Swipe down to close'
                  }
                >
                  <div className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
                </div>

                <div
                  ref={scrollContainerRef}
                  onPointerDown={e => {
                    const el = scrollContainerRef.current;
                    if (el && el.scrollTop <= 0) {
                      const target = e.target as HTMLElement | null;
                      if (
                        target &&
                        !target.closest('input, textarea, select, button, a, [role="button"]')
                      ) {
                        dragControls.start(e);
                      }
                    }
                  }}
                  className="flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar touch-pan-y overscroll-contain"
                >
                  <ModalAdaptiveContext.Provider value={true}>
                    {children}
                  </ModalAdaptiveContext.Provider>
                </div>
              </motion.div>
            )
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              onClick={e => e.stopPropagation()}
              className={`relative w-full ${maxWidthClass} bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-velaza-200 dark:border-neutral-800 flex flex-col max-h-[90vh] overflow-hidden`}
            >
              <ModalAdaptiveContext.Provider value={true}>
                {children}
              </ModalAdaptiveContext.Provider>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
};

export default SwipeableBottomSheet;
