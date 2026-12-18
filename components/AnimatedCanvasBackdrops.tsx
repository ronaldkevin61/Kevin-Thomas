import React, { useEffect, useRef } from 'react';

const parseHexRgb = (hex: string, fallback: [number, number, number]): [number, number, number] => {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec((hex || '').trim());
  if (!m) return fallback;
  const full = m[1].length === 3 ? m[1].replace(/./g, ch => ch + ch) : m[1];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
};

/* ============================================================================
   1. DOTTED WAVES — Rolling 3D Perspective Grid of Rising & Falling Dots
   ============================================================================ */
export const DottedWavesBackdrop: React.FC<{
  color?: string;
  secondaryColor?: string;
  opacity?: number;
  scale?: number;
  speed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
  paused?: boolean;
}> = ({
  color = '#4338ca',
  secondaryColor = '#6366f1',
  opacity = 0.72,
  scale = 100,
  speed = 'CALM',
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isStopped = paused || speed === 'OFF' || reduce;
    const rate = speed === 'FAST' ? 2.1 : speed === 'MEDIUM' ? 1.25 : 0.72;
    const [r1, g1, b1] = parseHexRgb(color, [67, 56, 202]);
    const [r2, g2, b2] = parseHexRgb(secondaryColor, [99, 102, 241]);

    let w = 1;
    let h = 1;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let phase = 0;
    let lastTs = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, wrap.clientWidth);
      h = Math.max(1, wrap.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      drawFrame();
    };

    const drawFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cols = 42;
      const rows = 26;
      const scaleFactor = Math.max(0.55, Math.min(1.9, scale / 100));
      const fov = 420;
      const horizonY = h * 0.24;

      for (let rz = rows - 1; rz >= 0; rz--) {
        const zNorm = rz / (rows - 1);
        const zDepth = 110 + zNorm * 720;
        const proj = fov / zDepth;
        const rowAlphaFade = (1 - zNorm * 0.78) * (0.25 + 0.75 * Math.min(1, (1 - zNorm) * 2.2));

        for (let cx = 0; cx < cols; cx++) {
          const xNorm = (cx / (cols - 1)) * 2 - 1;
          const worldX = xNorm * 580 * scaleFactor;
          const wave1 = Math.sin(cx * 0.28 + phase * 1.15 + rz * 0.22);
          const wave2 = Math.cos(cx * 0.14 - phase * 0.8 + rz * 0.34) * 0.65;
          const crest = (wave1 + wave2) / 1.65;
          const worldY = 95 - crest * 34 * scaleFactor + zNorm * 65;

          const px = w * 0.5 + worldX * proj;
          const py = horizonY + worldY * proj;
          if (px < -16 || px > w + 16 || py < -16 || py > h + 16) continue;

          const baseRadius = (1.5 + Math.max(0, crest) * 1.4) * proj * 1.65;
          const radius = Math.max(0.85, Math.min(6.5, baseRadius));
          const mixT = Math.max(0, Math.min(1, crest * 0.5 + 0.5));
          const mr = Math.round(r1 + (r2 - r1) * mixT);
          const mg = Math.round(g1 + (g2 - g1) * mixT);
          const mb = Math.round(b1 + (b2 - b1) * mixT);
          const alpha = Math.max(0.06, Math.min(1, opacity * rowAlphaFade * (0.45 + mixT * 0.55)));

          ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const step = (ts: number) => {
      raf = 0;
      if (!visible || document.hidden || isStopped) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      phase += dt * rate;
      drawFrame();
      raf = requestAnimationFrame(step);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting);
      if (visible && !isStopped && !raf) {
        lastTs = 0;
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(wrap);

    resize();
    if (!isStopped) raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [color, secondaryColor, opacity, scale, speed, paused]);

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

/* ============================================================================
   2. STIPPLE GRADIENT — Slow-Folding Multi-Stop Gradient with Blue-Noise Dither
   ============================================================================ */
const BAYER_8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

const blueNoiseThreshold = (x: number, y: number): number => {
  const bayer = BAYER_8[y & 7][x & 7] / 64;
  const hash = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  const h = hash < 0 ? hash + 1 : hash;
  return bayer * 0.65 + h * 0.35;
};

export const StippleGradientBackdrop: React.FC<{
  color?: string;
  secondaryColor?: string;
  opacity?: number;
  scale?: number;
  speed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
  paused?: boolean;
}> = ({
  color = '#f43f5e',
  secondaryColor = '#fde68a',
  opacity = 0.78,
  scale = 100,
  speed = 'CALM',
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isStopped = paused || speed === 'OFF' || reduce;
    const rate = speed === 'FAST' ? 0.9 : speed === 'MEDIUM' ? 0.5 : 0.25;
    const [r1, g1, b1] = parseHexRgb(color, [244, 63, 94]);
    const [r2, g2, b2] = parseHexRgb(secondaryColor, [253, 230, 138]);
    // Deep warm paper/plum base stops blending cleanly
    const baseR = 250;
    const baseG = 247;
    const baseB = 244;

    let bw = 200;
    let bh = 120;
    let imgData: ImageData | null = null;
    let raf = 0;
    let visible = true;
    let phase = 0.6;
    let lastTs = 0;

    const resize = () => {
      const cw = Math.max(120, wrap.clientWidth);
      const ch = Math.max(80, wrap.clientHeight);
      // Crisp 0.5x pixel-dithered rasterization keeps stipple texture crisp & fast
      bw = Math.min(340, Math.max(140, Math.round(cw * 0.45)));
      bh = Math.min(220, Math.max(90, Math.round(ch * 0.45)));
      canvas.width = bw;
      canvas.height = bh;
      imgData = ctx.createImageData(bw, bh);
      drawFrame();
    };

    const drawFrame = () => {
      if (!imgData) return;
      const data = imgData.data;
      const scaleSpread = 0.65 + (scale / 100) * 0.35;
      const orb1x = 0.22 + 0.16 * Math.sin(phase * 0.9);
      const orb1y = 0.28 + 0.14 * Math.cos(phase * 0.7);
      const orb2x = 0.78 + 0.14 * Math.cos(phase * 0.6);
      const orb2y = 0.72 + 0.16 * Math.sin(phase * 0.85);
      const masterA = Math.max(0.08, Math.min(1, opacity));

      for (let y = 0; y < bh; y++) {
        const ny = y / bh;
        for (let x = 0; x < bw; x++) {
          const nx = x / bw;
          const dx1 = (nx - orb1x) / scaleSpread;
          const dy1 = (ny - orb1y) / scaleSpread;
          const dx2 = (nx - orb2x) / scaleSpread;
          const dy2 = (ny - orb2y) / scaleSpread;

          const w1 = Math.exp(-(dx1 * dx1 + dy1 * dy1) * 3.1);
          const w2 = Math.exp(-(dx2 * dx2 + dy2 * dy2) * 2.6);
          const wave = 0.14 * Math.sin(nx * 4.5 + phase) * Math.cos(ny * 3.6 - phase * 0.8);
          const blend = Math.max(0, Math.min(1, w1 * 0.82 + w2 * 0.65 + wave));

          const thresh = blueNoiseThreshold(x, y);
          const quantized = blend + (thresh - 0.5) * 0.32;
          const ditheredDot = quantized > 0.34;
          const edgeDensity = Math.max(0, Math.min(1, quantized));

          const mixSecondary = w2 / Math.max(0.001, w1 + w2);
          const sr = r1 + (r2 - r1) * mixSecondary;
          const sg = g1 + (g2 - g1) * mixSecondary;
          const sb = b1 + (b2 - b1) * mixSecondary;

          const idx = (y * bw + x) * 4;
          if (ditheredDot && edgeDensity > 0.2) {
            data[idx] = Math.round(sr);
            data[idx + 1] = Math.round(sg);
            data[idx + 2] = Math.round(sb);
            data[idx + 3] = Math.round(255 * masterA * Math.min(1, edgeDensity * 1.15));
          } else {
            data[idx] = baseR;
            data[idx + 1] = baseG;
            data[idx + 2] = baseB;
            data[idx + 3] = Math.round(255 * masterA * 0.18);
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    };

    const step = (ts: number) => {
      raf = 0;
      if (!visible || document.hidden || isStopped) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      phase += dt * rate;
      drawFrame();
      raf = requestAnimationFrame(step);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting);
      if (visible && !isStopped && !raf) {
        lastTs = 0;
        raf = requestAnimationFrame(step);
      }
    });
    io.observe(wrap);

    resize();
    if (!isStopped) raf = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [color, secondaryColor, opacity, scale, speed, paused]);

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      <canvas
        ref={canvasRef}
        className="w-full h-full block object-cover"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
};
