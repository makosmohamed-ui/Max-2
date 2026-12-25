import { PART_PHOTOS, PC_REAL_PHOTOS, partImage } from '../assets/mediaMap';
import {
  epos,
  PANEL_K,
  PWL_CACHE,
  PXA,
  X1_PITCH,
  X1X,
  XL,
} from '../data/panelData';
import { ktp400RearSvg, schneiderContactSvg } from '../data/doorBackSvg';
import { fuseFaceSvg } from '../data/fuseFaceSvg';
import { getDuctFrontBitmap, getX1StripBitmap } from './panelBitmaps';
import { k1FaceSvg } from '../data/k1FaceSvg';
import { plcFaceSvg, sm1221ExpansionSvg } from '../data/plcFaceSvg';
import { psuFaceSvg } from '../data/psuFaceSvg';
import { rslFaceSvg } from '../data/rslFaceSvg';
import {
  swFaceSvg,
  SW_H,
  SW_PORT_CX,
  SW_PORT_YS,
  SW_PWR_JACK_X,
  SW_PWR_JACK_Y,
  SW_W,
} from '../data/swFaceSvg';
import type { DerivedState, SimState, SimViewId } from '../types/sim';
import { cmn, ivLcd, limHit, stHas24, stPlcSig, taskTimeFromSpeed, wlive } from './carouselLogic';

export interface SimViewDef {
  w: number;
  h: number;
  draw: (s: SimState, d: DerivedState, camW: number) => string;
  box: (k: string) => [number, number, number, number] | null;
}

export const SIM_SVG_DEFS = `<defs>
  <linearGradient id="plastic" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f6f7"/><stop offset="1" stop-color="#b6c0c6"/></linearGradient>
  <linearGradient id="absBox" x1="0" y1="0" x2="0.15" y2="1"><stop stop-color="#eef2f6"/><stop offset=".5" stop-color="#dde3ea"/><stop offset="1" stop-color="#c3ccd6"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4b5563"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f1f5f9"/><stop offset=".5" stop-color="#94a3b8"/><stop offset="1" stop-color="#dbe3ea"/></linearGradient>
  <linearGradient id="chromeRing" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff"/><stop offset=".28" stop-color="#cbd5e1"/><stop offset=".55" stop-color="#64748b"/><stop offset=".8" stop-color="#f8fafc"/><stop offset="1" stop-color="#475569"/></linearGradient>
  <linearGradient id="yellowRing" x1="0.2" y1="0" x2="0.8" y2="1"><stop stop-color="#fef08a"/><stop offset=".45" stop-color="#facc15"/><stop offset="1" stop-color="#ca8a04"/></linearGradient>
  <linearGradient id="copper" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#b45309"/><stop offset=".45" stop-color="#f59e0b"/><stop offset="1" stop-color="#92400e"/></linearGradient>
  <radialGradient id="redg" cx=".35" cy=".28"><stop stop-color="#fb7185"/><stop offset=".45" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/></radialGradient>
  <radialGradient id="amberOff" cx=".45" cy=".35"><stop stop-color="#d97706"/><stop offset=".6" stop-color="#92400e"/><stop offset="1" stop-color="#451a03"/></radialGradient>
  <radialGradient id="amberLit" cx=".5" cy=".5"><stop stop-color="#fef9c3"/><stop offset=".4" stop-color="#fb923c"/><stop offset="1" stop-color="#ea580c"/></radialGradient>
  <linearGradient id="motorBlue" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3b82f6"/><stop offset=".35" stop-color="#1d4ed8"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient>
  <linearGradient id="motorBlueBox" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2563eb"/><stop offset=".55" stop-color="#1d4ed8"/><stop offset="1" stop-color="#172554"/></linearGradient>
  <linearGradient id="twGray" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#9ca3af"/><stop offset=".32" stop-color="#e5e7eb"/><stop offset=".68" stop-color="#cbd5e1"/><stop offset="1" stop-color="#6b7280"/></linearGradient>
  <linearGradient id="twRedOff" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#450a0a"/><stop offset=".3" stop-color="#991b1b"/><stop offset=".48" stop-color="#dc2626"/><stop offset=".72" stop-color="#7f1d1d"/><stop offset="1" stop-color="#2a0505"/></linearGradient>
  <linearGradient id="twRedOn" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#b91c1c"/><stop offset=".35" stop-color="#fca5a5"/><stop offset=".52" stop-color="#ffffff"/><stop offset=".7" stop-color="#ef4444"/><stop offset="1" stop-color="#991b1b"/></linearGradient>
  <linearGradient id="twGrnOff" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#052e16"/><stop offset=".3" stop-color="#166534"/><stop offset=".48" stop-color="#16a34a"/><stop offset=".72" stop-color="#14532d"/><stop offset="1" stop-color="#042411"/></linearGradient>
  <linearGradient id="twGrnOn" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#15803d"/><stop offset=".35" stop-color="#86efac"/><stop offset=".52" stop-color="#f0fdf4"/><stop offset=".7" stop-color="#22c55e"/><stop offset="1" stop-color="#14532d"/></linearGradient>
  <linearGradient id="twYelOff" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#451a03"/><stop offset=".3" stop-color="#b45309"/><stop offset=".48" stop-color="#d97706"/><stop offset=".72" stop-color="#92400e"/><stop offset="1" stop-color="#3b1302"/></linearGradient>
  <linearGradient id="twYelOn" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#d97706"/><stop offset=".35" stop-color="#fde68a"/><stop offset=".52" stop-color="#fffbeb"/><stop offset=".7" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient>
</defs>`;

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const T = (x: number, y: number, t: string | number, z = 13, c = '') =>
  `<text x="${x}" y="${y}" class="${c}" style="font-size:${z}px">${t}</text>`;
const TX = (x: number, y: number, t: string, z: number, c = '#111') =>
  `<text x="${x}" y="${y}" style="font:800 ${z}px sans-serif;text-anchor:middle;direction:ltr;fill:${c}">${t}</text>`;
const R = (x: number, y: number, w: number, h: number, f: string, e = '', r = 6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C = (x: number, y: number, r: number, f: string, e = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const glow = (_c: string) => "";
const screw = (x: number, y: number, r = 6) =>
  C(x, y, r, 'url(#metal)', 'stroke="#64748b"') +
  `<path d="M${x - r * 0.6} ${y + r * 0.4}l${r * 1.2} ${-r * 0.8}" stroke="#334155" stroke-width="1.6"/>`;
const phillipsScrew = (x: number, y: number, r = 10) =>
  C(x, y, r * 1.38, '#cbd5e1', 'stroke="#94a3b8" stroke-width="1.1"') +
  C(x, y, r * 1.15, '#94a3b8', 'opacity=".55"') +
  C(x, y, r, 'url(#chromeRing)', 'stroke="#475569" stroke-width="1"') +
  `<path d="M${x - r * 0.52} ${y}h${r * 1.04}M${x} ${y - r * 0.52}v${r * 1.04}" stroke="#334155" stroke-width="${Math.max(1.5, r * 0.22).toFixed(1)}" stroke-linecap="round"/>`;
const led = (x: number, y: number, on: boolean, c = '#4ade80', r = 5) =>
  C(x, y, r, on ? c : '#1f2937', on ? glow(c) : '');
const body = (x: number, y: number, w: number, h: number, f = 'url(#plastic)') =>
  R(x + 5, y + 7, w, h, '#000', 'opacity=".35"') +
  R(x, y, w, h, f, 'stroke="#64748b"') +
  R(x + 3, y + 3, w - 6, 6, '#fff', 'opacity=".2"', 3);
const part = (s: SimState, k: string, inner: string, label?: string) =>
  `<g class="tap ${s.down === k ? 'down' : ''}" data-k="${k}" role="button" tabindex="0" aria-label="${label || k}">${inner}</g>`;
const mush = (x: number, y: number, r: number, down: boolean) => {
  const cy = y + (down ? r * 0.08 : -r * 0.16);
  const cr = r * (down ? 0.82 : 0.96);
  return (
    C(x, y, r * 1.48, 'url(#yellowRing)', 'stroke="#a16207" stroke-width="1.6"') +
    C(x, y, r * 0.98, '#ca8a04', 'opacity=".65"') +
    C(x, y, r * 0.78, '#1e293b') +
    C(x, y + r * 0.18, r * (down ? 0.84 : 1), '#7f1d1d') +
    C(x, cy, cr, '#b91c1c', `stroke="#991b1b" stroke-width="${Math.max(1.2, r * 0.07).toFixed(1)}" stroke-dasharray="2.5 2"`) +
    C(x, cy, cr * 0.92, 'url(#redg)') +
    `<path d="M${(x - r * 0.45).toFixed(1)} ${(cy - r * 0.16).toFixed(1)}a${(r * 0.52).toFixed(1)} ${(r * 0.52).toFixed(1)} 0 0 1 ${(r * 0.85).toFixed(1)} ${(-r * 0.2).toFixed(1)}m${(r * 0.1).toFixed(1)} ${(r * 0.42).toFixed(1)}a${(r * 0.52).toFixed(1)} ${(r * 0.52).toFixed(1)} 0 0 1 ${(-r * 0.85).toFixed(1)} ${(r * 0.24).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${Math.max(1.1, r * 0.09).toFixed(1)}" stroke-linecap="round" opacity=".88"/>`
  );
};
const beacon = (_t: number, x: number, y: number, w: number, on: boolean) => {
  const bw = w * 1.04;
  const bh = Math.max(8, w * 0.14);
  const dw = w * 0.82;
  const dh = w * 0.26;
  const ribs = [-0.31, -0.21, -0.11, 0, 0.11, 0.21, 0.31]
    .map(
      (f) =>
        `<path d="M${(x + dw * f).toFixed(1)} ${(y - 2).toFixed(1)}V${(y - dh * 0.82).toFixed(1)}" stroke="${on ? '#fed7aa' : '#78350f'}" stroke-width="${Math.max(1, w * 0.015).toFixed(1)}" opacity="${on ? 0.72 : 0.55}"/>`,
    )
    .join('');
  return (
    // Contoured black mounting base with beveled edge & 2 mounting screws (IMG_3509)
    `<path d="M${(x - bw * 0.5).toFixed(1)} ${(y + bh).toFixed(1)}L${(x - bw * 0.46).toFixed(1)} ${y}H${(x + bw * 0.46).toFixed(1)}L${(x + bw * 0.5).toFixed(1)} ${(y + bh).toFixed(1)}Z" fill="#18181b" stroke="#09090b" stroke-width="1.2"/>` +
    R(x - bw * 0.45, y + 1, bw * 0.9, Math.max(2, bh * 0.26), '#3f3f46', 'opacity=".65"', 2) +
    C(x - bw * 0.41, y + bh * 0.55, Math.max(1.8, w * 0.022), '#94a3b8') +
    C(x + bw * 0.41, y + bh * 0.55, Math.max(1.8, w * 0.022), '#94a3b8') +
    // Low-profile ribbed amber dome lens (normal 24V warning lamp)
    `<path d="M${(x - dw * 0.52).toFixed(1)} ${y}V${(y - dh * 0.72).toFixed(1)}Q${(x - dw * 0.52).toFixed(1)} ${(y - dh * 1.12).toFixed(1)} ${x} ${(y - dh * 1.12).toFixed(1)}Q${(x + dw * 0.52).toFixed(1)} ${(y - dh * 1.12).toFixed(1)} ${(x + dw * 0.52).toFixed(1)} ${(y - dh * 0.72).toFixed(1)}V${y}Z" fill="${on ? 'url(#amberLit)' : 'url(#amberOff)'}" stroke="${on ? '#fdba74' : '#78350f'}" stroke-width="1.2" ${on ? glow('#fb923c') : ''}/>` +
    ribs +
    `<path d="M${(x - dw * 0.5).toFixed(1)} ${(y - dh * 0.22).toFixed(1)}H${(x + dw * 0.5).toFixed(1)}" stroke="${on ? '#fff7ed' : '#b45309'}" stroke-width="${Math.max(1, w * 0.014).toFixed(1)}" opacity=".55"/>` +
    `<ellipse cx="${x}" cy="${(y - dh * 0.88).toFixed(1)}" rx="${(dw * 0.34).toFixed(1)}" ry="${(dh * 0.14).toFixed(1)}" fill="#fffbeb" opacity="${on ? 0.52 : 0.22}"/>`
  );
};
const selector = (x: number, y: number, r: number, p: number) =>
  C(x, y, r * 1.04, 'url(#chromeRing)', 'stroke="#475569" stroke-width="1"') +
  C(x, y, r * 0.86, '#cbd5e1') +
  C(x, y, r * 0.76, '#0f172a') +
  `<g transform="rotate(${(p - 1) * 45} ${x} ${y})">` +
  R(x - r * 0.2, y - r * 0.95, r * 0.4, r * 1.65, '#111827', 'stroke="#64748b"', r * 0.18) +
  R(x - r * 0.05, y - r * 0.88, r * 0.1, r * 0.6, '#f8fafc', '', 1) +
  '</g>';
const GT = (x: number, y: number, sc: number, inner: string) =>
  `<g transform="translate(${x} ${y}) scale(${sc})">${inner}</g>`;
const slv = (x: number, y: number, t: string) => {
  const h = t.length * 4.4 + 6;
  return (
    `<rect x="${x - 5.5}" y="${y - h / 2}" width="11" height="${h}" rx="1.5" fill="#fff" stroke="#9ca3af" stroke-width=".6"/>` +
    `<text transform="rotate(-90 ${x} ${y})" x="${x}" y="${y + 2.6}" style="font:700 7px sans-serif;text-anchor:middle;fill:#111;direction:ltr">${t}</text>`
  );
};
const slvScaled = (x: number, y: number, t: string, q: number) => {
  const hh = (t.length * 4.4 + 6) * q;
  const ww = 11 * q;
  return (
    `<rect x="${x - ww / 2}" y="${y - hh / 2}" width="${ww}" height="${hh}" rx="1.5" fill="#fff" stroke="#9ca3af" stroke-width=".5"/>` +
    `<text transform="rotate(-90 ${x} ${y})" x="${x}" y="${y + 2.6 * q}" style="font:700 ${7 * q}px sans-serif;text-anchor:middle;fill:#111;direction:ltr">${t}</text>`
  );
};
const slvH = (x: number, y: number, t: string, q = 0.85, bg = '#fff', fg = '#0f172a', bd = '#64748b') => {
  const ww = Math.max(20, t.length * 5.2 + 8) * q;
  const hh = 13 * q;
  return (
    `<rect x="${x - ww / 2}" y="${y - hh / 2}" width="${ww}" height="${hh}" rx="2.2" fill="${bg}" stroke="${bd}" stroke-width=".9"/>` +
    `<text x="${x}" y="${y + 2.8 * q}" style="font:800 ${7.8 * q}px 'IBM Plex Mono',sans-serif;text-anchor:middle;fill:${fg};direction:ltr">${t}</text>`
  );
};
const POS_ELECTRON = '#dc2626';
const NEG_ELECTRON = '#0ea5e9';
const ANALOG_ELECTRON = '#c084fc';

const isNegLabel = (label: string): boolean => {
  const l = label.trim().toUpperCase();
  return (
    l === '024' ||
    l === '23' ||
    l === '24' ||
    l === '14-12' ||
    l === '5' ||
    l === 'N1' ||
    l === 'N' ||
    l === 'L2' ||
    l === '2M' ||
    l === '1M' ||
    l === '0V' ||
    l === 'GND' ||
    l === 'PE'
  );
};

const wirePolarity = (label: string): 'pos' | 'neg' | 'analog' => {
  const l = label.trim().toUpperCase();
  if (l === '2' || l === '5') return 'analog';
  return isNegLabel(l) ? 'neg' : 'pos';
};

const electronDots = (
  _t: number,
  p: string,
  size = 2.4,
  _spacing = 28,
  _div = 58,
  polarity: 'pos' | 'neg' | 'analog' | string = 'pos',
) => {
  const col =
    polarity === 'neg'
      ? NEG_ELECTRON
      : polarity === 'pos'
        ? POS_ELECTRON
        : polarity === 'analog'
          ? ANALOG_ELECTRON
          : polarity;
  const isTrace = polarity !== 'pos' && polarity !== 'neg' && polarity !== 'analog';
  const w = isTrace
    ? Math.max(1.8, Math.min(2.6, size * 0.86))
    : Math.max(1.5, Math.min(1.9, size * 0.68));
  const cls = isTrace ? 'w-flow-trace' : 'w-flow';
  if (isTrace) {
    const haloW = (w + 2.4).toFixed(1);
    return (
      `<path class="w-halo" data-flow="css" d="${p}" fill="none" stroke="${col}" ` +
      `stroke-width="${haloW}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path class="${cls}" data-flow="css" d="${p}" fill="none" stroke="${col}" ` +
      `stroke-width="${w.toFixed(1)}" stroke-dasharray="8 12" stroke-linecap="butt"/>`
    );
  }
  return (
    `<path class="${cls}" data-flow="css" d="${p}" fill="none" stroke="${col}" ` +
    `stroke-width="${w.toFixed(2)}" stroke-dasharray="6 22" stroke-linecap="butt"/>`
  );
};

const wire = (t: number, p: string, c: string, on: boolean) =>
  `<path class="w" d="${p}"/>` + (on ? electronDots(t, p, 2.5, 18, 38, c === '#60a5fa' ? 'neg' : 'pos') : '');

const flexCablePart = (
  s: SimState,
  k: string,
  p: string,
  pulseColor: string,
  on: boolean,
  thickness: number,
  label: string,
) => {
  const sel = s.selectedWire === k;
  const pol: 'pos' | 'neg' = pulseColor === '#60a5fa' ? 'neg' : 'pos';
  return part(
    s,
    k,
    // Generous invisible touch/click target
    `<path d="${p}" fill="none" stroke="transparent" stroke-width="${Math.max(14, thickness + 10)}" stroke-linecap="round" stroke-linejoin="round" style="cursor:pointer"/>` +
      // Glow halo when clicked/selected to trace
      (sel
        ? `<path d="${p}" fill="none" stroke="${pulseColor}" stroke-width="${(thickness + 8).toFixed(1)}" opacity="0.42" stroke-linecap="round" stroke-linejoin="round"/>`
        : '') +
      // Dark PVC outer jacket (always stays black)
      `<path d="${p}" fill="none" stroke="#020617" stroke-width="${(thickness + 2.2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${p}" fill="none" stroke="${sel ? '#0f172a' : '#1e293b'}" stroke-width="${thickness}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${p}" fill="none" stroke="#475569" stroke-width="${Math.max(0.9, thickness * 0.22).toFixed(1)}" stroke-opacity="0.55" stroke-linecap="round" stroke-linejoin="round" transform="translate(-0.7 -0.7)"/>` +
      // Moving electron orbs when energized, or trace orbs when explicitly selected
      (sel
        ? electronDots(s.t, p, Math.max(2.6, thickness * 0.62), 18, 28, pulseColor)
        : on
          ? electronDots(s.t, p, Math.max(2.2, Math.min(3.1, thickness * 0.56)), 18, 38, pol)
          : ''),
    label,
  );
};

const trayWire = (t: number, p: string, c: string, on: boolean, width = 2.6) =>
  `<path d="${p}" fill="none" stroke="#020617" stroke-width="${(width + 2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${p}" fill="none" stroke="#1e293b" stroke-width="${(width + 0.6).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>` +
  (on ? electronDots(t, p, Math.max(2.2, Math.min(3.0, width * 0.85)), 18, 38, c === '#60a5fa' ? 'neg' : 'pos') : '');

// Realistic cylindrical Fresnel signal tower matching IMG_3515_d9d6b687.jpeg
// Order from top to bottom: Gray cap -> Red -> Green -> Amber/Yellow -> Gray buzzer base -> Silver pole -> Black ribbed pedestal
function stackLightSvg(cx: number, topY: number, red: boolean, grn: boolean, yel: boolean, bell: boolean): string {
  const r = 18; // radius -> diameter 36px
  const x = cx - r;
  const w = r * 2;
  const tierH = 44;
  const capH = 12;
  const baseH = 26;
  const redY = topY + capH;
  const grnY = redY + tierH;
  const yelY = grnY + tierH;
  const collarY = yelY + tierH;
  const poleY = collarY + baseH;
  const poleH = 64;
  const footY = poleY + poleH;

  const fresnelRibs = (ty: number, col: string, on: boolean) => {
    let rStr = '';
    for (let dy = 3; dy < tierH; dy += 3.5) {
      rStr += `<line x1="${x + 1}" y1="${(ty + dy).toFixed(1)}" x2="${x + w - 1}" y2="${(ty + dy).toFixed(1)}" stroke="${on ? '#fff' : '#020617'}" stroke-width="0.9" opacity="${on ? 0.32 : 0.42}"/>`;
    }
    return (
      // Outer subtle glow behind lit tier
      (on ? `<rect x="${x - 3}" y="${ty + 1}" width="${w + 6}" height="${tierH - 2}" rx="4" fill="${col}" opacity="0.28"/>` : '') +
      // Cylindrical lens body
      `<rect x="${x}" y="${ty}" width="${w}" height="${tierH}" fill="url(#${col === '#ef4444' ? (on ? 'twRedOn' : 'twRedOff') : col === '#22c55e' ? (on ? 'twGrnOn' : 'twGrnOff') : on ? 'twYelOn' : 'twYelOff'})" stroke="#09090b" stroke-width="0.8"/>` +
      rStr +
      // Internal vertical specular rib highlight (glass reflection)
      `<rect x="${cx - 6}" y="${ty}" width="4" height="${tierH}" fill="#fff" opacity="${on ? 0.38 : 0.16}"/>` +
      // Dark seam divider ring between tiers
      `<rect x="${x}" y="${ty}" width="${w}" height="2.4" fill="#18181b" opacity="0.72"/>`
    );
  };

  return (
    // Drop shadow
    `<ellipse cx="${cx}" cy="${footY + 24}" rx="30" ry="6" fill="#000" opacity="0.42"/>` +
    // Top smooth light-gray dome cap with tiny center vent hole
    `<path d="M${x} ${redY}V${topY + 4}Q${x} ${topY} ${cx} ${topY}Q${x + w} ${topY} ${x + w} ${topY + 4}V${redY}Z" fill="url(#twGray)" stroke="#475569" stroke-width="0.9"/>` +
    `<ellipse cx="${cx}" cy="${topY + 3.5}" rx="${r}" ry="3.2" fill="#e5e7eb" stroke="#9ca3af" stroke-width="0.6"/>` +
    `<circle cx="${cx}" cy="${topY + 3.5}" r="1.4" fill="#374151"/>` +
    // 3 Fresnel tiers: RED (top), GREEN (middle), AMBER/YELLOW (bottom)
    fresnelRibs(redY, '#ef4444', red) +
    fresnelRibs(grnY, '#22c55e', grn) +
    fresnelRibs(yelY, '#f59e0b', yel) +
    // Bottom gray buzzer collar housing (matches IMG_3515_d9d6b687.jpeg)
    `<path d="M${x} ${collarY}H${x + w}V${poleY - 3}Q${x + w} ${poleY + 2} ${cx} ${poleY + 2}Q${x} ${poleY + 2} ${x} ${poleY - 3}Z" fill="url(#twGray)" stroke="#475569" stroke-width="0.9"/>` +
    `<rect x="${x}" y="${collarY}" width="${w}" height="3" fill="#fff" opacity="0.35"/>` +
    (bell
      ? `<path d="M${x - 7} ${collarY + 7}Q${x - 13} ${collarY + 13} ${x - 7} ${collarY + 19}M${x + w + 7} ${collarY + 7}Q${x + w + 13} ${collarY + 13} ${x + w + 7} ${collarY + 19}" fill="none" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>`
      : '') +
    // Slender metallic aluminum pole
    `<rect x="${cx - 4.8}" y="${poleY + 1}" width="9.6" height="${poleH + 6}" fill="url(#twGray)" stroke="#334155" stroke-width="0.8"/>` +
    // Flared black conical mounting pedestal base with 3 vertical ribs and bolt holes
    `<path d="M${cx - 10} ${footY}L${cx - 12} ${footY + 14}L${cx - 27} ${footY + 22}Q${cx} ${footY + 29} ${cx + 27} ${footY + 22}L${cx + 12} ${footY + 14}L${cx + 10} ${footY}Z" fill="#18181b" stroke="#09090b" stroke-width="1"/>` +
    `<ellipse cx="${cx}" cy="${footY + 22}" rx="27" ry="6.5" fill="#111827" stroke="#374151" stroke-width="0.9"/>` +
    `<ellipse cx="${cx}" cy="${footY}" rx="10" ry="2.6" fill="#27272a" stroke="#52525b" stroke-width="0.7"/>` +
    // Pedestal gusset ribs
    `<path d="M${cx} ${footY + 3}V${footY + 25}M${cx - 9} ${footY + 6}L${cx - 19} ${footY + 20}M${cx + 9} ${footY + 6}L${cx + 19} ${footY + 20}" stroke="#3f3f46" stroke-width="2.1" stroke-linecap="round"/>` +
    // Mounting flange bolt holes
    `<ellipse cx="${cx - 15}" cy="${footY + 21.5}" rx="3.4" ry="1.8" fill="#020617" stroke="#475569" stroke-width="0.6"/>` +
    `<ellipse cx="${cx + 15}" cy="${footY + 21.5}" rx="3.4" ry="1.8" fill="#020617" stroke="#475569" stroke-width="0.6"/>`
  );
}

// Track geometry (narrower carousel body so wide boards visibly overhang the curves)
const TR = { cx: 450, top: 585, bot: 1345, r: 105 };
function onTrack(u: number): [number, number, number] {
  const { cx, top, bot, r } = TR;
  const S = bot - top;
  const A = Math.PI * r;
  const P = 2 * S + 2 * A;
  let a = (((u % 1) + 1) % 1) * P;
  if (a < S) return [cx + r, top + a, 0];
  a -= S;
  if (a < A) {
    const t = a / r;
    return [cx + r * Math.cos(t), bot + r * Math.sin(t), (t * 180) / Math.PI];
  }
  a -= A;
  if (a < S) return [cx - r, bot - a, 180];
  a -= S;
  const t = Math.PI + a / r;
  return [cx + r * Math.cos(t), top + r * Math.sin(t), (t * 180) / Math.PI];
}

export interface LineAnimNodes {
  belt: SVGPathElement | null;
  chainDash: SVGPathElement | null;
  spkSm: SVGGElement[];
  spkCoax: SVGGElement | null;
  bigTop: SVGGElement | null;
  bigBot: SVGGElement | null;
  carts: Array<SVGGElement | null>;
}

export function collectLineAnimNodes(svgEl: SVGSVGElement): LineAnimNodes {
  const carts: Array<SVGGElement | null> = Array(12).fill(null);
  for (let i = 0; i < 12; i++) {
    carts[i] = svgEl.querySelector<SVGGElement>(`[data-anim="cart-${i}"]`);
  }
  return {
    belt: svgEl.querySelector<SVGPathElement>('[data-anim="belt"]'),
    chainDash: svgEl.querySelector<SVGPathElement>('[data-anim="chain-dash"]'),
    spkSm: Array.from(svgEl.querySelectorAll<SVGGElement>('[data-anim="spk-sm"]')),
    spkCoax: svgEl.querySelector<SVGGElement>('[data-anim="spk-coax"]'),
    bigTop: svgEl.querySelector<SVGGElement>('[data-anim="big-top"]'),
    bigBot: svgEl.querySelector<SVGGElement>('[data-anim="big-bot"]'),
    carts,
  };
}

export function applyLineMotionNodes(nodes: LineAnimNodes | null, pos: number, mot: number): void {
  if (!nodes) return;
  if (nodes.belt) {
    nodes.belt.setAttribute('stroke-dashoffset', (((-pos * 2180) % 18)).toFixed(2));
  }
  const smRot = ((mot * (14 / 12)) % 360).toFixed(2);
  for (let i = 0; i < nodes.spkSm.length; i++) {
    nodes.spkSm[i].setAttribute('transform', `rotate(${smRot} 450 755)`);
  }
  const rotMot = (mot % 360).toFixed(2);
  if (nodes.spkCoax) {
    nodes.spkCoax.setAttribute('transform', `rotate(${rotMot} ${TR.cx} ${TR.top})`);
  }
  if (nodes.chainDash) {
    nodes.chainDash.setAttribute(
      'stroke-dashoffset',
      ((-((mot * Math.PI) / 180) * 21) % 8.3).toFixed(2),
    );
  }
  if (nodes.bigTop) {
    nodes.bigTop.setAttribute('transform', `rotate(${rotMot} ${TR.cx} ${TR.top})`);
  }
  if (nodes.bigBot) {
    nodes.bigBot.setAttribute('transform', `rotate(${rotMot} ${TR.cx} ${TR.bot})`);
  }
  for (let i = 0; i < 12; i++) {
    const cart = nodes.carts[i];
    if (!cart) continue;
    const [x, y, ang] = onTrack(pos + i / 12);
    cart.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
  }
}

function ropeSw(
  s: SimState,
  k: string,
  sy: number,
  rx: number,
  dir: number,
  on: boolean,
  lab: string,
  endY = 1295,
): string {
  const pc = on ? 1 : 0;
  const bow = rx - dir * 48 * pc;
  const ry = sy + 14 + 3 * pc;
  const y0 = ry + 5;
  const topY = sy - 80;
  const g =
    // Top silver PG cable gland
    R(rx - 7, topY - 10, 14, 11, 'url(#metal)', 'stroke="#475569" stroke-width="1.1"', 2) +
    R(rx - 9, topY - 4, 18, 5, '#cbd5e1', 'stroke="#475569" stroke-width="1"', 1.5) +
    // Red vertical die-cast switch body (بالطول)
    R(rx - 20, topY + 1, 40, 56, '#b91c1c', 'stroke="#7f1d1d" stroke-width="1.5"', 5) +
    R(rx - 18, topY + 3, 36, 5, '#ef4444', 'opacity=".4"', 2) +
    // Black recessed cover plate + mounting screws + status LED
    R(rx - 15, topY + 7, 30, 44, '#111827', 'stroke="#334155" stroke-width="1"', 3) +
    C(rx - 10, topY + 12, 1.8, '#cbd5e1') +
    C(rx + 10, topY + 12, 1.8, '#cbd5e1') +
    C(rx - 10, topY + 46, 1.8, '#cbd5e1') +
    C(rx + 10, topY + 46, 1.8, '#cbd5e1') +
    R(rx - 9, topY + 18, 18, 12, '#1e293b', 'stroke="#475569" stroke-width="0.7"', 2) +
    C(rx, topY + 39, 4.2, on ? '#ef4444' : '#22c55e', on ? glow('#ef4444') : 'stroke="#09090b" stroke-width="1"') +
    // Black head housing + brass/black reset plunger (pops out when tripped)
    R(rx - 12, topY + 57, 24, 22, '#0f172a', 'stroke="#334155" stroke-width="1.2"', 3) +
    C(rx, topY + 68, 7.5, '#ca8a04', 'stroke="#78350f" stroke-width="1"') +
    C(rx, topY + 68 - pc * 2, 5.2, on ? '#ef4444' : '#18181b', 'stroke="#475569" stroke-width="1"') +
    // Rubber boot + steel pull shaft & metal ring connected inline to rope
    R(rx - 6, topY + 79, 12, 6 + 3 * pc, '#1e293b', 'stroke="#09090b" stroke-width="0.9"', 2) +
    `<path d="M${rx} ${topY + 85 + 3 * pc}V${ry - 4}" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>` +
    C(rx, ry, 5.2, 'none', 'stroke="url(#metal)" stroke-width="2.6"');
  const span = endY - y0;
  const y1 = y0 + span * 0.22;
  const y2 = y0 + span * 0.44;
  const y3 = y0 + span * 0.54;
  const y4 = y0 + span * 0.66;
  const y5 = y0 + span * 0.86;
  const y6 = endY;
  const d = `M${rx} ${y0}V${y1}V${y2}Q${bow} ${y3} ${rx} ${y4}V${y5}V${y6}`;
  return part(
    s,
    k,
    R(rx - 14, y0, 28, span + 42, 'transparent') +
      `<path d="${d}" fill="none" stroke="#d6a86b" stroke-width="3.5" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="#92400e" stroke-width="3.5" stroke-dasharray="4 4" opacity=".5"/>` +
      [y1, y2, y4, y5]
        .map((y) => C(rx, y, 5, 'none', 'stroke="#94a3b8" stroke-width="3"'))
        .join('') +
      `<path d="M${rx} ${y6}l-6 5 12 5-12 5 12 5-12 5 6 5" fill="none" stroke="#cbd5e1" stroke-width="2.5"/>` +
      C(rx, y6 + 38, 6, 'url(#metal)', 'stroke="#64748b"') +
      g,
    lab,
  );
}

function tvScr(s: SimState, d: DerivedState): string {
  let o = R(230, 30, 340, 180, '#020617', 'stroke="#475569" stroke-width="5"');
  if (!d.v) return o + T(400, 125, 'الشاشة طافية', 16, 'm');
  if (!d.pcPow || s.panel.dpOut) {
    return (
      o +
      R(240, 40, 320, 160, '#0f172a', '', 2) +
      T(400, 112, 'No Signal · لا توجد إشارة', 15, 'l') +
      T(400, 138, s.panel.dpOut ? 'كابل DisplayPort مفصول من PC1' : 'الكمبيوتر PC1 مفصول عن الكهرباء', 11, 'm')
    );
  }
  const linked = d.pcLink && d.plcLink;
  o +=
    R(240, 40, 320, 160, '#e2e8f0', '', 2) +
    R(240, 40, 320, 22, '#7f1d1d', '', 0) +
    T(290, 56, 'Production', 13, 'l');
  if (!linked) {
    o +=
      R(420, 43, 134, 16, '#f59e0b', '', 3) +
      T(487, 55, '⚠ NO LAN LINK', 10, 'k l');
  }
  const diffVal = s.count - s.tgt;
  const diffText = linked ? (diffVal > 0 ? `+${diffVal}` : diffVal) : '---';
  const diffBg = !linked ? '#fce7f3' : diffVal >= 0 ? '#dcfce7' : '#fee2e2';
  const diffStroke = !linked ? '#9d174d' : diffVal >= 0 ? '#15803d' : '#b91c1c';
  [
    ['Target', linked ? s.tgt : '---', '#fce7f3', '#9d174d'],
    ['Actul', linked ? s.count : '---', '#fce7f3', '#9d174d'],
    ['Diffrence', diffText, diffBg, diffStroke],
  ].forEach(([label, val, bg, st], i) => {
    const x = 245 + i * 75;
    o +=
      R(x, 65, 72, 40, String(bg), `stroke="${st}"`, 2) +
      T(x + 36, 78, label, 9.5, 'k l') +
      T(x + 36, 99, val, 17, 'k l');
  });

  const sideEmg = (i: number) => (i < 8 ? d.ins[5] : d.ins[8]);
  const sideStop = (i: number) => (i < 8 ? d.ins[4] : d.ins[7]);
  const sideHelp = (i: number) => (i < 8 ? d.ins[3] : d.ins[6]);
  const stAlarmType = (i: number): 'emg' | 'stop' | 'help' | null => {
    if (!linked || !d.smIns[i]) return null;
    const sg = stPlcSig(s, i);
    if (sideEmg(i) && (sg.es || !sg.any)) return 'emg';
    if (sideStop(i) && (sg.stop || !sg.any)) return 'stop';
    if (sideHelp(i) && (sg.help || !sg.any)) return 'help';
    return null;
  };
  const emgSt = linked ? s.sts.map((_, i) => (stAlarmType(i) === 'emg' ? i + 1 : 0)).filter(Boolean) : [];
  const stopSt = linked ? s.sts.map((_, i) => (stAlarmType(i) === 'stop' ? i + 1 : 0)).filter(Boolean) : [];
  const helpSt = linked ? s.sts.map((_, i) => (stAlarmType(i) === 'help' ? i + 1 : 0)).filter(Boolean) : [];
  const fmtSt = (arr: number[]) => arr.slice(0, 2).map((n) => String(n).padStart(2, '0')).join(',') + (arr.length > 2 ? '+' : '');

  if (!linked) {
    o += R(471, 65, 85, 40, '#64748b', 'stroke="#334155"', 3) + T(513.5, 90, 'NO LINK', 11, 'l');
  } else if (d.ins[5] || d.ins[8]) {
    o +=
      R(471, 65, 85, 40, '#b91c1c', 'stroke="#7f1d1d" stroke-width="1.4"', 3) +
      T(513.5, emgSt.length ? 81 : 90, 'E-STOP', 11.5, 'l') +
      (emgSt.length ? T(513.5, 98, `ST ${fmtSt(emgSt)}`, 10.5, 'l') : '');
  } else if (d.ins[4] || d.ins[7]) {
    o +=
      R(471, 65, 85, 40, '#dc2626', 'stroke="#991b1b" stroke-width="1.4"', 3) +
      T(513.5, stopSt.length ? 81 : 90, 'STOP', 12, 'l') +
      (stopSt.length ? T(513.5, 98, `ST ${fmtSt(stopSt)}`, 10.5, 'l') : '');
  } else if (d.ins[3] || d.ins[6]) {
    o +=
      R(471, 65, 85, 40, '#d97706', 'stroke="#92400e" stroke-width="1.4"', 3) +
      T(513.5, helpSt.length ? 81 : 90, 'HELP', 12, 'l') +
      (helpSt.length ? T(513.5, 98, `ST ${fmtSt(helpSt)}`, 10.5, 'l') : '');
  } else if (d.q1) {
    o += R(471, 65, 85, 40, '#16a34a', 'stroke="#15803d" stroke-width="1.4"', 3) + T(513.5, 91, 'Run', 16, 'l');
  } else {
    o += R(471, 65, 85, 40, '#dc2626', 'stroke="#991b1b" stroke-width="1.4"', 3) + T(513.5, 91, 'Stop', 15, 'l');
  }

  for (let i = 0; i < 16; i++) {
    const cx = 245 + (i % 8) * 39;
    const cy = i < 8 ? 111 : 155;
    const stType = stAlarmType(i);
    const isEmg = stType === 'emg';
    const isStop = stType === 'stop';
    const isHelp = stType === 'help';
    const tt = Math.floor((s.stt || [])[i] || 0);
    const tStr = `${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`;
    const numStr = String(i + 1).padStart(2, '0');

    if (isEmg || isStop || isHelp) {
      const bg = isHelp ? '#fef3c7' : '#fee2e2';
      const bd = isHelp ? '#d97706' : '#dc2626';
      const tag = isEmg ? 'EMG' : isStop ? 'STOP' : 'HELP';
      o +=
        R(cx, cy, 36, 40, bg, `stroke="${bd}" stroke-width="1.6"`, 3) +
        R(cx + 1, cy + 1, 34, 11, bd, '', 2) +
        T(cx + 18, cy + 9.5, tag, 7.6, 'l') +
        T(cx + 18, cy + 24, numStr, 11, 'k l') +
        T(cx + 18, cy + 36, tStr, 8.8, 'k l');
    } else {
      o +=
        R(cx, cy, 36, 40, '#f8fafc', 'stroke="#cbd5e1" stroke-width="0.9"', 3) +
        T(cx + 18, cy + 17, numStr, 11.5, 'k l') +
        T(cx + 18, cy + 32, tStr, 9, 'k l');
    }
  }
  return o;
}

function hmiScr(s: SimState, d: DerivedState): string {
  // Show the real anti-glare black glass from the Siemens KTP photo when 24V power is off or cut
  if (!d.v || s.cut?.[1032] || s.cut?.[1033]) return '';
  const sc = s.hs || 'home';

  // Unique defs for realistic LCD backdrop, glossy red power icon, and blue circle icon
  const defs =
    `<defs>` +
    `<linearGradient id="hmiLcdBg" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#e4e8ee"/><stop offset=".55" stop-color="#dce1e8"/><stop offset="1" stop-color="#d5dbe3"/>` +
    `</linearGradient>` +
    `<radialGradient id="hmiPwrRed" cx=".38" cy=".32" r=".7">` +
    `<stop offset="0" stop-color="#f87171"/><stop offset=".45" stop-color="#dc2626"/><stop offset="1" stop-color="#991b1b"/>` +
    `</radialGradient>` +
    `<linearGradient id="hmiChromeRing" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#f1f5f9"/><stop offset=".45" stop-color="#94a3b8"/><stop offset=".7" stop-color="#475569"/><stop offset="1" stop-color="#e2e8f0"/>` +
    `</linearGradient>` +
    `<radialGradient id="hmiBlueBtn" cx=".35" cy=".3" r=".75">` +
    `<stop offset="0" stop-color="#4f94e8"/><stop offset=".6" stop-color="#2b70c4"/><stop offset="1" stop-color="#1e4f91"/>` +
    `</radialGradient>` +
    `<linearGradient id="hmiSetTile" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#93d5f1"/><stop offset=".5" stop-color="#76c5ea"/><stop offset="1" stop-color="#60b5de"/>` +
    `</linearGradient>` +
    `</defs>`;

  // Exact KOOSHA logo mark (diagonal slate & gold bars) + English & Arabic name
  const kooshaLogo = (x: number, y: number, scL = 1) =>
    `<g transform="translate(${x} ${y}) scale(${scL})">` +
    // Interleaved diamond chevron icon
    `<g transform="translate(0 0)">` +
    `<polygon points="1,10 10,1 13.5,1 1,13.5" fill="#475569"/>` +
    `<polygon points="1,16.5 16.5,1 20,1 1,20" fill="#eab308"/>` +
    `<polygon points="4.5,20 20,4.5 20,8 8,20" fill="#475569"/>` +
    `<polygon points="11,20 20,11 20,14.5 14.5,20" fill="#eab308"/>` +
    `</g>` +
    `<text x="25" y="10.2" style="font:800 10.6px 'IBM Plex Mono',Arial,sans-serif;fill:#3b4652;text-anchor:start;letter-spacing:-.2px;direction:ltr">KOOSHA</text>` +
    `<text x="25" y="15.2" style="font:700 3.35px Arial,sans-serif;fill:#475569;text-anchor:start;letter-spacing:.15px;direction:ltr">FOR ENGINEERING EQUIPMENT</text>` +
    `<text x="49" y="20.6" style="font:700 4.5px Tahoma,Arial,sans-serif;fill:#55606e;text-anchor:middle">قوشة للمعدات الهندسية</text>` +
    `</g>`;

  // Clicking the KOOSHA logo returns Home (hh), matching clean real screen with no extra bar
  const logoHome = part(
    s,
    'hh',
    `<rect x="115" y="370" width="90" height="27" fill="transparent"/>` + kooshaLogo(119, 373, 1.02),
    'الرئيسية',
  );

  // Subtle corner home glyph on sub-screens for easy touch back (in addition to real F1 key & logo tap)
  const homeGhost = part(
    s,
    'hh',
    `<rect x="323" y="372" width="19" height="16" rx="2" fill="#e2e8f0" fill-opacity=".55" stroke="#94a3b8" stroke-width=".6"/>` +
      `<text x="332.5" y="383.5" style="font:700 10px sans-serif;fill:#475569;text-anchor:middle">⌂</text>`,
    'الرئيسية (F1)',
  );

  let o =
    defs +
    R(113, 368, 234, 130, 'url(#hmiLcdBg)', 'stroke="#334155" stroke-width=".9"', 1);

  // Show discreet NO PLC badge only when Profinet link or PLC power is actually down
  const linkBad = !d.hmiLink || !d.plcLink || !d.plcPow;
  if (linkBad) {
    o +=
      R(276, 372, 43, 13, '#f59e0b', 'stroke="#92400e" stroke-width=".6"', 1.5) +
      `<text x="297.5" y="381" style="font:800 6.8px 'IBM Plex Mono',sans-serif;fill:#111827;text-anchor:middle;direction:ltr">NO PLC</text>`;
  }

  // Soft blue recessed rounded value box helper (used in Target & Task time screens)
  const fieldBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    val: string | number,
    selected = false,
    fs = 10.5,
  ) =>
    R(x, y, w, h, '#e8ecf2', 'stroke="#334155" stroke-width=".85"', 4) +
    (selected
      ? R(x + (w - Math.min(w - 6, String(val).length * (fs * 0.62) + 4)) / 2, y + 3, Math.min(w - 6, String(val).length * (fs * 0.62) + 4), h - 6, '#274f9e', '', 0.5)
      : '') +
    `<text x="${x + w / 2}" y="${y + h / 2 + fs * 0.35}" style="font:800 ${fs}px 'IBM Plex Mono',Arial,sans-serif;fill:${selected ? '#ffffff' : '#334155'};text-anchor:middle;direction:ltr">${val}</text>`;

  // ---- HOME SCREEN (matches IMG_3235_62e7a104.jpeg) ----
  if (sc === 'home') {
    // 3 stacked hollow white bars inside the blue circular menu/target button
    const barsIcon =
      `<rect x="257" y="458" width="22" height="4.2" rx=".7" fill="none" stroke="#eef4fb" stroke-width="1.35"/>` +
      `<rect x="257" y="465" width="22" height="4.2" rx=".7" fill="none" stroke="#eef4fb" stroke-width="1.35"/>` +
      `<rect x="257" y="472" width="22" height="4.2" rx=".7" fill="none" stroke="#eef4fb" stroke-width="1.35"/>` +
      `<rect x="257" y="458" width="8" height="4.2" rx=".5" fill="#eef4fb"/>` +
      `<rect x="257" y="465" width="12" height="4.2" rx=".5" fill="#eef4fb"/>` +
      `<rect x="257" y="472" width="6" height="4.2" rx=".5" fill="#eef4fb"/>`;

    // Soft white gear silhouette inside Settings cyan tile
    const gearIcon = Array.from(
      { length: 8 },
      (_, i) =>
        `<rect x="315.4" y="447.8" width="4.4" height="5.2" rx=".8" fill="#d9f0fb" transform="rotate(${i * 45} 317.6 460.2)"/>`,
    ).join('');

    o +=
      kooshaLogo(119, 373, 1.02) +
      // Red glossy Power icon (bottom-left)
      C(141, 467, 22, 'url(#hmiChromeRing)', 'stroke="#334155" stroke-width=".6"') +
      C(141, 467, 19.2, 'url(#hmiPwrRed)') +
      `<path d="M135.2 461.4a8.4 8.4 0 1 0 11.6 0" fill="none" stroke="#f8fafc" stroke-width="2.7" stroke-linecap="round"/>` +
      `<line x1="141" y1="457.2" x2="141" y2="465.2" stroke="#f8fafc" stroke-width="2.7" stroke-linecap="round"/>` +
      // Blue circular Target/Production button (opens Target screen)
      part(
        s,
        'hT',
        C(268, 467, 20.5, 'url(#hmiBlueBtn)', 'stroke="#1e4b86" stroke-width=".6"') + barsIcon,
        'تارجت',
      ) +
      // Light cyan square Settings tile (opens Settings / Login screen)
      part(
        s,
        'hS',
        R(296, 444, 43, 43, 'url(#hmiSetTile)', 'stroke="#58aad3" stroke-width=".5"', 1) +
          gearIcon +
          C(317.6, 460.2, 9.6, '#d9f0fb') +
          C(317.6, 460.2, 4.3, '#72c2e7') +
          `<text x="317.5" y="481.5" style="font:600 6.5px Arial,sans-serif;fill:#eef9ff;text-anchor:middle;direction:ltr">Settings</text>`,
        'إعدادات',
      );
  }

  // ---- TARGET SCREEN (matches IMG_3238_9b0b75ee.jpeg & IMG_3236_93cdb4e5.jpeg) ----
  if (sc === 'tgt') {
    o +=
      logoHome +
      homeGhost +
      R(170, 377, 152, 114, '#aebfdf', 'stroke="#94a9ce" stroke-width=".7"', 3) +
      part(s, 'kpT', fieldBox(190, 386, 62, 23, linkBad ? '####' : s.tgt, !linkBad, 10.5), 'اكتب التارجت') +
      `<text x="262" y="401.5" style="font:700 10.5px Arial,sans-serif;fill:#475569;text-anchor:start;direction:ltr">Target</text>` +
      fieldBox(190, 422, 62, 23, linkBad ? '####' : s.count, false, 10.5) +
      `<text x="262" y="437.5" style="font:700 10.5px Arial,sans-serif;fill:#475569;text-anchor:start;direction:ltr">Actul</text>` +
      fieldBox(190, 458, 62, 23, linkBad ? '####' : s.count - s.tgt, false, 10.5) +
      `<text x="262" y="473.5" style="font:700 10.5px Arial,sans-serif;fill:#475569;text-anchor:start;direction:ltr">Diffrence</text>`;
  }

  // ---- TASK TIME / SETTINGS ADMIN SCREEN (matches IMG_3240_4aca139d.jpeg) ----
  if (sc === 'spd' || (sc === 'set' && s.adm)) {
    const taskTimeStr = `${taskTimeFromSpeed(s.spd).toFixed(2)} MIN`;
    o +=
      logoHome +
      homeGhost +
      // Full-width periwinkle-blue horizontal strip
      R(115, 412, 229, 39, '#aebfdf', 'stroke="#7e94bc" stroke-width=".7"', 2) +
      `<text x="119" y="435" style="font:600 8.8px Arial,sans-serif;fill:#2b3644;text-anchor:start;direction:ltr">Task time</text>` +
      part(s, 'kpS', fieldBox(162, 422, 64, 19, linkBad ? '####' : taskTimeStr, !linkBad, 8.2), 'اكتب الزمن') +
      `<text x="234" y="435" style="font:600 8.8px Arial,sans-serif;fill:#2b3644;text-anchor:start;direction:ltr">Target</text>` +
      part(s, 'kpT', fieldBox(267, 422, 64, 19, linkBad ? '####' : s.tgt, false, 9.2), 'اكتب التارجت') +
      // Classic wide emerald-teal Reset Target button
      part(
        s,
        'hr',
        `<g opacity="${linkBad ? '0.52' : '1'}">` +
          R(124, 466, 200, 19, '#1f8e6c', 'stroke="#166a50" stroke-width=".7"', 1) +
          `<text x="224" y="479" style="font:700 9.5px Arial,sans-serif;fill:#111827;text-anchor:middle;direction:ltr">Reset Target</text>` +
          `</g>`,
        'ريست',
      );
  }

  // ---- ADMIN LOGIN SCREEN (cohesive with IMG_3240 style) ----
  if (sc === 'set' && !s.adm) {
    o +=
      logoHome +
      homeGhost +
      R(115, 405, 229, 49, '#aebfdf', 'stroke="#7e94bc" stroke-width=".7"', 2) +
      `<text x="126" y="423" style="font:600 8.8px Arial,sans-serif;fill:#2b3644;text-anchor:start;direction:ltr">User</text>` +
      fieldBox(182, 411, 148, 17, 'Admin', false, 9.2) +
      `<text x="126" y="444" style="font:600 8.8px Arial,sans-serif;fill:#2b3644;text-anchor:start;direction:ltr">Password</text>` +
      part(s, 'hL', fieldBox(182, 432, 148, 17, '••••', true, 10), 'إدخال كلمة السر') +
      part(
        s,
        'hL',
        R(124, 466, 200, 19, '#1f8e6c', 'stroke="#166a50" stroke-width=".7"', 1) +
          `<text x="224" y="479" style="font:700 9.5px Arial,sans-serif;fill:#111827;text-anchor:middle;direction:ltr">Login</text>`,
        'دخول',
      ) +
      (s.pwBad
        ? `<text x="292" y="384" style="font:700 7.5px Arial,sans-serif;fill:#dc2626;text-anchor:middle;direction:ltr">Wrong!</text>`
        : '');
  }

  // ---- REAL SIEMENS TOUCH NUMERIC KEYPAD (matches IMG_3239_8cd48e24.jpeg) ----
  if (s.kp) {
    const rawVal = s.kp.t === 'pw' ? '•'.repeat(s.kp.v.length) : s.kp.v || '';
    const dispVal = rawVal.length > 0 ? rawVal : '';
    const selW = Math.max(0, Math.min(180, dispVal.length * 5.8 + 4));

    const kBtn = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      fg = '#334155',
      fs = 8.4,
    ) =>
      R(x, y, w, h, '#d6dbe4', 'stroke="#788394" stroke-width=".7"', 0.5) +
      `<text x="${x + w / 2}" y="${y + h / 2 + fs * 0.35}" style="font:600 ${fs}px Arial,sans-serif;fill:${fg};text-anchor:middle;direction:ltr">${label}</text>`;

    o +=
      R(113, 368, 234, 130, '#d5dae3', 'stroke="#475569" stroke-width=".8"', 0.5) +
      // Top grey title bar + white X close button
      R(113, 368, 234, 14, '#9ea7b6', '', 0) +
      part(
        s,
        'kx',
        `<rect x="328" y="368" width="19" height="14" fill="transparent"/>` +
          `<text x="337.5" y="378.5" style="font:700 10px Arial,sans-serif;fill:#f8fafc;text-anchor:middle">×</text>`,
        'إغلاق',
      ) +
      // Long recessed input box with highlighted blue value + circular X clear button
      R(129, 389, 202, 16, '#dde2ea', 'stroke="#7d8898" stroke-width=".7"', 0.5) +
      (dispVal
        ? R(132, 391.5, selW, 11, '#274f9e', '', 0) +
          `<text x="134" y="400.2" style="font:700 8px 'IBM Plex Mono',Arial,sans-serif;fill:#ffffff;text-anchor:start;direction:ltr">${dispVal}</text>`
        : `<text x="134" y="400.2" style="font:700 8px 'IBM Plex Mono',Arial,sans-serif;fill:#475569;text-anchor:start;direction:ltr">|</text>`) +
      part(
        s,
        'kb',
        C(322.5, 397, 4.8, '#8d96a5') +
          `<text x="322.5" y="399.8" style="font:700 7.2px Arial,sans-serif;fill:#f8fafc;text-anchor:middle">×</text>`,
        'مسح',
      );

    // Left 3x4 numeric pad (7 8 9 / 4 5 6 / 1 2 3 / 0 - .)
    const numRows = [
      ['7', '8', '9'],
      ['4', '5', '6'],
      ['1', '2', '3'],
      ['0', '-', '.'],
    ];
    numRows.forEach((row, ri) => {
      row.forEach((ch, ci) => {
        const x = 129 + ci * 23.5;
        const y = 414 + ri * 19.8;
        const id = ch === '-' ? 'kd-' : `kd${ch}`;
        const el = kBtn(x, y, 21.5, 17.8, ch, '#334155', 8.8);
        o += ch === '-' ? el : part(s, id, el, ch);
      });
    });

    // Right 4x4 Siemens control pad (A B C <- / D E F Enter / Del Home End / Esc Help <- ->)
    const rx = (ci: number) => 229 + ci * 25.5;
    const ry = (ri: number) => 414 + ri * 19.8;
    // Row 0: A B C (muted) + Backspace arrow
    o +=
      kBtn(rx(0), ry(0), 23.5, 17.8, 'A', '#8d96a5', 8.2) +
      kBtn(rx(1), ry(0), 23.5, 17.8, 'B', '#8d96a5', 8.2) +
      kBtn(rx(2), ry(0), 23.5, 17.8, 'C', '#8d96a5', 8.2) +
      part(s, 'kb', kBtn(rx(3), ry(0), 24.5, 17.8, '←', '#334155', 11), 'مسح');
    // Row 1: D E F (muted) + tall Enter spanning rows 1 & 2
    o +=
      kBtn(rx(0), ry(1), 23.5, 17.8, 'D', '#8d96a5', 8.2) +
      kBtn(rx(1), ry(1), 23.5, 17.8, 'E', '#8d96a5', 8.2) +
      kBtn(rx(2), ry(1), 23.5, 17.8, 'F', '#8d96a5', 8.2) +
      part(s, 'ke', kBtn(rx(3), ry(1), 24.5, 37.6, '↵', '#334155', 13.5), 'إدخال');
    // Row 2: Del Home End
    o +=
      part(s, 'kb', kBtn(rx(0), ry(2), 23.5, 17.8, 'Del', '#334155', 7.3), 'مسح') +
      kBtn(rx(1), ry(2), 23.5, 17.8, 'Home', '#8d96a5', 6.5) +
      kBtn(rx(2), ry(2), 23.5, 17.8, 'End', '#8d96a5', 6.8);
    // Row 3: Esc Help <- ->
    o +=
      part(s, 'kx', kBtn(rx(0), ry(3), 23.5, 17.8, 'Esc', '#334155', 7.3), 'إلغاء') +
      kBtn(rx(1), ry(3), 23.5, 17.8, 'Help', '#334155', 7.1) +
      kBtn(rx(2), ry(3), 23.5, 17.8, '←', '#334155', 10) +
      kBtn(rx(3), ry(3), 24.5, 17.8, '→', '#334155', 10);
  }

  return `<g transform="translate(104.2 361.3) scale(1.0786 1.0838) translate(-113 -368)">${o}</g>`;
}

