import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Move } from 'lucide-react';

export interface MemberPhotoCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
}

const VIEWPORT_SIZE = 248;
const OUTPUT_SIZE = 320;

export const MemberPhotoCropModal: React.FC<MemberPhotoCropModalProps> = ({
  isOpen,
  imageSrc,
  onCancel,
  onApply,
}) => {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 1,
    h: 1,
  });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    const img = new Image();
    img.onload = () => {
      setNaturalSize({
        w: Math.max(1, img.naturalWidth || 1),
        h: Math.max(1, img.naturalHeight || 1),
      });
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  const baseScale = Math.max(
    VIEWPORT_SIZE / Math.max(1, naturalSize.w),
    VIEWPORT_SIZE / Math.max(1, naturalSize.h)
  );
  const renderedW = naturalSize.w * baseScale * zoom;
  const renderedH = naturalSize.h * baseScale * zoom;

  const clampOffset = useCallback(
    (nx: number, ny: number, targetZoom = zoom) => {
      const rw = naturalSize.w * baseScale * targetZoom;
      const rh = naturalSize.h * baseScale * targetZoom;
      const maxX = Math.max(0, (rw - VIEWPORT_SIZE) / 2);
      const maxY = Math.max(0, (rh - VIEWPORT_SIZE) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, nx)),
        y: Math.max(-maxY, Math.min(maxY, ny)),
      };
    },
    [naturalSize.w, naturalSize.h, baseScale, zoom]
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    setOffset(prev => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.originX + dx,
        dragStartRef.current.originY + dy
      )
    );
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleApply = () => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        onApply(imageSrc);
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      const ratio = OUTPUT_SIZE / VIEWPORT_SIZE;
      const drawW = renderedW * ratio;
      const drawH = renderedH * ratio;
      const drawX = (OUTPUT_SIZE - drawW) / 2 + offset.x * ratio;
      const drawY = (OUTPUT_SIZE - drawH) / 2 + offset.y * ratio;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      onApply(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.src = imageSrc;
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && imageSrc && (
        <div
          className="fixed inset-0 z-[260] flex items-center justify-center p-4 no-print"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/50 dark:bg-black/70 backdrop-blur-[3px]"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Adjust Profile Photo"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
            className="relative z-10 w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-900 dark:text-white shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                  Adjust Profile Photo
                </h3>
                <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                  Drag to reposition and slide to zoom
                </p>
              </div>
              <button
                type="button"
                aria-label="Cancel photo crop"
                onClick={onCancel}
                className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Circular Crop Viewport */}
            <div className="p-5 flex flex-col items-center gap-4">
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  width: VIEWPORT_SIZE,
                  height: VIEWPORT_SIZE,
                }}
                className={`relative rounded-2xl border border-velaza-200 dark:border-neutral-700 overflow-hidden select-none touch-none bg-black/85 flex items-center justify-center ${
                  isDragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <img
                  src={imageSrc}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    width: `${renderedW}px`,
                    height: `${renderedH}px`,
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
                  }}
                  className="max-w-none pointer-events-none select-none shrink-0"
                />

                {/* Circular Mask Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl"
                  style={{
                    boxShadow: '0 0 0 999px rgba(0, 0, 0, 0.52)',
                    borderRadius: '9999px',
                    border: '2px solid rgba(255, 255, 255, 0.85)',
                  }}
                />

                <div className="pointer-events-none absolute bottom-2 inset-x-0 flex justify-center">
                  <span className="px-2 py-0.5 rounded-full bg-black/55 text-white/90 text-[10px] font-medium inline-flex items-center gap-1 backdrop-blur-xs">
                    <Move className="w-2.5 h-2.5" />
                    Drag to position
                  </span>
                </div>
              </div>

              {/* Zoom Slider Controls */}
              <div className="w-full max-w-[260px] flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoom <= 1}
                  onClick={() => handleZoomChange(zoom - 0.15)}
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.02}
                  value={zoom}
                  onChange={e => handleZoomChange(parseFloat(e.target.value))}
                  aria-label="Zoom photo"
                  className="flex-1 h-1.5 rounded-full cursor-pointer accent-velaza-800 dark:accent-emerald-500"
                />
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoom >= 3}
                  onClick={() => handleZoomChange(zoom + 0.15)}
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Reset zoom and position"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Apply Photo
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
