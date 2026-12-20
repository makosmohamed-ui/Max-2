// Cached high-resolution Canvas 2D bitmaps for heavy static panel SVG layers
// Replaces ~3,400+ never-changing SVG DOM elements (duct teeth + X1 terminal blocks) with 2 crisp <image> elements.

type RectSpec = [number, number, number, number];

export interface X1BridgeSpan {
  lo: number;
  hi: number;
  mark: boolean;
}

export interface BitmapResult {
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

const ductFrontCache = new Map<string, BitmapResult>();
const x1StripCache = new Map<string, BitmapResult>();

function isMobileViewport(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
  } catch {
    return false;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function fillStrokeRR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  sw = 0.5,
) {
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && sw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;
    ctx.stroke();
  }
}

function drawSlotScrew(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angDeg: number,
  bright = false,
) {
  const rad = (angDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * r * 0.72;
  const dy = Math.sin(rad) * r * 0.72;

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bright ? '#eef2f6' : '#cbd5e1';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = r > 3.2 ? 0.7 : 0.55;
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = bright ? 0.45 : 0.25;
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.65, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(x - dx, y - dy);
  ctx.lineTo(x + dx, y + dy);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = r > 3.2 ? 1.15 : 0.85;
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function getDuctFrontBitmap(
  ductSpecsH: RectSpec[],
  ductSpecsV: RectSpec[],
  showDuctCovers: boolean,
): BitmapResult | null {
  if (typeof document === 'undefined') return null;

  const scale = isMobileViewport() ? 1.25 : 2;
  const key = `${showDuctCovers ? 'cov' : 'open'}:${scale}`;
  const cached = ductFrontCache.get(key);
  if (cached) return cached;

  const minX = 38;
  const minY = 58;
  const width = 1024;
  const height = 1208;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);
  ctx.translate(-minX, -minY);

  for (const [x, y, w, hh] of ductSpecsH) {
    if (showDuctCovers) {
      fillStrokeRR(ctx, x + 1, y + 1, w - 2, hh - 2, 3, '#cbd5e1', '#64748b', 1.2);
    } else {
      fillStrokeRR(ctx, x, y, w, 3.5, 1.5, '#9ca3af', '#475569', 0.5);
      fillStrokeRR(ctx, x, y + hh - 3.5, w, 3.5, 1.5, '#9ca3af', '#475569', 0.5);
      const count = Math.floor((w - 6) / 14);
      for (let i = 0; i < count; i++) {
        fillStrokeRR(ctx, x + 6 + i * 14, y + 2, 5.5, 10, 1, '#8b949e', '#475569', 0.4);
        fillStrokeRR(ctx, x + 6 + i * 14, y + hh - 12, 5.5, 10, 1, '#8b949e', '#475569', 0.4);
      }
    }
  }

  for (const [x, y, w, hh] of ductSpecsV) {
    if (showDuctCovers) {
      fillStrokeRR(ctx, x + 1, y + 1, w - 2, hh - 2, 3, '#cbd5e1', '#64748b', 1.2);
    } else {
      fillStrokeRR(ctx, x, y, 3.5, hh, 1.5, '#9ca3af', '#475569', 0.5);
      fillStrokeRR(ctx, x + w - 3.5, y, 3.5, hh, 1.5, '#9ca3af', '#475569', 0.5);
      const count = Math.floor((hh - 6) / 14);
      for (let i = 0; i < count; i++) {
        fillStrokeRR(ctx, x + 2, y + 6 + i * 14, 8.5, 5.5, 1, '#8b949e', '#475569', 0.4);
        fillStrokeRR(ctx, x + w - 10.5, y + 6 + i * 14, 8.5, 5.5, 1, '#8b949e', '#475569', 0.4);
      }
    }
  }

  const res: BitmapResult = {
    href: canvas.toDataURL('image/png'),
    x: minX,
    y: minY,
    width,
    height,
  };
  ductFrontCache.set(key, res);
  return res;
}

export function getX1StripBitmap(
  labels: string[],
  bridgeSpans: X1BridgeSpan[],
  bridgedIdx: Set<number>,
  pitch: number,
  x0: number,
): BitmapResult | null {
  if (typeof document === 'undefined') return null;

  const scale = isMobileViewport() ? 2 : 3;
  const spanKey = bridgeSpans.map((sp) => `${sp.lo}-${sp.hi}:${sp.mark ? 1 : 0}`).join(',');
  const key = `${labels.length}:${pitch}:${x0}:${scale}:${spanKey}`;
  const cached = x1StripCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const minX = x0 - pad;
  const minY = 148;
  const width = labels.length * pitch + pad * 2;
  const height = 134;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);
  ctx.translate(-minX, -minY);

  const bw = pitch - 0.4;
  const tunW = pitch - 4;
  const tunInW = pitch - 5.6;
  const shW = pitch - 2;

  for (let i = 0; i < labels.length; i++) {
    const n = labels[i];
    const x = x0 + i * pitch;
    const cx = x + pitch / 2;
    const pe = /^PE/.test(n);
    const angTop = (i * 47 + 22) % 180;
    const angBot = (i * 71 + 108) % 180;

    if (pe) {
      const halfW = (bw - 0.2) / 2;
      fillStrokeRR(ctx, x, 150, halfW, 130, 1.2, '#16a34a', '#14532d', 0.55);
      fillStrokeRR(ctx, x + halfW, 150, halfW, 130, 1.2, '#eab308', '#713f12', 0.55);
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(x + bw - 0.5, 150, 1, 130);
      ctx.restore();
      fillStrokeRR(ctx, x + 2, 152, tunW, 17, 1.6, '#111827', '#374151', 0.5);
      fillStrokeRR(ctx, x + 2.8, 152, tunInW, 11, 1, '#070a0f');
      fillStrokeRR(ctx, x + 2, 261, tunW, 17, 1.6, '#111827', '#374151', 0.5);
      fillStrokeRR(ctx, x + 2.8, 267, tunInW, 11, 1, '#070a0f');
      ctx.save();
      ctx.globalAlpha = 0.38;
      fillStrokeRR(ctx, x + 0.7, 171, halfW - 0.5, 32, 1, '#22c55e');
      fillStrokeRR(ctx, x + 0.7, 227, halfW - 0.5, 32, 1, '#22c55e');
      ctx.globalAlpha = 0.35;
      fillStrokeRR(ctx, x + halfW, 171, halfW - 0.7, 32, 1, '#facc15');
      fillStrokeRR(ctx, x + halfW, 227, halfW - 0.7, 32, 1, '#facc15');
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, 187.5, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1117';
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 0.65;
      ctx.stroke();
      drawSlotScrew(ctx, cx, 187.5, 2.55, angTop);

      ctx.beginPath();
      ctx.arc(cx, 242.5, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1117';
      ctx.fill();
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 0.65;
      ctx.stroke();
      drawSlotScrew(ctx, cx, 242.5, 2.55, angBot);

      fillStrokeRR(ctx, x + 0.5, 204, bw - 0.8, 22, 1.1, '#1b222c', '#374151', 0.5);
      ctx.save();
      ctx.globalAlpha = 0.35;
      fillStrokeRR(ctx, x + 2.1, 207, bw - 4, 16, 1, '#b45309');
      ctx.restore();
      drawSlotScrew(ctx, cx, 215, 3.3, (i * 29 + 55) % 180, true);
      continue;
    }

    // Standard molded UK grey DIN terminal block
    fillStrokeRR(ctx, x, 150, bw, 130, 1.4, '#8f97a3', '#3f4752', 0.65);
    fillStrokeRR(ctx, x + bw - 0.9, 150.5, 1.3, 129, 0.5, '#5b636e');

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(x + 0.7, 151);
    ctx.lineTo(x + 0.7, 279);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.restore();

    fillStrokeRR(ctx, x + 0.7, 150.8, bw - 1.5, 3.2, 0.8, '#a7afb9');
    fillStrokeRR(ctx, x + 0.7, 276, bw - 1.5, 3.2, 0.8, '#6b7280');
    fillStrokeRR(ctx, x + 2, 153.5, tunW, 16.5, 1.6, '#171d25', '#475569', 0.5);
    fillStrokeRR(ctx, x + 2.8, 153.5, tunInW, 10.5, 1, '#090c10');
    fillStrokeRR(ctx, x + 2, 260, tunW, 16.5, 1.6, '#171d25', '#475569', 0.5);
    fillStrokeRR(ctx, x + 2.8, 266, tunInW, 10.5, 1, '#090c10');
    fillStrokeRR(ctx, x + 0.8, 171.5, shW, 31.5, 1.1, '#9ca4b0', '#64748b', 0.45);

    ctx.save();
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, 172.2);
    ctx.lineTo(x + bw - 1.4, 172.2);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();

    fillStrokeRR(ctx, x + 0.8, 227, shW, 31.5, 1.1, '#939ba7', '#64748b', 0.45);
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, 257.8);
    ctx.lineTo(x + bw - 1.4, 257.8);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.restore();

    for (const [cy, ang] of [
      [187.5, angTop],
      [242.5, angBot],
    ] as const) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = '#0b0f14';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.65;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#161d26';
      ctx.fill();
      drawSlotScrew(ctx, cx, cy, 2.55, ang);
    }

    fillStrokeRR(ctx, x, 203.5, bw + 0.1, 23, 0, '#232a35', '#475569', 0.4);
    fillStrokeRR(ctx, x + 0.9, 205.5, shW, 19, 1, '#141920');

    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 203.5);
    ctx.lineTo(x + bw - 0.5, 203.5);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 226.5);
    ctx.lineTo(x + bw - 0.5, 226.5);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();

    if (bridgedIdx.has(i)) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      fillStrokeRR(ctx, x + 1, 201.5, shW, 2, 0.7, '#111827');
      ctx.restore();
    } else {
      fillStrokeRR(ctx, x + 2.8, 209.5, tunInW, 11, 1.1, '#334155', '#1e293b', 0.45);
      ctx.beginPath();
      ctx.arc(cx, 215, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#090d12';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.45;
      ctx.stroke();
    }
  }

  // Fixed metallic bridges seated in the central channel
  for (const sp of bridgeSpans) {
    const xStart = x0 + sp.lo * pitch + 2.5;
    const xEnd = x0 + sp.hi * pitch + pitch - 2.5;
    if (sp.mark) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(xStart - 1, 200.5);
      ctx.lineTo(xEnd + 1, 200.5);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(xStart - 1, 229.5);
      ctx.lineTo(xEnd + 1, 229.5);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }
    fillStrokeRR(ctx, xStart, 211, xEnd - xStart, 8, 1.4, '#d4dbe3', '#475569', 0.65);
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(xStart + 1, 212.2);
    ctx.lineTo(xEnd - 1, 212.2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    ctx.restore();

    for (let k = sp.lo; k <= sp.hi; k++) {
      const sx = x0 + k * pitch + pitch / 2;
      drawSlotScrew(ctx, sx, 215, 3.4, (k * 53 + 35) % 180, true);
    }
  }

  const res: BitmapResult = {
    href: canvas.toDataURL('image/png'),
    x: minX,
    y: minY,
    width,
    height,
  };
  x1StripCache.set(key, res);
  return res;
}