// Invisible native hit zones aligned pixel-accurately over the real KTP bezel membrane keys (F1-F4)
// so the original physical Siemens keys show cleanly with subtle press feedback only.
const fkeys = (s: SimState) =>
  [
    { id: 'fk1', tip: 'F1 (الرئيسية)' },
    { id: 'fk2', tip: 'F2 (السرعة)' },
    { id: 'fk3', tip: 'F3' },
    { id: 'fk4', tip: 'F4' },
  ]
    .map((fk, i) => {
      const kx = 109.2 + i * 31.5;
      const ky = 525.2;
      const down = s.down === fk.id;
      return part(
        s,
        fk.id,
        `<rect x="${(kx - 2).toFixed(1)}" y="519" width="29" height="32" rx="2" fill="transparent"/>` +
          (down
            ? `<rect x="${kx.toFixed(1)}" y="${ky}" width="24" height="23.5" rx="1.5" fill="#0f172a" fill-opacity="0.24" stroke="#f8fafc" stroke-opacity="0.55" stroke-width=".9"/>`
            : ''),
        fk.tip,
      );
    })
    .join('');

function renderDoorFace(s: SimState, d: DerivedState, showOpenBtn = true): string {
  // Cabinet frame + door metal surface
  let o =
    R(28, 18, 544, 814, '#64748b', 'stroke="#334155" stroke-width="3"', 14) +
    body(40, 30, 520, 790, '#cbd5e1');

  // Industrial hinges on left + cam locks on right
  [115, 420, 725].forEach((hy) => {
    o +=
      R(26, hy - 22, 20, 44, 'url(#metal)', 'stroke="#475569" stroke-width="1.5"', 4) +
      screw(36, hy - 12, 3.2) +
      screw(36, hy + 12, 3.2);
  });
  [210, 620].forEach((ly) => {
    o +=
      R(530, ly - 24, 24, 48, '#1e293b', 'stroke="#475569" stroke-width="1.5"', 5) +
      C(542, ly, 9, '#94a3b8', 'stroke="#334155" stroke-width="1.5"') +
      R(540, ly - 6, 4, 12, '#0f172a', '', 1);
  });

  // Schedule frame
  o +=
    R(150, 92, 300, 195, '#fff', 'stroke="#94a3b8"') +
    Array.from({ length: 8 }, (_, i) => `<path d="M165 ${128 + i * 19}h270" stroke="#cbd5e1" stroke-width="2"/>`).join('') +
    T(300, 114, 'جدول الخط', 16, 'k');

  // Real Siemens KTP400 HMI photo + live touch UI
  o += part(
    s,
    'hmi',
    `<image href="${PART_PHOTOS.ktp}" x="60" y="315" width="340" height="251.5"/>` +
      hmiScr(s, d) +
      fkeys(s),
    'شاشة اللمس',
  );

  // Door E-stop & Start
  o += part(s, 'es', mush(475, 380, 36, s.es) + T(475, 458, 'طوارئ', 17, 'k'), 'طوارئ');
  o += part(
    s,
    'start',
    C(475, 520, 34, 'url(#metal)') +
      C(475, 520, s.start > 0 ? 22 : 26, '#16a34a', d.k ? glow('#22c55e') : '') +
      T(475, 582, 'ستارت', 17, 'k'),
    'ستارت',
  );

  // Schneider Red/Yellow Main Isolator 1S0
  const isoRot = s.main ? -90 : 0;
  o += part(
    s,
    'main',
    GT(
      426,
      641,
      112 / 250,
      partImage('isob') + `<g transform="rotate(${isoRot} 133 133)">${partImage('isoh')}</g>`,
    ) + T(482, 630, `مفتاح الفصل ${s.main ? 'ON' : 'OFF'}`, 14, 'k l'),
    'مفتاح الفصل',
  );

  // HV Warning placard & nameplate
  o +=
    R(120, 640, 90, 90, '#f97316', 'stroke="#1e293b" stroke-width="2"') +
    T(165, 690, '⚠', 38) +
    T(165, 718, '230/400V', 10, 'k l') +
    R(228, 668, 144, 34, '#1e293b', 'stroke="#64748b"', 4) +
    T(300, 690, 'لوحة الكاروسيل', 18);

  if (showOpenBtn) {
    o += part(
      s,
      'openPanel',
      R(205, 756, 190, 44, '#0f172a', 'stroke="#38bdf8" stroke-width="2"', 10) +
        `<text x="300" y="784" style="font:700 17px sans-serif;text-anchor:middle;fill:#e0f2fe">🔓 افتح اللوحة</text>`,
      'افتح اللوحة',
    );
  }

  return o;
}

export const SIM_VIEWS: Record<SimViewId, SimViewDef> = {
  line: {
    w: 900,
    h: 1660,
    draw(s, d) {
      let o = '';
      // Interactive realistic dark jacketed PVC cables exiting top PG glands on the panel roof
      // Separate dedicated cables for pull-cord emergency switches (#4, #5), bottom-fed beacons (#8), and click-to-activate tracing
      const doorX = 614;
      const doorTopY = 182;

      const glands: Array<{ key: string; x: number; col: string; on: boolean }> = [
        { key: 'cdisp', x: 625, col: s.panel.dpOut ? '#ef4444' : '#38bdf8', on: d.v && d.pcPow && !s.panel.dpOut },
        { key: 'cpwr', x: 639, col: '#ef4444', on: true },
        { key: 'cmot', x: 653, col: '#f97316', on: d.run },
        { key: 'crope1', x: 667, col: s.liml ? '#ef4444' : '#22c55e', on: d.v && !d.esr && !d.esl && !s.liml },
        { key: 'crope2', x: 681, col: s.limr ? '#ef4444' : '#22c55e', on: d.v && !d.esr && !d.esl && !s.limr },
        { key: 'ctherm', x: 695, col: d.ins[1] ? '#ef4444' : '#38bdf8', on: d.run || d.ins[1] },
        { key: 'ccnt', x: 709, col: '#facc15', on: d.v && s.f !== 'cnt' && limHit(s.pos) },
        { key: 'cblL', x: 723, col: '#fbbf24', on: d.v && (d.left || d.right) },
        { key: 'ctower', x: 737, col: '#a78bfa', on: d.v && (d.red || d.yel || d.grn || Boolean(d.bell)) },
        {
          key: 'cstL',
          x: 751,
          col: '#fbbf24',
          on: d.v && (d.left || s.sts.slice(0, 8).some((_, i) => stPlcSig(s, i).any)),
        },
        {
          key: 'cstR',
          x: 765,
          col: '#fbbf24',
          on: d.v && (d.right || s.sts.slice(8, 16).some((_, i) => stPlcSig(s, i + 8).any)),
        },
      ];

      if (s.showCables) {
        const hitNow = limHit(s.pos);
        const leftStOn = glands[9].on;
        const rightStOn = glands[10].on;

        // #1 TV Display cable (top entry into TV)
        o += flexCablePart(
          s,
          'cdisp',
          'M625 170 V116 Q625 106 615 106 H320 Q308 106 308 118 V148',
          glands[0].col,
          glands[0].on,
          4.4,
          'كابل شاشة الإنتاج #1',
        );

        // #2 Main 220V incoming power feeder cable
        o +=
          flexCablePart(
            s,
            'cpwr',
            'M639 170 V20',
            glands[1].col,
            glands[1].on,
            4.8,
            'كابل التغذية الرئيسي 220V #2',
          ) +
          `<text x="639" y="14" style="font:800 10px sans-serif;fill:#f87171;text-anchor:middle" pointer-events="none">220V</text>`;

        // #3 Motor 3-phase power cable (dedicated run to motor box)
        o += flexCablePart(
          s,
          'cmot',
          'M653 170 V128 Q653 118 643 118 H500 Q490 118 490 128 V807 Q490 817 480 817 H470',
          '#f97316',
          d.run,
          4.6,
          'كابل الموتور 3 فاز #3',
        );

        // #6 Motor thermal sensor cable (dedicated run parallel to motor power)
        o += flexCablePart(
          s,
          'ctherm',
          'M695 170 V135 Q695 125 685 125 H508 Q498 125 498 135 V815 Q498 825 488 825 H470',
          s.hot ? '#ef4444' : '#38bdf8',
          d.run || (d.v && s.hot),
          3.4,
          'كابل حساس حرارة الموتور #6',
        );

        // #7 Counter limit switch cable (dedicated run to cnt top)
        o += flexCablePart(
          s,
          'ccnt',
          'M709 170 V142 Q709 132 699 132 H516 Q506 132 506 142 V926 Q506 936 496 936 H473 V940',
          '#facc15',
          d.v && hitNow,
          3.6,
          'كابل سنسور العدّاد #7',
        );

        // #9 Signal tower cable (dedicated run into black pedestal base)
        o += flexCablePart(
          s,
          'ctower',
          'M737 170 V148 Q737 138 727 138 H598 Q588 138 588 148 V386 Q588 396 578 396 H546',
          '#a78bfa',
          glands[8].on,
          4,
          'كابل برج الإشارة #9',
        );

        // #8 Left Warning Beacon cable — enters lamp FROM THE BOTTOM (من تحت)
        o += flexCablePart(
          s,
          'cblL',
          'M723 170 V100 Q723 90 713 90 H52 Q42 90 42 100 V340 Q42 350 52 350 H58 Q68 350 68 340 V168',
          '#fbbf24',
          d.v && d.left,
          3.6,
          'كابل لمبة الشمال #8',
        );

        // #8 Right Warning Beacon cable — enters lamp FROM THE BOTTOM (من تحت)
        o += flexCablePart(
          s,
          'cblR',
          'M723 170 V100 Q723 90 733 90 H858 Q868 90 868 100 V222 Q868 232 858 232 H848 Q838 232 838 222 V168',
          '#fbbf24',
          d.v && d.right,
          3.6,
          'كابل لمبة اليمين #8',
        );

        // #4 Left Pull-Cord Emergency Switch — SEPARATE DEDICATED CABLE (لوحده)
        o += flexCablePart(
          s,
          'crope1',
          'M667 170 V82 Q667 72 657 72 H126 Q116 72 116 82 V360 Q116 370 126 370 H204 Q214 370 214 380 V575 Q214 585 224 585 H265',
          glands[3].col,
          glands[3].on,
          3.9,
          'كابل حبل الطوارئ الشمال #4',
        );

        // #5 Right Pull-Cord Emergency Switch — SEPARATE DEDICATED CABLE (لوحده)
        o += flexCablePart(
          s,
          'crope2',
          'M681 170 V120 Q681 110 691 110 H776 Q786 110 786 120 V428 Q786 438 776 438 H696 Q686 438 686 448 V575 Q686 585 676 585 H635',
          glands[4].col,
          glands[4].on,
          3.9,
          'كابل حبل الطوارئ اليمين #5',
        );

        // #10 Left Stations 1–8 — separate cable from pull-cord
        o += flexCablePart(
          s,
          'cstL',
          'M751 170 V70 Q751 60 741 60 H114 Q104 60 104 70 V374 Q104 384 114 384 H191 Q201 384 201 394 V1424',
          '#fbbf24',
          leftStOn,
          4.2,
          'كابل ستيشنات الشمال #10',
        );

        // #11 Right Stations 9–16 — separate cable from pull-cord
        o += flexCablePart(
          s,
          'cstR',
          'M765 170 V106 Q765 96 775 96 H792 Q802 96 802 106 V442 Q802 452 792 452 H709 Q699 452 699 462 V1424',
          '#fbbf24',
          rightStOn,
          4.2,
          'كابل ستيشنات اليمين #11',
        );

        // Compact PG Cable Glands mounted flush on the panel roof
        o += `<g pointer-events="none" aria-hidden="true">`;
        glands.forEach((g) => {
          const isSel = s.selectedWire === g.key || (g.key === 'cblL' && s.selectedWire === 'cblR');
          o +=
            R(g.x - 3.6, doorTopY - 14, 7.2, 5, '#0f172a', 'stroke="#334155" stroke-width="0.7"', 1.5) +
            R(g.x - 5.2, doorTopY - 9, 10.4, 6.5, 'url(#metal)', `stroke="${isSel ? g.col : '#334155'}" stroke-width="${isSel ? '1.3' : '0.8'}"`, 1.2) +
            R(g.x - 6, doorTopY - 3, 12, 3.5, '#334155', 'stroke="#0f172a" stroke-width="0.7"', 0.8) +
            R(g.x - 4.2, doorTopY - 15.5, 8.4, 2, g.col, isSel ? glow(g.col) : 'opacity=".9"', 0.8);
        });
        o += `</g>`;
      }

      // Production display TV shifted left and lowered slightly below its previous position
      o += part(s, 'tv', `<g transform="translate(-92 116)">${tvScr(s, d)}</g>`, 'شاشة الإنتاج');

      // Realistic cylindrical Fresnel Signal Tower (matches IMG_3515_d9d6b687.jpeg) between TV and Panel
      o += part(
        s,
        'tower',
        stackLightSvg(546, 148, d.red, d.grn, d.yel, Boolean(d.bell)) +
          T(546, 422, d.bell ? '🔔 جرس' : 'برج الإشارة', 13),
        'برج الإشارة',
      );

      const realDoorPreview = renderDoorFace(s, d, false);
      o += part(
        s,
        'openDoor',
        `<g pointer-events="none">` +
          R(doorX + 5, doorTopY + 5, 163, 234, '#000', 'opacity=".35"', 8) +
          `<g transform="translate(${doorX} ${doorTopY}) scale(0.28) translate(-28 -18)">${realDoorPreview}</g>` +
          `</g>` +
          R(doorX, doorTopY, 163, 234, 'transparent') +
          R(doorX + 28, doorTopY + 237, 106, 18, '#0f172a', 'stroke="#38bdf8" stroke-width="1.2"', 6) +
          `<text x="${doorX + 81}" y="${doorTopY + 249.5}" style="font:700 10.5px sans-serif;text-anchor:middle;fill:#e0f2fe">وش اللوحة</text>`,
        'وش اللوحة',
      );

      o +=
        part(s, 'bl', T(68, 130, 'لمبة الشمال', 14) + beacon(s.t, 68, 160, 62, d.left), 'لمبة الشمال') +
        part(s, 'br', T(838, 130, 'اليمين', 14) + beacon(s.t, 838, 160, 56, d.right), 'لمبة اليمين');

      // Narrower Chain track
      const path = `M${TR.cx + TR.r} ${TR.top}V${TR.bot}A${TR.r} ${TR.r} 0 0 1 ${TR.cx - TR.r} ${TR.bot}V${TR.top}A${TR.r} ${TR.r} 0 0 1 ${TR.cx + TR.r} ${TR.top}Z`;
      o += part(
        s,
        'chain',
        `<path d="${path}" fill="none" stroke="#334155" stroke-width="34"/>` +
          `<path data-anim="belt" d="${path}" fill="none" stroke="#cbd5e1" stroke-width="10" stroke-dasharray="12 6" stroke-dashoffset="${((-s.pos * 2180) % 18).toFixed(2)}"/>`,
        'الجنزير',
      );

      // Worm geared motor 1M5 mounted vertically (بالطول) inside the narrower track, terminal box on top
      const mx = 450;
      const my = 755;
      const chainLoop = `M${mx - 17.5} ${my}L${TR.cx - 21} ${TR.top}A21 21 0 0 1 ${TR.cx + 21} ${TR.top}L${mx + 17.5} ${my}A17.5 17.5 0 0 1 ${mx - 17.5} ${my}Z`;
      const smallSpkTeeth = Array.from(
        { length: 12 },
        (_, i) =>
          `<rect x="${mx - 2.3}" y="${my - 21}" width="4.6" height="8" rx="1.2" fill="#e2e8f0" stroke="#334155" stroke-width="0.9" transform="rotate(${i * 30} ${mx} ${my})"/>`,
      ).join('');
      const coaxSpkTeeth = Array.from(
        { length: 14 },
        (_, i) =>
          `<rect x="${TR.cx - 2.5}" y="${TR.top - 25}" width="5" height="8" rx="1.1" fill="#cbd5e1" stroke="#334155" stroke-width="0.8" transform="rotate(${(i * 360) / 14} ${TR.cx} ${TR.top})"/>`,
      ).join('');
      const bigCurveSprocketSvg = (cy: number, rotDeg: number) => {
        const teeth = Array.from(
          { length: 26 },
          (_, i) =>
            `<rect x="${TR.cx - 3.8}" y="${cy - 103}" width="7.6" height="12" rx="1.8" fill="#94a3b8" stroke="#334155" stroke-width="0.9" transform="rotate(${(i * 360) / 26} ${TR.cx} ${cy})"/>`,
        ).join('');
        const holes = Array.from({ length: 6 }, (_, i) => {
          const ang = (i * 60 * Math.PI) / 180;
          const hx = TR.cx + Math.cos(ang) * 53;
          const hy = cy + Math.sin(ang) * 53;
          return C(hx, hy, 9.2, '#0f172a', 'stroke="#475569" stroke-width="1.5"');
        }).join('');
        return (
          `<g data-anim="${cy === TR.top ? 'big-top' : 'big-bot'}" transform="rotate(${rotDeg} ${TR.cx} ${cy})">` +
          teeth +
          C(TR.cx, cy, 94, 'url(#metal)', 'stroke="#475569" stroke-width="2"') +
          C(TR.cx, cy, 82, 'none', 'stroke="#64748b" stroke-width="1.4" opacity=".55"') +
          holes +
          C(TR.cx, cy, 24, 'url(#metal)', 'stroke="#334155" stroke-width="1.8"') +
          C(TR.cx, cy, 10, '#64748b', 'stroke="#1e293b" stroke-width="1.3"') +
          R(TR.cx - 1.8, cy - 11, 3.6, 4.5, '#0f172a', '', 0.7) +
          `</g>`
        );
      };
      const hexBolt = (bx: number, by: number) =>
        C(bx, by, 2.8, '#cbd5e1', 'stroke="#334155" stroke-width="0.9"') + C(bx, by, 1.2, '#475569');

      // 1) Vertical geared motor + meshed roller chain (drawn UNDER the Big Curve Sprocket)
      const motorUnderSvg =
        R(mx - 27, my - 27, 54, 54, 'url(#motorBlueBox)', 'stroke="#172554" stroke-width="1.8"', 7) +
        R(mx - 21, my - 30, 42, 5, '#1e3a8a', 'stroke="#172554" stroke-width="1"', 2) +
        [-14, -7, 0, 7, 14].map((dx) => `<path d="M${mx + dx} ${my - 25}v9" stroke="#60a5fa" stroke-width="1.1" opacity=".4"/>`).join('') +
        hexBolt(mx - 20, my - 20) +
        hexBolt(mx + 20, my - 20) +
        hexBolt(mx - 20, my + 20) +
        hexBolt(mx + 20, my + 20) +
        C(mx + 15, my + 16, 4, '#0f172a', 'stroke="#334155" stroke-width="1"') +
        C(mx, my, 21.5, '#0f172a', 'stroke="#475569" stroke-width="1.2"') +
        R(mx - 19, my + 27, 38, 12, '#1e40af', 'stroke="#172554" stroke-width="1.4"', 3) +
        R(mx - 25, my + 38, 50, 62, 'url(#motorBlue)', 'stroke="#172554" stroke-width="1.6"', 7) +
        [-19, -12, -5, 2, 9, 16].map((dx) => `<path d="M${mx + dx} ${my + 41}v56" stroke="#60a5fa" stroke-width="1.4" opacity=".55"/>`).join('') +
        R(mx - 12, my + 41, 24, 8.5, '#e2e8f0', 'stroke="#475569" stroke-width="0.9"', 1.5) +
        TX(mx, my + 47.5, '1M5', 6.3, '#0f172a') +
        `<path d="M${mx - 24} ${my + 100}V${my + 106}Q${mx - 24} ${my + 117} ${mx} ${my + 117}Q${mx + 24} ${my + 117} ${mx + 24} ${my + 106}V${my + 100}Z" fill="url(#motorBlue)" stroke="#172554" stroke-width="1.5"/>` +
        `<path d="M${mx - 13} ${my + 109}H${mx + 13}M${mx - 9} ${my + 113}H${mx + 9}" stroke="#1e3a8a" stroke-width="1.5" stroke-linecap="round"/>` +
        `<g data-anim="spk-sm" transform="rotate(${(s.mot * (14 / 12)) % 360} ${mx} ${my})">` +
        smallSpkTeeth +
        C(mx, my, 15, '#64748b', 'stroke="#334155" stroke-width="1.3"') +
        `</g>` +
        `<g data-anim="spk-coax" transform="rotate(${s.mot % 360} ${TR.cx} ${TR.top})">` +
        coaxSpkTeeth +
        C(TR.cx, TR.top, 20, '#64748b', 'stroke="#334155" stroke-width="1.4"') +
        `</g>` +
        `<path d="${chainLoop}" fill="none" stroke="#0f172a" stroke-width="6.5" stroke-linejoin="round"/>` +
        `<path d="${chainLoop}" fill="none" stroke="#64748b" stroke-width="4.4" stroke-linejoin="round"/>` +
        `<path data-anim="chain-dash" d="${chainLoop}" fill="none" stroke="#f1f5f9" stroke-width="2.8" stroke-dasharray="4.5 3.8" stroke-dashoffset="${((-((s.mot * Math.PI) / 180) * 21) % 8.3).toFixed(2)}" stroke-linejoin="round"/>` +
        `<g data-anim="spk-sm" transform="rotate(${(s.mot * (14 / 12)) % 360} ${mx} ${my})">` +
        C(mx, my, 12.5, 'url(#metal)', 'stroke="#334155" stroke-width="1.4"') +
        C(mx, my, 6, '#94a3b8', 'stroke="#1e293b" stroke-width="1.1"') +
        R(mx - 1.4, my - 7, 2.8, 3.4, '#0f172a', '', 0.6) +
        `</g>` +
        T(mx, my + 135, 'موتور 1M5 · جيربوكس وكتينة', 12.5);
      o += part(s, 'mot', motorUnderSvg, 'الموتور');
      const motBoxSvg =
        R(mx - 14, my + 53, 28, 28, '#0f172a', 'opacity=".35"', 4) +
        R(mx - 13, my + 52, 26, 28, 'url(#motorBlueBox)', `stroke="${s.hot ? '#ef4444' : '#38bdf8'}" stroke-width="${s.hot ? '1.8' : '1.4'}"`, 3.5) +
        `<path d="M${mx - 10} ${my + 62}h20M${mx - 10} ${my + 70}h20" stroke="#60a5fa" stroke-width="1.1" opacity=".55"/>` +
        C(mx - 9.5, my + 55.5, 1.3, '#cbd5e1') +
        C(mx + 9.5, my + 55.5, 1.3, '#cbd5e1') +
        C(mx - 9.5, my + 76.5, 1.3, '#cbd5e1') +
        C(mx + 9.5, my + 76.5, 1.3, '#cbd5e1') +
        (s.hot ? C(mx, my + 66, 3.5, '#ef4444', glow('#ef4444')) : '') +
        R(mx + 13, my + 61, 7, 10, '#334155', 'stroke="#0f172a" stroke-width="1"', 2);
      o += part(s, 'motBox', motBoxSvg, 'افتح غطا توصيل الموتور');
      if (!s.showCables) {
        o += wire(s.t, `M${mx + 20} ${my + 66}H${mx + 42}`, s.hot ? '#ef4444' : '#60a5fa', d.run || (d.v && s.hot));
      }

      // 2) Two matched Big Curve Sprockets sized for narrower track (r=105):
      //    - Top Drive Sprocket (driven by 1M5 via roller chain)
      //    - Bottom Idler / Tension Sprocket (free-spinning return wheel in 1:1 lockstep)
      const rotMot = s.mot % 360;
      o += part(s, 'mot', bigCurveSprocketSvg(TR.top, rotMot), 'الترس الكبير للموتور');
      o += part(s, 'chain', bigCurveSprocketSvg(TR.bot, rotMot), 'الترس الكبير الخلفي (الشدّاد)');

      // 12 Wide Rectangular Assembly Boards riding on a central wheeled carriage (أطرافها بتخرج بره الدوران الضيق)
      for (let i = 0; i < 12; i++) {
        const [x, y, ang] = onTrack(s.pos + i / 12);
        o += part(
          s,
          'cart',
          `<g data-anim="cart-${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})">` +
            // Wide rectangular pallet board (80x136) extending noticeably outside the tight r=105 curves
            R(-40, -68, 80, 136, 'url(#plastic)', 'stroke="#475569" stroke-width="2"', 8) +
            R(-34, -61, 68, 122, 'none', 'stroke="#94a3b8" stroke-width="1" opacity=".6"', 5) +
            `<path d="M-30 -38h60M-30 38h60" stroke="#94a3b8" stroke-width="1.2" opacity=".45"/>` +
            // Central carriage / wheel saddle in the middle of the board (الكرسي والعجل في نص البوردة)
            R(-14, -20, 28, 40, 'url(#metal)', 'stroke="#334155" stroke-width="1.5"', 4) +
            C(0, -10, 6.8, '#334155', 'stroke="#fde047" stroke-width="2.4"') +
            C(0, 10, 6.8, '#334155', 'stroke="#fde047" stroke-width="2.4"') +
            C(-8.5, -14.5, 1.8, '#1e293b') +
            C(8.5, -14.5, 1.8, '#1e293b') +
            C(-8.5, 14.5, 1.8, '#1e293b') +
            C(8.5, 14.5, 1.8, '#1e293b') +
            `</g>`,
          'عربية',
        );
      }

      // Pull-cord emergency switches AFTER top curve (بعد الدوران العلوي) + horizontal counter limit switch at y=955
      const hit = limHit(s.pos);
      const lv = hit ? 28 : 0;
      o += ropeSw(s, 'liml', 675, 265, 1, s.liml, 'حبل الشمال', 1330);
      o += part(
        s,
        'limlInfo',
        C(231, 627, 11, '#0f172a', 'stroke="#38bdf8" stroke-width="1.4"') + TX(231, 631, 'i', 12, '#7dd3fc'),
        'معلومات مفتاح الحبل الشمال',
      );
      o += ropeSw(s, 'limr', 675, 635, -1, s.limr, 'حبل اليمين', 1330);
      o += part(
        s,
        'limrInfo',
        C(669, 627, 11, '#0f172a', 'stroke="#38bdf8" stroke-width="1.4"') + TX(669, 631, 'i', 12, '#7dd3fc'),
        'معلومات مفتاح الحبل اليمين',
      );
      o += part(
        s,
        'cnt',
        // Horizontal limit switch body (بالعرض) at y=955 facing right cart inner edge (x=515)
        C(447, 955, 5, '#cbd5e1', 'stroke="#64748b"') +
          R(451, 940, 44, 30, '#1d4ed8', 'stroke="#1e3a8a" stroke-width="1.8"', 5) +
          R(456, 944, 28, 22, '#2563eb', 'stroke="#93c5fd" stroke-width="0.9"', 3) +
          `<path d="M462 948v14M467 948v14M472 948v9" stroke="#bfdbfe" stroke-width="1.7"/>` +
          screw(489, 947, 3.2) +
          led(489, 962, d.v && hit, '#4ade80', 3.4) +
          R(493, 945, 9, 20, 'url(#metal)', 'stroke="#64748b" stroke-width="1"', 2.5) +
          `<g transform="rotate(${lv} 497 955)"><path d="M497 955H520" stroke="#cbd5e1" stroke-width="4.5" stroke-linecap="round"/>` +
          C(520, 955, 7.5, 'url(#metal)', 'stroke="#64748b" stroke-width="1.1"') +
          C(520, 955, 2.3, '#334155') +
          '</g>' +
          C(497, 955, 4.5, '#94a3b8', 'stroke="#64748b"') +
          T(475, 986, 'سنسور العد', 12),
        'سنسور العد',
      );

      // 16 Stations aligned along the narrower carousel
      for (let i = 0; i < 16; i++) {
        const L = i < 8;
        const x = L ? 130 : 770;
        const y = 570 + (i % 8) * 122;
        const q = s.sts[i];
        const lit = d.v && stPlcSig(s, i).any && (L ? d.left : d.right);
        o += s.showCables
          ? trayWire(s.t, `M${L ? 190 : 710} ${y}H${L ? 201 : 699}`, '#fbbf24', lit || s.selectedWire === (L ? 'cstL' : 'cstR'), 2.3)
          : wire(s.t, `M${L ? 190 : 710} ${y}H${L ? 255 : 645}`, '#fbbf24', lit);
        o += part(
          s,
          `st${i + 1}`,
          beacon(s.t, x, y - 44, 50, lit) +
            body(x - 60, y - 36, 120, 100, 'url(#absBox)') +
            R(x - 56, y - 32, 112, 92, 'none', 'stroke="#64748b" stroke-width=".9"', 4) +
            C(x - 51, y - 27, 2.6, '#64748b') +
            C(x + 51, y - 27, 2.6, '#64748b') +
            C(x - 51, y + 55, 2.6, '#64748b') +
            C(x + 51, y + 55, 2.6, '#64748b') +
            R(x + 4, y - 27, 46, 42, '#f8fafc', 'stroke="#94a3b8" stroke-width=".8"', 4) +
            mush(x - 25, y - 8, 13, q.es) +
            selector(x + 27, y - 6, 17, q.p) +
            R(
              x - 52,
              y + 22,
              104,
              34,
              q.es ? '#b91c1c' : q.p === 2 ? '#b91c1c' : q.p === 0 ? '#d97706' : '#334155',
            ) +
            T(x, y + 45, `${i + 1} · ${q.es ? 'طوارئ' : ['HELP', 'RUN', 'STOP'][q.p]}`, 15),
          `ستيشن ${i + 1}`,
        );
      }

      o += T(130, 486, 'ستيشنات الشمال', 17) + T(770, 486, 'ستيشنات اليمين', 17);
      return o;
    },
    box: (k) => {
      if (/^st\d/.test(k)) {
        const i = Number(k.slice(2)) - 1;
        return [i < 8 ? 70 : 710, 523 + (i % 8) * 122, 120, 112];
      }
      const map: Record<string, [number, number, number, number]> = {
        tv: [138, 146, 340, 180],
        tower: [518, 144, 56, 286],
        liml: [239, 585, 52, 118],
        limr: [609, 585, 52, 118],
        cnt: [445, 935, 88, 56],
        mot: [345, 480, 210, 415],
        motBox: [433, 805, 44, 34],
        chain: [320, 455, 260, 1020],
        openDoor: [614, 182, 163, 234],
      };
      return map[k] ?? null;
    },
  },

  station: {
    w: 600,
    h: 940,
    draw(s, d) {
      const n = s.n;
      const q = s.sts[n - 1];
      const L = n < 9;
      const lit = d.v && stPlcSig(s, n - 1).any && (L ? d.left : d.right);
      let o = '';

      o +=
        part(s, 'prev', R(40, 30, 110, 56, '#1e293b', 'stroke="#475569"') + T(95, 66, '‹ السابق', 18), 'السابق') +
        part(s, 'next', R(450, 30, 110, 56, '#1e293b', 'stroke="#475569"') + T(505, 66, 'التالي ›', 18), 'التالي') +
        T(300, 60, `ستيشن ${n}`, 26) +
        T(300, 84, L ? 'جهة الشمال' : 'جهة اليمين', 15, 'm');

      // Piece 1: Low-profile ribbed amber warning lamp seated flush on top of box (IMG_3509)
      o += part(s, 'bcn', beacon(s.t, 300, s.open ? 200 : 224, 184, lit), 'اللمبة');

      if (!s.open) {
        // Realistic Industrial ABS Gray Control Box (modeled on IMG_3510)
        o +=
          // Right side cable gland/knockout plug (IMG_3510)
          R(468, 564, 16, 62, '#cbd5e1', 'stroke="#64748b" stroke-width="1.3"', 5) +
          R(478, 576, 7, 16, '#3b82f6', '', 2) +
          R(478, 598, 7, 16, '#eab308', '', 2) +
          // 3D outer shell + shadow + dark rubber gasket seam + beveled ABS lid
          R(136, 255, 342, 508, '#000', 'opacity=".36"', 20) +
          R(128, 246, 344, 510, '#94a3b8', 'stroke="#475569" stroke-width="1.6"', 18) +
          R(133, 251, 334, 500, '#475569', '', 15) +
          R(136, 254, 328, 494, 'url(#absBox)', 'stroke="#cbd5e1" stroke-width="1.2"', 14) +
          R(142, 257, 316, 7, '#ffffff', 'opacity=".45"', 4) +
          // 4 recessed corner screw pockets with detailed Phillips screws
          [
            [156, 274],
            [444, 274],
            [156, 728],
            [444, 728],
          ]
            .map((p) => phillipsScrew(p[0], p[1], 9.5))
            .join('');

        // Piece 2: Real-look Ribbed Red Mushroom E-Stop with Rotation Arrows + Stepped Yellow Collar (IMG_3511 / IMG_3512)
        const esY = 382;
        const esNeck = q.es ? 4 : 13;
        const esCapY = esY - esNeck;
        const esCapR = q.es ? 53 : 59;
        const esMarkup =
          C(300, esY + 4, 88, '#000', 'opacity=".22"') +
          C(300, esY, 86, 'url(#yellowRing)', 'stroke="#a16207" stroke-width="1.8"') +
          C(300, esY, 63, 'none', 'stroke="#fde047" stroke-width="2" opacity=".75"') +
          C(300, esY, 55, '#ca8a04', 'stroke="#854d0e" stroke-width="1.2"') +
          C(300, esY, 44, '#1e293b') +
          // Silver metallic neck cylinder under the mushroom cap
          R(266, esCapY + 6, 68, esY - esCapY + 12, 'url(#metal)', 'stroke="#64748b" stroke-width="1"', 10) +
          // Lower shadow skirt + knurled serrated mushroom edge + 3D red dome
          C(300, esCapY + 9, esCapR * 0.96, '#7f1d1d') +
          C(300, esCapY, esCapR, '#b91c1c', `stroke="#991b1b" stroke-width="4" stroke-dasharray="3.2 2.8"`) +
          C(300, esCapY, esCapR * 0.94, 'url(#redg)', 'stroke="#ef4444" stroke-width="1"') +
          C(300, esCapY, esCapR * 0.78, 'none', 'stroke="#fca5a5" stroke-width=".9" opacity=".35"') +
          // 3 curved rotation-unlock arrows on top face (IMG_3512)
          [0, 120, 240]
            .map((ang) => {
              const ar = esCapR * 0.56;
              return (
                `<g transform="rotate(${ang} 300 ${esCapY})">` +
                `<path d="M${(300 - ar * 0.72).toFixed(1)} ${(esCapY - ar * 0.52).toFixed(1)}A${ar.toFixed(1)} ${ar.toFixed(1)} 0 0 1 ${(300 + ar * 0.78).toFixed(1)} ${(esCapY - ar * 0.42).toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".82"/>` +
                `<polygon points="${(300 + ar * 0.88).toFixed(1)},${(esCapY - ar * 0.25).toFixed(1)} ${(300 + ar * 0.62).toFixed(1)},${(esCapY - ar * 0.46).toFixed(1)} ${(300 + ar * 0.84).toFixed(1)},${(esCapY - ar * 0.58).toFixed(1)}" fill="#ffffff" opacity=".85"/>` +
                '</g>'
              );
            })
            .join('') +
          T(300, 496, q.es ? 'مضغوط · اضغط للفك ↻' : 'طوارئ', 16, 'k');
        o += part(s, 'ses', esMarkup, 'طوارئ');

        // Piece 3: White Legend Plate (HELP / RUN / STOP) + Chrome-Bezel 3-Position Selector Switch (IMG_3510)
        o +=
          R(178, 514, 244, 206, '#f8fafc', 'stroke="#94a3b8" stroke-width="1.5"', 8) +
          R(183, 519, 234, 196, 'none', 'stroke="#cbd5e1" stroke-width=".9"', 6) +
          // Radial pointer tick marks from plate arc to selector bezel
          `<path d="M254 606L242 586M300 584V572M346 606L358 586" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>` +
          ['HELP', 'RUN', 'STOP']
            .map((t, i) => {
              const bx = 186 + i * 77;
              const active = q.p === i;
              const bg = active ? ['#fde68a', '#bbf7d0', '#fecaca'][i] : '#ffffff';
              const bd = active ? ['#d97706', '#16a34a', '#dc2626'][i] : '#cbd5e1';
              return part(
                s,
                `p${i}`,
                R(bx, 524, 74, 42, bg, `stroke="${bd}" stroke-width="${active ? 2 : 1.2}"`, 6) +
                  T(bx + 37, 551, t, 17, 'k l'),
                t,
              );
            })
            .join('');

        const selY = 648;
        const selR = 54;
        const selMarkup =
          C(300, selY + 4, selR * 1.08, '#000', 'opacity=".22"') +
          // Stepped chrome bezel (IMG_3510)
          C(300, selY, selR * 1.06, 'url(#chromeRing)', 'stroke="#475569" stroke-width="1.4"') +
          C(300, selY, selR * 0.9, '#cbd5e1', 'stroke="#64748b" stroke-width="1"') +
          C(300, selY, selR * 0.78, '#0f172a', 'stroke="#334155" stroke-width="1.2"') +
          // Rotating ergonomic black lever handle with crisp white top pointer line
          `<g transform="rotate(${(q.p - 1) * 45} 300 ${selY})">` +
          C(300, selY, selR * 0.44, '#1e293b', 'stroke="#475569" stroke-width="1.2"') +
          R(300 - selR * 0.2, selY - selR * 0.94, selR * 0.4, selR * 1.66, '#111827', 'stroke="#475569" stroke-width="1.4"', selR * 0.16) +
          R(300 - selR * 0.14, selY - selR * 0.88, selR * 0.28, selR * 1.54, '#1f2937', '', selR * 0.12) +
          R(300 - selR * 0.045, selY - selR * 0.86, selR * 0.09, selR * 0.62, '#f8fafc', '', 1.5) +
          '</g>';
        o += part(s, 'sel', selMarkup, 'السلكتور');
      } else {
        const ls = (i: number) => (L ? i < 8 : i >= 8);
        const nb = (fn: (st: { p: number; es: boolean }, i: number) => boolean) =>
          s.sts.some((x, i) => i !== n - 1 && ls(i) && fn(x, i));
        const V = d.v;
        const relay024 = L ? d.left : d.right;
        const stFaultIdx = s.stFault ?? 2;
        const st24Cut = s.f === 'st24' && n - 1 === stFaultIdx;
        const has24Here = stHas24(s, n - 1);
        const stopWireCut = s.f === 'ststop' && n - 1 === stFaultIdx;
        const ownHelp = q.p === 0 && has24Here;
        const ownStop = q.p === 2 && !stopWireCut && has24Here;
        const ownEs = q.es && has24Here;
        const ownAny = ownHelp || ownStop || ownEs;
        const busHelp = V && (ownHelp || nb((x, i) => x.p === 0 && stHas24(s, i)));
        const busStop = V && (ownStop || nb((x, i) => x.p === 2 && stHas24(s, i) && !(s.f === 'ststop' && i === stFaultIdx)));
        const busEs = V && (ownEs || nb((x, i) => x.es && stHas24(s, i)));
        const numTag = L ? `I2.${n - 1}` : `I3.${n - 9}`;
        const relayWireTag = L ? '24 (R4)' : '23 (R3)';
        const selW = s.selectedWire;
        const pulseOff = `stroke-dashoffset:${-(s.t / 34) % 18}`;

        // Rear cabinet body + steel backplate
        o +=
          body(100, 224, 400, 286, '#cbd5e1') +
          R(112, 236, 376, 262, '#64748b', 'stroke="#475569" stroke-width="1.5"', 6) +
          [
            [123, 245],
            [477, 245],
            [123, 488],
            [477, 488],
          ]
            .map((p) => screw(p[0], p[1], 4.8))
            .join('');

        const pad = (x: number, y: number, r = 4.2) =>
          C(x, y, r, '#e2e8f0', 'stroke="#475569" stroke-width=".9"') + C(x, y, 1.5, '#1e293b');
        const dio = (x: number, y: number, active: boolean, dir: 'up' | 'down') =>
          pad(x, y - 13, 3.5) +
          pad(x, y + 13, 3.5) +
          `<path d="M${x} ${y - 13}V${y + 13}" stroke="#cbd5e1" stroke-width="1.8"/>` +
          R(x - 4.5, y - 9, 9, 18, '#0f172a', `stroke="${active ? '#fb923c' : '#475569'}" stroke-width="1.2"`, 1.8) +
          R(x - 4.5, dir === 'up' ? y - 9 : y + 5, 9, 4, '#e2e8f0', '', 1);
        const greenBlock = (xs: number[], y: number, padX = 11) =>
          R(
            Math.min(...xs) - padX,
            y,
            Math.max(...xs) - Math.min(...xs) + padX * 2,
            26,
            '#15803d',
            'stroke="#14532d" stroke-width="1.5"',
            3,
          ) +
          xs
            .map(
              (x) =>
                C(x, y + 13, 6, '#090d14', 'stroke="#86efac" stroke-width="1.1"') +
                C(x, y + 13, 2.5, '#cbd5e1'),
            )
            .join('');
        const pcbTxt = (x: number, y: number, t: string, z = 8.6, col = '#422006') =>
          `<text x="${x}" y="${y}" style="font:700 ${z}px sans-serif;text-anchor:middle;direction:rtl;fill:${col}">${t}</text>`;
        const pcbTrace = (pathD: string, live: boolean, liveCol: string, selHighlight: boolean) =>
          `<path d="${pathD}" fill="none" stroke="#713f12" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${pathD}" fill="none" stroke="${selHighlight ? liveCol : '#b45309'}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round" opacity="${selHighlight ? 0.95 : 0.78}"/>` +
          (selHighlight
            ? `<path d="${pathD}" fill="none" stroke="${liveCol}" stroke-width="7.5" opacity=".42" stroke-linecap="round" stroke-linejoin="round"/>` +
              `<path class="w-flow-trace" data-flow="css" d="${pathD}" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 12" stroke-linecap="butt"/>`
            : live
              ? electronDots(s.t, pathD, 2.3, 18, 38, liveCol === '#60a5fa' ? 'neg' : 'pos')
              : '');

        // Planar Copper Traces on Yellow PCB (6 Diodes: 3 Top ▲ + 3 Bottom ▼, matching IMG_3508)
        const pcb024Path = `M236 281V295H292V281M264 281V295`;
        const pcbRailAll = `M424 269V260H208V281M396 269V260M368 269V260M320 260V281`;
        const pcbRailToLamp = `M368 260H320V281`;
        const pcbRailToPlc = `M368 260H208V281`;

        // Left -> Right order matching schematic: E-STOP (178), STOP (300), HELP (422)
        const pcbEsTopPath = `M178 398H154L148 392V324L154 318H360L368 310V295`;
        const pcbStopTopPath = `M300 396H332L338 390V334L344 328H388L396 320V295`;
        const pcbHelpTopPath = `M422 398H440L446 392V344L440 338H424V295`;

        // Bottom 3 diode paths split at diode so neighboring-box bus voltage stops at cathode and NEVER climbs up
        const pcbEsBotFwd = `M178 398V427`;
        const pcbEsBotBus = `M178 427V453M166 453H190`;
        const pcbStopBotFwd = `M300 396V427`;
        const pcbStopBotBus = `M300 427V453M288 453H312`;
        const pcbHelpBotFwd = `M422 398V427`;
        const pcbHelpBotBus = `M422 427V453M410 453H434`;

        const topPinsX = [208, 236, 264, 292, 320]; // PLC | 024 | 024 | Lamp- | Lamp+
        const botPairs: Array<[number, number]> = [
          [166, 190], // E-STOP (left)
          [288, 312], // STOP (center)
          [410, 434], // HELP (right)
        ];

        const hlOrangeEs = selW === 'sw_or_es' || (selW === 'swb_esno' && ownEs);
        const hlOrangeStop = selW === 'sw_or_stop' || (selW === 'swb_stop' && ownStop);
        const hlOrangeHelp = selW === 'sw_or_help' || (selW === 'swb_help' && ownHelp);
        const hlBusEs = selW === 'sw_b5_in' || selW === 'sw_b5_out';
        const hlBusStop = selW === 'sw_b4_in' || selW === 'sw_b4_out';
        const hlBusHelp = selW === 'sw_b3_in' || selW === 'sw_b3_out';
        const hl024 = selW === 'sw_024_in' || selW === 'sw_024_out' || selW === 'sw_lamp_n';
        const hlLampP = selW === 'sw_lamp_p';
        const hlPlc = selW === 'sw_plc';

        const pcbSvg =
          // Yellow FR4 fiberglass board + silkscreen border
          R(130, 244, 340, 250, '#e8df4a', 'stroke="#854d0e" stroke-width="1.8"', 6) +
          R(136, 250, 328, 238, 'none', 'stroke="#a16207" stroke-width=".7" stroke-dasharray="4 3" opacity=".48"', 4) +
          // Etched planar copper traces + live pulse + glow on wire click
          pcbTrace(pcb024Path, V && relay024, '#60a5fa', hl024) +
          pcbTrace(pcbRailAll, V && ownAny, '#fb923c', hlOrangeEs || hlOrangeStop || hlOrangeHelp) +
          (hlLampP ? pcbTrace(pcbRailToLamp, true, '#fb923c', true) : '') +
          (hlPlc ? pcbTrace(pcbRailToPlc, true, '#facc15', true) : '') +
          pcbTrace(pcbEsTopPath, V && ownEs, '#fb923c', hlOrangeEs) +
          pcbTrace(pcbStopTopPath, V && ownStop, '#fb923c', hlOrangeStop) +
          pcbTrace(pcbHelpTopPath, V && ownHelp, '#fb923c', hlOrangeHelp) +
          pcbTrace(pcbEsBotFwd, V && ownEs, '#fb923c', hlOrangeEs) +
          pcbTrace(pcbEsBotBus, busEs, V && ownEs ? '#fb923c' : '#38bdf8', hlOrangeEs || hlBusEs) +
          pcbTrace(pcbStopBotFwd, V && ownStop, '#fb923c', hlOrangeStop) +
          pcbTrace(pcbStopBotBus, busStop, V && ownStop ? '#fb923c' : '#38bdf8', hlOrangeStop || hlBusStop) +
          pcbTrace(pcbHelpBotFwd, V && ownHelp, '#fb923c', hlOrangeHelp) +
          pcbTrace(pcbHelpBotBus, busHelp, V && ownHelp ? '#fb923c' : '#38bdf8', hlOrangeHelp || hlBusHelp) +
          // Center trunk hole
          C(300, 362, 18, '#090d14', 'stroke="#334155" stroke-width="2"') +
          C(300, 362, 12, '#020617') +
          // Top terminal block (NO pin numbers or pin counts, purely functional labels)
          greenBlock(topPinsX, 268, 11) +
          pcbTxt(208, 304, 'PLC', 8.2) +
          pcbTxt(250, 304, '024', 8.2) +
          pcbTxt(306, 304, 'لمبة', 8.2) +
          // Top-Right 3 Diodes (▲ pointing UP: block top rail from feeding back to bottom buses)
          dio(368, 282, V && ownEs, 'up') +
          dio(396, 282, V && ownStop, 'up') +
          dio(424, 282, V && ownHelp, 'up') +
          pcbTxt(396, 307, '3 دايودات ▲', 8) +
          // Bottom 3 Diodes (▼ pointing DOWN: block neighboring boxes from lighting this box)
          dio(178, 414, V && ownEs, 'down') +
          dio(300, 414, V && ownStop, 'down') +
          dio(422, 414, V && ownHelp, 'down') +
          // 3 Orange wire solder pads right above bottom diodes
          pad(178, 398, 4.4) +
          pad(300, 396, 4.4) +
          pad(422, 398, 4.4) +
          // Bottom 3 two-pin green blocks & functional labels (L->R: E-STOP, STOP, HELP)
          botPairs.map((pair) => greenBlock(pair, 440, 10)).join('') +
          pcbTxt(178, 481, 'E-STOP', 8.8, '#991b1b') +
          pcbTxt(300, 481, 'STOP', 8.8, '#991b1b') +
          pcbTxt(422, 481, 'HELP', 8.8, '#1e3a8a');

        o += part(s, 'pcb', pcbSvg, 'البوردة الصفرا (اضغط لعرض المخطط)');

        // Clean hinge corridor plate connecting rear box (y=510) to open lid (y=550)
        o +=
          R(106, 509, 388, 42, '#475569', 'stroke="#334155" stroke-width="1"', 4) +
          R(136, 507, 36, 8, 'url(#metal)', 'stroke="#475569" stroke-width=".8"', 2) +
          R(428, 507, 36, 8, 'url(#metal)', 'stroke="#475569" stroke-width=".8"', 2);

        // Opened Lid below box showing the real back of the 4 switch blocks (ضهر المفاتيح)
        o +=
          body(98, 550, 404, 212, '#e2e8f0') +
          R(110, 560, 380, 192, '#cbd5e1', 'stroke="#94a3b8" stroke-width="1.4"', 6) +
          T(300, 577, 'ضهر المفاتيح (غطا العلبة المفتوح)', 12, 'k');

        // Peeking red E-Stop mushroom & black selector handle under the tilted lid (clickable while open)
        o +=
          part(
            s,
            'ses',
            R(164, 762, 76, 17, q.es ? '#b91c1c' : '#dc2626', 'stroke="#7f1d1d" stroke-width="1.2"', 6) +
              T(202, 774, q.es ? 'فك الطوارئ' : 'طوارئ', 9.5, 'l'),
            'اختبار طوارئ العلبة',
          ) +
          part(
            s,
            'sel',
            R(370, 762, 58, 17, '#1e293b', 'stroke="#475569" stroke-width="1.2"', 4) +
              T(399, 774, ['HELP', 'RUN', 'STOP'][q.p], 9.5, 'l'),
            'تبديل السلكتور',
          );

        // Mounting collars (flanges) under each switch assembly + 4 individually clickable Contact Blocks
        o +=
          // E-Stop metallic mounting flange (Left)
          R(120, 592, 158, 17, 'url(#metal)', 'stroke="#64748b" stroke-width="1.1"', 4) +
          R(188, 594, 22, 13, '#475569', 'stroke="#94a3b8" stroke-width=".8"', 2) +
          `<text x="199" y="588" style="font:700 9.5px sans-serif;fill:#991b1b;text-anchor:middle">زرار الطوارئ (NC + NO)</text>` +
          // CUMIK Selector metallic mounting flange (Right)
          R(312, 592, 158, 17, 'url(#metal)', 'stroke="#64748b" stroke-width="1.1"', 4) +
          R(380, 594, 22, 13, '#475569', 'stroke="#94a3b8" stroke-width=".8"', 2) +
          `<text x="391" y="588" style="font:700 9.5px sans-serif;fill:#0f172a;text-anchor:middle">سلكتور CUMIK ZB2 (NO + NO)</text>`;

        const blockDefs: Array<{
          key: string;
          x: number;
          code: string;
          role: string;
          tip: string;
          tTop: string;
          tBot: string;
          closed: boolean;
          isNc: boolean;
          glowCol: string;
        }> = [
          {
            key: 'swb_nc',
            x: 126,
            code: 'NC',
            role: 'أمان 1-2 (دايركت)',
            tip: 'نقطة أمان NC (1–2)',
            tTop: '1',
            tBot: '2',
            closed: !q.es,
            isNc: true,
            glowCol: '#4ade80',
          },
          {
            key: 'swb_esno',
            x: 204,
            code: 'NO',
            role: 'طوارئ 3-4',
            tip: 'نقطة طوارئ NO (3–4)',
            tTop: '4',
            tBot: '3',
            closed: q.es,
            isNc: false,
            glowCol: '#fb923c',
          },
          {
            key: 'swb_stop',
            x: 318,
            code: 'NO',
            role: 'STOP 3-4',
            tip: 'نقطة STOP NO (3–4)',
            tTop: '4',
            tBot: '3',
            closed: q.p === 2,
            isNc: false,
            glowCol: '#fb923c',
          },
          {
            key: 'swb_help',
            x: 396,
            code: 'NO',
            role: 'HELP 3-4',
            tip: 'نقطة HELP NO (3–4)',
            tTop: '4',
            tBot: '3',
            closed: q.p === 0,
            isNc: false,
            glowCol: '#fb923c',
          },
        ];

        const drawContactBlock = (b: (typeof blockDefs)[number]) => {
          const w = 68;
          const cx = b.x + w / 2;
          const y0 = 606;
          const topY = 634;
          const botY = 706;
          const isSelBlock = selW === b.key;
          const blockMarkup =
            (isSelBlock
              ? R(
                  b.x - 3,
                  y0 - 3,
                  w + 6,
                  128,
                  'none',
                  `stroke="${b.glowCol}" stroke-width="3"`,
                  8,
                )
              : '') +
            R(b.x + 12, y0 - 8, w - 24, 9, '#94a3b8', 'stroke="#475569" stroke-width=".9"', 2) +
            R(
              b.x,
              y0,
              w,
              122,
              '#0f172a',
              `stroke="${isSelBlock ? b.glowCol : b.isNc ? '#ef4444' : '#475569'}" stroke-width="${isSelBlock ? 2.2 : 1.8}"`,
              6,
            ) +
            R(b.x + 4, y0 + 4, w - 8, 17, b.isNc ? '#450a0a' : '#1e293b', '', 3) +
            `<text x="${cx}" y="${y0 + 15.5}" style="font:800 10px sans-serif;fill:${b.isNc ? '#fca5a5' : '#bae6fd'};text-anchor:middle;direction:ltr">${b.code}</text>` +
            `<text x="${b.x + 11}" y="${topY + 4}" style="font:700 10px monospace;fill:#94a3b8;direction:ltr">${b.tTop}</text>` +
            `<text x="${b.x + 11}" y="${botY + 4}" style="font:700 10px monospace;fill:#94a3b8;direction:ltr">${b.tBot}</text>` +
            screw(cx, topY, 6.8) +
            screw(cx, botY, 6.8) +
            (b.closed
              ? `<path d="M${cx} ${topY + 9}V${botY - 9}" stroke="#4ade80" stroke-width="4.4" stroke-linecap="round"/>`
              : `<path d="M${cx} ${topY + 9}V${topY + 25}M${cx} ${botY - 25}V${botY - 9}" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/><path d="M${cx} ${botY - 25}L${cx + 12} ${topY + 27}" stroke="#f87171" stroke-width="3.2" stroke-linecap="round"/>`) +
            `<text x="${cx}" y="744" style="font:700 9px sans-serif;fill:#0f172a;text-anchor:middle">${b.role}</text>`;
          return part(s, b.key, blockMarkup, b.tip);
        };

        o += blockDefs.map(drawContactBlock).join('');

        const blockWireGlow: Record<string, string[]> = {
          swb_nc: !q.es ? ['sw_nc_in', 'sw_nc_out'] : ['sw_nc_in'],
          swb_esno: ownEs ? ['sw_24p_in', 'sw_24p_jmp', 'sw_or_es'] : ['sw_24p_in', 'sw_24p_jmp'],
          swb_stop: ownStop ? ['sw_24p_jmp', 'sw_24p_out', 'sw_or_stop'] : ['sw_24p_jmp', 'sw_24p_out'],
          swb_help: ownHelp ? ['sw_24p_jmp', 'sw_24p_out', 'sw_or_help'] : ['sw_24p_jmp', 'sw_24p_out'],
        };

        // Clickable Station Wire Helper: NEVER dims other wires; glows brightly + pulses + marks endpoints when clicked (directly or via its contact block)
        const stWire = (
          id: string,
          pathD: string,
          col: string,
          on: boolean,
          endA: [number, number],
          endB: [number, number],
          lb: string,
          opts?: { baseCol?: string; width?: number; tag?: [number, number, string]; cut?: boolean; cutAt?: [number, number] },
        ) => {
          const isSel = selW === id || Boolean(selW && blockWireGlow[selW]?.includes(id));
          const w = opts?.width ?? 3.1;
          const baseCol = opts?.baseCol ?? '#0f172a';
          const isCut = Boolean(opts?.cut);
          const gCol = isCut ? '#ef4444' : col;
          const inner =
            `<path d="${pathD}" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>` +
            (isSel
              ? `<path d="${pathD}" fill="none" stroke="${gCol}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".44"/>`
              : '') +
            `<path d="${pathD}" fill="none" stroke="${baseCol}" stroke-width="${w + 1.2}" stroke-linecap="round" stroke-linejoin="round" ${isCut ? 'stroke-dasharray="9 6"' : ''}/>` +
            `<path d="${pathD}" fill="none" stroke="${isCut ? '#ef4444' : isSel ? col : '#1e293b'}" stroke-width="${isSel || isCut ? w * 0.72 : w * 0.62}" stroke-linecap="round" stroke-linejoin="round" ${isCut ? 'stroke-dasharray="9 6"' : ''}/>` +
            (isSel && !isCut
              ? `<path class="w-flow-trace" data-flow="css" d="${pathD}" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 12" stroke-linecap="butt"/>` +
                `<circle cx="${endA[0]}" cy="${endA[1]}" r="6.5" fill="${gCol}" fill-opacity=".3" stroke="${gCol}" stroke-width="1.8"/><circle cx="${endA[0]}" cy="${endA[1]}" r="2.6" fill="#ffffff"/>` +
                `<circle cx="${endB[0]}" cy="${endB[1]}" r="6.5" fill="${gCol}" fill-opacity=".3" stroke="${gCol}" stroke-width="1.8"/><circle cx="${endB[0]}" cy="${endB[1]}" r="2.6" fill="#ffffff"/>`
              : on && !isCut
                ? electronDots(
                    s.t,
                    pathD,
                    Math.max(2.2, Math.min(3.0, w * 0.78)),
                    18,
                    38,
                    id === 'sw_lamp_n' || id === 'sw_024_in' || id === 'sw_024_out' ? 'neg' : 'pos',
                  )
                : '') +
            (isCut && opts?.cutAt
              ? `<circle cx="${opts.cutAt[0]}" cy="${opts.cutAt[1]}" r="9" fill="#0f172a" stroke="#ef4444" stroke-width="2"/>` +
                `<path d="M${opts.cutAt[0] - 4} ${opts.cutAt[1] - 4}L${opts.cutAt[0] + 4} ${opts.cutAt[1] + 4}M${opts.cutAt[0] + 4} ${opts.cutAt[1] - 4}L${opts.cutAt[0] - 4} ${opts.cutAt[1] + 4}" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>`
              : '') +
            (opts?.tag ? slvScaled(opts.tag[0], opts.tag[1], opts.tag[2], 0.78) : '');
          return part(s, id, inner, lb);
        };

        // Organized Wires Inside Box (parallel channels, NO cable ties, NO dimming)
        // A) Top block wires (Beacon Lamp + 024 Common + PLC Station ID)
        o +=
          stWire('sw_lamp_p', 'M320 268V222', '#fb923c', V && ownAny, [320, 268], [320, 222], 'سلك موجب اللمبة (+24)') +
          stWire('sw_lamp_n', 'M292 268V222', '#60a5fa', V && relay024, [292, 268], [292, 222], 'سلك زيرو اللمبة (024)') +
          stWire('sw_024_in', 'M264 294V330Q264 336 270 336H288Q294 336 296 350', '#60a5fa', V && relay024, [296, 350], [264, 294], `سلك 024 دخول (${relayWireTag})`) +
          stWire('sw_024_out', 'M236 294V338Q236 344 242 344H282Q288 344 291 352', '#60a5fa', V && relay024, [236, 294], [291, 352], 'سلك 024 خروج') +
          stWire('sw_plc', 'M208 294V346Q208 352 214 352H276Q282 352 286 356', '#facc15', V && ownAny, [208, 294], [286, 356], `سلك تحديد الستيشن للـ PLC (${numTag})`, { tag: [208, 326, numTag] });

        // B) Bottom 3 two-pin block trunk wires (L->R: E-STOP, STOP, HELP) neatly entering center hole
        o +=
          stWire('sw_b5_in', 'M166 440V384Q166 378 172 378H278L286 368', '#38bdf8', busEs, [286, 368], [166, 440], 'سلك روزيتا E-STOP (دخول)') +
          stWire('sw_b5_out', 'M190 440V392Q190 386 196 386H282L289 372', '#38bdf8', busEs, [190, 440], [289, 372], 'سلك روزيتا E-STOP (خروج)') +
          stWire('sw_b4_in', 'M288 440V388L296 376', '#38bdf8', busStop, [296, 376], [288, 440], 'سلك روزيتا STOP (دخول)') +
          stWire('sw_b4_out', 'M312 440V388L304 376', '#38bdf8', busStop, [312, 440], [304, 376], 'سلك روزيتا STOP (خروج)') +
          stWire('sw_b3_in', 'M410 440V392Q410 386 404 386H318L311 372', '#38bdf8', busHelp, [311, 372], [410, 440], 'سلك روزيتا HELP (دخول)') +
          stWire('sw_b3_out', 'M434 440V384Q434 378 428 378H322L314 368', '#38bdf8', busHelp, [434, 440], [314, 368], 'سلك روزيتا HELP (خروج)');

        // C) Safety Chain NC (1-2) DIRECT along neat left channel (bypasses PCB!)
        o +=
          stWire('sw_nc_in', 'M282 364H118Q112 364 112 370V628Q112 634 118 634H160', '#4ade80', V && !q.es, [282, 364], [160, 634], 'سلك أمان NC دخول (طرف 1)', { tag: [112, 470, 'NC'] }) +
          stWire('sw_nc_out', 'M160 706H125Q119 706 119 700V378Q119 372 125 372H284', '#4ade80', V && !q.es, [160, 706], [284, 372], 'سلك أمان NC خروج (طرف 2)');

        // D) +24V Common (wire 6): In through center gap (x=282) -> Blue Common Jumper -> Out along right margin (x=482)
        o +=
          stWire('sw_24p_in', 'M294 378V502Q294 508 282 508V714Q282 720 276 720H244Q238 720 238 714V706', '#facc15', V && has24Here, [294, 378], [238, 706], 'سلك +24V دخول (سلك 6)', { tag: [282, 650, '6'], cut: st24Cut, cutAt: [282, 575] }) +
          stWire('sw_24p_jmp', 'M238 706V724Q238 730 244 730H346Q352 730 352 724V706M352 724Q352 730 358 730H424Q430 730 430 724V706', '#3b82f6', V && has24Here, [238, 706], [430, 706], 'الكوبري الأزرق (+24V مشترك)', { baseCol: '#1e3a8a', width: 3.3 }) +
          stWire('sw_24p_out', 'M430 706V718Q430 724 436 724H476Q482 724 482 718V376Q482 370 476 370H318', '#facc15', V && has24Here, [430, 706], [318, 370], 'سلك +24V خروج (سلك 6)', { tag: [482, 470, '6'] });

        // E) The 3 Orange Wires (E-STOP left, STOP center, HELP right) in 3 neat hinge lanes -> PCB diode input pads
        o +=
          stWire('sw_or_es', 'M238 634V526Q238 520 232 520H150Q144 520 144 514V404Q144 398 150 398H178', '#fb923c', V && ownEs, [238, 634], [178, 398], 'السلك البرتقالي · E-STOP (على البوردة)', { tag: [144, 466, 'ES'] }) +
          stWire('sw_or_stop', 'M352 634V534Q352 528 346 528H270Q264 528 264 522V402Q264 396 270 396H300', '#fb923c', V && ownStop, [352, 634], [300, 396], 'السلك البرتقالي · STOP (على البوردة)', { tag: [264, 466, 'STOP'], cut: stopWireCut, cutAt: [264, 495] }) +
          stWire('sw_or_help', 'M430 634V542Q430 536 436 536H450Q456 536 456 530V404Q456 398 450 398H422', '#fb923c', V && ownHelp, [430, 634], [422, 398], 'السلك البرتقالي · HELP (على البوردة)', { tag: [456, 466, 'HELP'] });

        // Compact live status strip below open button
        o +=
          R(116, 842, 368, 19, '#0f172a', 'stroke="#334155" stroke-width="1"', 4) +
          `<text x="300" y="854.5" style="font:700 9px sans-serif;fill:#e2e8f0;text-anchor:middle">زيرو فولت ${relayWireTag}: ${relay024 ? 'واصل 024' : 'فاصل'} · التوسعة: ${numTag} · اضغط على البوردة للمخطط</text>`;
      }

      o += part(
        s,
        'open',
        R(180, 784, 240, 50, '#0369a1') + T(300, 816, s.open ? 'اقفل العلبة' : 'افتح العلبة', 18),
        'فتح العلبة',
      );
      const sgHere = stPlcSig(s, n - 1);
      const num = L ? `I2.${n - 1}` : `I3.${n - 9}`;
      const io = L ? ['I0.3', 'I0.4', 'I0.5'] : ['I0.6', 'I0.7', 'I1.0'];
      (
        [
          [num, d.v && sgHere.any],
          [`${io[0]} HELP`, d.v && sgHere.help],
          [`${io[1]} STOP`, d.v && sgHere.stop],
          [`${io[2]} E-STOP`, d.v && sgHere.es],
        ] as const
      ).forEach((a, i) => {
        o += led(90 + i * 140, 882, a[1], '#4ade80', 12) + T(90 + i * 140, 918, a[0], 15, 'l');
      });

      return o;
    },
    box: () => null,
  },

  door: {
    w: 600,
    h: 860,
    draw(s, d) {
      return renderDoorFace(s, d, true);
    },
    box: (k) => {
      const m: Record<string, [number, number, number, number]> = {
        es: [420, 325, 110, 110],
        start: [438, 483, 74, 74],
        main: [414, 624, 136, 146],
        openPanel: [205, 756, 190, 44],
      };
      return m[k] ?? null;
    },
  },

  panel: {
    w: 1760,
    h: 1385,
    box: (k) => {
      const m: Record<string, [number, number, number, number]> = {
        main: [0, 0, 0, 0],
        psu: [952, 438, 56, 164],
        plc: [634, 438, 240, 158],
        sm: [872, 438, 76, 158],
        f1: [340, 435, 45, 130],
        f2: [398, 435, 45, 130],
        inv: [35, 435, 185, 420],
        r2: [509, 435, 26, 140],
      };
      return m[k] ?? null;
    },
    draw(s, d, camW) {
      const lod = camW > 420 ? '_s' : '';
      const stageW = s.showDoorBack ? 1760 : 1100;
      let o =
        `<defs>
          <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b3bdc4"/><stop offset=".5" stop-color="#9aa6af"/><stop offset="1" stop-color="#7f8b95"/></linearGradient>
          <linearGradient id="doorInBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5aeb5"/><stop offset=".5" stop-color="#909aa2"/><stop offset="1" stop-color="#747f88"/></linearGradient>
          <radialGradient id="pvg" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
          <linearGradient id="pgBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#64748b"/><stop offset=".3" stop-color="#cbd5e1"/><stop offset=".65" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/></linearGradient>
          <linearGradient id="pgNut" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#475569"/><stop offset=".25" stop-color="#e2e8f0"/><stop offset=".6" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></linearGradient>
          <linearGradient id="adT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4148"/><stop offset="1" stop-color="#181b1f"/></linearGradient>
          <linearGradient id="adS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
          <linearGradient id="adF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1f23"/><stop offset=".6" stop-color="#0d0f11"/><stop offset="1" stop-color="#050607"/></linearGradient>
          <linearGradient id="bootg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2e34"/><stop offset=".5" stop-color="#13161a"/><stop offset="1" stop-color="#07080a"/></linearGradient>
          <linearGradient id="ferg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0a0b0d"/><stop offset=".35" stop-color="#3a3f46"/><stop offset=".7" stop-color="#15181c"/><stop offset="1" stop-color="#050607"/></linearGradient>
          <clipPath id="pcRearFaceClip"><path d="M96 346H458Q512 348 512 372V428Q512 444 474 445H80Q41 444 41 428V372Q41 348 96 346Z"/></clipPath>
        </defs>` +
        R(0, -120, stageW, 1505, '#0b1118', '', 0) +
        R(10, 50, 1080, 1230, 'url(#pbg)', 'stroke="#475569" stroke-width="8"', 10) +
        `<rect x="10" y="50" width="1080" height="1230" rx="10" fill="url(#pvg)" pointer-events="none"/>` +
        `<rect x="12" y="46" width="1076" height="8" rx="2" fill="url(#metal)" stroke="#475569" stroke-width="1" pointer-events="none"/>` +
        `<rect x="12" y="1276" width="1076" height="8" rx="2" fill="url(#metal)" stroke="#475569" stroke-width="1" pointer-events="none"/>`;

      // Slotted PVC Ducts & Steel DIN Rails (2-pass so wires sit INSIDE the trays)
      const ductSpecsH: Array<[number, number, number, number]> = [
        [40, 60, 1020, 62],
        [40, 330, 1020, 62],
        [220, 690, 840, 50],
        [40, 870, 1020, 62],
        [40, 1215, 1020, 48],
      ];
      const ductSpecsV: Array<[number, number, number, number]> = [
        [40, 122, 42, 208],
        [1018, 122, 42, 1093],
      ];
      const ductBack = (x: number, y: number, w: number, hh: number) =>
        `<g>${R(x, y, w, hh, '#1d222a', 'stroke="#4b5563" stroke-width="1.2"', 3)}</g>`;
      const ductFrontH = (x: number, y: number, w: number, hh: number) =>
        s.showDuctCovers
          ? R(x + 1, y + 1, w - 2, hh - 2, '#cbd5e1', 'stroke="#64748b" stroke-width="1.2"', 3)
          : `<g>` +
            R(x, y, w, 3.5, '#9ca3af', 'stroke="#475569" stroke-width=".5"', 1.5) +
            R(x, y + hh - 3.5, w, 3.5, '#9ca3af', 'stroke="#475569" stroke-width=".5"', 1.5) +
            Array.from(
              { length: Math.floor((w - 6) / 14) },
              (_, i) =>
                `<rect x="${x + 6 + i * 14}" y="${y + 2}" width="5.5" height="10" rx="1" fill="#8b949e" stroke="#475569" stroke-width=".4"/>` +
                `<rect x="${x + 6 + i * 14}" y="${y + hh - 12}" width="5.5" height="10" rx="1" fill="#8b949e" stroke="#475569" stroke-width=".4"/>`,
            ).join('') +
            `</g>`;
      const ductFrontV = (x: number, y: number, w: number, hh: number) =>
        s.showDuctCovers
          ? R(x + 1, y + 1, w - 2, hh - 2, '#cbd5e1', 'stroke="#64748b" stroke-width="1.2"', 3)
          : `<g>` +
            R(x, y, 3.5, hh, '#9ca3af', 'stroke="#475569" stroke-width=".5"', 1.5) +
            R(x + w - 3.5, y, 3.5, hh, '#9ca3af', 'stroke="#475569" stroke-width=".5"', 1.5) +
            Array.from(
              { length: Math.floor((hh - 6) / 14) },
              (_, i) =>
                `<rect x="${x + 2}" y="${y + 6 + i * 14}" width="8.5" height="5.5" rx="1" fill="#8b949e" stroke="#475569" stroke-width=".4"/>` +
                `<rect x="${x + w - 10.5}" y="${y + 6 + i * 14}" width="8.5" height="5.5" rx="1" fill="#8b949e" stroke="#475569" stroke-width=".4"/>`,
            ).join('') +
            `</g>`;
      const rail = (x: number, y: number, w: number) => R(x, y, w, 22, 'url(#metal)', '', 2);

      const trunkWire = (dPath: string, col: string, live: boolean, width = 2.8) =>
        `<path d="${dPath}" fill="none" stroke="#0c1016" stroke-width="${width + 1.2}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${dPath}" fill="none" stroke="#1e293b" stroke-width="${(width * 0.64).toFixed(1)}" opacity="0.95" stroke-linecap="round" stroke-linejoin="round"/>` +
        (live && !s.showDuctCovers
          ? electronDots(s.t, dPath, Math.max(2.3, Math.min(3.0, width * 0.85)), 20, 40, col === '#60a5fa' ? 'neg' : 'pos')
          : '');

      const ductTrunks =
        `<g pointer-events="none">` +
        // Upper-mid duct (y: 330..392, open center y: 343..379): non-overlapping horizontal lanes
        trunkWire('M520 364 H1036', '#facc15', d.v, 2.5) +
        trunkWire('M475 372 H1040', '#60a5fa', d.psu, 2.4) +
        trunkWire('M297.5 380 H1021', '#c084fc', d.run, 2.6) +
        // Row-1 bottom duct (y: 690..740, open center y: 703..727)
        trunkWire('M272 706 H1034', '#ef4444', d.inv || d.v, 2.8) +
        trunkWire('M561 711 H1036', '#facc15', d.v, 2.6) +
        trunkWire('M225 716 H532', '#4ade80', d.r2, 2.6) +
        trunkWire('M225 721 H736', '#c084fc', d.v, 2.6) +
        trunkWire('M309 725 H1040', '#60a5fa', d.psu, 2.4) +
        // Right vertical duct (x: 1018..1060): distinct tracks for U/V/W (1021), L (1025), N (1031), +24 (1036), 024 (1040), N1 (1044), L1 (1054)
        trunkWire('M1021 380 V893', '#c084fc', d.run, 2.6) +
        trunkWire('M1036 112 V902', '#facc15', d.v, 2.6) +
        trunkWire('M1040 118 V913', '#60a5fa', d.psu, 2.6) +
        // Row-2 top duct (y: 870..932, open center y: 883..919)
        trunkWire('M115 886 H215', '#ef4444', d.inv, 3) +
        trunkWire('M943 886 H1034', '#ef4444', d.v, 2.8) +
        trunkWire('M95 893 H1021', '#c084fc', d.run, 3) +
        trunkWire('M786 902 H1036', '#facc15', d.v, 2.6) +
        trunkWire('M787.6 913 H1040', '#60a5fa', d.psu, 2.6) +
        // Bottom duct (y: 1215..1263, open center y: 1228..1250)
        trunkWire('M832 1232 H1038', '#facc15', d.v, 2.6) +
        `</g>`;

      o +=
        ductSpecsH.map((d0) => ductBack(...d0)).join('') +
        ductSpecsV.map((d0) => ductBack(...d0)).join('') +
        ductTrunks +
        rail(40, 205, 1020) +
        rail(40, 600, 1020) +
        rail(580, 1030, 438);

      const slotScrew = (x: number, y: number, r: number, ang: number, bright = false) => {
        const rad = (ang * Math.PI) / 180;
        const dx = Math.cos(rad) * r * 0.72;
        const dy = Math.sin(rad) * r * 0.72;
        return (
          `<circle cx="${x}" cy="${y}" r="${r}" fill="${bright ? '#eef2f6' : '#cbd5e1'}" stroke="#334155" stroke-width="${r > 3.2 ? 0.7 : 0.55}"/>` +
          `<circle cx="${x - r * 0.2}" cy="${y - r * 0.2}" r="${r * 0.65}" fill="#ffffff" opacity="${bright ? 0.45 : 0.25}"/>` +
          `<path d="M${(x - dx).toFixed(2)} ${(y - dy).toFixed(2)}L${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}" stroke="#1e293b" stroke-width="${r > 3.2 ? 1.15 : 0.85}" stroke-linecap="round"/>`
        );
      };

      type BridgeSpec = { a: string; b: string; col: string; live: boolean; mark?: boolean };
      const bridgeDash = `stroke-dashoffset:${-(s.t / 45) % 10}`;

      const stripSVG = (TL: typeof PANEL_K.p_x1.t, PRS: BridgeSpec[], x0 = X1X) => {
        // Group contiguous bridge ranges so Fixed Bridge bars render seamlessly in the recessed center channel
        const bridgedIdx = new Set<number>();
        const bridgeSegs: Array<{ lo: number; hi: number; col: string; live: boolean; mark: boolean }> = [];
        PRS.forEach((g) => {
          const a = TL.findIndex((q) => q[0] === g.a);
          const b = TL.findIndex((q) => q[0] === g.b);
          if (a < 0 || b < 0) return;
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          for (let k = lo; k <= hi; k++) bridgedIdx.add(k);
          bridgeSegs.push({ lo, hi, col: g.col, live: g.live, mark: Boolean(g.mark) });
        });
        // Merge overlapping/adjacent bridge segments with matching span behavior into continuous spans
        bridgeSegs.sort((u, v) => u.lo - v.lo || u.hi - v.hi);
        const bridgeSpans: Array<{ lo: number; hi: number; col: string; live: boolean; mark: boolean }> = [];
        bridgeSegs.forEach((seg) => {
          const last = bridgeSpans[bridgeSpans.length - 1];
          if (last && seg.lo <= last.hi && seg.col === last.col) {
            last.hi = Math.max(last.hi, seg.hi);
            last.live = last.live || seg.live;
            last.mark = last.mark || seg.mark;
          } else {
            bridgeSpans.push({ ...seg });
          }
        });

        const x1Bmp = getX1StripBitmap(
          TL.map((q) => q[4] || q[0]),
          bridgeSpans,
          bridgedIdx,
          X1_PITCH,
          x0,
        );
        if (x1Bmp) {
          let t1 =
            `<g>` +
            `<image href="${x1Bmp.href}" x="${x1Bmp.x}" y="${x1Bmp.y}" width="${x1Bmp.width}" height="${x1Bmp.height}" preserveAspectRatio="none"/>` +
            `<rect x="${x0}" y="150" width="${TL.length * X1_PITCH}" height="130" fill="transparent"/>`;
          if (s.showProbes) {
            bridgeSpans.forEach((sp) => {
              const xStart = x0 + sp.lo * X1_PITCH + 2.5;
              const xEnd = x0 + sp.hi * X1_PITCH + X1_PITCH - 2.5;
              if (sp.live) {
                t1 +=
                  `<rect x="${xStart - 1}" y="209.5" width="${xEnd - xStart + 2}" height="11" rx="2.3" fill="none" stroke="${sp.col}" stroke-width="1.7" opacity=".9"/>` +
                  `<path class="w-flow-trace" data-flow="css" d="M${xStart + 2} 215H${xEnd - 2}" stroke="${sp.col}" stroke-width="2.2" stroke-dasharray="8 12" stroke-linecap="butt"/>`;
                for (let k = sp.lo; k <= sp.hi; k++) {
                  const sx = x0 + k * X1_PITCH + X1_PITCH / 2;
                  t1 += `<circle cx="${sx}" cy="215" r="4.1" fill="none" stroke="${sp.col}" stroke-width="1" opacity=".85"/>`;
                }
              } else {
                t1 += `<rect x="${xStart}" y="210.5" width="${xEnd - xStart}" height="9" rx="2" fill="none" stroke="#64748b" stroke-width="1" stroke-dasharray="2 2" opacity=".7"/>`;
              }
            });
          }
          t1 += `</g>`;
          return t1;
        }

        let t1 = `<g>`;
        const p = X1_PITCH;
        const bw = p - 0.4;
        const tunW = p - 4;
        const tunInW = p - 5.6;
        const shW = p - 2;
        TL.forEach((q, i) => {
          const n = q[4] || q[0];
          const x = x0 + i * p;
          const cx = x + p / 2;
          const pe = /^PE/.test(n);
          const angTop = (i * 47 + 22) % 180;
          const angBot = (i * 71 + 108) % 180;

          if (pe) {
            const halfW = (bw - 0.2) / 2;
            t1 +=
              `<rect x="${x}" y="150" width="${halfW.toFixed(1)}" height="130" rx="1.2" fill="#16a34a" stroke="#14532d" stroke-width=".55"/>` +
              `<rect x="${(x + halfW).toFixed(1)}" y="150" width="${halfW.toFixed(1)}" height="130" rx="1.2" fill="#eab308" stroke="#713f12" stroke-width=".55"/>` +
              `<rect x="${(x + bw - 0.5).toFixed(1)}" y="150" width="1" height="130" fill="#15803d" opacity=".65"/>` +
              `<rect x="${x + 2}" y="152" width="${tunW}" height="17" rx="1.6" fill="#111827" stroke="#374151" stroke-width=".5"/>` +
              `<rect x="${x + 2.8}" y="152" width="${tunInW}" height="11" rx="1" fill="#070a0f"/>` +
              `<rect x="${x + 2}" y="261" width="${tunW}" height="17" rx="1.6" fill="#111827" stroke="#374151" stroke-width=".5"/>` +
              `<rect x="${x + 2.8}" y="267" width="${tunInW}" height="11" rx="1" fill="#070a0f"/>` +
              `<rect x="${x + 0.7}" y="171" width="${(halfW - 0.5).toFixed(1)}" height="32" rx="1" fill="#22c55e" opacity=".38"/>` +
              `<rect x="${(x + halfW).toFixed(1)}" y="171" width="${(halfW - 0.7).toFixed(1)}" height="32" rx="1" fill="#facc15" opacity=".35"/>` +
              `<rect x="${x + 0.7}" y="227" width="${(halfW - 0.5).toFixed(1)}" height="32" rx="1" fill="#22c55e" opacity=".38"/>` +
              `<rect x="${(x + halfW).toFixed(1)}" y="227" width="${(halfW - 0.7).toFixed(1)}" height="32" rx="1" fill="#facc15" opacity=".35"/>` +
              `<circle cx="${cx}" cy="187.5" r="4.1" fill="#0d1117" stroke="#1f2937" stroke-width=".65"/>` +
              slotScrew(cx, 187.5, 2.55, angTop) +
              `<circle cx="${cx}" cy="242.5" r="4.1" fill="#0d1117" stroke="#1f2937" stroke-width=".65"/>` +
              slotScrew(cx, 242.5, 2.55, angBot) +
              `<rect x="${x + 0.5}" y="204" width="${bw - 0.8}" height="22" rx="1.1" fill="#1b222c" stroke="#374151" stroke-width=".5"/>` +
              `<rect x="${x + 2.1}" y="207" width="${bw - 4}" height="16" rx="1" fill="#b45309" opacity=".35"/>` +
              slotScrew(cx, 215, 3.3, (i * 29 + 55) % 180, true);
            return;
          }

          // Standard molded UK grey DIN terminal block
          t1 +=
            `<rect x="${x}" y="150" width="${bw}" height="130" rx="1.4" fill="#8f97a3" stroke="#3f4752" stroke-width=".65"/>` +
            `<rect x="${x + bw - 0.9}" y="150.5" width="1.3" height="129" rx=".5" fill="#5b636e"/>` +
            `<line x1="${x + 0.7}" y1="151" x2="${x + 0.7}" y2="279" stroke="#cbd5e1" stroke-width=".55" opacity=".55"/>` +
            `<rect x="${x + 0.7}" y="150.8" width="${bw - 1.5}" height="3.2" rx=".8" fill="#a7afb9"/>` +
            `<rect x="${x + 0.7}" y="276" width="${bw - 1.5}" height="3.2" rx=".8" fill="#6b7280"/>` +
            `<rect x="${x + 2}" y="153.5" width="${tunW}" height="16.5" rx="1.6" fill="#171d25" stroke="#475569" stroke-width=".5"/>` +
            `<rect x="${x + 2.8}" y="153.5" width="${tunInW}" height="10.5" rx="1" fill="#090c10"/>` +
            `<rect x="${x + 2}" y="260" width="${tunW}" height="16.5" rx="1.6" fill="#171d25" stroke="#475569" stroke-width=".5"/>` +
            `<rect x="${x + 2.8}" y="266" width="${tunInW}" height="10.5" rx="1" fill="#090c10"/>` +
            `<rect x="${x + 0.8}" y="171.5" width="${shW}" height="31.5" rx="1.1" fill="#9ca4b0" stroke="#64748b" stroke-width=".45"/>` +
            `<line x1="${x + 1.2}" y1="172.2" x2="${x + bw - 1.4}" y2="172.2" stroke="#e2e8f0" stroke-width=".65" opacity=".65"/>` +
            `<rect x="${x + 0.8}" y="227" width="${shW}" height="31.5" rx="1.1" fill="#939ba7" stroke="#64748b" stroke-width=".45"/>` +
            `<line x1="${x + 1.2}" y1="257.8" x2="${x + bw - 1.4}" y2="257.8" stroke="#475569" stroke-width=".55" opacity=".6"/>` +
            `<circle cx="${cx}" cy="187.5" r="4.1" fill="#0b0f14" stroke="#334155" stroke-width=".65"/>` +
            `<circle cx="${cx}" cy="187.5" r="3.2" fill="#161d26"/>` +
            slotScrew(cx, 187.5, 2.55, angTop) +
            `<circle cx="${cx}" cy="242.5" r="4.1" fill="#0b0f14" stroke="#334155" stroke-width=".65"/>` +
            `<circle cx="${cx}" cy="242.5" r="3.2" fill="#161d26"/>` +
            slotScrew(cx, 242.5, 2.55, angBot) +
            `<rect x="${x}" y="203.5" width="${bw + 0.1}" height="23" fill="#232a35" stroke="#475569" stroke-width=".4"/>` +
            `<rect x="${x + 0.9}" y="205.5" width="${shW}" height="19" rx="1" fill="#141920"/>` +
            `<line x1="${x + 0.5}" y1="203.5" x2="${x + bw - 0.5}" y2="203.5" stroke="#cbd5e1" stroke-width=".55" opacity=".55"/>` +
            `<line x1="${x + 0.5}" y1="226.5" x2="${x + bw - 0.5}" y2="226.5" stroke="#0f172a" stroke-width=".65" opacity=".75"/>` +
            (bridgedIdx.has(i)
              ? `<rect x="${x + 1}" y="201.5" width="${shW}" height="2" rx=".7" fill="#111827" opacity=".7"/>`
              : `<rect x="${x + 2.8}" y="209.5" width="${tunInW}" height="11" rx="1.1" fill="#334155" stroke="#1e293b" stroke-width=".45"/>` +
                `<circle cx="${cx}" cy="215" r="2.4" fill="#090d12" stroke="#64748b" stroke-width=".45"/>`);
        });

        // Fixed Bridges seated inside the recessed central channel (y = 215) with a bright slotted screw on every bridged block
        bridgeSpans.forEach((sp) => {
          const xStart = x0 + sp.lo * p + 2.5;
          const xEnd = x0 + sp.hi * p + p - 2.5;
          // Subtle real-world marker ink strokes on shoulder lip of bridged X1 groups (as seen in IMG_3377)
          if (sp.mark) {
            t1 +=
              `<path d="M${xStart - 1} 200.5H${xEnd + 1}" stroke="#0f172a" stroke-width="2" stroke-linecap="round" opacity=".55"/>` +
              `<path d="M${xStart - 1} 229.5H${xEnd + 1}" stroke="#0f172a" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>`;
          }
          t1 +=
            `<rect x="${xStart}" y="211" width="${xEnd - xStart}" height="8" rx="1.4" fill="#d4dbe3" stroke="#475569" stroke-width=".65"/>` +
            `<line x1="${xStart + 1}" y1="212.2" x2="${xEnd - 1}" y2="212.2" stroke="#ffffff" stroke-width=".75" opacity=".7"/>`;
          // Interactive voltage probe continuity glow along the Fixed Bridge when "فحص الفولت" is enabled
          if (s.showProbes) {
            if (sp.live) {
              t1 +=
                `<rect x="${xStart - 1}" y="209.5" width="${xEnd - xStart + 2}" height="11" rx="2.3" fill="none" stroke="${sp.col}" stroke-width="1.7" opacity=".9"/>` +
                `<path class="w-flow-trace" data-flow="css" d="M${xStart + 2} 215H${xEnd - 2}" stroke="${sp.col}" stroke-width="2.2" stroke-dasharray="8 12" stroke-linecap="butt"/>`;
            } else {
              t1 += `<rect x="${xStart}" y="210.5" width="${xEnd - xStart}" height="9" rx="2" fill="none" stroke="#64748b" stroke-width="1" stroke-dasharray="2 2" opacity=".7"/>`;
            }
          }
          for (let k = sp.lo; k <= sp.hi; k++) {
            const sx = x0 + k * p + p / 2;
            t1 += slotScrew(sx, 215, 3.4, (k * 53 + 35) % 180, true);
            if (s.showProbes && sp.live) {
              t1 += `<circle cx="${sx}" cy="215" r="4.1" fill="none" stroke="${sp.col}" stroke-width="1" opacity=".85"/>`;
            }
          }
        });
        t1 += `</g>`;
        return t1;
      };

      // X1 consolidated top terminal strip (no bottom X2 strip)
      o += part(
        s,
        'x1',
        stripSVG(PANEL_K.p_x1.t, [
          { a: 'L1', b: 'L1#4', col: '#ef4444', live: d.main, mark: true },
          { a: 'N1', b: 'N1#4', col: '#3b82f6', live: d.main, mark: true },
          { a: '13', b: '13#2', col: '#4ade80', live: d.v && !d.esr && !d.esl, mark: true },
          { a: '14', b: '14#2', col: '#4ade80', live: d.v && !d.esr, mark: true },
          { a: '+24', b: '+24#6', col: '#facc15', live: d.psu, mark: true },
          { a: '024', b: '024#5', col: '#60a5fa', live: d.psu, mark: true },
          { a: '23', b: '23#2', col: '#60a5fa', live: d.right, mark: true },
          { a: '24', b: '24#2', col: '#60a5fa', live: d.left, mark: true },
        ], X1X),
        'ترمنالات X1',
      );

      const G = (k: string, inner: string) => {
        const p = PXA[k];
        return `<g transform="translate(${p.x} ${p.y}) scale(${p.sc})">${inner}</g>`;
      };
      const nm = (k: string, t: string, dx = 0) => {
        const p = PXA[k];
        return T(p.x + (PANEL_K[p.k].w * p.sc) / 2 + dx, p.y - 10, t, 13, 'l');
      };

      // Inverter V20 with BOP buttons + LCD + Zoom Terminals badge + lower terminal cover
      const V = PXA.inv;
      const hit = (k2: string, x: number, y: number, w: number, hh: number, lb: string) =>
        part(s, k2, R(x, y, w, hh, 'transparent'), lb);
      const invCoverScale = 280 / 900;
      const invCover = s.panel.invCoverOpen
        ? `<g transform="scale(${invCoverScale})" pointer-events="none">` +
          `<rect x="76" y="1264" width="748" height="164" rx="10" fill="#0f172a" fill-opacity="0.34" stroke="#38bdf8" stroke-width="2.5"/>` +
          `<line x1="110" y1="1282" x2="790" y2="1282" stroke="#bae6fd" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/>` +
          `<rect x="330" y="1250" width="240" height="22" rx="6" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5"/>` +
          `<text x="450" y="1266" style="font:800 13px sans-serif;fill:#f8fafc;text-anchor:middle;direction:ltr">COVER OPEN</text>` +
          `</g>`
        : `<g transform="scale(${invCoverScale})" pointer-events="none">` +
          `<rect x="76" y="1426" width="748" height="638" rx="10" fill="#0f172a" fill-opacity="0.24" stroke="#94a3b8" stroke-opacity="0.58" stroke-width="2.5"/>` +
          `<line x1="94" y1="1450" x2="94" y2="2036" stroke="#ffffff" stroke-opacity="0.16" stroke-width="5" stroke-linecap="round"/>` +
          `<rect x="350" y="2046" width="200" height="14" rx="5" fill="#1e293b" stroke="#64748b" stroke-width="1.5"/>` +
          `</g>`;
      o +=
        G(
          'inv',
          part(s, 'inv', PANEL_K.p_inv.d(lod) + ivLcd(s, d) + invCover, 'الإنفرتر') +
            [
              ['up', 226, 186.7, '▲'],
              ['dn', 225.9, 235.8, '▼'],
              ['io', 61, 259.2, 'O'],
              ['ii', 102.7, 259.2, 'I'],
              ['im', 143.7, 259.2, 'M'],
              ['iok', 185.4, 260.1, 'OK'],
            ]
              .map((a) => hit(a[0] as string, a[1] as number, a[2] as number, 33.6, 32.7, a[3] as string))
              .join('') +
            part(
              s,
              'ihand',
              `<rect x="148" y="292" width="68" height="24" rx="6" fill="${s.iv.hand ? '#38bdf8' : '#ffffff'}" fill-opacity="${s.iv.hand ? '0.24' : '0.07'}" stroke="${s.iv.hand ? '#38bdf8' : '#cbd5e1'}" stroke-opacity="${s.iv.hand ? '0.85' : '0.35'}" stroke-width="1.2"/>`,
              'M+OK وضع يدوي HAND',
            ),
        ) +
        part(
          s,
          'term',
          R(V.x + 105, V.y - 40, 105, 24, '#0f172a', 'stroke="#38bdf8"', 12) +
            T(V.x + 157, V.y - 23, '🔍 كبّر الأطراف', 10, 'l'),
          'أطراف الانفرتر',
        ) +
        // Bottom-right PE ground wire with silver ring crimp (IMG_3314)
        `<g pointer-events="none">` +
        `<path d="M177.3 830.0 L225 882" fill="none" stroke="#0c1016" stroke-width="3.6" stroke-linecap="round"/>` +
        `<path d="M177.3 830.0 L225 882" fill="none" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>` +
        `<circle cx="177.3" cy="830.0" r="4.5" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>` +
        `</g>` +
        nm('inv', 'INV-1 · NVR1', -52);

      // K1 Contactor (supports manual plunger test + open internal contact window)
      o +=
        G(
          'k1',
          part(
            s,
            'k1',
            k1FaceSvg(d.k, s.panel.kCoverOpen, s.panel.kForce),
            'K1',
          ),
        ) + nm('k1', 'K1');

      // Fuses F1 & F2 (Mersen Modulostar CMC101: 1x blown/fault vs 2x open drawer)
      (
        [
          ['f1', !s.f1 || s.f === 'f1', s.panel.f1Open],
          ['f2', !s.f2 || s.f === 'f2', s.panel.f2Open],
        ] as const
      ).forEach(([fk, blown, drawerOpen]) => {
        o +=
          G(
            fk,
            part(
              s,
              fk,
              fuseFaceSvg(fk.toUpperCase(), blown, drawerOpen),
              `فيوز ${fk.toUpperCase()}`,
            ),
          ) + nm(fk, fk.toUpperCase());
      });

      // Relays R1..R4 (Schneider RSL1PVBU: 1x manual force, 2x pull plug-in module)
      const relayCoils = d.rCoils;
      (['r1', 'r2', 'r3', 'r4'] as const).forEach((rk) => {
        o += G(
          rk,
          part(
            s,
            rk,
            rslFaceSvg(
              rk.toUpperCase(),
              relayCoils[rk],
              s.panel.rPulled[rk],
              s.panel.rForce[rk],
            ),
            `ريليه ${rk.toUpperCase()}`,
          ),
        );
      });

      // Power supply G-1 (Mean Well EDR-120-24: 1x output off, 2x +V ADJ trim)
      o +=
        G(
          'psu',
          part(
            s,
            'psu',
            psuFaceSvg(
              Boolean(d.psu),
              '',
              s.panel.psuOff,
              s.panel.psuAdjOpen,
              s.panel.psuVolts,
            ),
            'الباور سبلاي',
          ),
        ) + nm('psu', 'G-1');

      // Bottom Row — Left: PC1 (HP Pro Mini, REAL REAR PANEL FACING OUTWARD from IMG_3420) on 2 steel L-brackets + 4 red ribbed insulators
      const bx = PXA.pc.x;
      const by = PXA.pc.y;
      const bracket = (cx: number) =>
        `<g pointer-events="none">` +
        // Vertical backplate strap with 2 hex bolts
        `<rect x="${cx - 18}" y="${by + 112}" width="36" height="104" rx="4" fill="url(#metal)" stroke="#475569" stroke-width="1"/>` +
        `<circle cx="${cx}" cy="${by + 142}" r="7.5" fill="#cbd5e1" stroke="#334155" stroke-width="1"/><circle cx="${cx}" cy="${by + 142}" r="4.2" fill="#94a3b8" stroke="#475569" stroke-width=".8"/>` +
        `<circle cx="${cx}" cy="${by + 186}" r="7.5" fill="#cbd5e1" stroke="#334155" stroke-width="1"/><circle cx="${cx}" cy="${by + 186}" r="4.2" fill="#94a3b8" stroke="#475569" stroke-width=".8"/>` +
        // Angled upper mounting shelf holding front & rear insulators
        `<path d="M${cx - 50} ${by + 88}h46l18 30h-46z" fill="#cbd5e1" stroke="#64748b" stroke-width="1"/>` +
        `</g>`;
      const insulator = (ix: number, iy: number, sc = 1) =>
        `<g transform="translate(${ix} ${iy}) scale(${sc})" pointer-events="none">` +
        `<ellipse cx="0" cy="24" rx="13" ry="5" fill="#000" opacity=".28"/>` +
        `<rect x="-8" y="18" width="16" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" stroke-width=".8"/>` +
        `<path d="M-12 4h24v15q0 4-12 4t-12-4z" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1"/>` +
        `<path d="M-12 9h24M-12 14h24" stroke="#7f1d1d" stroke-width="1.2" opacity=".7"/>` +
        `<ellipse cx="0" cy="4" rx="13" ry="4.5" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>` +
        `<rect x="-6" y="-4" width="12" height="7" rx="1.5" fill="#dc2626" stroke="#7f1d1d" stroke-width=".8"/>` +
        `<rect x="-5" y="4" width="4" height="14" rx="2" fill="#fff" opacity=".22"/>` +
        `<circle cx="0" cy="-3" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width=".7"/>` +
        `</g>`;

      // Rear insulators behind front bracket lip, then brackets, then front insulators (hugging directly under PC1 bottom at y=1034)
      o +=
        insulator(bx + 114, by + 106, 0.92) +
        insulator(bx + 294, by + 106, 0.92) +
        bracket(bx + 124) +
        bracket(bx + 304) +
        insulator(bx + 82, by + 88, 1.05) +
        insulator(bx + 262, by + 88, 1.05);

      const pcPowered = d.pcPow;

      // Outward-facing real HP Pro Mini Rear Panel cropped cleanly from IMG_3420_a824c428.jpeg (390x86)
      // Color-matched 3.4px masks remove the thin cyan diagram lines so the unit reads as a real photograph
      const pcRearPhoto =
        `<g>` +
        `<g transform="scale(0.8228) translate(-40 -342)">` +
        `<image href="${PC_REAL_PHOTOS.pcPorts}" width="554" height="554" clip-path="url(#pcRearFaceClip)"/>` +
        `</g>` +
        `</g>` +
        `<g pointer-events="none">` +
        `<rect x="74.5" y="61" width="3.5" height="24" fill="#242827"/>` +
        `<rect x="124.8" y="61" width="3.5" height="24" fill="#2c2722"/>` +
        `<rect x="168.4" y="4" width="3.4" height="28" fill="#4b4b50"/><rect x="168.4" y="32" width="3.4" height="6" fill="#1c2024"/><rect x="168.4" y="67" width="3.4" height="18" fill="#1e2823"/>` +
        `<rect x="231" y="64" width="3.5" height="21" fill="#24281d"/>` +
        `<rect x="293.6" y="4" width="3.4" height="44" fill="#43494f"/>` +
        `<rect x="293.6" y="48" width="3.4" height="4" fill="#1a1d21"/>` +
        `<rect x="364.2" y="66" width="3.5" height="19" fill="#18231c"/>` +
        `</g>`;

      const pcPowerBadge = s.panel.pcOff
        ? `<g pointer-events="none"><rect x="10" y="7" width="38" height="15" rx="3" fill="#b91c1c" stroke="#fecaca" stroke-width="1"/><text x="29" y="17.5" style="font:800 9px sans-serif;fill:#fff;text-anchor:middle;direction:ltr">OFF</text></g>`
        : '';
      const pcPwrLed = pcPowered
        ? '<circle cx="378" cy="22" r="3" fill="#38bdf8"/>'
        : '<circle cx="378" cy="22" r="2.5" fill="#1e293b" stroke="#475569" stroke-width=".6"/>';

      const pcPortCallouts = s.panel.pcPortsOpen
        ? `<g pointer-events="none">` +
          `<rect x="42" y="948" width="390" height="86" rx="12" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 3"/>` +
          (
            [
              [70.8, 908, 'DP 1.4', '#38bdf8'],
              [116.5, 928, 'DP 2', '#94a3b8'],
              [166.8, 908, 'HDMI 2.1', '#94a3b8'],
              [210.4, 928, '2×USB-A', '#94a3b8'],
              [335.6, 928, 'USB-A', '#94a3b8'],
              [372.8, 908, 'RJ-45 LAN', '#4ade80'],
              [408.1, 928, '19.5V DC', '#facc15'],
            ] as const
          )
            .map(([px, py, lbl, col]) => {
              const w0 = Math.max(40, lbl.length * 5.6 + 10);
              return (
                `<line x1="${px}" y1="${py + 8}" x2="${px}" y2="956" stroke="${col}" stroke-width="1.3" stroke-dasharray="2 2"/>` +
                `<circle cx="${px}" cy="956" r="2.2" fill="${col}"/>` +
                `<rect x="${px - w0 / 2}" y="${py - 8}" width="${w0}" height="15" rx="4" fill="#0f172a" stroke="${col}" stroke-width="1.1"/>` +
                `<text x="${px}" y="${py + 2.5}" style="font:700 8.2px 'IBM Plex Mono',sans-serif;fill:${col};text-anchor:middle;direction:ltr">${lbl}</text>`
              );
            })
            .join('') +
          `</g>`
        : '';

      const swX = PXA.sw.x;
      const swY = PXA.sw.y;
      const swPortX = swX + SW_PORT_CX;
      const swP1Y = swY + SW_PORT_YS[0]; // 1001.0 (PLC)
      const swP2Y = swY + SW_PORT_YS[1]; // 1020.5 (PC1)
      const swP3Y = swY + SW_PORT_YS[2]; // 1040.0 (HMI)
      const swP4Y = swY + SW_PORT_YS[3]; // 1059.5 (Empty)
      const swP5Y = swY + SW_PORT_YS[4]; // 1079.0 (Empty)
      const swPwrJackX = swX + SW_PWR_JACK_X; // 800
      const swPwrJackY = swY + SW_PWR_JACK_Y; // 1110

      const swPortCallouts = s.panel.swPortsOpen
        ? `<g pointer-events="none">` +
          `<rect x="${swX}" y="${swY}" width="${SW_W}" height="${SW_H}" rx="6" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/>` +
          (
            [
              [swP1Y, 'P1: PLC', d.plcLink ? '#4ade80' : '#94a3b8'],
              [swP2Y, 'P2: PC1', d.pcLink ? '#4ade80' : '#94a3b8'],
              [swP3Y, 'P3: HMI', d.hmiLink ? '#4ade80' : '#94a3b8'],
              [swP4Y, 'P4: فاضي', '#64748b'],
              [swP5Y, 'P5: فاضي', '#64748b'],
            ] as const
          )
            .map(([py, lbl, col]) => {
              const bx = 668;
              return (
                `<line x1="${bx + 76}" y1="${py}" x2="${swX + 9}" y2="${py}" stroke="${col}" stroke-width="1.2" stroke-dasharray="2 2"/>` +
                `<circle cx="${swX + 9}" cy="${py}" r="2.1" fill="${col}"/>` +
                `<rect x="${bx}" y="${py - 7.5}" width="76" height="15" rx="4" fill="#0f172a" stroke="${col}" stroke-width="1.1"/>` +
                `<text x="${bx + 38}" y="${py + 2.8}" style="font:700 8.2px sans-serif;fill:${col};text-anchor:middle;direction:ltr">${lbl}</text>`
              );
            })
            .join('') +
          `<rect x="${swPwrJackX - 42}" y="${swPwrJackY + 46}" width="84" height="15" rx="4" fill="#0f172a" stroke="${d.swPow ? '#4ade80' : '#facc15'}" stroke-width="1.1"/>` +
          `<text x="${swPwrJackX}" y="${swPwrJackY + 56.5}" style="font:700 8.2px 'IBM Plex Mono',sans-serif;fill:${d.swPow ? '#4ade80' : '#facc15'};text-anchor:middle;direction:ltr">IN: +24V / 0V</text>` +
          `</g>`
        : '';

      o +=
        G(
          'pc',
          part(
            s,
            'pc',
            pcRearPhoto +
              pcPwrLed +
              pcPowerBadge +
              // RJ-45 green link LED on the rear Ethernet jack when PC & Switch link is up
              (d.pcLink ? '<circle cx="324" cy="54" r="2.2" fill="#4ade80"/>' : ''),
            'كمبيوتر PC1',
          ),
        ) +
        // White PC1 sticker placed neatly on the center-right blank expansion plate (x=252..308) leaving all real ports unobstructed
        `<g pointer-events="none"><rect x="${PXA.pc.x + 210}" y="${PXA.pc.y + 41}" width="56" height="24" rx="1.5" fill="#f8fafc" stroke="#94a3b8" stroke-width=".7"/><text x="${PXA.pc.x + 238}" y="${PXA.pc.y + 58}" style="font:700 13px sans-serif;text-anchor:middle;fill:#111">PC1</text></g>` +
        pcPortCallouts +
        G('sk', part(s, 'sk', PANEL_K.p_sk.d(lod), 'بريزة SK-1')) +
        nm('sk', 'SK-1') +
        G(
          'sw',
          part(
            s,
            'sw',
            swFaceSvg({
              powered: d.swPow,
              ports: [d.plcLink, d.pcLink, d.hmiLink, false, false],
              offBadge: s.panel.swOff,
            }),
            'سويتش SW-1',
          ),
        ) +
        swPortCallouts +
        nm('sw', 'SW-1');

      // PLC (Siemens S7-1200 CPU 1215C DC/DC/RLY + docked SM 1221 DC 16x24VDC expansion)
      const forceActive =
        Object.keys(s.panel.plcForceDi).length > 0 ||
        Object.keys(s.panel.plcForceDq).length > 0 ||
        s.panel.plcForceAqMv !== null;
      const plcSvg = plcFaceSvg({
        label: 'PLC1',
        powered: d.plcPow,
        run: d.plcRun,
        error: d.plcFault,
        maint: d.plcFault || forceActive,
        di: d.ins,
        dq: d.qs,
        aqOn: d.aqVolts > 0.05,
        p1Link: d.plcLink,
        p1RxTx: d.plcLink,
        doorsOpen: true,
        mcInserted: !s.panel.plcMcRemoved,
        sb1232Installed: !s.panel.plcSbRemoved,
      });
      const smSvg = sm1221ExpansionSvg(d.plcPow, d.smIns);

      o +=
        `<g transform="translate(${PXA.plc.x} ${PXA.plc.y}) scale(${PXA.plc.sc})">` +
        part(
          s,
          'plc',
          `<rect x="0" y="0" width="1002" height="645" fill="transparent"/>${plcSvg}`,
          'PLC CPU 1215C',
        ) +
        part(
          s,
          'sm',
          `<rect x="1002" y="0" width="298" height="645" fill="transparent"/>${smSvg}`,
          'وحدة التوسعة SM 1221 DC',
        ) +
        `</g>`;

      // Cable & Connector Helpers
      const selW = s.selectedWire;
      const cableGlowColors: Record<string, string> = {
        cpwr: '#ef4444',
        cdisp: '#ef4444',
        cmot: '#c084fc',
        crope1: '#4ade80',
        crope2: '#4ade80',
        ctherm: '#facc15',
        ccnt: '#facc15',
        cblR: '#60a5fa',
        cblL: '#60a5fa',
        ctower: '#facc15',
        cstL: '#facc15',
        cstR: '#facc15',
        cdoor: '#ef4444',
        ceth1: '#38bdf8',
        ceth2: '#38bdf8',
        ceth3: '#38bdf8',
        chmi24: '#facc15',
        cdp: '#f8fafc',
        cswp: '#facc15',
        cpw: '#ef4444',
        adp: '#facc15',
      };
      const traceCables: Array<{ id: string; d: string; col: string; endA: [number, number]; endB: [number, number] }> = [];
      const tube = (id: string, lb: string, dStr: string, c: string, sh: string, hi: string, w0: number) => {
        const isSel = selW === id;
        return part(
          s,
          id,
          `<g>` +
            `<path d="${dStr}" fill="none" stroke="transparent" stroke-width="14"/>` +
            (isSel
              ? `<path d="${dStr}" fill="none" stroke="${cableGlowColors[id] || '#38bdf8'}" stroke-width="${w0 + 10}" stroke-linecap="round" opacity=".5"/>`
              : '') +
            `<path d="${dStr}" fill="none" stroke="${sh}" stroke-width="${w0 + 2}" stroke-linecap="round"/>` +
            `<path d="${dStr}" fill="none" stroke="${c}" stroke-width="${w0}" stroke-linecap="round"/>` +
            `<path d="${dStr}" fill="none" stroke="${hi}" stroke-width="${w0 * 0.28}" stroke-linecap="round" opacity=".75" transform="translate(${-w0 * 0.18} ${-w0 * 0.18})"/>` +
            `</g>`,
          lb,
        );
      };
      // Cat6 RJ-45 plug matching IMG_3390 (clear polycarbonate plug + gold pins + grey ribbed strain-relief boot)
      const rj = (x: number, y: number, r: number) =>
        `<g transform="translate(${x} ${y}) rotate(${r})" pointer-events="none">` +
        `<rect x="-2" y="-5.5" width="13" height="11" rx="1.5" fill="#e2e8f0" stroke="#64748b" stroke-width=".8" opacity=".95"/>` +
        `<rect x="1" y="-3.6" width="8" height="7.2" fill="#d4a74a" opacity=".9"/>` +
        `<rect x="-12" y="-4.5" width="11" height="9" rx="2" fill="#9ca3af" stroke="#4b5563" stroke-width=".8"/>` +
        `<path d="M-9 -4V4M-6 -4V4M-3 -4V4" stroke="#4b5563" stroke-width=".9"/>` +
        `</g>`;
      // 3D front-inserted RJ-45 plug seated INSIDE the metallic socket cage of SW-1 (swm.webp ports at x=701)
      const swPlugIn = (cx: number, cy: number, bootCol = '#cbd5e1', bootRim = '#64748b') =>
        `<g transform="translate(${cx} ${cy})" pointer-events="none">` +
        `<rect x="-7.5" y="-7.5" width="15" height="15" rx="1.5" fill="#07090c" opacity=".88"/>` +
        `<rect x="-6" y="-6" width="12" height="12" rx="1.5" fill="#cbd5e1" fill-opacity=".35" stroke="#94a3b8" stroke-width=".7"/>` +
        `<rect x="-4" y="-5.5" width="8" height="3" fill="#d4a74a" opacity=".85"/>` +
        `<rect x="-2.5" y="-7" width="5" height="2.5" rx=".7" fill="#e2e8f0" stroke="#64748b" stroke-width=".5"/>` +
        `<ellipse cx="1.5" cy="2" rx="5.5" ry="5" fill="#000" opacity=".42"/>` +
        `<rect x="-4.5" y="-3.8" width="9" height="8.5" rx="3" fill="${bootCol}" stroke="${bootRim}" stroke-width=".9"/>` +
        `<path d="M-3 -1.2h6M-2.5 1.5h5" stroke="${bootRim}" stroke-width=".8" opacity=".75"/>` +
        `</g>`;
      // 3D front-inserted white/silver DisplayPort plug seated inside PC1 rear DP 1.4 socket (70.8, 1006.4)
      const dpRearPlugIn = (cx: number, cy: number, unplugged = false) =>
        `<g transform="translate(${cx} ${cy})" pointer-events="none">` +
        (unplugged
          ? `<rect x="-6" y="-11" width="12" height="8" rx="1" fill="#d4a74a" stroke="#78350f" stroke-width=".8"/>`
          : `<rect x="-9" y="-4.5" width="18" height="9" rx="1.5" fill="#07090c" opacity=".88"/>`) +
        `<ellipse cx="1.5" cy="2.5" rx="8" ry="4.5" fill="#000" opacity=".45"/>` +
        `<rect x="-8" y="-3" width="16" height="11" rx="2" fill="#f1f5f9" stroke="#64748b" stroke-width="1"/>` +
        `<rect x="-4" y="7" width="8" height="6" rx="1.5" fill="#cbd5e1" stroke="#64748b" stroke-width=".8"/>` +
        `</g>`;
      const T3 = (dStr: string, w: number, c = '#23272c', glowCol?: string) =>
        (glowCol
          ? `<path d="${dStr}" fill="none" stroke="${glowCol}" stroke-width="${w + 11}" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>`
          : '') +
        `<path d="${dStr}" fill="none" stroke="#000" stroke-width="${w + 3.5}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${dStr}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${dStr}" fill="none" stroke="#6a7179" stroke-width="${w * 0.22}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" transform="translate(${-w * 0.18} ${-w * 0.18})"/>`;

      // HP Smart AC Power Adapter (G-2, IMG_3387 & IMG_3481): compact realistic 178x74 brick cleanly above bottom duct
      const brickX = 460;
      const brickY = 1124;
      const brickW = 178;
      const brickH = 74;
      const brickMidY = brickY + brickH / 2; // 1161

      const brickRibs = Array.from({ length: 24 }, (_, i) => {
        const rx = brickX + 18 + i * 6.0;
        return (
          `<path d="M${rx} ${brickY + 3}v7M${rx} ${brickY + brickH - 10}v7" stroke="#060709" stroke-width="1.8"/>` +
          `<path d="M${rx + 1.8} ${brickY + 3}v7M${rx + 1.8} ${brickY + brickH - 10}v7" stroke="#3a4048" stroke-width=".8" opacity=".7"/>`
        );
      }).join('');

      // Direct, clean 19.5V DC output path from left of HP brick straight up through ferrite choke into PC1 19.5V socket
      const adpDcOut = s.panel.adpDcOut;
      const adpPlugX = adpDcOut ? 424 : 408.1;
      const adpPlugY = adpDcOut ? 1020 : 1003.1;
      const adpPath = `M${brickX - 24} ${brickMidY} H432 Q422 ${brickMidY} 422 ${brickMidY - 10} V1042 C422 1024 420 1012 ${adpPlugX} ${adpPlugY}`;
      traceCables.push({ id: 'adp', d: adpPath, col: '#facc15', endA: [brickX, brickMidY], endB: [adpPlugX, adpPlugY] });
      const adpCable =
        `<g>` +
        `<path d="${adpPath}" fill="none" stroke="transparent" stroke-width="16"/>` +
        T3(adpPath, 5.0, '#23272c', selW === 'adp' ? '#facc15' : undefined) +
        `</g>`;
      const adpPlugShape = adpDcOut
        ? `<g transform="translate(${adpPlugX} ${adpPlugY}) rotate(22)"><rect x="-12" y="-3" width="10" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" stroke-width=".8"/><rect x="-14" y="-2.2" width="3" height="4.4" rx="1" fill="#eab308"/><rect x="-3" y="-5" width="11" height="11" rx="3" fill="#14171c" stroke="#000" stroke-width="1"/><rect x="6" y="-3.5" width="9" height="7" rx="2" fill="#23272c" stroke="#000" stroke-width="1"/></g>`
        : `<g transform="translate(408.1 1003.1)"><circle cx="0" cy="0" r="5.8" fill="#090b0d" stroke="#475569" stroke-width=".9"/><ellipse cx="1.4" cy="1.4" rx="5.5" ry="4.6" fill="#000" opacity=".45"/><rect x="-4.8" y="-4.8" width="10.5" height="10.5" rx="2.8" fill="#14171c" stroke="#000" stroke-width="1"/><rect x="4" y="-3.3" width="8.5" height="6.6" rx="1.8" fill="#23272c" stroke="#000" stroke-width="1"/></g>`;

      const c13Out = s.panel.c13Out;
      const c14Inlet = c13Out
        ? `<g pointer-events="none">` +
          `<rect x="${brickX + brickW - 12}" y="${brickMidY - 9}" width="14" height="18" rx="2" fill="#07090c" stroke="#475569" stroke-width=".9"/>` +
          `<rect x="${brickX + brickW - 9}" y="${brickMidY - 5.5}" width="9" height="2" fill="#e2e8f0"/>` +
          `<rect x="${brickX + brickW - 9}" y="${brickMidY - 1}" width="9" height="2" fill="#e2e8f0"/>` +
          `<rect x="${brickX + brickW - 9}" y="${brickMidY + 3.5}" width="9" height="2" fill="#e2e8f0"/>` +
          `</g>`
        : '';

      const adpBody =
        `<g>` +
        c14Inlet +
        // Tapered ribbed DC strain-relief boot on left end of HP brick
        `<path d="M${brickX} ${brickMidY - 7.5}h-12l-14 3v9l14 3h12z" fill="url(#bootg)" stroke="#000" stroke-width="1.2"/>` +
        `<path d="M${brickX - 14} ${brickMidY - 6}v12M${brickX - 19} ${brickMidY - 5}v10M${brickX - 23} ${brickMidY - 4}v8" stroke="#3f464e" stroke-width=".9"/>` +
        // Cylindrical Ferrite choke inline right below PC1 DC socket
        `<g transform="translate(422 1066)"><rect x="-7.5" y="-13" width="15" height="26" rx="4" fill="url(#ferg)" stroke="#000" stroke-width="1.3"/><path d="M-4.5 -8H4.5M-4.5 8H4.5" stroke="#64748b" stroke-width=".9" opacity=".45"/></g>` +
        adpPlugShape +
        // HP Adapter Brick Body (compact beveled charcoal matte enclosure)
        `<rect x="${brickX + 3}" y="${brickY + 4}" width="${brickW}" height="${brickH}" rx="9" fill="#000" opacity=".4"/>` +
        `<rect x="${brickX}" y="${brickY}" width="${brickW}" height="${brickH}" rx="8.5" fill="url(#adF)" stroke="#050607" stroke-width="1.6"/>` +
        `<rect x="${brickX + 3}" y="${brickY + 2}" width="${brickW - 6}" height="5" rx="2.5" fill="#32373f" opacity=".62"/>` +
        `<rect x="${brickX + 1}" y="${brickY + 1}" width="${brickW - 2}" height="${brickH - 2}" rx="7.8" fill="none" stroke="#475569" stroke-opacity=".38" stroke-width=".9"/>` +
        brickRibs +
        `<rect x="${brickX}" y="${brickY}" width="${brickW}" height="${brickH}" rx="8.5" fill="url(#adS)"/>` +
        // Authentic dark-slate HP spec label recessed on adapter face
        `<rect x="${brickX + 21}" y="${brickY + 15}" width="132" height="44" rx="3" fill="#181c22" stroke="#334155" stroke-width=".8"/>` +
        `<circle cx="${brickX + 34}" cy="${brickY + 29}" r="8.5" fill="#0f172a" stroke="#64748b" stroke-width=".85"/>` +
        `<text x="${brickX + 34}" y="${brickY + 32.5}" style="font:italic 800 9.5px sans-serif;fill:#e2e8f0;text-anchor:middle;direction:ltr">hp</text>` +
        `<text x="${brickX + 47}" y="${brickY + 27}" style="font:700 7.1px 'IBM Plex Mono',sans-serif;fill:#cbd5e1;text-anchor:start;direction:ltr">SMART AC ADAPTER</text>` +
        `<text x="${brickX + 47}" y="${brickY + 37.5}" style="font:700 6.9px 'IBM Plex Mono',sans-serif;fill:#94a3b8;text-anchor:start;direction:ltr">OUT: 19.5V ⎓ 3.33A</text>` +
        `<text x="${brickX + 47}" y="${brickY + 47.5}" style="font:600 6.3px 'IBM Plex Mono',sans-serif;fill:#64748b;text-anchor:start;direction:ltr">IN: 100-240V~ 65W</text>` +
        // Subtle barcode strip on right side of label
        `<rect x="${brickX + 138}" y="${brickY + 21}" width="10.5" height="32" rx="1" fill="#cbd5e1" opacity=".72"/>` +
        `<path d="M${brickX + 140} ${brickY + 24}h6.5M${brickX + 140} ${brickY + 27}h6.5M${brickX + 140} ${brickY + 31}h6.5M${brickX + 140} ${brickY + 34}h6.5M${brickX + 140} ${brickY + 39}h6.5M${brickX + 140} ${brickY + 44}h6.5M${brickX + 140} ${brickY + 49}h6.5" stroke="#0f172a" stroke-width="1.2"/>` +
        // Green AC-Present indicator LED on HP brick
        `<circle cx="${brickX + brickW - 14}" cy="${brickY + 13}" r="3.2" fill="${d.adpPow ? '#4ade80' : '#1e293b'}" stroke="${d.adpPow ? '#86efac' : '#475569'}" stroke-width=".7"/>` +
        (d.adpPow ? `<circle cx="${brickX + brickW - 14}" cy="${brickY + 13}" r="6" fill="#4ade80" opacity=".28"/>` : '') +
        `</g>`;

      // Straight 90-degree Schuko AC Plug seated dead-center inside SK-1 well (663.5, 1044.5), exiting cleanly RIGHT into the gap between SK-1 and SW-1
      const plugUnplugged = s.panel.plugOut;
      const plugCx = plugUnplugged ? 714 : 663.5;
      const plugCy = plugUnplugged ? 1064 : 1044.5;
      const plugTransform = plugUnplugged
        ? `translate(${plugCx} ${plugCy}) rotate(10)`
        : `translate(${plugCx} ${plugCy})`;
      const plugProngs = plugUnplugged
        ? `<g pointer-events="none">` +
          // Two shiny chrome Schuko round pins + dark insulated bases + silver side earth clip
          `<rect x="-35" y="-10" width="16" height="4.4" rx="2.2" fill="url(#metal)" stroke="#475569" stroke-width=".7"/>` +
          `<rect x="-25" y="-10" width="7" height="4.4" rx=".8" fill="#111827"/>` +
          `<rect x="-35" y="5.6" width="16" height="4.4" rx="2.2" fill="url(#metal)" stroke="#475569" stroke-width=".7"/>` +
          `<rect x="-25" y="5.6" width="7" height="4.4" rx=".8" fill="#111827"/>` +
          `<rect x="-23" y="-17" width="6" height="3.2" rx=".8" fill="#cbd5e1" stroke="#475569" stroke-width=".5"/>` +
          `<rect x="-23" y="13.8" width="6" height="3.2" rx=".8" fill="#cbd5e1" stroke="#475569" stroke-width=".5"/>` +
          `</g>`
        : '';
      const plg =
        `<g transform="${plugTransform}">` +
        plugProngs +
        // Seated depth shadow inside SK-1 Schuko socket well
        `<circle cx="1.8" cy="2.2" r="20.5" fill="#000" opacity=".42"/>` +
        // Molded right-angle strain-relief shroud + flexible ribbed neck exiting RIGHT
        `<path d="M12 -8.5 H28 Q31 -8.5 31 -5.5 V5.5 Q31 8.5 28 8.5 H12 Z" fill="url(#bootg)" stroke="#050608" stroke-width="1.2"/>` +
        `<path d="M30 -5.6 L45 -4.2 V4.2 L30 5.6 Z" fill="#1b1f25" stroke="#050608" stroke-width="1"/>` +
        `<path d="M33.5 -5V5M37 -4.6V4.6M40.5 -4.3V4.3M43.5 -4V4" stroke="#475569" stroke-width=".85" opacity=".8"/>` +
        // Circular molded Schuko plug head
        `<circle cx="0" cy="0" r="19.5" fill="url(#bootg)" stroke="#050608" stroke-width="1.5"/>` +
        `<circle cx="0" cy="0" r="17.2" fill="none" stroke="#475569" stroke-opacity=".42" stroke-width=".9"/>` +
        // Matte chamfered center face boss + finger-grip indentations top & bottom
        `<rect x="-11" y="-15.5" width="22" height="4.2" rx="2" fill="#0b0e12" stroke="#334155" stroke-width=".6"/>` +
        `<rect x="-11" y="11.3" width="22" height="4.2" rx="2" fill="#0b0e12" stroke="#334155" stroke-width=".6"/>` +
        `<circle cx="0" cy="0" r="11" fill="#14181e" stroke="#2c333d" stroke-width=".9"/>` +
        `<text x="0" y="1.6" style="font:700 3.9px 'IBM Plex Mono',sans-serif;fill:#64748b;text-anchor:middle;direction:ltr">16A 250V</text>` +
        `</g>`;

      // Short, clean 220V AC Power Cord (cpw): SK-1 Schuko right neck -> down empty gap (x=730) -> into right-side C13 inlet of HP brick
      const acbC13X = brickX + brickW + (c13Out ? 68 : 46);
      const acbPlugEndX = plugUnplugged ? 757 : 708;
      const acbPlugEndY = plugUnplugged ? 1072 : 1044.5;
      const acbPath = plugUnplugged
        ? `M${acbC13X} ${brickMidY} H722 Q732 ${brickMidY} 732 ${brickMidY - 10} V1084 Q732 1072 744 1072 H${acbPlugEndX}`
        : `M${acbC13X} ${brickMidY} H720 Q730 ${brickMidY} 730 ${brickMidY - 10} V1054.5 Q730 1044.5 720 1044.5 H${acbPlugEndX}`;
      traceCables.push({ id: 'cpw', d: acbPath, col: '#ef4444', endA: [acbC13X, brickMidY], endB: [acbPlugEndX, acbPlugEndY] });
      const acbCable =
        `<g>` +
        `<path d="${acbPath}" fill="none" stroke="transparent" stroke-width="16"/>` +
        T3(acbPath, 5.6, '#23272c', selW === 'cpw' ? '#ef4444' : undefined) +
        `</g>`;
      const acbHead =
        `<g transform="translate(${brickX + brickW + (c13Out ? 22 : 0)} ${brickMidY})">` +
        // Molded IEC C13 female plug seated horizontally into right inlet of HP brick (IMG_3388)
        `<rect x="0" y="-10" width="32" height="20" rx="3" fill="url(#bootg)" stroke="#000" stroke-width="1.3"/>` +
        `<path d="M6 -8v16M12 -8v16M18 -8v16M24 -8v16" stroke="#3f464e" stroke-width="1"/>` +
        `<path d="M32 -6.5h15l2 1.8v9.4l-2 1.8h-15z" fill="#1b1f25" stroke="#000" stroke-width="1.1"/>` +
        `<path d="M36 -5.5v11M40 -5v10M44 -4.5v9" stroke="#475569" stroke-width=".85"/>` +
        `</g>`;

      o += part(s, 'cpw', acbCable, 'كابل كهرباء الشاحن C13');
      o += part(s, 'plg', plg, 'فيشة الشاحن (Schuko)');
      o += part(s, 'adp', adpCable, 'شاحن الكمبيوتر HP');

      const E = '#cbd5e1';
      const ES = '#64748b';
      const EH = '#f8fafc';
      if (s.showCables) {
        // 1. Grey/White Cat6 RJ-45 Ethernet cable: PC1 RJ-45 -> Row-2 top duct -> neat right bundle -> SW-1 Port 2
        const eth1StartY = s.panel.eth1Out ? 1024 : 1008.5;
        const ceth1Path = `M372.8 ${eth1StartY} V1034 Q372.8 1044 382.8 1044 H446 Q456 1044 456 1034 V912 Q456 902 466 902 H836 Q846 902 846 912 V${swP2Y - 10} Q846 ${swP2Y} 836 ${swP2Y} H${swPortX}`;
        traceCables.push({ id: 'ceth1', d: ceth1Path, col: '#38bdf8', endA: [372.8, eth1StartY], endB: [swPortX, swP2Y] });
        o +=
          tube('ceth1', 'كابل شبكة PC1', ceth1Path, E, ES, EH, 5.4) +
          (s.panel.eth1Out ? rj(372.8, 1024, -90) : swPlugIn(372.8, 1008.5, '#9ca3af', '#4b5563')) +
          swPlugIn(swPortX, swP2Y, '#9ca3af', '#4b5563');

        // 2. White PROFINET Ethernet cable: PLC P1 -> Row-1 bottom duct -> right vertical duct -> Row-2 top duct -> SW-1 Port 1
        const plcEthX = +(PXA.plc.x + 117 * PXA.plc.sc).toFixed(1);
        const plcEthY = +(PXA.plc.y + 611 * PXA.plc.sc).toFixed(1);
        const eth2StartY = s.panel.eth2Out ? plcEthY + 24 : plcEthY + 6;
        const ceth2Path = `M${plcEthX} ${eth2StartY} V706 Q${plcEthX} 716 ${plcEthX + 10} 716 H1020 Q1030 716 1030 726 V878 Q1030 888 1020 888 H846 Q836 888 836 898 V${swP1Y - 10} Q836 ${swP1Y} 826 ${swP1Y} H${swPortX}`;
        traceCables.push({ id: 'ceth2', d: ceth2Path, col: '#38bdf8', endA: [plcEthX, eth2StartY], endB: [swPortX, swP1Y] });
        o +=
          tube('ceth2', 'كابل شبكة PLC (P1)', ceth2Path, '#d8d4c8', '#6f6c63', '#f6f4ec', 5.6) +
          rj(plcEthX, s.panel.eth2Out ? plcEthY + 19 : plcEthY, -90) +
          swPlugIn(swPortX, swP1Y, '#d8d4c8', '#6f6c63');

        // 3. White Ethernet cable: SW-1 Port 3 -> sweeps UP with the 3-cable bundle into Row-2 top duct -> right vertical duct -> hinge spiral -> KTP400 X1 P1
        const eth3StartX = s.panel.eth3Out ? swPortX + 26 : swPortX;
        const ceth3CabinetPath = `M${eth3StartX} ${swP3Y} H846 Q856 ${swP3Y} 856 ${swP3Y - 10} V926 Q856 916 866 916 H1020 Q1030 916 1030 926 V940 Q1030 950 1040 950 H1054`;
        const ceth3FullPath = s.showDoorBack
          ? `${ceth3CabinetPath} C1112 992 1192 992 1254 950 H1366 Q1380 950 1380 936 V858`
          : `M${eth3StartX} ${swP3Y} H846 Q856 ${swP3Y} 856 ${swP3Y - 10} V926 Q856 916 866 916 H1020 Q1030 916 1030 926 V960`;
        traceCables.push({
          id: 'ceth3',
          d: ceth3FullPath,
          col: '#38bdf8',
          endA: [eth3StartX, swP3Y],
          endB: s.showDoorBack ? [1380, 858] : [1030, 960],
        });
        o +=
          tube(
            'ceth3',
            'كابل شاشة سيمنز',
            s.showDoorBack ? ceth3CabinetPath : ceth3FullPath,
            '#d8d4c8',
            '#6f6c63',
            '#f6f4ec',
            5.4,
          ) +
          (s.panel.eth3Out ? rj(eth3StartX, swP3Y, 180) : swPlugIn(swPortX, swP3Y, '#d8d4c8', '#6f6c63')) +
          // Neat zip-tie strap holding the 3 parallel white Ethernet cables together right beside SW-1
          `<g pointer-events="none">` +
          `<rect x="831" y="960" width="30" height="4.4" rx="1.6" fill="#1e293b" stroke="#090d14" stroke-width=".75"/>` +
          `<rect x="857" y="959.2" width="4.8" height="6" rx="1.1" fill="#334155" stroke="#090d14" stroke-width=".7"/>` +
          `</g>` +
          (s.showDoorBack
            ? ''
            : '<text x="1008" y="1186" style="font:700 10px sans-serif;text-anchor:end;fill:#111827">شاشة سيمنز</text>');

        // 4. Single White DisplayPort 1.4 cable seated directly inside PC1 real rear DP 1.4 socket (70.8, 1006.4) -> Production Display
        const dpStartY = s.panel.dpOut ? 1030 : 1014;
        const cdpPath = `M70.8 ${dpStartY}C71 1068 68 1092 68 1114`;
        traceCables.push({ id: 'cdp', d: cdpPath, col: '#f8fafc', endA: [70.8, dpStartY], endB: [68, 1114] });
        o +=
          tube('cdp', 'كابل شاشة العرض', cdpPath, '#f8fafc', '#94a3b8', '#ffffff', 5.5) +
          dpRearPlugIn(70.8, s.panel.dpOut ? 1024 : 1006.4, s.panel.dpOut) +
          '<g pointer-events="none"><rect x="63" y="1110" width="10" height="5" fill="#c9a24a"/></g>' +
          '<text x="68" y="1127" style="font:700 10px sans-serif;text-anchor:middle;fill:#111827">شاشة العرض</text>';

        // 6. 24V Barrel Pin ("إبرة") DC Power Plug seated cleanly on BOTTOM of SW-1 (800, 1110) — zero clash with top Ethernet bundle
        const swPwrDy = s.panel.swPowerOut ? 18 : 0;
        const swPwrPosX = epos('x1.+24#3', 1)?.x ?? 436.5;
        const swPwrNegX = epos('x1.024', 1)?.x ?? 475.5;
        const swPwrBootY = swPwrJackY + 28 + swPwrDy; // 1138 when plugged
        const swPwrSplitY = swPwrJackY + 38 + swPwrDy; // 1148 when plugged
        const swPwrLaneY = 1156 + Math.min(8, swPwrDy * 0.4);
        const cswpJacketPath = `M${swPwrJackX} ${swPwrSplitY} V${swPwrLaneY - 6} Q${swPwrJackX} ${swPwrLaneY} ${swPwrJackX + 8} ${swPwrLaneY} H1028 Q1038 ${swPwrLaneY} 1038 ${swPwrLaneY - 10} V91 Q1038 84 1031 84 H505`;
        const cswpSplitPosPlug = `M${swPwrJackX} ${swPwrSplitY} Q${swPwrJackX - 1.8} ${swPwrBootY + 5} ${swPwrJackX - 1.8} ${swPwrBootY}`;
        const cswpSplitNegPlug = `M${swPwrJackX} ${swPwrSplitY} Q${swPwrJackX + 1.8} ${swPwrBootY + 5} ${swPwrJackX + 1.8} ${swPwrBootY}`;
        const cswpSplitPosX1 = `M505 84 H${swPwrPosX + 7} Q${swPwrPosX} 84 ${swPwrPosX} 91 V170`;
        const cswpSplitNegX1 = `M505 84 C495 84 493 102 ${swPwrNegX + 7} 102 Q${swPwrNegX} 102 ${swPwrNegX} 109 V170`;
        const cswpPosTrace = `M${swPwrJackX - 1.8} ${swPwrBootY} Q${swPwrJackX - 1.8} ${swPwrBootY + 5} ${swPwrJackX} ${swPwrSplitY} V${swPwrLaneY - 6} Q${swPwrJackX} ${swPwrLaneY} ${swPwrJackX + 8} ${swPwrLaneY} H1028 Q1038 ${swPwrLaneY} 1038 ${swPwrLaneY - 10} V91 Q1038 84 1031 84 H${swPwrPosX + 7} Q${swPwrPosX} 84 ${swPwrPosX} 91 V170`;
        const cswpNegTrace = `M${swPwrJackX + 1.8} ${swPwrBootY} Q${swPwrJackX + 1.8} ${swPwrBootY + 5} ${swPwrJackX} ${swPwrSplitY} V${swPwrLaneY - 6} Q${swPwrJackX} ${swPwrLaneY} ${swPwrJackX + 8} ${swPwrLaneY} H1032 Q1042 ${swPwrLaneY} 1042 ${swPwrLaneY - 10} V109 Q1042 102 1035 102 H${swPwrNegX + 7} Q${swPwrNegX} 102 ${swPwrNegX} 109 V170`;
        traceCables.push(
          { id: 'cswp', d: cswpPosTrace, col: '#facc15', endA: [swPwrJackX - 1.8, swPwrBootY], endB: [swPwrPosX, 170] },
          { id: 'cswp', d: cswpNegTrace, col: '#60a5fa', endA: [swPwrJackX + 1.8, swPwrBootY], endB: [swPwrNegX, 170] },
        );
        o +=
          tube('cswp', 'كابل تغذية السويتش 24V (فيشة إبرة)', cswpJacketPath, '#1c1f23', '#000', '#555b63', 4.6) +
          `<g pointer-events="none">` +
          // Stripped jacket collars at X1 end and SW-1 bottom barrel plug end
          `<rect x="500" y="80" width="7" height="8" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<rect x="${swPwrJackX - 3.4}" y="${swPwrSplitY - 2}" width="6.8" height="6" rx="1.2" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          // Split 2 wires at X1 end (+24 & 024)
          `<path d="${cswpSplitPosX1}" fill="none" stroke="#0c1016" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${cswpSplitPosX1}" fill="none" stroke="#facc15" stroke-width="1.2" opacity=".82" stroke-linecap="round"/>` +
          `<path d="${cswpSplitNegX1}" fill="none" stroke="#0c1016" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${cswpSplitNegX1}" fill="none" stroke="#60a5fa" stroke-width="1.2" opacity=".82" stroke-linecap="round"/>` +
          // Split 2 wires at SW-1 bottom barrel plug end (+24 left & 024 right)
          `<path d="${cswpSplitPosPlug}" fill="none" stroke="#0c1016" stroke-width="2.9" stroke-linecap="round"/>` +
          `<path d="${cswpSplitPosPlug}" fill="none" stroke="#facc15" stroke-width="1.1" opacity=".85" stroke-linecap="round"/>` +
          `<path d="${cswpSplitNegPlug}" fill="none" stroke="#0c1016" stroke-width="2.9" stroke-linecap="round"/>` +
          `<path d="${cswpSplitNegPlug}" fill="none" stroke="#60a5fa" stroke-width="1.1" opacity=".85" stroke-linecap="round"/>` +
          // Upward-pointing DC barrel plug seated into SW-1 bottom jack (pulls cleanly downward when unplugged)
          `<g transform="translate(${swPwrJackX} ${swPwrJackY + swPwrDy})">` +
          `<rect x="-2.4" y="-3" width="4.8" height="9" rx=".8" fill="#cbd5e1" stroke="#475569" stroke-width=".6"/>` +
          `<rect x="-2.4" y="-3" width="4.8" height="2.4" rx=".6" fill="#eab308"/>` +
          `<rect x="-4.8" y="5" width="9.6" height="14" rx="2" fill="#15171a" stroke="#000" stroke-width=".8"/>` +
          `<path d="M-4.6 19h9.2l-1.2 9h-6.8z" fill="#1f2328" stroke="#000" stroke-width=".8"/>` +
          `<path d="M-3.5 22h7M-3.1 25h6.2" stroke="#4b5563" stroke-width=".8"/>` +
          `</g>` +
          `</g>`;
      }

      // Terminal screws & names overlay
      const USED = new Set(PWL_CACHE.flatMap((w) => [w.a, w.b]));
      let sc2 = '';
      Object.keys(PXA).forEach((k) => {
        if (k === 'inv' || k === 'sw') return; // V20 & SW-1 draw their own realistic terminal/jack faces
        const p = PXA[k];
        const r = cl(p.sc * 8, 2.5, 5.5);
        const fs = cl(p.sc * 14, 4.2, 8.5);
        const q = cl(p.sc * 1.5, 0.7, 1.1);
        PANEL_K[p.k].t.forEach((t) => {
          const x = p.x + t[1] * p.sc;
          const y = p.y + t[2] * p.sc;
          const up = t[2] === 0;
          const ly = up ? y + (k === 'plc' ? 13 : 12 * q + 3) : y - (k === 'plc' ? 13 : 12 * q + 3);
          if (!USED.has(`${k}.${t[0]}`)) return;
          if (k !== 'plc') {
            sc2 += `<circle cx="${x}" cy="${y}" r="${r * 0.85}" fill="none" stroke="#fde68a" stroke-opacity=".55" stroke-width=".7"/>`;
            sc2 += `<text transform="rotate(-90 ${x} ${ly})" x="${x}" y="${ly + fs * 0.35}" style="font:700 ${fs}px sans-serif;text-anchor:middle;fill:#fff;stroke:#000;stroke-width:${fs > 6 ? 0.9 : 0.6};paint-order:stroke;direction:ltr">${t[4] ?? t[0]}</text>`;
          }
        });
      });
      o += `<g pointer-events="none">${sc2}</g>`;

      // Panel wires with copper ferrules, white labels & cuttable indicators
      const cnt: Record<string, number> = {};
      const idx: Record<string, number> = {};
      const ends = (w: (typeof PWL_CACHE)[number]) => {
        const res: Array<[string, NonNullable<ReturnType<typeof epos>>]> = [];
        [w.a, w.b].forEach((e) => {
          const ep = epos(e, w.top);
          if (ep) res.push([e, ep]);
        });
        return res;
      };
      const isRelayBridge = (w: (typeof PWL_CACHE)[number]) =>
        /^r[1-4]\.(A2|11)$/.test(w.a) &&
        /^r[1-4]\.(A2|11)$/.test(w.b) &&
        w.a.split('.')[1] === w.b.split('.')[1];
      PWL_CACHE.forEach((w) => {
        if (isRelayBridge(w)) return;
        if (w.a.split('.')[0] === w.b.split('.')[0] && w.b.indexOf('.') > 0) return;
        ends(w).forEach((a) => {
          const key = a[0] + (w.top ? '^' : '');
          cnt[key] = (cnt[key] || 0) + 1;
        });
      });

      const traceWires: Array<{
        wireId: number;
        col: string;
        pts: Array<{ x: number; y: number; yd: number; ductEntry?: [number, number] }>;
        directPath?: string;
        extTag?: string;
      }> = [];

      PWL_CACHE.forEach((w) => {
        const isCut = Boolean(s.cut[w.id]);
        const on = wlive(s, w, d);
        const isWireSel = selW === `pw${w.id}`;
        const wireDim = '';
        const dash = `stroke-dashoffset:${-(s.t / 40) % 13}`;
        const relayBridge = isRelayBridge(w);
        if (relayBridge || (w.b.indexOf('.') > 0 && w.a.split('.')[0] === w.b.split('.')[0])) {
          const A = epos(w.a);
          const B = epos(w.b);
          if (!A || !B) return;
          const isInvJumper = w.a.startsWith('inv.');
          const isK1Jumper = w.a === 'k1.14' && w.b === 'k1.A1';
          const jOff = relayBridge ? 11 : A.sc < 0.3 ? 18 : 16;
          const jY = A.dir < 0 ? Math.min(A.y, B.y) - jOff : Math.max(A.y, B.y) + jOff;
          const pStr = relayBridge
            ? `M${A.x} ${A.y}V${jY + (A.dir < 0 ? 4 : -4)}Q${A.x} ${jY} ${A.x + (B.x > A.x ? 4 : -4)} ${jY}H${B.x + (B.x > A.x ? -4 : 4)}Q${B.x} ${jY} ${B.x} ${jY + (A.dir < 0 ? 4 : -4)}V${B.y}`
            : isInvJumper
              ? `M${A.x} ${A.y}C${A.x + 4} ${A.y - 16} ${B.x - 4} ${B.y - 16} ${B.x} ${B.y}`
              : isK1Jumper
                ? `M${A.x} ${A.y}V${A.y + 24}H328V${B.y - 24}H${B.x}V${B.y}`
                : `M${A.x} ${A.y}V${jY}H${B.x}V${B.y}`;
          if (isWireSel) {
            traceWires.push({
              wireId: w.id,
              col: w.col,
              pts: [
                { x: A.x, y: A.y, yd: A.y },
                { x: B.x, y: B.y, yd: B.y },
              ],
              directPath: pStr,
            });
          }
          const slvPos: [number, number] = isK1Jumper
            ? [328, (A.y + B.y) / 2]
            : [(A.x + B.x) / 2, jY];
          const showSlv =
            !isInvJumper &&
            (!relayBridge || (w.a === 'r2.A2' && w.b === 'r3.A2') || (w.a === 'r3.11' && w.b === 'r4.11'));
          o += part(
            s,
            `pw${w.id}`,
            `<g${wireDim}>` +
              `<path d="${pStr}" stroke="transparent" stroke-width="12" fill="none"/>` +
              (isWireSel
                ? `<path d="${pStr}" stroke="${w.col}" stroke-width="8" fill="none" opacity=".55"/>`
                : '') +
              `<path d="${pStr}" stroke="${isCut ? '#ef4444' : '#0a0a0a'}" ${isCut ? 'stroke-dasharray="4 4"' : ''} stroke-width="${relayBridge ? 2.6 : isInvJumper ? 2.6 : 3}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
              (on ? electronDots(s.t, pStr, relayBridge ? 2.1 : 2.3, 16, 38, wirePolarity(w.label)) : '') +
              (showSlv ? slvScaled(slvPos[0], slvPos[1], w.label, relayBridge ? 0.68 : 0.8) : '') +
              `</g>`,
            relayBridge ? `كوبري ${w.label} (${w.a.split('.')[0].toUpperCase()} ↔ ${w.b.split('.')[0].toUpperCase()})` : `سلك ${w.label}`,
          );
          return;
        }
        const topLaneEndY: Record<number, number> = {
          1016: 82,
          1015: 87,
          1001: 92,
          1002: 97,
          1005: 102,
          1011: 85,
          1012: 91,
          1013: 97,
          1003: 110,
          1004: 116,
          1006: 344,
          1007: 350,
          1019: 358,
          1022: 85,
          1023: 91,
          1024: 97,
          1025: 103,
          1026: 81,
          1027: 86,
          1028: 111,
          1029: 100,
          1030: 106,
          1031: 115,
          1032: 95,
          1033: 113,
          1034: 91,
          1035: 109,
          1036: 89,
          1037: 97,
          1038: 103,
          1039: 91,
          1040: 87,
          1041: 91,
          1042: 99,
          1043: 102,
          1044: 106,
          1045: 81,
          1046: 85,
          1047: 89,
          1048: 93,
          1049: 97,
          1050: 101,
          1051: 105,
          1052: 109,
          1053: 113,
          1054: 80,
          1055: 84,
          1056: 88,
          1057: 82,
          1058: 86,
          1059: 90,
          1060: 94,
          1061: 98,
          1062: 102,
          1063: 106,
          1064: 110,
          1065: 92,
          1066: 96,
          1067: 100,
          1068: 104,
          1069: 114,
          1070: 110,
          1071: 90,
          1072: 96,
          1073: 108,
        };
        const collectedEnds: Array<{ x: number; y: number; yd: number; ductEntry?: [number, number] }> = [];
        ends(w).forEach((a) => {
          const e = a[0];
          const p = a[1];
          const key = e + (w.top ? '^' : '');
          const n = cnt[key] || 1;
          const i = (idx[key] = (idx[key] ?? -1) + 1);
          const q = cl(p.sc * 1.6, 0.5, 1);
          const lw = cl(p.sc * 6.5, 2.6, 4.4);
          const stepDx = n > 1 ? Math.min(1.4 * q + 1.4, 9.6 / (n - 1)) : 0;
          const dx = (i - (n - 1) / 2) * stepDx;
          const x = p.x + dx;
          // Switch barrel wires enter SW-1 bottom DC jack (800, 1138); never apply top-duct X1 lane Y to the switch end
          if (p.k === 'sw') {
            collectedEnds.push({ x: swPwrJackX, y: swPwrJackY + 28 + (s.panel.swPowerOut ? 18 : 0), yd: 1156 });
            return;
          }
          const y1 = topLaneEndY[w.id] ?? p.yd;

          // Real-world V20 4-lane separated I/O bundle (8, 5, 13, 2 from IMG_3321) gathered by a single white zip-tie before Row-1 duct
          const isInvIo = p.k === 'inv' && /^inv\.(2|5|8|13)$/.test(e);
          if (isInvIo) {
            const laneCfg: Record<string, { laneY: number; tieY: number; ductY: number; sx: number; pth: string }> = {
              'inv.8': {
                laneY: 765,
                tieY: 774,
                ductY: 712,
                sx: 150,
                pth: `M${x} ${p.y + 2} Q${x + 3} 765 ${x + 12} 765 H168 L186 774 Q198 774 207 748 L225 712`,
              },
              'inv.5': {
                laneY: 779,
                tieY: 778,
                ductY: 716,
                sx: 150,
                pth: `M${x} ${p.y + 2} V773 Q${x} 779 ${x + 9} 779 H168 L186 778 Q200 778 210 753 L225 716`,
              },
              'inv.13': {
                laneY: 793,
                tieY: 782,
                ductY: 720,
                sx: 142,
                pth: `M${x} ${p.y + 2} C${x - 4} 750 ${x - 8} 766 ${x - 8} 783 Q${x - 8} 793 ${x + 2} 793 H168 L186 782 Q202 782 213 758 L225 720`,
              },
              'inv.2': {
                laneY: 807,
                tieY: 786,
                ductY: 724,
                sx: 142,
                pth: `M${x} ${p.y + 2} V798 Q${x} 807 ${x + 10} 807 H168 L186 786 Q204 786 216 763 L225 724`,
              },
            };
            const cfg = laneCfg[e];
            collectedEnds.push({ x, y: p.y, yd: cfg.ductY, ductEntry: [225, cfg.ductY] });
            const txt = isCut ? `✂ ${w.label}` : w.label;
            const sw = Math.max(16, txt.length * 5.6 + 8);
            const sh = 10.5;
            const sleeveH =
              `<g pointer-events="none">` +
              `<rect x="${cfg.sx - sw / 2}" y="${cfg.laneY - sh / 2}" width="${sw}" height="${sh}" rx="2.2" fill="#ffffff" stroke="#334155" stroke-width=".9"/>` +
              `<text x="${cfg.sx}" y="${cfg.laneY + 3}" style="font:800 8.5px sans-serif;text-anchor:middle;fill:#0f172a;direction:ltr">${txt}</text>` +
              `</g>`;
            // Single white zip-tie drawn once on the top wire (inv.8) so it wraps the whole 4-wire bundle cleanly
            const zipTie =
              e === 'inv.8'
                ? `<g pointer-events="none">` +
                  `<rect x="184" y="771" width="4.4" height="18" rx="1.8" fill="#f8fafc" stroke="#64748b" stroke-width=".85"/>` +
                  `<line x1="184.6" y1="774" x2="187.8" y2="774" stroke="#cbd5e1" stroke-width=".7"/>` +
                  `<line x1="184.6" y1="778" x2="187.8" y2="778" stroke="#cbd5e1" stroke-width=".7"/>` +
                  `<line x1="184.6" y1="782" x2="187.8" y2="782" stroke="#cbd5e1" stroke-width=".7"/>` +
                  `<rect x="183.5" y="786.5" width="5.6" height="5.5" rx="1" fill="#e2e8f0" stroke="#475569" stroke-width=".85"/>` +
                  `</g>`
                : '';
            o += part(
              s,
              `pw${w.id}`,
              `<g${wireDim}>` +
                `<path d="${cfg.pth}" stroke="transparent" stroke-width="10" fill="none"/>` +
                (isWireSel
                  ? `<path d="${cfg.pth}" stroke="${w.col}" stroke-width="${lw + 6}" stroke-linecap="round" fill="none" opacity=".55"/>`
                  : '') +
                `<path d="${cfg.pth}" stroke="${isCut ? '#ef4444' : '#0a0a0a'}" ${isCut ? 'stroke-dasharray="4 4"' : ''} stroke-width="${lw * 0.88}" stroke-linecap="round" fill="none"/>` +
                `<path d="${cfg.pth}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="${lw * 0.24}" stroke-linecap="round" pointer-events="none"/>` +
                (on ? electronDots(s.t, cfg.pth, Math.max(2.1, Math.min(2.8, lw * 0.78)), 18, 38, wirePolarity(w.label)) : '') +
                sleeveH +
                zipTie +
                `</g>`,
              `سلك ${w.label}`,
            );
            return;
          }

          const lvl = p.k === 'plc' ? (Math.round((p.x - 680) / 6.6) % 3 + 3) % 3 : 0;
          const isMotorFork = p.k === 'inv' && /^inv\.[UVW]$/.test(e);
          const x1Idx = p.k === 'x1' ? Math.round((p.x - X1X - X1_PITCH / 2) / X1_PITCH) : 0;
          const sy = isMotorFork
            ? 856
            : p.k === 'x1'
              ? p.dir < 0
                ? x1Idx % 2 === 0
                  ? 130
                  : 147
                : x1Idx % 2 === 0
                  ? 294
                  : 318
              : p.y + (y1 - p.y) * 0.5 + p.dir * lvl * 16 + (i % 2 ? p.dir * 14 : 0);
          const isPlc = p.k === 'plc';
          const fe = isPlc ? 2.8 : 9 * q;
          const ferY = p.dir < 0 ? p.y - fe : isPlc ? p.y : p.y + 1;
          const ferW = isPlc ? lw * 1.16 : lw * 1.44;
          const pth = p.off
            ? `M${x} ${p.y + p.dir * fe}V${p.y + p.dir * (p.jy || 0)}H${x + p.off}V${y1}`
            : `M${x} ${p.y + p.dir * fe}V${y1}`;
          collectedEnds.push({
            x: x + (p.off || 0),
            y: p.y,
            yd: y1,
          });
          const sleeveCol = isMotorFork ? '#dc2626' : '#d6a64a';
          const sleeveRim = isMotorFork ? '#7f1d1d' : '#8a6a1f';
          const srcJacketCol =
            w.b === 'src'
              ? w.id === 1001
                ? '#dc2626'
                : w.id === 1002
                  ? '#2563eb'
                  : '#16a34a'
              : w.b === 'disp'
                ? w.id === 1016
                  ? '#dc2626'
                  : w.id === 1015
                    ? '#2563eb'
                    : '#16a34a'
                : w.b === 'motor'
                  ? w.id === 1018
                    ? '#16a34a'
                    : w.id === 1012
                      ? '#eab308'
                      : w.id === 1013
                        ? '#2563eb'
                        : '#0a0a0a'
                  : w.b === 'rope1' || w.b === 'rope2'
                    ? w.id === 1022 || w.id === 1025
                      ? '#dc2626'
                      : '#0a0a0a'
                    : w.id === 1053 || w.id === 1069
                      ? '#16a34a'
                      : '#0a0a0a';
          const isPeCore =
            (w.b === 'src' && w.id === 1005) ||
            (w.b === 'disp' && w.id === 1017) ||
            (w.b === 'motor' && w.id === 1018) ||
            w.id === 1053 ||
            w.id === 1069;
          o += part(
            s,
            `pw${w.id}`,
            `<g${wireDim}>` +
              `<path d="${pth}" stroke="transparent" stroke-width="${Math.max(9, lw * 3)}" fill="none"/>` +
              (isWireSel
                ? `<path d="${pth}" stroke="${w.col}" stroke-width="${lw + 6}" stroke-linecap="round" fill="none" opacity=".55"/>`
                : '') +
              `<rect x="${x - ferW / 2}" y="${ferY}" width="${ferW}" height="${fe * (isMotorFork ? 1.4 : 1)}" rx="1" fill="${sleeveCol}" stroke="${sleeveRim}" stroke-width=".45"/>` +
              `<path d="${pth}" stroke="${isCut ? '#ef4444' : srcJacketCol}" ${isCut ? 'stroke-dasharray="4 4"' : ''} stroke-width="${lw}" stroke-linecap="round" fill="none"/>` +
              (isPeCore
                ? `<path d="${pth}" stroke="#eab308" stroke-width="${lw * 0.72}" stroke-dasharray="5 5" stroke-linecap="round" fill="none" pointer-events="none"/>`
                : `<path d="${pth}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="${lw * 0.28}" stroke-linecap="round" transform="translate(${-lw * 0.22} 0)" pointer-events="none"/>`) +
              (on ? electronDots(s.t, pth, Math.max(2.1, Math.min(2.9, lw * 0.78)), 18, 38, wirePolarity(w.label)) : '') +
              slvScaled(x + (p.off || 0), sy, isCut ? `✂ ${w.label}` : w.label, isMotorFork ? q * 1.15 : q) +
              `</g>`,
            `سلك ${w.label}`,
          );
        });
        if (isWireSel && collectedEnds.length > 0) {
          const extTag =
            w.b === 'disp'
              ? 'جلاند #1 · فيشة شاشة العرض'
              : w.b === 'src'
                ? 'جلاند #2 · كابل التغذية'
                : w.b === 'main'
                  ? 'مفتاح الباب EMAS 20A'
                  : w.b === 'motor'
                    ? 'جلاند #3 · الموتور 1M5'
                    : w.b === 'rope1'
                      ? 'جلاند #4 · حبل الطوارئ الشمال'
                      : w.b === 'rope2'
                        ? 'جلاند #5 · حبل الطوارئ اليمين'
                        : w.b === 'door'
                          ? 'ضهر الباب (2S1.2 / 2S1.3)'
                              : w.b === 'esL' || w.b === 'stL'
                                ? 'جلاند #10 · ستيشنات الشمال'
                                : w.b === 'esR' || w.b === 'stR'
                                  ? 'جلاند #11 · ستيشنات اليمين'
                                  : w.b === 'cnt'
                                    ? 'جلاند #7 · حساس العدّاد (+24 / I0.2)'
                                    : w.b === 'tower'
                                      ? 'جلاند #9 · برج الإشارة (024 / Q0.2–Q0.7)'
                                      : w.b === 'therm'
                                        ? 'جلاند #6 · حرارة الموتور'
                                        : w.b === 'lampR'
                                          ? 'جلاند #8 · لمبة الجنب اليمين'
                                          : w.b === 'lampL'
                                            ? 'جلاند #8 · لمبة الجنب الشمال'
                                            : w.b === 'sw.+24' || w.b === 'sw.024'
                                              ? 'السويتش SW-1 (فيشة إبرة)'
                                              : w.b === 'sk.L'
                                                ? 'بريزة SK-1'
                                                : undefined;
          if (w.b === 'sk.L') {
            const skL = epos('sk.L');
            if (skL) collectedEnds.push({ x: skL.x, y: skL.y, yd: skL.yd });
          }
          const topGlandDirect = (tx: number, gx: number, endY: number) => {
            const laneY = endY - 7;
            const sgn = gx > tx ? 1 : -1;
            return `M${tx} ${collectedEnds[0].y} V${endY} Q${tx} ${laneY} ${tx + sgn * 7} ${laneY} H${gx - sgn * 7} Q${gx} ${laneY} ${gx} ${laneY - 6} V-86`;
          };
          let directPath: string | undefined;
          if (w.b === 'disp' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const dispLane = w.id === 1016 ? 75 : 80;
            directPath = `M${p0.x} ${p0.y} V${dispLane + 7} Q${p0.x} ${dispLane} ${p0.x - 7} ${dispLane} H126 Q118 ${dispLane} 118 ${dispLane - 6} V-36 C118 -58 153 -58 153 -38 V2`;
          } else if (w.b === 'src' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const srcLane = w.id === 1001 ? 85 : w.id === 1002 ? 90 : 95;
            directPath = `M${p0.x} ${p0.y} V${srcLane + 7} Q${p0.x} ${srcLane} ${p0.x + 7} ${srcLane} H180 Q188 ${srcLane} 188 ${srcLane - 6} V-86`;
          } else if (w.b === 'motor' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const motLane = w.id === 1011 ? 78 : w.id === 1012 ? 84 : 90;
            directPath = `M${p0.x} ${p0.y} V${motLane + 7} Q${p0.x} ${motLane} ${p0.x - 7} ${motLane} H266 Q258 ${motLane} 258 ${motLane - 6} V-86`;
          } else if (w.b === 'rope1' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const r1Lane = w.id === 1022 ? 78 : 84;
            directPath = `M${p0.x} ${p0.y} V${r1Lane + 7} Q${p0.x} ${r1Lane} ${p0.x - 7} ${r1Lane} H336 Q328 ${r1Lane} 328 ${r1Lane - 6} V-86`;
          } else if (w.b === 'rope2' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const r2Lane = w.id === 1024 ? 90 : 96;
            directPath = `M${p0.x} ${p0.y} V${r2Lane + 7} Q${p0.x} ${r2Lane} ${p0.x + 7} ${r2Lane} H390 Q398 ${r2Lane} 398 ${r2Lane - 6} V-86`;
          } else if ((w.b === 'esL' || w.b === 'stL') && collectedEnds.length === 1) {
            directPath = topGlandDirect(collectedEnds[0].x, 748, topLaneEndY[w.id] ?? 90);
          } else if ((w.b === 'esR' || w.b === 'stR') && collectedEnds.length === 1) {
            directPath = topGlandDirect(collectedEnds[0].x, 818, topLaneEndY[w.id] ?? 90);
          } else if (w.b === 'tower' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            const endY = topLaneEndY[w.id] ?? 92;
            const laneY = endY - 7;
            if (Math.abs(p0.x - 678) < 14) {
              directPath = `M${p0.x} ${p0.y} V${endY} C${p0.x} ${laneY} 678 ${laneY} 678 ${laneY - 6} V-86`;
            } else {
              directPath = topGlandDirect(p0.x, 678, endY);
            }
          } else if (w.b === 'therm' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1029) {
              directPath = `M${p0.x} ${p0.y} V100 C${p0.x} 92 468 92 468 84 V-86`;
            } else {
              directPath = `M${p0.x} ${p0.y} V106 Q${p0.x} 99 ${p0.x - 7} 99 H476 Q468 99 468 93 V-86`;
            }
          } else if (w.b === 'cnt' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1036) {
              directPath = `M${p0.x} ${p0.y} V89 Q${p0.x} 82 ${p0.x + 7} 82 H530 Q538 82 538 76 V-86`;
            } else {
              directPath = `M${p0.x} ${p0.y} V91 Q${p0.x} 84 ${p0.x - 6} 84 H544 Q538 84 538 78 V-86`;
            }
          } else if (w.b === 'lampR' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1037) {
              directPath = `M${p0.x} ${p0.y} V97 Q${p0.x} 90 ${p0.x - 7} 90 H612 Q605 90 605 84 V22 Q605 16 604 8 V-86`;
            } else {
              directPath = `M${p0.x} ${p0.y} V103 Q${p0.x} 96 ${p0.x + 7} 96 H598 Q605 96 605 90 V22 Q605 16 604 8 V-86`;
            }
          } else if (w.b === 'lampL' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1039) {
              directPath = `M${p0.x} ${p0.y} V91 Q${p0.x} 84 ${p0.x - 7} 84 H618 Q611 84 611 78 V22 Q611 16 612 8 V-86`;
            } else {
              directPath = `M${p0.x} ${p0.y} V87 Q${p0.x} 80 ${p0.x + 7} 80 H604 Q611 80 611 74 V22 Q611 16 612 8 V-86`;
            }
          } else if (w.b === 'sw.+24' && collectedEnds.length >= 1) {
            const p0 = collectedEnds[0];
            const dy = s.panel.swPowerOut ? 18 : 0;
            const bootY = swPwrJackY + 28 + dy;
            const splitY = swPwrJackY + 38 + dy;
            const laneY = 1156 + Math.min(8, dy * 0.4);
            directPath = `M${p0.x} ${p0.y} V91 Q${p0.x} 84 ${p0.x + 7} 84 H1031 Q1038 84 1038 91 V${laneY - 10} Q1038 ${laneY} 1028 ${laneY} H${swPwrJackX + 8} Q${swPwrJackX} ${laneY} ${swPwrJackX} ${laneY - 6} V${splitY} Q${swPwrJackX - 1.8} ${bootY + 5} ${swPwrJackX - 1.8} ${bootY}`;
          } else if (w.b === 'sw.024' && collectedEnds.length >= 1) {
            const p0 = collectedEnds[0];
            const dy = s.panel.swPowerOut ? 18 : 0;
            const bootY = swPwrJackY + 28 + dy;
            const splitY = swPwrJackY + 38 + dy;
            const laneY = 1156 + Math.min(8, dy * 0.4);
            directPath = `M${p0.x} ${p0.y} V109 Q${p0.x} 102 ${p0.x + 7} 102 H1035 Q1042 102 1042 109 V${laneY - 10} Q1042 ${laneY} 1032 ${laneY} H${swPwrJackX + 8} Q${swPwrJackX} ${laneY} ${swPwrJackX} ${laneY - 6} V${splitY} Q${swPwrJackX + 1.8} ${bootY + 5} ${swPwrJackX + 1.8} ${bootY}`;
          } else if (w.b === 'door' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1019) {
              directPath = s.showDoorBack
                ? `M${p0.x} ${p0.y} V358 H1046 V942 Q1046 950 1054 950 C1112 992 1192 992 1254 950 Q1260 956 1268 956 H1611 Q1625 956 1625 942 V894`
                : `M${p0.x} ${p0.y} V358 H1046 V950`;
            } else if (w.id === 1020) {
              directPath = s.showDoorBack
                ? `M${p0.x} ${p0.y} V716 H1032 V942 Q1032 950 1040 950 H1054 C1112 992 1192 992 1254 950 Q1262 964 1270 964 H1644 Q1658 964 1658 950 V806 Q1658 794 1646 794 H1635 Q1625 794 1625 804 V820 M1625 820 V750`
                : `M${p0.x} ${p0.y} V716 H1032 V950`;
            } else if (w.id === 1021) {
              directPath = s.showDoorBack
                ? `M${p0.x} ${p0.y} V375 H1038 V942 Q1038 950 1046 950 H1054 C1112 992 1192 992 1254 950 Q1262 936 1270 936 H1488 Q1502 936 1502 922 V660 Q1502 648 1514 648 H1613 Q1625 648 1625 658 V676`
                : `M${p0.x} ${p0.y} V375 H1038 V950`;
            } else if (w.id === 1032) {
              directPath = s.showDoorBack
                ? `M${p0.x} ${p0.y} V95 Q${p0.x} 88 ${p0.x + 7} 88 H1029 Q1036 88 1036 95 V942 Q1036 950 1044 950 H1054 C1112 992 1192 992 1254 950 H1274 Q1288 950 1288 936 V898 Q1282.5 884 1282.5 863`
                : `M${p0.x} ${p0.y} V95 Q${p0.x} 88 ${p0.x + 7} 88 H1029 Q1036 88 1036 95 V950`;
            } else if (w.id === 1033) {
              directPath = s.showDoorBack
                ? `M${p0.x} ${p0.y} V113 Q${p0.x} 106 ${p0.x + 7} 106 H1033 Q1040 106 1040 113 V942 Q1040 950 1048 950 H1054 C1112 992 1192 992 1254 950 Q1260 944 1268 944 H1274 Q1288 944 1288 930 V898 Q1293.5 884 1293.5 863 M1268 944 H1526 Q1538 944 1538 930 V796 Q1538 784 1550 784 H1559 Q1571 784 1571 772 V750`
                : `M${p0.x} ${p0.y} V113 Q${p0.x} 106 ${p0.x + 7} 106 H1033 Q1040 106 1040 113 V950`;
            }
          } else if (w.b === 'main' && collectedEnds.length === 1) {
            const p0 = collectedEnds[0];
            if (w.id === 1006) directPath = `M${p0.x} ${p0.y} V344 H1025 V1082 H1042 V1072`;
            else if (w.id === 1007) directPath = `M${p0.x} ${p0.y} V350 H1031 V1082 H1052 V1072`;
            else if (w.id === 1003) directPath = `M${p0.x} ${p0.y} V110 Q${p0.x} 102 ${p0.x + 8} 102 H1034 Q1042 102 1042 110 V1016`;
            else if (w.id === 1004) directPath = `M${p0.x} ${p0.y} V116 Q${p0.x} 108 ${p0.x + 8} 108 H1044 Q1052 108 1052 116 V1016`;
          }
          traceWires.push({ wireId: w.id, col: w.col, pts: collectedEnds, directPath, extTag });
        }
      });

      // Top 11 PG Cable Glands + Cable #1..#11 + Door Switch EMAS 20A Harness (all cables top-only)
      const pgGlandSvg = (cx: number, yPlate: number, dir: -1 | 1, num: number, active = false, spiral = false) =>
        `<g transform="translate(${cx} ${yPlate}) scale(1 ${dir === -1 ? 1 : -1})">` +
        `<rect x="-19" y="-6" width="38" height="7" rx="1.5" fill="url(#pgNut)" stroke="#334155" stroke-width=".9"/>` +
        `<line x1="-8" y1="-6" x2="-8" y2="1" stroke="#475569" stroke-width=".8"/>` +
        `<line x1="8" y1="-6" x2="8" y2="1" stroke="#475569" stroke-width=".8"/>` +
        `<rect x="-12" y="-15" width="24" height="9" rx="1" fill="url(#pgBody)" stroke="#334155" stroke-width=".8"/>` +
        `<path d="M-11.5 -12h23M-11.5 -9h23" stroke="#475569" stroke-width=".8" opacity=".7"/>` +
        (spiral
          ? `<path d="M-13 -15L-9 -34H9L13 -15Z" fill="url(#pgNut)" stroke="#334155" stroke-width=".9"/>` +
            `<path d="M-7 -33V-17M-2.5 -33V-17M2.5 -33V-17M7 -33V-17" stroke="#1e293b" stroke-width="1.3"/>`
          : `<path d="M-16 -15h32v11q0 3-4 4h-24q-4-1-4-4z" transform="translate(0 -14)" fill="url(#pgNut)" stroke="#334155" stroke-width=".9"/>` +
            `<path d="M-10 -28v12M-4 -28v12M2 -28v12M8 -28v12" stroke="#475569" stroke-width=".9" opacity=".75"/>` +
            `<rect x="-9" y="-32" width="18" height="4" rx="1.5" fill="#334155" stroke="#1e293b" stroke-width=".7"/>`) +
        `<circle cx="0" cy="${dir === -1 ? -21 : -21}" r="6.5" fill="${active ? '#ef4444' : '#0f172a'}" fill-opacity=".86" stroke="${active ? '#fecaca' : '#64748b'}" stroke-width=".9"/>` +
        `<text x="0" y="${dir === -1 ? -18.3 : -24}" transform="${dir === 1 ? 'scale(1 -1)' : ''}" style="font:800 8.5px sans-serif;fill:#f8fafc;text-anchor:middle">${num}</text>` +
        `</g>`;

      // Cable #1: Top Gland #1 (x=118) -> Display Screen cable with Female Trailing Socket (فيشة نتاية at x=153)
      // Inside cabinet: 2 cores only (L1 y=75->82, N1 y=80->87) routed above cpwr lanes — NO PE in display cable
      const dispX_L1 = epos('x1.L1#2', 1)?.x ?? 162.5;
      const dispX_N1 = epos('x1.N1#2', 1)?.x ?? 237.5;
      const dispExtLoop = `M118 22 V-36 C118 -58 153 -58 153 -38`;
      const dispCoreL1 = `M118 50 V69 Q118 75 126 75 H${dispX_L1 - 7} Q${dispX_L1} 75 ${dispX_L1} 82`;
      const dispCoreN1 = `M118 50 V74 Q118 80 126 80 H${dispX_N1 - 7} Q${dispX_N1} 80 ${dispX_N1} 87`;
      const cdispTrace = `M153 2 V-38 C153 -58 118 -58 118 -36 V69 Q118 75 126 75 H${dispX_L1 - 7} Q${dispX_L1} 75 ${dispX_L1} 82 V170 M118 50 V74 Q118 80 126 80 H${dispX_N1 - 7} Q${dispX_N1} 80 ${dispX_N1} 87 V170`;
      traceCables.push({ id: 'cdisp', d: cdispTrace, col: '#ef4444', endA: [153, 2], endB: [dispX_N1, 170] });

      o += part(
        s,
        'cdisp',
        `<g>` +
          `<path d="${dispExtLoop} V8" fill="none" stroke="transparent" stroke-width="32"/>` +
          `<rect x="104" y="18" width="28" height="66" fill="transparent"/>` +
          (selW === 'cdisp'
            ? `<path d="${dispExtLoop}" fill="none" stroke="#ef4444" stroke-width="15" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${dispExtLoop}" fill="none" stroke="#1e293b" stroke-width="9.5" stroke-linecap="round"/>` +
          `<path d="${dispExtLoop}" fill="none" stroke="#64748b" stroke-width="7.2" stroke-linecap="round"/>` +
          `<path d="${dispExtLoop}" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round" opacity=".55" transform="translate(-1.5 -1)"/>` +
          // Female inline Schuko/2-pin trailing socket (فيشة نتاية) wrapped in white insulating tape
          `<g transform="translate(153 -20)">` +
          `<path d="M-4.5 -18 L-7.5 -7 H7.5 L4.5 -18 Z" fill="#181b20" stroke="#020617" stroke-width=".9"/>` +
          `<path d="M-5.2 -14 H5.2 M-6 -10.5 H6" stroke="#334155" stroke-width=".9"/>` +
          `<rect x="-11.5" y="-7" width="23" height="27" rx="4.5" fill="#181b20" stroke="#020617" stroke-width="1.1"/>` +
          `<rect x="-12.2" y="-3" width="24.4" height="14" rx="2" fill="#f1f5f9" stroke="#94a3b8" stroke-width=".85"/>` +
          `<path d="M-12 1.5 L12 -1.2 M-12 6.8 L12 4.2" stroke="#cbd5e1" stroke-width=".9"/>` +
          `<ellipse cx="0" cy="21" rx="11.5" ry="6.6" fill="#1e293b" stroke="#020617" stroke-width="1.1"/>` +
          `<ellipse cx="0" cy="21" rx="8.6" ry="4.7" fill="#070a0f" stroke="${d.main ? '#ef4444' : '#475569'}" stroke-width=".85"/>` +
          `<rect x="-1.2" y="16.1" width="2.4" height="2" rx=".5" fill="#cbd5e1"/>` +
          `<rect x="-1.2" y="24" width="2.4" height="2" rx=".5" fill="#cbd5e1"/>` +
          `<circle cx="-4.1" cy="21" r="2.05" fill="#020617" stroke="${d.main ? '#f59e0b' : '#94a3b8'}" stroke-width=".85"/>` +
          `<circle cx="4.1" cy="21" r="2.05" fill="#020617" stroke="${d.main ? '#3b82f6' : '#94a3b8'}" stroke-width=".85"/>` +
          `<text x="-18" y="-42" style="font:700 9px sans-serif;fill:#e2e8f0;text-anchor:middle">فيشة شاشة العرض (نتاية)</text>` +
          `</g>` +
          // Stripped grey sheath inside top duct + L1 (red) & N1 (blue) cores cleanly meeting X1 top stubs
          `<path d="M118 50 V64" fill="none" stroke="#475569" stroke-width="7.5" stroke-linecap="round"/>` +
          `<rect x="113" y="61" width="10" height="5.5" rx="1.2" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${dispCoreL1}" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${dispCoreL1}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${dispCoreN1}" fill="none" stroke="#2563eb" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${dispCoreN1}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(118, 50, -1, 1, d.main) +
          `</g>`,
        'كابل شاشة العرض بالفيشة النتاية (جلاند 1)',
      );

      // Cable #2: Top Gland #2 (x=188) -> Main 220V Power Supply cable (L y=85->92, N y=90->97, PE y=95->102)
      const pwrX_L = epos('x1.L', 1)?.x ?? 102.5;
      const pwrX_N = epos('x1.N', 1)?.x ?? 117.5;
      const pwrX_PE = epos('x1.PE', 1)?.x ?? 132.5;
      const pwrCableExt = `M188 -86 V22`;
      const pwrCoreL = `M188 50 V79 Q188 85 180 85 H${pwrX_L + 7} Q${pwrX_L} 85 ${pwrX_L} 92`;
      const pwrCoreN = `M188 50 V84 Q188 90 180 90 H${pwrX_N + 7} Q${pwrX_N} 90 ${pwrX_N} 97`;
      const pwrCorePE = `M188 50 V89 Q188 95 180 95 H${pwrX_PE + 7} Q${pwrX_PE} 95 ${pwrX_PE} 102`;
      const cpwrTrace = `${pwrCableExt} ${pwrCoreL} V170 ${pwrCoreN} V170 ${pwrCorePE} V170`;
      traceCables.push({ id: 'cpwr', d: cpwrTrace, col: '#ef4444', endA: [188, -78], endB: [pwrX_L, 170] });

      o += part(
        s,
        'cpwr',
        `<g>` +
          `<rect x="168" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'cpwr'
            ? `<path d="${pwrCableExt}" fill="none" stroke="#ef4444" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${pwrCableExt}" fill="none" stroke="#1e293b" stroke-width="12" stroke-linecap="round"/>` +
          `<path d="${pwrCableExt}" fill="none" stroke="#64748b" stroke-width="9" stroke-linecap="round"/>` +
          `<path d="${pwrCableExt}" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" opacity=".55" transform="translate(-2.2 0)"/>` +
          `<path d="M188 50 V64" fill="none" stroke="#475569" stroke-width="9" stroke-linecap="round"/>` +
          `<rect x="182" y="61" width="12" height="6" rx="1.5" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${pwrCoreL}" fill="none" stroke="#dc2626" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${pwrCoreN}" fill="none" stroke="#2563eb" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${pwrCorePE}" fill="none" stroke="#16a34a" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${pwrCorePE}" fill="none" stroke="#eab308" stroke-width="2.4" stroke-dasharray="4 4" stroke-linecap="round"/>` +
          pgGlandSvg(188, 50, -1, 2, true) +
          `</g>`,
        'كابل التغذية الرئيسية 220V (جلاند 2)',
      );

      // Cable #3: Top Gland #3 (x=258) -> Motor output cable (3 wires: U y=78->85, V y=84->91, W y=90->97 — NO PE)
      const motX_U = epos('x1.U', 1)?.x ?? 297.5;
      const motX_V = epos('x1.V', 1)?.x ?? 312.5;
      const motX_W = epos('x1.W', 1)?.x ?? 327.5;
      const motCableExt = `M258 -86 V22`;
      const motCoreU = `M258 50 V72 Q258 78 266 78 H${motX_U - 7} Q${motX_U} 78 ${motX_U} 85`;
      const motCoreV = `M258 50 V78 Q258 84 266 84 H${motX_V - 7} Q${motX_V} 84 ${motX_V} 91`;
      const motCoreW = `M258 50 V84 Q258 90 266 90 H${motX_W - 7} Q${motX_W} 90 ${motX_W} 97`;
      const cmotTrace = `${motCableExt} M${motX_U} 170 V85 ${motCoreU} M${motX_W} 170 V97 ${motCoreW}`;
      traceCables.push({ id: 'cmot', d: cmotTrace, col: '#c084fc', endA: [258, -78], endB: [motX_U, 170] });

      o += part(
        s,
        'cmot',
        `<g>` +
          `<rect x="238" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'cmot'
            ? `<path d="${motCableExt}" fill="none" stroke="#c084fc" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${motCableExt}" fill="none" stroke="#1e293b" stroke-width="11" stroke-linecap="round"/>` +
          `<path d="${motCableExt}" fill="none" stroke="#64748b" stroke-width="8.2" stroke-linecap="round"/>` +
          `<path d="${motCableExt}" fill="none" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round" opacity=".55" transform="translate(-2 0)"/>` +
          `<path d="M258 50 V64" fill="none" stroke="#475569" stroke-width="8.2" stroke-linecap="round"/>` +
          `<rect x="252" y="61" width="12" height="5.5" rx="1.5" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${motCoreU}" fill="none" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round"/>` +
          `<path d="${motCoreU}" fill="none" stroke="#c084fc" stroke-width="1.3" opacity="${d.run ? 0.95 : 0.4}" stroke-linecap="round"/>` +
          `<path d="${motCoreV}" fill="none" stroke="#eab308" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${motCoreW}" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>` +
          pgGlandSvg(258, 50, -1, 3, d.run) +
          `</g>`,
        'كابل خرج الإنفرتر للموتور U/V/W (جلاند 3)',
      );

      // Real EMAS 20A Rotary Isolator mounted on the RIGHT inner sidewall:
      // L,N leave X1 bottom -> upper-mid duct -> right vertical duct -> EMAS 20A IN;
      // L1,N1 return UP right vertical duct -> TOP horizontal duct -> enter X1.L1 & X1.N1 from ABOVE (top: 1)
      const doorX_L = epos('x1.L', 0)?.x ?? 102.5;
      const doorX_N = epos('x1.N', 0)?.x ?? 117.5;
      const doorX_L1 = epos('x1.L1', 1)?.x ?? 147.5;
      const doorX_N1 = epos('x1.N1', 1)?.x ?? 222.5;
      const doorInL = `M${doorX_L} 344 H1017 Q1025 344 1025 352 V1082 Q1025 1085 1033 1085 H1042 V1072`;
      const doorInN = `M${doorX_N} 350 H1023 Q1031 350 1031 358 V1080 Q1031 1083 1039 1083 H1052 V1072`;
      const doorOutL1Path = `M1042 1016 V110 Q1042 102 1034 102 H${doorX_L1 + 8} Q${doorX_L1} 102 ${doorX_L1} 110`;
      const doorOutN1Path = `M1052 1016 V116 Q1052 108 1044 108 H${doorX_N1 + 8} Q${doorX_N1} 108 ${doorX_N1} 116`;
      const cdoorTrace =
        `M${doorX_L} 262 V344 H1017 Q1025 344 1025 352 V1082 Q1025 1085 1033 1085 H1042 V1072 ` +
        `M${doorX_N} 262 V350 H1023 Q1031 350 1031 358 V1080 Q1031 1083 1039 1083 H1052 V1072 ` +
        `${doorOutL1Path} V170 ` +
        `${doorOutN1Path} V170`;
      traceCables.push({ id: 'cdoor', d: cdoorTrace, col: '#ef4444', endA: [doorX_L, 262], endB: [doorX_N1, 170] });
      o += part(
        s,
        'cdoor',
        `<g>` +
          `<path d="${doorInL} ${doorInN} ${doorOutL1Path} ${doorOutN1Path}" fill="none" stroke="transparent" stroke-width="14"/>` +
          // Full continuous L wire from X1 bottom -> upper-mid duct -> right vertical duct -> EMAS 20A IN
          `<path d="${doorInL}" fill="none" stroke="#0c1016" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${doorInL}" fill="none" stroke="#ef4444" stroke-width="1.6" opacity=".88" stroke-linecap="round" stroke-linejoin="round"/>` +
          // Full continuous N wire from X1 bottom -> upper-mid duct -> right vertical duct -> EMAS 20A IN
          `<path d="${doorInN}" fill="none" stroke="#0c1016" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${doorInN}" fill="none" stroke="#3b82f6" stroke-width="1.6" opacity=".88" stroke-linecap="round" stroke-linejoin="round"/>` +
          // Full continuous N1 & L1 wires returning UP right vertical duct -> TOP horizontal duct -> X1 top (top: 1)
          `<path d="${doorOutN1Path}" fill="none" stroke="#0c1016" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${doorOutN1Path}" fill="none" stroke="#3b82f6" stroke-width="1.6" opacity="${d.main ? 0.92 : 0.45}" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${doorOutL1Path}" fill="none" stroke="#0c1016" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="${doorOutL1Path}" fill="none" stroke="#ef4444" stroke-width="1.6" opacity="${d.main ? 0.92 : 0.45}" stroke-linecap="round" stroke-linejoin="round"/>` +
          // Physical EMAS 20A Switch Body mounted on RIGHT steel sidewall
          `<g>` +
          `<rect x="1069" y="1014" width="17" height="54" rx="2" fill="#0f172a" stroke="#475569" stroke-width="1"/>` +
          `<rect x="1047" y="1018" width="22" height="46" rx="2" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="1"/>` +
          `<rect x="1032" y="1018" width="15" height="46" rx="2" fill="#e2e8f0" stroke="#64748b" stroke-width="1"/>` +
          `<rect x="1040" y="1062" width="5.5" height="9" rx="1" fill="#dc2626" stroke="#7f1d1d" stroke-width=".6"/>` +
          `<rect x="1049" y="1062" width="5.5" height="9" rx="1" fill="#dc2626" stroke="#7f1d1d" stroke-width=".6"/>` +
          `<circle cx="1077.5" cy="1024" r="2.2" fill="#cbd5e1"/><circle cx="1077.5" cy="1058" r="2.2" fill="#cbd5e1"/>` +
          `<circle cx="1039.5" cy="1041" r="3.5" fill="${d.main ? '#22c55e' : '#ef4444'}" stroke="#0f172a" stroke-width=".8"/>` +
          `</g>` +
          `<rect x="1014" y="990" width="72" height="17" rx="4" fill="#0f172a" stroke="${d.main ? '#4ade80' : '#ef4444'}" stroke-width="1"/>` +
          `<text x="1050" y="1001.5" style="font:800 8px sans-serif;fill:#f8fafc;text-anchor:middle">EMAS 20A ${d.main ? 'ON' : 'OFF'}</text>` +
          `</g>`,
        'مفتاح الفصل الرئيسي EMAS 20A',
      );

      // Cable #4: Top Gland #4 (x=328) -> Left Pull-Cord Switch (2 cores: 13 red from X1.13, 12 black return to X1.12)
      const r1X_13 = epos('x1.13', 1)?.x ?? 387.5;
      const r1X_12 = (epos('x1.12', 1)?.x ?? 372.5) - 1.4;
      const r1CableExt = `M328 -86 V22`;
      const r1Core13 = `M328 50 V72 Q328 78 336 78 H${r1X_13 - 7} Q${r1X_13} 78 ${r1X_13} 85`;
      const r1Core12 = `M328 50 V78 Q328 84 336 84 H${r1X_12 - 7} Q${r1X_12} 84 ${r1X_12} 91`;
      const crope1Trace = `${r1CableExt} M${r1X_13} 170 V85 ${r1Core13} M${r1X_12} 170 V91 ${r1Core12}`;
      const r1Live = d.v && !d.esr && !d.esl && !s.liml;
      traceCables.push({ id: 'crope1', d: crope1Trace, col: '#4ade80', endA: [328, -78], endB: [r1X_12, 170] });

      o += part(
        s,
        'crope1',
        `<g>` +
          `<rect x="308" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'crope1'
            ? `<path d="${r1CableExt}" fill="none" stroke="#4ade80" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${r1CableExt}" fill="none" stroke="#0f172a" stroke-width="9.5" stroke-linecap="round"/>` +
          `<path d="${r1CableExt}" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="${r1CableExt}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".45" transform="translate(-1.8 0)"/>` +
          `<path d="M328 50 V64" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<rect x="323" y="61" width="10" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${r1Core13}" fill="none" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${r1Core13}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${r1Core12}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${r1Core12}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(328, 50, -1, 4, r1Live) +
          `</g>`,
        'كابل حبل الطوارئ الشمال 13/12 (جلاند 4)',
      );

      // Cable #5: Top Gland #5 (x=398) -> Right Pull-Cord Switch (2 cores: 12 black from X1.12, 11 red return to X1.11)
      const r2X_12 = (epos('x1.12', 1)?.x ?? 372.5) + 1.4;
      const r2X_11 = epos('x1.11', 1)?.x ?? 357.5;
      const r2CableExt = `M398 -86 V22`;
      const r2Core12 = `M398 50 V84 Q398 90 390 90 H${r2X_12 + 7} Q${r2X_12} 90 ${r2X_12} 97`;
      const r2Core11 = `M398 50 V90 Q398 96 390 96 H${r2X_11 + 7} Q${r2X_11} 96 ${r2X_11} 103`;
      const crope2Trace = `${r2CableExt} M${r2X_12} 170 V97 ${r2Core12} M${r2X_11} 170 V103 ${r2Core11}`;
      const r2Live = d.v && !d.esr && !d.esl && !s.liml && !s.limr;
      traceCables.push({ id: 'crope2', d: crope2Trace, col: '#4ade80', endA: [398, -78], endB: [r2X_11, 170] });

      o += part(
        s,
        'crope2',
        `<g>` +
          `<rect x="378" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'crope2'
            ? `<path d="${r2CableExt}" fill="none" stroke="#4ade80" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${r2CableExt}" fill="none" stroke="#0f172a" stroke-width="9.5" stroke-linecap="round"/>` +
          `<path d="${r2CableExt}" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="${r2CableExt}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".45" transform="translate(-1.8 0)"/>` +
          `<path d="M398 50 V64" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<rect x="393" y="61" width="10" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${r2Core12}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${r2Core12}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${r2Core11}" fill="none" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${r2Core11}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(398, 50, -1, 5, r2Live) +
          `</g>`,
        'كابل حبل الطوارئ اليمين 12/11 (جلاند 5)',
      );

      // Top X1 +24 / 024 door HMI feeders splitting from X1.+24#4 & X1.024#2 into top duct -> right vertical duct (1036/1040)
      const topX_24dr = epos('x1.+24#4', 1)?.x ?? 449.5;
      const topX_024dr = epos('x1.024#2', 1)?.x ?? 488.5;
      o +=
        `<g pointer-events="none">` +
        `<path d="M${topX_24dr} 95 Q${topX_24dr} 88 ${topX_24dr + 7} 88 H522" fill="none" stroke="#0c1016" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M${topX_24dr} 95 Q${topX_24dr} 88 ${topX_24dr + 7} 88 H522" fill="none" stroke="#facc15" stroke-width="1.2" opacity=".82" stroke-linecap="round"/>` +
        `<path d="M${topX_024dr} 113 Q${topX_024dr} 106 ${topX_024dr + 7} 106 H510 C516 106 518 88 522 88" fill="none" stroke="#0c1016" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M${topX_024dr} 113 Q${topX_024dr} 106 ${topX_024dr + 7} 106 H510 C516 106 518 88 522 88" fill="none" stroke="#60a5fa" stroke-width="1.2" opacity=".82" stroke-linecap="round"/>` +
        `<rect x="520" y="84" width="7" height="8" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
        `<path d="M527 88 H1029 Q1036 88 1036 95 V112" fill="none" stroke="#0a0a0a" stroke-width="4.2" stroke-linecap="round"/>` +
        `<path d="M${topX_024dr} 113 Q${topX_024dr} 106 ${topX_024dr + 7} 106 H1033 Q1040 106 1040 113 V118" fill="none" stroke="#0a0a0a" stroke-width="2.6" opacity=".45" stroke-linecap="round"/>` +
        `</g>`;

      // Cable #6: Top Gland #6 (x=468) -> Motor Thermal Sensor (2 black cores: +24 from X1.+24 at y=100, I0.1 return to X1.I0.1 at y=99->106)
      const thX_24 = epos('x1.+24', 1)?.x ?? 462.5;
      const thX_I01 = epos('x1.I0.1', 1)?.x ?? 612.5;
      const thCableExt = `M468 -86 V22`;
      const thCore24 = `M468 50 V84 C468 92 ${thX_24} 92 ${thX_24} 100`;
      const thCoreI01 = `M468 50 V93 Q468 99 476 99 H${thX_I01 - 7} Q${thX_I01} 99 ${thX_I01} 106`;
      const cthermTrace = `${thCableExt} M${thX_24} 170 V100 ${thCore24} M${thX_I01} 170 V106 ${thCoreI01}`;
      traceCables.push({ id: 'ctherm', d: cthermTrace, col: '#facc15', endA: [468, -78], endB: [thX_I01, 170] });

      o += part(
        s,
        'ctherm',
        `<g>` +
          `<rect x="448" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'ctherm'
            ? `<path d="${thCableExt}" fill="none" stroke="#facc15" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${thCableExt}" fill="none" stroke="#0f172a" stroke-width="9.5" stroke-linecap="round"/>` +
          `<path d="${thCableExt}" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="${thCableExt}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".45" transform="translate(-1.8 0)"/>` +
          `<path d="M468 50 V64" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<rect x="463" y="61" width="10" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${thCore24}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${thCore24}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${thCoreI01}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${thCoreI01}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(468, 50, -1, 6, d.v && s.hot) +
          `</g>`,
        'كابل حساس حرارة الموتور +24 / I0.1 (جلاند 6)',
      );

      // Cable #7: Top Gland #7 (x=538) -> Counter Sensor (2 black cores: +24 positive from X1.+24 at y=82->89, I0.2 return to X1.I0.2 at y=84->91)
      const cntX_24 = (epos('x1.+24', 1)?.x ?? 410.5) + 1.4;
      const cntX_I02 = epos('x1.I0.2', 1)?.x ?? 553.5;
      const cntCableExt = `M538 -86 V22`;
      const cntCore24 = `M538 50 V76 Q538 82 530 82 H${cntX_24 + 7} Q${cntX_24} 82 ${cntX_24} 89`;
      const cntCoreI02 = `M538 50 V78 Q538 84 544 84 H${cntX_I02 - 6} Q${cntX_I02} 84 ${cntX_I02} 91`;
      const ccntTrace = `${cntCableExt} M${cntX_24} 170 V89 ${cntCore24} M${cntX_I02} 170 V91 ${cntCoreI02}`;
      traceCables.push({ id: 'ccnt', d: ccntTrace, col: '#facc15', endA: [538, -78], endB: [cntX_I02, 170] });

      o += part(
        s,
        'ccnt',
        `<g>` +
          `<rect x="518" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'ccnt'
            ? `<path d="${cntCableExt}" fill="none" stroke="#facc15" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${cntCableExt}" fill="none" stroke="#0f172a" stroke-width="9.5" stroke-linecap="round"/>` +
          `<path d="${cntCableExt}" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="${cntCableExt}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".45" transform="translate(-1.8 0)"/>` +
          `<path d="M538 50 V64" fill="none" stroke="#334155" stroke-width="7" stroke-linecap="round"/>` +
          `<rect x="533" y="61" width="10" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${cntCore24}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${cntCore24}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${cntCoreI02}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${cntCoreI02}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(538, 50, -1, 7, d.v && d.ins[2]) +
          `</g>`,
        'كابل حساس العدّاد +24 / I0.2 (جلاند 7)',
      );

      // Cable #8: Top Gland #8 (x=608) carries BOTH Right Beacon Lamp (cblR) & Left Beacon Lamp (cblL)
      // Each takes +24V from X1.+24#5 and switched 024V (23 from R3 / 24 from R4)
      const blR_23 = epos('x1.23', 1)?.x ?? 722.5;
      const blR_24p = (epos('x1.+24#5', 1)?.x ?? 462.5) - 1.4;
      const blRCableExt = `M604 -86 V8 Q604 16 605 22`;
      const blRCore23 = `M605 50 V84 Q605 90 612 90 H${blR_23 - 7} Q${blR_23} 90 ${blR_23} 97`;
      const blRCore24p = `M605 50 V90 Q605 96 598 96 H${blR_24p + 7} Q${blR_24p} 96 ${blR_24p} 103`;
      const cblRTrace = `${blRCableExt} V50 M${blR_23} 170 V97 ${blRCore23} M${blR_24p} 170 V103 ${blRCore24p}`;
      traceCables.push({ id: 'cblR', d: cblRTrace, col: '#60a5fa', endA: [604, -78], endB: [blR_23, 170] });

      o += part(
        s,
        'cblR',
        `<g>` +
          `<rect x="586" y="-86" width="22" height="182" fill="transparent"/>` +
          (selW === 'cblR'
            ? `<path d="${blRCableExt}" fill="none" stroke="#60a5fa" stroke-width="14" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${blRCableExt}" fill="none" stroke="#0f172a" stroke-width="7.2" stroke-linecap="round"/>` +
          `<path d="${blRCableExt}" fill="none" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>` +
          `<path d="${blRCableExt}" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round" opacity=".45" transform="translate(-1.2 0)"/>` +
          `<path d="M605 50 V64" fill="none" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>` +
          `<rect x="601" y="61" width="7" height="5.5" rx="1.2" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${blRCore23}" fill="none" stroke="#1d4ed8" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${blRCore23}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${blRCore24p}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${blRCore24p}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `</g>`,
        'كابل لمبة الجنب اليمين 23 (024) / +24 (جلاند 8)',
      );

      const blL_24 = epos('x1.24', 1)?.x ?? 748.5;
      const blL_24p = (epos('x1.+24#5', 1)?.x ?? 462.5) + 1.4;
      const blLCableExt = `M612 -86 V8 Q612 16 611 22`;
      const blLCore24 = `M611 50 V78 Q611 84 618 84 H${blL_24 - 7} Q${blL_24} 84 ${blL_24} 91`;
      const blLCore24p = `M611 50 V74 Q611 80 604 80 H${blL_24p + 7} Q${blL_24p} 80 ${blL_24p} 87`;
      const cblLTrace = `${blLCableExt} V50 M${blL_24} 170 V91 ${blLCore24} M${blL_24p} 170 V87 ${blLCore24p}`;
      traceCables.push({ id: 'cblL', d: cblLTrace, col: '#60a5fa', endA: [612, -78], endB: [blL_24, 170] });

      o += part(
        s,
        'cblL',
        `<g>` +
          `<rect x="608" y="-86" width="22" height="182" fill="transparent"/>` +
          (selW === 'cblL'
            ? `<path d="${blLCableExt}" fill="none" stroke="#60a5fa" stroke-width="14" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${blLCableExt}" fill="none" stroke="#0f172a" stroke-width="7.2" stroke-linecap="round"/>` +
          `<path d="${blLCableExt}" fill="none" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>` +
          `<path d="${blLCableExt}" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round" opacity=".45" transform="translate(-1.2 0)"/>` +
          `<path d="M611 50 V64" fill="none" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>` +
          `<rect x="608" y="61" width="7" height="5.5" rx="1.2" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          `<path d="${blLCore24}" fill="none" stroke="#1d4ed8" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${blLCore24}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          `<path d="${blLCore24p}" fill="none" stroke="#0a0a0a" stroke-width="3" stroke-linecap="round"/>` +
          `<path d="${blLCore24p}" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width=".9" stroke-linecap="round"/>` +
          pgGlandSvg(608, 50, -1, 8, d.right || d.left) +
          `</g>`,
        'كابل لمبة الجنب الشمال 24 (024) / +24 (جلاند 8)',
      );

      // Cable #9: Top Gland #9 (x=678) -> Signal Tower & Buzzer (5 cores: Common 024 from X1.024#5 + Q0.2 Red + Q0.3 Green + Q0.4 Yellow + Q0.7 Buzzer)
      const twCableExt = `M678 -86 V22`;
      const twCorePath = (tx: number, laneY: number) => {
        if (Math.abs(tx - 678) < 14) {
          return `M678 50 V${laneY - 6} C678 ${laneY} ${tx} ${laneY} ${tx} ${laneY + 7}`;
        }
        const sgn = tx > 678 ? 1 : -1;
        return `M678 50 V${laneY - 6} Q678 ${laneY} ${678 + sgn * 6} ${laneY} H${tx - sgn * 6} Q${tx} ${laneY} ${tx} ${laneY + 7}`;
      };
      const twCores = [
        { tx: epos('x1.024#5', 1)?.x ?? 527.5, laneY: 103, jacket: '#1d4ed8', trace: '#60a5fa' },
        { tx: epos('x1.Q0.2', 1)?.x ?? 657.5, laneY: 85, jacket: '#b91c1c', trace: '#ef4444' },
        { tx: epos('x1.Q0.3', 1)?.x ?? 670.5, laneY: 89, jacket: '#15803d', trace: '#22c55e' },
        { tx: epos('x1.Q0.4', 1)?.x ?? 683.5, laneY: 93, jacket: '#ca8a04', trace: '#facc15' },
        { tx: epos('x1.Q0.7', 1)?.x ?? 696.5, laneY: 97, jacket: '#0a0a0a', trace: '#facc15' },
      ].map((c) => ({ ...c, endY: c.laneY + 7, d: twCorePath(c.tx, c.laneY) }));
      twCores.forEach((tc, idx) => {
        traceCables.push({
          id: 'ctower',
          d: `${idx === 0 ? `${twCableExt} ` : `M678 50 `}M${tc.tx} 170 V${tc.endY} ${tc.d}`,
          col: tc.trace,
          endA: [678, -78],
          endB: [tc.tx, 170],
        });
      });

      o += part(
        s,
        'ctower',
        `<g>` +
          `<rect x="658" y="-86" width="40" height="182" fill="transparent"/>` +
          (selW === 'ctower'
            ? `<path d="${twCableExt}" fill="none" stroke="#facc15" stroke-width="18" stroke-linecap="round" opacity=".45"/>`
            : '') +
          `<path d="${twCableExt}" fill="none" stroke="#0f172a" stroke-width="10" stroke-linecap="round"/>` +
          `<path d="${twCableExt}" fill="none" stroke="#334155" stroke-width="7.6" stroke-linecap="round"/>` +
          `<path d="${twCableExt}" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" opacity=".45" transform="translate(-1.8 0)"/>` +
          `<path d="M678 50 V64" fill="none" stroke="#334155" stroke-width="7.6" stroke-linecap="round"/>` +
          `<rect x="673" y="61" width="10" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
          twCores
            .map(
              (tc) =>
                `<path d="${tc.d}" fill="none" stroke="${tc.jacket}" stroke-width="2.7" stroke-linecap="round"/>` +
                `<path d="${tc.d}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".85" stroke-linecap="round"/>`,
            )
            .join('') +
          pgGlandSvg(678, 50, -1, 9, d.qs[2] || d.qs[3] || d.qs[4] || d.qs[7]) +
          `</g>`,
        'كابل برج الإشارة 024 / Q0.2·Q0.3·Q0.4·Q0.7 (جلاند 9)',
      );

      // Wire 11 continuous safety drop from X1.11 bottom -> upper-mid duct (y=358) -> right duct (x=1046) -> hinge spiral exit (1054, 950)
      const safeX_11 = epos('x1.11', 0)?.x ?? 357.5;
      o +=
        `<g pointer-events="none">` +
        `<path d="M${safeX_11} 358 H1038 Q1046 358 1046 366 V942 Q1046 950 1054 950" fill="none" stroke="#0c1016" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M${safeX_11} 358 H1038 Q1046 358 1046 366 V942 Q1046 950 1054 950" fill="none" stroke="#4ade80" stroke-width="1.3" opacity="${r2Live ? 0.9 : 0.35}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `</g>`;

      // Cable #10 & #11 helpers: Thick white multi-core station trunks (IMG_3481 / IMG_3484)
      const glandCorePath = (gx: number, tx: number, laneY: number) => {
        const sgn = tx > gx ? 1 : -1;
        return `M${gx} 50 V${laneY - 6} Q${gx} ${laneY} ${gx + sgn * 7} ${laneY} H${tx - sgn * 7} Q${tx} ${laneY} ${tx} ${laneY + 7}`;
      };
      const renderWhiteGland = (
        id: 'cstL' | 'cstR',
        gx: number,
        gNum: number,
        live: boolean,
        specs: Array<[string, number, boolean?]>,
        lb: string,
      ) => {
        const extD = `M${gx} -86 V22`;
        const corePaths = specs.map(([term, laneY, isPe]) => {
          const tx = epos(term, 1)?.x ?? gx;
          const isSafety = /\.(13|14)(#|$)/.test(term);
          const is024 = /\.(024|23|24)(#|$)/.test(term);
          const col = isPe ? '#22c55e' : isSafety ? '#4ade80' : is024 ? '#60a5fa' : '#facc15';
          return { d: glandCorePath(gx, tx, laneY), tx, endY: laneY + 7, isPe: Boolean(isPe), is024, col };
        });
        corePaths.forEach((cp, idx) => {
          traceCables.push({
            id,
            d: `${idx === 0 ? `${extD} ` : `M${gx} 50 `}M${cp.tx} 170 V${cp.endY} ${cp.d}`,
            col: cp.col,
            endA: [gx, -78],
            endB: [cp.tx, 170],
          });
        });
        return part(
          s,
          id,
          `<g>` +
            `<rect x="${gx - 22}" y="-86" width="44" height="184" fill="transparent"/>` +
            (selW === id
              ? `<path d="${extD}" fill="none" stroke="#facc15" stroke-width="20" stroke-linecap="round" opacity=".45"/>`
              : '') +
            `<path d="${extD}" fill="none" stroke="#475569" stroke-width="11.5" stroke-linecap="round"/>` +
            `<path d="${extD}" fill="none" stroke="#e2e8f0" stroke-width="9" stroke-linecap="round"/>` +
            `<path d="${extD}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity=".6" transform="translate(-2 0)"/>` +
            `<path d="M${gx} 50 V64" fill="none" stroke="#cbd5e1" stroke-width="8.6" stroke-linecap="round"/>` +
            `<rect x="${gx - 5.5}" y="61" width="11" height="5.5" rx="1.4" fill="#1e293b" stroke="#64748b" stroke-width=".7"/>` +
            corePaths
              .map((cp) =>
                cp.isPe
                  ? `<path d="${cp.d}" fill="none" stroke="#16a34a" stroke-width="2.8" stroke-linecap="round"/>` +
                    `<path d="${cp.d}" fill="none" stroke="#eab308" stroke-width="1.9" stroke-dasharray="5 5" stroke-linecap="round"/>`
                  : `<path d="${cp.d}" fill="none" stroke="${cp.is024 ? '#1d4ed8' : '#0a0a0a'}" stroke-width="2.5" stroke-linecap="round"/>` +
                    `<path d="${cp.d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".8" stroke-linecap="round"/>`,
              )
              .join('') +
            pgGlandSvg(gx, 50, -1, gNum, live) +
            `</g>`,
          lb,
        );
      };

      // Cable #10 (x=748): Left Stations 1-8 (I2.0..I2.7), Left Help/Stop/ES (I0.3..I0.5), E-Stop (13#2, 14), +24, 24 (024 from R4), PE
      o += renderWhiteGland(
        'cstL',
        748,
        10,
        d.v && !d.esr && !d.esl,
        [
          ['x1.13#2', 74],
          ['x1.14', 79],
          ['x1.+24#6', 83],
          ['x1.24#2', 89],
          ['x1.I0.3', 92],
          ['x1.I0.4', 95],
          ['x1.I0.5', 99],
          ['x1.I2.0', 74],
          ['x1.I2.1', 78],
          ['x1.I2.2', 82],
          ['x1.I2.3', 86],
          ['x1.I2.4', 90],
          ['x1.I2.5', 94],
          ['x1.I2.6', 98],
          ['x1.I2.7', 102],
          ['x1.PE#8', 106, true],
        ],
        'كابل ستيشنات الشمال (جلاند 10)',
      );

      // Cable #11 (x=818): Right Stations 9-16 (I3.0..I3.7), Right Help/Stop/ES (I0.6..I1.0), E-Stop (+24#2, 14#2), 23 (024 from R3), PE
      o += renderWhiteGland(
        'cstR',
        818,
        11,
        d.v && !d.esr,
        [
          ['x1.14#2', 104],
          ['x1.+24#2', 108],
          ['x1.23#2', 101],
          ['x1.I0.6', 73],
          ['x1.I0.7', 77],
          ['x1.I1.0', 81],
          ['x1.I3.0', 75],
          ['x1.I3.1', 79],
          ['x1.I3.2', 83],
          ['x1.I3.3', 87],
          ['x1.I3.4', 91],
          ['x1.I3.5', 95],
          ['x1.I3.6', 99],
          ['x1.I3.7', 103],
          ['x1.PE#9', 107, true],
        ],
        'كابل ستيشنات اليمين (جلاند 11)',
      );

      // Slotted duct front teeth / snap-on covers drawn OVER routed wires so cables sit inside the trays (cached bitmap)
      const ductFrontBmp = getDuctFrontBitmap(ductSpecsH, ductSpecsV, s.showDuctCovers);
      o += ductFrontBmp
        ? `<image href="${ductFrontBmp.href}" x="${ductFrontBmp.x}" y="${ductFrontBmp.y}" width="${ductFrontBmp.width}" height="${ductFrontBmp.height}" preserveAspectRatio="none" pointer-events="none"/>`
        : `<g pointer-events="none">` +
          ductSpecsH.map((d0) => ductFrontH(...d0)).join('') +
          ductSpecsV.map((d0) => ductFrontV(...d0)).join('') +
          `</g>`;

      // Open Back-of-Door Assembly next to the cabinet on the right (custom vector SVG matching real components)
      if (s.showDoorBack) {
        const doorX = 1116;
        const doorW = 626;

        // 3D Helical Spiral Wrap ("المكرونة") crossing smoothly from right vertical duct (1054, 950)
        // cleanly ABOVE EMAS 20A (y=990) and well clear of the lower hinge (y=1100), dipping naturally across the hinge gap to door mount (1254, 950)
        const spP0: [number, number] = [1054, 950];
        const spP1: [number, number] = [1112, 992];
        const spP2: [number, number] = [1192, 992];
        const spP3: [number, number] = [1254, 950];
        const spCenterPath = `M${spP0[0]} ${spP0[1]} C${spP1[0]} ${spP1[1]} ${spP2[0]} ${spP2[1]} ${spP3[0]} ${spP3[1]}`;

        const spPt = (t: number) => {
          const u = 1 - t;
          const x = u * u * u * spP0[0] + 3 * u * u * t * spP1[0] + 3 * u * t * t * spP2[0] + t * t * t * spP3[0];
          const y = u * u * u * spP0[1] + 3 * u * u * t * spP1[1] + 3 * u * t * t * spP2[1] + t * t * t * spP3[1];
          const dx =
            3 * u * u * (spP1[0] - spP0[0]) +
            6 * u * t * (spP2[0] - spP1[0]) +
            3 * t * t * (spP3[0] - spP2[0]);
          const dy =
            3 * u * u * (spP1[1] - spP0[1]) +
            6 * u * t * (spP2[1] - spP1[1]) +
            3 * t * t * (spP3[1] - spP2[1]);
          const len = Math.hypot(dx, dy) || 1;
          const tx = dx / len;
          const ty = dy / len;
          return { x, y, tx, ty, nx: -ty, ny: tx };
        };

        // Parallel wire curve inside the spiral wrap (with optional reverse direction for return wires)
        const spWirePath = (off: number, reverse = false) => {
          const steps = 16;
          const pts: string[] = [];
          for (let i = 0; i <= steps; i++) {
            const t = reverse ? 1 - i / steps : i / steps;
            let px: number;
            let py: number;
            if (t === 0) {
              px = spP0[0];
              py = spP0[1] + off * 0.45;
            } else if (t === 1) {
              px = spP3[0];
              py = spP3[1] + off * 0.45;
            } else {
              const p = spPt(t);
              const env =
                Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) *
                Math.sin(Math.min(1, (1 - t) * 5) * Math.PI * 0.5);
              const localOff = off * (0.45 + 0.55 * env);
              px = p.x + p.nx * localOff;
              py = p.y + p.ny * localOff;
            }
            pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`);
          }
          return pts.join(' ');
        };

        // Generate mathematically continuous 3D back-half (behind wires) and front-half (over wires) spiral wrap ribbons
        const spTurns = 20;
        const spRad = 10.2;
        const spSlant = 2.6;
        const spStations = Array.from({ length: spTurns }, (_, i) => {
          const t = 0.045 + (i / (spTurns - 1)) * 0.91;
          const p = spPt(t);
          return {
            p,
            topX: p.x - p.nx * spRad - p.tx * spSlant,
            topY: p.y - p.ny * spRad - p.ty * spSlant,
            botX: p.x + p.nx * spRad + p.tx * spSlant,
            botY: p.y + p.ny * spRad + p.ty * spSlant,
          };
        });

        // Back-half coils connecting turn i bottom -> turn i+1 top behind the wire bundle
        const spiralBack = spStations
          .slice(0, -1)
          .map((cur, i) => {
            const nxt = spStations[i + 1];
            const mx = (cur.p.x + nxt.p.x) * 0.5;
            const my = (cur.p.y + nxt.p.y) * 0.5;
            const dBack = `M${cur.botX.toFixed(1)} ${cur.botY.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${nxt.topX.toFixed(1)} ${nxt.topY.toFixed(1)}`;
            return (
              `<path d="${dBack}" fill="none" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>` +
              `<path d="${dBack}" fill="none" stroke="#64748b" stroke-width="3.4" stroke-linecap="round"/>`
            );
          })
          .join('');

        // Front-half coils wrapping cleanly over the wires with contact shadow + glossy translucent PE ridge
        const spiralFront = spStations
          .map(({ p, topX, topY, botX, botY }) => {
            const cx = p.x + p.tx * 1.5;
            const cy = p.y + p.ty * 1.5;
            const dFront = `M${topX.toFixed(1)} ${topY.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${botX.toFixed(1)} ${botY.toFixed(1)}`;
            return (
              `<path d="${dFront}" fill="none" stroke="#090d14" stroke-width="5.8" stroke-linecap="round" opacity=".46"/>` +
              `<path d="${dFront}" fill="none" stroke="#94a3b8" stroke-width="4.6" stroke-linecap="round"/>` +
              `<path d="${dFront}" fill="none" stroke="#dce4ee" stroke-width="3.2" stroke-linecap="round"/>` +
              `<path d="${dFront}" fill="none" stroke="#f8fafc" stroke-width="1.2" stroke-linecap="round" opacity=".88"/>`
            );
          })
          .join('');

        // Reusable black nylon zip-tie strap with ratchet lock head
        const zipTieV = (x: number, yTop: number, h: number) =>
          `<g pointer-events="none">` +
          `<rect x="${(x - 2.1).toFixed(1)}" y="${yTop.toFixed(1)}" width="4.2" height="${h.toFixed(1)}" rx="1.4" fill="#0f172a" stroke="#020408" stroke-width=".75"/>` +
          `<line x1="${x.toFixed(1)}" y1="${(yTop + 2).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(yTop + h - 2).toFixed(1)}" stroke="#475569" stroke-width=".75" opacity=".7"/>` +
          `<rect x="${(x - 3.3).toFixed(1)}" y="${(yTop + h * 0.5 - 3.2).toFixed(1)}" width="6.6" height="6.4" rx="1.3" fill="#1e293b" stroke="#020408" stroke-width=".85"/>` +
          `</g>`;

        // Cabinet right-side hinges connecting enclosure (x=1090) to open door (x=1116)
        o +=
          `<g pointer-events="none">` +
          R(1086, 175, 34, 44, 'url(#metal)', 'stroke="#475569" stroke-width="1.2"', 4) +
          R(1098, 165, 10, 64, '#64748b', 'stroke="#1e293b" stroke-width="1"', 3) +
          R(1086, 1110, 34, 44, 'url(#metal)', 'stroke="#475569" stroke-width="1.2"', 4) +
          R(1098, 1100, 10, 64, '#64748b', 'stroke="#1e293b" stroke-width="1"', 3) +
          `</g>`;

        // Door steel panel, black perimeter rubber gasket, latch bracket & adhesive nylon cable-tie mounts
        o +=
          `<g pointer-events="none">` +
          R(doorX, 50, doorW, 1230, 'url(#doorInBg)', 'stroke="#475569" stroke-width="7"', 10) +
          `<rect x="${doorX + 18}" y="70" width="${doorW - 36}" height="1190" rx="6" fill="none" stroke="#181b20" stroke-width="12"/>` +
          `<rect x="${doorX + 18}" y="70" width="${doorW - 36}" height="1190" rx="6" fill="none" stroke="#334155" stroke-width="1.2"/>` +
          R(doorX + doorW - 32, 620, 22, 68, '#e2e8f0', 'stroke="#64748b" stroke-width="1.2"', 4) +
          `<rect x="${doorX + doorW - 25}" y="644" width="8" height="20" rx="2" fill="#334155"/>` +
          `<text x="${doorX + doorW / 2}" y="33" style="font:800 17px sans-serif;fill:#cbd5e1;text-anchor:middle">ضهر باب اللوحة (مفتوح)</text>` +
          // 4 adhesive nylon cable-tie bases mounted on painted door steel (spiral anchor + 3 horizontal harness mounts)
          R(1243, 937, 22, 26, '#f1f5f9', 'stroke="#94a3b8" stroke-width=".9"', 3) +
          R(1318, 938, 22, 24, '#f1f5f9', 'stroke="#94a3b8" stroke-width=".9"', 3) +
          R(1418, 938, 22, 24, '#f1f5f9', 'stroke="#94a3b8" stroke-width=".9"', 3) +
          R(1585, 948, 20, 22, '#f1f5f9', 'stroke="#94a3b8" stroke-width=".9"', 3) +
          // Soft cast shadow of the spiral wrap bridge onto cabinet edge & door steel + back half of spiral coils
          `<path d="${spCenterPath}" transform="translate(3 6)" fill="none" stroke="#000" stroke-width="17" stroke-linecap="round" opacity=".24"/>` +
          spiralBack +
          `</g>`;

        // Traceable 24V DC Power Cable (chmi24) split into two cores (+24 & 024) at both X1 and KTP400 X80
        const hmiPosX = epos('x1.+24#4', 1)?.x ?? 449.5;
        const hmiNegX = epos('x1.024#2', 1)?.x ?? 488.5;
        const chmi24PosTrace = `M${hmiPosX} 170 V95 Q${hmiPosX} 88 ${hmiPosX + 7} 88 H1029 Q1036 88 1036 95 V942 Q1036 950 1044 950 H1054 C1112 992 1192 992 1254 950 H1274 Q1288 950 1288 936 V898 Q1282.5 884 1282.5 863`;
        const chmi24NegTrace = `M${hmiNegX} 170 V113 Q${hmiNegX} 106 ${hmiNegX + 7} 106 H1033 Q1040 106 1040 113 V942 Q1040 950 1048 950 H1054 C1112 992 1192 992 1254 950 H1274 Q1288 950 1288 936 V898 Q1293.5 884 1293.5 863`;
        traceCables.push(
          {
            id: 'chmi24',
            d: chmi24PosTrace,
            col: '#facc15',
            endA: [hmiPosX, 170],
            endB: [1282.5, 863],
          },
          {
            id: 'chmi24',
            d: chmi24NegTrace,
            col: '#60a5fa',
            endA: [hmiNegX, 170],
            endB: [1293.5, 863],
          },
        );

        // 1) Rear of Siemens SIMATIC HMI KTP400 Basic (276x226 at x=1196, y=670)
        //    Ports at bottom: X80 DC24V (1288, 858) | X60 USB empty (1332, 858) | X1 P1 PROFINET (1380, 858)
        o += part(
          s,
          'hmi',
          `<g transform="translate(1196 670)">${ktp400RearSvg({
            powered: d.v,
            linkUp: d.hmiLink,
            ethOut: false,
          })}</g>`,
          'ضهر شاشة سيمنز KTP400',
        );

        // 2) Rear of Start Button (2S1.3) — slim rear collar (88x106) with 24V LED (X1/X2) & NO block (4 top out / 3 bottom in)
        o += part(
          s,
          'start',
          `<g transform="translate(1554 662)">${schneiderContactSvg({
            type: 'NO',
            active: s.start > 0,
            withLamp: true,
            lampOn: d.k || s.start > 0,
          })}</g>` +
            `<text x="1598" y="632" pointer-events="none" style="font:700 9.5px sans-serif;fill:#e2e8f0;text-anchor:middle">ستارت 2S1.3 (+ لمبة 24V)</text>`,
          'ضهر زرار الستارت 2S1.3',
        );

        // 3) Rear of E-Stop Button (2S1.2) — slim metallic ZB4 collar (88x106) with NC block (2 top out / 1 bottom in)
        o += part(
          s,
          'es',
          `<g transform="translate(1554 806)">${schneiderContactSvg({
            type: 'NC',
            active: !s.es,
          })}</g>` +
            `<text x="1538" y="862" pointer-events="none" style="font:700 9.5px sans-serif;fill:${s.es ? '#f87171' : '#facc15'};text-anchor:end">${s.es ? 'طوارئ (مضغوط)' : 'طوارئ 2S1.2'}</text>`,
          'ضهر زرار الطوارئ 2S1.2',
        );

        // Wire colors driven by live panel state (matching panelData.ts PWX logic)
        const chainOk = d.v && !d.esr && !d.esl && !s.liml && !s.limr && s.f !== 'lim';
        const w11Color = chainOk ? '#4ade80' : '#475569';
        const w10Color = s.es ? '#ef4444' : chainOk ? '#4ade80' : '#475569';
        const w9Color = d.k ? '#4ade80' : '#475569';
        const w024Color = d.psu ? '#60a5fa' : '#475569';

        // Tight dark shadow core inside the spiral wrap so the bundle looks dense & packed with zero empty gaps
        o += `<path d="${spCenterPath}" pointer-events="none" fill="none" stroke="#090d14" stroke-width="14.5" stroke-linecap="round" opacity=".76"/>`;

        // KTP400 24V Power Cable (chmi24) running right through the inside of the spiral wrap into X80 (1288, 858)
        const chmiJacket = `${spWirePath(-0.4)} H1274 Q1288 950 1288 936 V898`;
        const hmiPosWire = `M1288 898 Q1282.5 884 1282.5 863`;
        const hmiNegWire = `M1288 898 Q1293.5 884 1293.5 863`;
        const isChmiSel = selW === 'chmi24';

        o += part(
          s,
          'chmi24',
          `<g>` +
            `<path d="${chmiJacket}" fill="none" stroke="transparent" stroke-width="18"/>` +
            (isChmiSel
              ? `<path d="${chmiJacket}" fill="none" stroke="#facc15" stroke-width="9.5" stroke-linecap="round" opacity=".45"/>`
              : '') +
            `<path d="${chmiJacket}" fill="none" stroke="#111827" stroke-width="5.2" stroke-linecap="round"/>` +
            `<path d="${chmiJacket}" fill="none" stroke="#475569" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>` +
            (d.v ? electronDots(s.t, chmiJacket, 2.2, 22, 36, 'pos') : '') +
            `<path d="${hmiPosWire}" fill="none" stroke="#0c1016" stroke-width="3.6" stroke-linecap="round"/>` +
            `<path d="${hmiPosWire}" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>` +
            (d.v ? electronDots(s.t, hmiPosWire, 2.2, 16, 36, 'pos') : '') +
            `<path d="${hmiNegWire}" fill="none" stroke="#0c1016" stroke-width="3.6" stroke-linecap="round"/>` +
            `<path d="${hmiNegWire}" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>` +
            (d.psu ? electronDots(s.t, hmiNegWire, 2.2, 16, 36, 'neg') : '') +
            slvScaled(1272, 886, '+24', 0.72) +
            slvScaled(1304, 886, '024', 0.72) +
            `</g>`,
          'كابل تغذية الشاشة 24V (X80)',
        );

        // White PROFINET Ethernet cable (ceth3) visibly running right through the spiral wrap into KTP400 X1 P1 (1380, 862)
        if (s.showCables) {
          const ceth3DoorPath = `${spWirePath(-3.8)} Q1260 950 1266 950 H1366 Q1380 950 1380 936 V864`;
          o +=
            tube('ceth3', 'كابل شاشة سيمنز', ceth3DoorPath, '#e2dfd5', '#6f6c63', '#ffffff', 5.6) +
            `<g pointer-events="none">` +
            `<rect x="1374.5" y="861" width="11" height="14" rx="2" fill="#e5e2d9" stroke="#6f6c63" stroke-width=".9"/>` +
            `<path d="M1376.5 865h7M1376.5 868.5h7M1376.5 872h7" stroke="#9ca3af" stroke-width=".8"/>` +
            `</g>`;
        }

        // Interactive Back-of-Door Series Safety/Rope Circuit Wires — ALL running continuously through the spiral wrap:
        //  - 11 (pw1019): cabinet duct -> spiral -> E-Stop bottom terminal 1 (1625, 894)
        //  - 10 (pw1020): E-Stop top terminal 2 (1625, 820) -> Start bottom 3 (1625, 750) + return through spiral -> K1.13
        //  - 9  (pw1021): Start top 4 (1625, 676) -> LED X1 (1571, 676) + return through spiral -> K1.A1
        //  - 024 (pw1033): cabinet duct -> spiral -> LED X2 (1571, 750)
        const p11 = `${spWirePath(3.6)} Q1260 956 1268 956 H1611 Q1625 956 1625 942 V894`;
        const p10Link = `M1625 820 V750`;
        const p10Latch = `M1625 820 V804 Q1625 794 1635 794 H1646 Q1658 794 1658 806 V950 Q1658 964 1644 964 H1270 Q1262 964 ${spWirePath(5.8, true).replace(/^M/, '')}`;
        const p9Top = `M1625 676 V658 Q1625 648 1613 648 H1583 Q1571 648 1571 658 V676`;
        const p9Ret = `M1571 658 V648 H1514 Q1502 648 1502 660 V922 Q1502 936 1488 936 H1270 Q1262 936 ${spWirePath(-6.2, true).replace(/^M/, '')}`;
        const p024 = `${spWirePath(1.6)} Q1260 944 1268 944 H1526 Q1538 944 1538 930 V796 Q1538 784 1550 784 H1559 Q1571 784 1571 772 V750`;

        const doorWirePart = (
          id: number,
          paths: string[],
          col: string,
          live: boolean,
          label: string,
          sleeves: string,
        ) => {
          const k = `pw${id}`;
          const isCut = Boolean(s.cut[id]);
          const isSel = selW === k;
          const glowCol = isCut ? '#ef4444' : col;
          return part(
            s,
            k,
            `<g>` +
              paths.map((p) => `<path d="${p}" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`).join('') +
              (isSel
                ? paths
                    .map(
                      (p) =>
                        `<path d="${p}" fill="none" stroke="${glowCol}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" opacity=".52"/>`,
                    )
                    .join('')
                : '') +
              paths
                .map(
                  (p) =>
                    `<path d="${p}" fill="none" stroke="${isCut ? '#ef4444' : '#0c1016'}" ${isCut ? 'stroke-dasharray="4 4"' : ''} stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>` +
                    (isCut
                      ? ''
                      : `<path d="${p}" fill="none" stroke="#1e293b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` +
                        (live ? electronDots(s.t, p, 2.4, 20, 38, id === 1033 ? 'neg' : 'pos') : '')),
                )
                .join('') +
              sleeves +
              `</g>`,
            label,
          );
        };

        const doorRopeWires =
          doorWirePart(
            1019,
            [p11],
            w11Color,
            chainOk,
            'سلك 11 — جاي من سلسلة الطوارئ/الحبل → طوارئ الباب 2S1.2 (طرف 1)',
            slvH(1550, 956, '11←X1.11', 0.78, '#ffffff', '#14532d', '#16a34a') +
              slvH(1625, 922, '11', 0.8),
          ) +
          doorWirePart(
            1020,
            [p10Link, p10Latch],
            w10Color,
            chainOk && !s.es,
            'سلك 10 — خرج طوارئ الباب 2S1.2 (طرف 2) → ستارت (3) وتثبيت الكونتاكتور K1.13',
            slvH(1625, 785, '10', 0.8, '#ffffff', s.es ? '#991b1b' : '#14532d', s.es ? '#dc2626' : '#16a34a') +
              slvH(1666, 882, '10→K1.13', 0.78, '#fefce8', '#713f12', '#ca8a04'),
          ) +
          doorWirePart(
            1021,
            [p9Top, p9Ret],
            w9Color,
            d.k,
            'سلك 9 — خرج الستارت (4) ولمبة X1 → ملف الكونتاكتور K1.A1',
            slvH(1598, 648, '9', 0.8) + slvH(1468, 936, '9→K1.A1', 0.78),
          ) +
          doorWirePart(
            1033,
            [p024],
            w024Color,
            d.psu,
            'سلك 024 — نيوترال 24V مشترك للشاشة ولمبة الستارت (X2)',
            slvH(1571, 784, '024', 0.78, '#eff6ff', '#1e3a8a', '#3b82f6'),
          ) +
          // Front half of 3D spiral wrap coils (wrapping OVER the real wire bundle) + cabinet duct exit clamp + black zip-ties on all door mounts
          `<g pointer-events="none">` +
          spiralFront +
          // Cabinet right-duct exit collar & black zip-tie clamping start of spiral wrap
          `<rect x="1051" y="938" width="8.5" height="24" rx="2.5" fill="#1e293b" stroke="#090d14" stroke-width="1"/>` +
          zipTieV(1058, 938, 24) +
          // Black zip-ties securing the spiral exit anchor & the 3 door adhesive cable-tie bases
          zipTieV(1254, 937, 26) +
          zipTieV(1329, 932, 36) +
          zipTieV(1429, 932, 36) +
          zipTieV(1595, 950, 18) +
          // Safety/rope circuit summary tag under door harness
          R(1224, 982, 482, 28, '#0f172a', 'stroke="#334155" stroke-width="1.2"', 6) +
          `<text x="1465" y="1000" style="font:700 9.8px sans-serif;fill:#e2e8f0;text-anchor:middle">طوارئ الباب 2S1.2: طرف 1 ← سلك 11 (سلسلة الحبل)  |  طرف 2 → سلك 10 (للستارت 3 وتثبيت K1.13)  |  خرج الستارت 4 → 9 → K1.A1</text>` +
          `</g>`;

        o += doorRopeWires;
      }

      // HP adapter brick, C13 plug head, and DC choke sit cleanly in front of the bottom duct
      o += part(s, 'cpw', acbHead, 'كابل كهرباء الشاحن C13');
      o += part(s, 'adp', adpBody, 'شاحن الكمبيوتر HP');

      // Highlight & Full-Duct Trace Overlay for selected Wire or Cable
      const pulseOffset = `stroke-dashoffset:${-(s.t / 35) % 18}`;
      if (selW) {
        traceCables
          .filter((c) => c.id === selW)
          .forEach((tc) => {
            o +=
              `<g pointer-events="none">` +
              `<path d="${tc.d}" fill="none" stroke="${tc.col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".36"/>` +
              `<path d="${tc.d}" fill="none" stroke="${tc.col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>` +
              `<path class="w-flow-trace" data-flow="css" d="${tc.d}" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="8 12" stroke-linecap="butt"/>` +
              `<circle cx="${tc.endA[0]}" cy="${tc.endA[1]}" r="8" fill="${tc.col}" fill-opacity=".28" stroke="${tc.col}" stroke-width="2"/>` +
              `<circle cx="${tc.endA[0]}" cy="${tc.endA[1]}" r="3.5" fill="#ffffff"/>` +
              `<circle cx="${tc.endB[0]}" cy="${tc.endB[1]}" r="8" fill="${tc.col}" fill-opacity=".28" stroke="${tc.col}" stroke-width="2"/>` +
              `<circle cx="${tc.endB[0]}" cy="${tc.endB[1]}" r="3.5" fill="#ffffff"/>` +
              `</g>`;
          });
        const laneY = (yd: number) =>
          yd <= 120 ? 91 : yd <= 400 ? 361 : yd <= 760 ? 715 : yd <= 950 ? 898 : 1234;
        traceWires.forEach((tw) => {
          let tracePath = tw.directPath || '';
          if (!tracePath && tw.pts.length >= 2) {
            const pA = tw.pts[0];
            const pB = tw.pts[1];
            const ax = pA.ductEntry ? pA.ductEntry[0] : pA.x;
            const ay = pA.ductEntry ? pA.ductEntry[1] : laneY(pA.yd);
            const bx = pB.ductEntry ? pB.ductEntry[0] : pB.x;
            const by = pB.ductEntry ? pB.ductEntry[1] : laneY(pB.yd);
            if (ay === by) {
              tracePath = `M${pA.x} ${pA.y} V${ay} H${bx} V${pB.y}`;
            } else {
              const vx = Math.min(ay, by) === 91 && Math.max(ay, by) === 361 ? 61 : 1039;
              tracePath = `M${pA.x} ${pA.y} V${ay} H${vx} V${by} H${bx} V${pB.y}`;
            }
          } else if (!tracePath && tw.pts.length === 1) {
            const pA = tw.pts[0];
            const ay = laneY(pA.yd);
            const dirX = pA.x < 550 ? Math.max(61, pA.x - 130) : Math.min(1039, pA.x + 130);
            tracePath = `M${pA.x} ${pA.y} V${ay} H${dirX}`;
          }
          if (tracePath) {
            o +=
              `<g pointer-events="none">` +
              `<path d="${tracePath}" fill="none" stroke="${tw.col}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" opacity=".36"/>` +
              `<path d="${tracePath}" fill="none" stroke="${tw.col}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>` +
              `<path class="w-flow-trace" data-flow="css" d="${tracePath}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="8 12" stroke-linecap="butt"/>` +
              tw.pts
                .map(
                  (pt) =>
                    `<circle cx="${pt.x}" cy="${pt.y}" r="7.5" fill="${tw.col}" fill-opacity=".32" stroke="${tw.col}" stroke-width="2"/>` +
                    `<circle cx="${pt.x}" cy="${pt.y}" r="3.2" fill="#ffffff"/>`,
                )
                .join('') +
              `</g>`;
            if (tw.pts.length === 1 && tw.extTag) {
              const pA = tw.pts[0];
              const ay = laneY(pA.yd);
              const dirX = pA.x < 550 ? Math.max(61, pA.x - 130) : Math.min(1039, pA.x + 130);
              o +=
                `<g pointer-events="none">` +
                R(dirX - 48, ay - 11, 96, 20, '#0f172a', `stroke="${tw.col}" stroke-width="1.4"`, 5) +
                `<text x="${dirX}" y="${ay + 2.5}" style="font:700 9.5px sans-serif;fill:${tw.col};text-anchor:middle">${tw.extTag}</text>` +
                `</g>`;
            }
          }
        });
      }

      // Live Voltage Probe Badges when enabled
      if (s.showProbes) {
        const probes: Array<[number, number, string, string]> = [
          [170, 145, d.main ? '230V~ L1/N1' : '0V~ مفصول', d.main ? '#ef4444' : '#64748b'],
          [260, 412, d.k ? 'K1 ساحب 24V' : 'K1 0V', d.k ? '#4ade80' : '#94a3b8'],
          [945, 425, d.psu ? `${s.panel.psuVolts.toFixed(1)}V DC` : '0.0V DC', d.psu ? '#facc15' : '#64748b'],
          [135, 760, d.inv ? `${s.iv.hz.toFixed(1)} Hz` : 'INV 0V', d.run ? '#c084fc' : '#64748b'],
          [
            750,
            415,
            !d.v ? 'PLC OFF' : s.panel.plcMcRemoved ? 'PLC ERR (MC)' : s.panel.plcStop ? 'PLC STOP' : 'PLC RUN',
            !d.v ? '#64748b' : s.panel.plcMcRemoved ? '#ef4444' : s.panel.plcStop ? '#f59e0b' : '#38bdf8',
          ],
          [730, 625, `AQ: ${d.aqVolts.toFixed(1)}V`, d.aqVolts > 0.05 ? '#22d3ee' : '#64748b'],
          [855, 968, d.swPow ? 'SW 24V OK' : 'SW OFF', d.swPow ? '#4ade80' : '#64748b'],
          [235, 1052, d.pcPow ? 'PC 19.5V ON' : 'PC OFF', d.pcPow ? '#38bdf8' : '#64748b'],
          ...(s.showDoorBack
            ? ([
                [1288, 648, d.v ? 'X80: 24.0V' : 'X80: 0V', d.v ? '#facc15' : '#64748b'],
                [1598, 608, s.start > 0 || d.k ? 'NO مقفول (9)' : 'NO مفتوح', s.start > 0 || d.k ? '#4ade80' : '#94a3b8'],
                [1682, 860, s.es ? 'NC مقطوع' : 'NC واصل (11→10)', s.es ? '#ef4444' : '#4ade80'],
              ] as Array<[number, number, string, string]>)
            : []),
        ];
        probes.forEach(([px, py, txt, col]) => {
          o +=
            `<g pointer-events="none">` +
            R(px - 50, py - 14, 100, 24, '#0f172a', `stroke="${col}" stroke-width="1.5"`, 6) +
            `<text x="${px}" y="${py + 2}" style="font:700 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${col};direction:ltr">${txt}</text>` +
            '</g>';
        });
      }

      return o;
    },
  },
};

export const SIM_TABS: Array<{ id: SimViewId; label: string }> = [
  { id: 'line', label: 'الكاروسيل' },
  { id: 'station', label: 'الستيشن' },
  { id: 'door', label: 'باب اللوحة' },
  { id: 'panel', label: 'جوه اللوحة' },
];
