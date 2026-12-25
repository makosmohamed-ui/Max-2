import { PART_PHOTOS } from '../assets/mediaMap';
import { fuseFaceSvg } from './fuseFaceSvg';
import { k1FaceSvg } from './k1FaceSvg';
import { PANEL_K } from './panelData';
import { plcFaceSvg, sm1221ExpansionSvg } from './plcFaceSvg';
import { psuFaceSvg } from './psuFaceSvg';
import { rslFaceSvg } from './rslFaceSvg';
import { swFaceSvg } from './swFaceSvg';
import { renderKtp400CanvasScreenSvg } from './workshopHmiPresets';
import type {
  DeviceSpec,
  DeviceType,
  PlcInputBit,
  PlcOutputBit,
  TerminalDef,
} from '../types/workshop';

const WS_DI_BITS: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5', 'I1.6', 'I1.7',
];

const WS_DQ_BITS: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1', 'Q1.2',
];

export const WORKSHOP_SVG_DEFS = `<defs>
  <linearGradient id="plastic" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1f5f9"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#374151"/><stop offset="1" stop-color="#111827"/></linearGradient>
  <linearGradient id="lc1d" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#272e3a"/><stop offset=".5" stop-color="#1c222d"/><stop offset="1" stop-color="#11161f"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f8fafc"/><stop offset=".48" stop-color="#94a3b8"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>
  <linearGradient id="dinRail" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#64748b"/><stop offset=".25" stop-color="#cbd5e1"/><stop offset=".55" stop-color="#94a3b8"/><stop offset="1" stop-color="#475569"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#a16207"/><stop offset=".45" stop-color="#facc15"/><stop offset="1" stop-color="#854d0e"/></linearGradient>
  <linearGradient id="motCase" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1d4ed8"/><stop offset=".5" stop-color="#1e40af"/><stop offset="1" stop-color="#172554"/></linearGradient>
  <radialGradient id="redg" cx=".35" cy=".3"><stop stop-color="#fb7185"/><stop offset="1" stop-color="#b91c1c"/></radialGradient>
</defs>`;

const T = (x: number, y: number, t: string, z = 13, c = '') =>
  `<text x="${x}" y="${y}" class="${c}" style="font-size:${z}px">${t}</text>`;
const R = (x: number, y: number, w: number, h: number, f: string, e = '', r = 6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C = (x: number, y: number, r: number, f: string, e = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const glow = (c: string) => `style="filter:drop-shadow(0 0 12px ${c})"`;
const screw = (x: number, y: number, r = 6) =>
  C(x, y, r, 'url(#metal)', 'stroke="#64748b"') +
  `<path d="M${x - r * 0.6} ${y + r * 0.4}l${r * 1.2} ${-r * 0.8}" stroke="#334155" stroke-width="1.6"/>`;
const led = (x: number, y: number, on: boolean, c = '#4ade80', r = 5) =>
  C(x, y, r, on ? c : '#1f2937', on ? glow(c) : '');
const body = (x: number, y: number, w: number, h: number, f = 'url(#plastic)') =>
  R(x + 4, y + 6, w, h, '#000', 'opacity=".36"') +
  R(x, y, w, h, f, 'stroke="#475569" stroke-width="1.2"') +
  R(x + 3, y + 3, w - 6, 5, '#fff', 'opacity=".18"', 3);
const mush = (x: number, y: number, r: number, down: boolean) =>
  C(x, y, r * 1.5, '#facc15', 'stroke="#a16207" stroke-width="2"') +
  C(x, y + r * 0.18, r * (down ? 0.82 : 1), '#7f1d1d') +
  C(x, y + (down ? r * 0.08 : -r * 0.18), r * (down ? 0.8 : 0.95), 'url(#redg)') +
  `<path d="M${x - r * 0.45} ${y - r * 0.3}a${r * 0.55} ${r * 0.55} 0 0 1 ${r * 0.85} ${-r * 0.25}m${r * 0.12} ${r * 0.45}a${r * 0.55} ${r * 0.55} 0 0 1 ${-r * 0.85} ${r * 0.3}" fill="none" stroke="#fff" stroke-width="${r * 0.1}"/>`;
const beacon = (x: number, y: number, w: number, on: boolean) =>
  R(x - w / 2, y, w, w * 0.2, '#111827') +
  `<path d="M${x - w * 0.42} ${y}v${-w * 0.28}q${w * 0.42} ${-w * 0.34} ${w * 0.84} 0v${w * 0.28}z" fill="${on ? '#fb923c' : '#7c4a1e'}" ${on ? glow('#fb923c') : ''}/>`;
const selector = (x: number, y: number, r: number, p: number) =>
  C(x, y, r, 'url(#metal)') +
  C(x, y, r * 0.76, '#111827') +
  `<g transform="rotate(${(p - 1) * 45} ${x} ${y})">` +
  R(x - r * 0.2, y - r * 0.95, r * 0.4, r * 1.65, '#1f2937', 'stroke="#64748b"', r * 0.18) +
  R(x - r * 0.05, y - r * 0.88, r * 0.1, r * 0.6, '#f8fafc', '', 1) +
  '</g>';

const brk = (w: number, n: number, name: string, on: boolean, trip = false) => {
  let o = body(0, 0, w, 130, 'url(#plastic)');
  o += R(2, 2, w - 4, 16, '#e2e8f0', '', 4);
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    o +=
      R(x - 14, 22, 28, 26, '#f8fafc', 'stroke="#94a3b8" stroke-width="1"', 2) +
      R(x - 10, 52, 20, 9, trip ? '#f59e0b' : on ? '#16a34a' : '#dc2626', 'stroke="#1e293b" stroke-width=".6"', 2) +
      R(x - 8, 66, 16, 36, '#cbd5e1', 'stroke="#94a3b8" stroke-width=".8"', 2);
  }
  return (
    o +
    R(8, on ? 64 : 84, w - 16, 16, '#1e293b', 'stroke="#0f172a"', 3) +
    R(12, on ? 67 : 87, w - 24, 3, '#475569', '', 1.5) +
    T(w / 2, 39, name, 12, 'k l') +
    T(w / 2, 118, trip ? 'TRIP !' : on ? 'I · ON' : 'O · OFF', 9.5, 'k l')
  );
};

const row = (ids: string[], y: number, w: number, col?: string[]): TerminalDef[] =>
  ids.map((t, i) => [t, (w * (i + 0.5)) / ids.length, y, col ? col[i] : undefined]);

const btnBody = (inner: string, tag: string) =>
  body(0, 0, 80, 90, 'url(#plastic)') +
  [
    [9, 9],
    [71, 9],
    [9, 81],
    [71, 81],
  ]
    .map((p) => screw(p[0], p[1], 3))
    .join('') +
  inner +
  T(40, 82, tag, 10.5, 'k l');

const wrapPanelPart = (key: keyof typeof PANEL_K, extraD?: DeviceSpec['d']): DeviceSpec => {
  const p = PANEL_K[key];
  return {
    n: p.n,
    w: p.w,
    h: p.h,
    job: p.job,
    category: 'panel',
    dinSnap: key !== 'p_inv',
    t: p.t as TerminalDef[],
    d: extraD ?? ((_s, _o, _rot, lod) => p.d(lod)),
  };
};

export const WORKSHOP_CATALOG: Record<DeviceType, DeviceSpec> = {
  src: {
    n: 'مصدر 3 فاز + نيوترال',
    w: 180,
    h: 82,
    category: 'classic',
    job: 'مصدر تغذية 3 فاز + نيوترال: الجهد الخطي 400V AC (L1-L2-L3) والجهد الفازي 230V AC مع النيوترال (N) · تردد 50Hz.',
    t: row(['L1', 'L2', 'L3', 'N'], 82, 180, ['#ef4444', '#facc15', '#3b82f6', '#38bdf8']),
    d: () =>
      body(0, 0, 180, 82, 'url(#dark)') +
      R(14, 10, 152, 24, '#0f172a', 'stroke="#334155"', 4) +
      T(90, 26, '3~ 400V AC + N', 11.5, 'l') +
      [
        ['L1', '#ef4444'],
        ['L2', '#facc15'],
        ['L3', '#3b82f6'],
        ['N', '#38bdf8'],
      ]
        .map(([t, col], i) => {
          const x = 22.5 + i * 45;
          return R(x - 14, 42, 28, 22, '#1e293b', `stroke="${col}" stroke-width="1.2"`, 4) +
            `<text x="${x}" y="57" style="font:800 11px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${col};direction:ltr">${t}</text>`;
        })
        .join(''),
  },
  q1: {
    n: 'قاطع 2 قطب C6',
    w: 80,
    h: 130,
    category: 'classic',
    dinSnap: true,
    job: 'قاطع حراري-مغناطيسي 2P · منحنى C6 (6A / 230V AC) · الدخل (1-3) والخرج (2-4) · فصل تلقائي عند القصر.',
    tap: 'on',
    t: [...row(['1', '3'], 0, 80), ...row(['2', '4'], 130, 80)],
    c: (s) => (s.on ? [['1', '2'], ['3', '4']] : []),
    d: (s) => brk(80, 2, 'C6', Boolean(s.on), Boolean(s.trip && !s.on)),
  },
  q3: {
    n: 'قاطع 3 قطب C16',
    w: 120,
    h: 130,
    category: 'classic',
    dinSnap: true,
    job: 'قاطع قوى 3P · منحنى C16 (16A / 400V AC) · الدخل (1-3-5) والخرج (2-4-6) · حماية ضد القصر وزيادة التيار.',
    tap: 'on',
    t: [...row(['1', '3', '5'], 0, 120), ...row(['2', '4', '6'], 130, 120)],
    c: (s) => (s.on ? [['1', '2'], ['3', '4'], ['5', '6']] : []),
    d: (s) => brk(120, 3, 'C16', Boolean(s.on), Boolean(s.trip && !s.on)),
  },

  // NEW 1: Motor Protection Circuit Breaker (Schneider GV2ME)
  gv2: {
    n: 'قاطع حماية موتور · GV2ME',
    w: 120,
    h: 155,
    category: 'new',
    dinSnap: true,
    job: 'قاطع حماية موتور حراري-مغناطيسي 3P (مدى الضبط 4–6.3A / 400V AC) · الأقطاب (1-2 / 3-4 / 5-6) · فصل تلقائي عند القصر.',
    tap: 'on',
    t: [...row(['1', '3', '5'], 0, 120), ...row(['2', '4', '6'], 155, 120)],
    c: (s) => (s.on ? [['1', '2'], ['3', '4'], ['5', '6']] : []),
    d: (s) => {
      const on = Boolean(s.on);
      const trip = Boolean(s.trip && !on);
      return (
        body(0, 0, 120, 155, 'url(#lc1d)') +
        R(6, 14, 108, 22, '#0f172a', 'stroke="#334155"', 3) +
        `<text x="60" y="29" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#38bdf8;direction:ltr">GV2-ME10</text>` +
        // Red STOP button & Black START button
        R(16, 48, 38, 34, on ? '#b91c1c' : '#dc2626', `stroke="${!on ? '#fca5a5' : '#7f1d1d'}" stroke-width="1.5"`, 4) +
        `<text x="35" y="70" style="font:800 13px sans-serif;text-anchor:middle;fill:#fff">O</text>` +
        R(66, 48, 38, 34, on ? '#16a34a' : '#1f2937', `stroke="${on ? '#86efac' : '#64748b'}" stroke-width="1.5"`, 4) +
        `<text x="85" y="70" style="font:800 13px sans-serif;text-anchor:middle;fill:#fff">I</text>` +
        // Current adjustment dial & status strip
        C(35, 112, 16, '#cbd5e1', 'stroke="#475569" stroke-width="1.5"') +
        `<path d="M35 100v24M25 112h20" stroke="#0f172a" stroke-width="2" transform="rotate(30 35 112)"/>` +
        R(62, 100, 44, 24, trip ? '#f59e0b' : on ? '#16a34a' : '#334155', '', 4) +
        `<text x="84" y="116" style="font:800 9.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${trip ? '#0f172a' : '#fff'};direction:ltr">${trip ? 'TRIP' : on ? 'ON' : 'OFF'}</text>` +
        `<text x="60" y="144" style="font:700 8.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#94a3b8;direction:ltr">4–6.3A · 3P</text>`
      );
    },
  },

  // NEW 2: Classic 220V AC Contactor (Schneider LC1D with NO 13-14 & NC 21-22)
  km220: {
    n: 'كونتاكتور 220V AC · LC1D (NO+NC)',
    w: 186,
    h: 196,
    category: 'new',
    dinSnap: true,
    job: 'كونتاكتور 3P · بوبينة 220V AC 50Hz (A1-A2) · أقطاب القوى (L1-T1 / L2-T2 / L3-T3) · نقاط مساعدة: 13-14 NO + 21-22 NC.',
    coil: ['A1', 'A2'],
    coilType: 'ac220',
    t: [
      ...row(['L1', 'L2', 'L3', '13', '21', 'A1'], 0, 186),
      ...row(['T1', 'T2', 'T3', '14', '22', 'A2'], 196, 186),
    ],
    c: (s) =>
      s.k
        ? [
            ['L1', 'T1'],
            ['L2', 'T2'],
            ['L3', 'T3'],
            ['13', '14'],
          ]
        : [['21', '22']],
    d: (s) => {
      const on = Boolean(s.k);
      return (
        body(0, 0, 186, 196, 'url(#lc1d)') +
        // Top & bottom terminal chambers
        R(8, 8, 170, 26, '#11161f', 'stroke="#334155" stroke-width="1"', 3) +
        R(8, 162, 170, 26, '#11161f', 'stroke="#334155" stroke-width="1"', 3) +
        // Green Schneider-style header band
        R(10, 42, 166, 20, '#15803d', '', 2) +
        `<text x="93" y="56" style="font:800 10.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#f8fafc;direction:ltr">TeSys LC1D18 · 220V~</text>` +
        // Mechanical plunger window (pulls IN when energized)
        R(56, 74, 74, 46, '#090d14', 'stroke="#475569" stroke-width="1.4"', 4) +
        R(
          62,
          on ? 81 : 78,
          62,
          on ? 32 : 38,
          on ? '#f97316' : '#475569',
          `stroke="${on ? '#fed7aa' : '#64748b'}" stroke-width="1.2"`,
          3,
        ) +
        `<text x="93" y="${on ? 101 : 101}" style="font:800 11px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#fff;direction:ltr">${on ? 'IN ●' : 'OUT'}</text>` +
        // Side indicators
        led(28, 97, on, '#4ade80', 5.5) +
        `<text x="28" y="114" style="font:700 8px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#94a3b8;direction:ltr">COIL</text>` +
        `<text x="158" y="92" style="font:700 8.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${on ? '#4ade80' : '#64748b'};direction:ltr">13-14</text>` +
        `<text x="158" y="108" style="font:700 8.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${!on ? '#facc15' : '#64748b'};direction:ltr">21-22</text>` +
        `<text x="93" y="144" style="font:700 9px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#cbd5e1;direction:ltr">3P + 1NO + 1NC</text>`
      );
    },
  },

  go: {
    n: 'زرار ستارت أخضر NO',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'مفتاح ضغط لحظي (NO) · أطراف التلامس 3-4 · عودة تلقائية بالياي.',
    hold: 'p',
    t: [['3', 40, 0], ['4', 40, 90]],
    c: (s) => (s.p ? [['3', '4']] : []),
    d: (s) =>
      btnBody(
        C(40, 42, 27, 'url(#metal)', 'stroke="#475569"') +
          C(40, 42, s.p ? 18 : 22, '#16a34a', s.p ? glow('#22c55e') : '') +
          T(40, 47, 'I', 14, 'l'),
        'NO 3-4',
      ),
  },
  stp: {
    n: 'زرار ستوب أحمر NC',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'مفتاح إيقاف لحظي (NC) · أطراف التلامس 1-2 · يفتح الدائرة عند الضغط.',
    hold: 'p',
    t: [['1', 40, 0], ['2', 40, 90]],
    c: (s) => (s.p ? [] : [['1', '2']]),
    d: (s) =>
      btnBody(
        C(40, 42, 27, 'url(#metal)', 'stroke="#475569"') +
          C(40, 42, s.p ? 18 : 22, 'url(#redg)') +
          T(40, 47, 'O', 14, 'l'),
        'NC 1-2',
      ),
  },
  es: {
    n: 'طوارئ NC',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'مفتاح إيقاف طوارئ (E-Stop NC 1-2) · تثبيت ميكانيكي (Latch) حتى إعادة التدوير.',
    tap: 'p',
    t: [['1', 40, 0], ['2', 40, 90]],
    c: (s) => (s.p ? [] : [['1', '2']]),
    d: (s) => btnBody(mush(40, 40, 21, Boolean(s.p)), 'E-STOP'),
  },
  sw: {
    n: 'سلكتور وضعين NO',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'مفتاح اختياري وضعين (0-1) · تلامس ثابت NO (3-4).',
    tap: 'p',
    t: [['3', 40, 0], ['4', 40, 90]],
    c: (s) => (s.p ? [['3', '4']] : []),
    d: (s) => btnBody(selector(40, 42, 25, s.p ? 2 : 0), '0 - 1'),
  },

  // NEW 3: 3-Position Selector Switch (1 - 0 - 2)
  sel3: {
    n: 'سلكتور 3 أوضاع · 1-0-2',
    w: 92,
    h: 96,
    category: 'new',
    job: 'مفتاح اختياري 3 أوضاع (1-0-2) · مشترك COM مع مخرجين منفصلين (1 / 2) بوضع فصل أوسط 0.',
    tap: 'pos3',
    t: [
      ['COM', 46, 0],
      ['1', 26, 96],
      ['2', 66, 96],
    ],
    c: (s) => {
      const p = s.pos3 ?? 1;
      if (p === 0) return [['COM', '1']];
      if (p === 2) return [['COM', '2']];
      return [];
    },
    d: (s) => {
      const p = s.pos3 ?? 1;
      return (
        body(0, 0, 92, 96, 'url(#plastic)') +
        `<text x="18" y="22" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${p === 0 ? '#0284c7' : '#64748b'};direction:ltr">1</text>` +
        `<text x="46" y="16" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${p === 1 ? '#dc2626' : '#64748b'};direction:ltr">0</text>` +
        `<text x="74" y="22" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${p === 2 ? '#16a34a' : '#64748b'};direction:ltr">2</text>` +
        selector(46, 50, 26, p) +
        T(46, 88, '1 · 0 · 2', 9.5, 'k l')
      );
    },
  },

  // NEW 4: 10kΩ Speed Potentiometer (0–10V for Inverter V20)
  pot: {
    n: 'مقاومة سرعة 10kΩ · 0-10V',
    w: 96,
    h: 106,
    category: 'new',
    job: 'مقاومة متغيرة خطية 10kΩ · دخل مرجعي 10V DC / 0V · خرج تماثلي WIPE (0–10V DC) لمدخل AI1 بالإنفرتر.',
    t: [
      ['10V', 20, 106, '#a78bfa'],
      ['WIPE', 48, 106, '#facc15'],
      ['0V', 76, 106, '#60a5fa'],
    ],
    d: (s, o) => {
      const pct = s.potPct ?? 60;
      const ang = -135 + (pct / 100) * 270;
      return (
        body(0, 0, 96, 106, 'url(#dark)') +
        `<text x="48" y="16" style="font:800 9px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#cbd5e1;direction:ltr">SPEED 10kΩ</text>` +
        // Scale arc
        `<path d="M22 68 A30 30 0 1 1 74 68" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/>` +
        C(48, 52, 22, 'url(#metal)', 'stroke="#334155" stroke-width="1.5"') +
        C(48, 52, 17, '#111827', 'stroke="#475569"') +
        `<g transform="rotate(${ang} 48 52)">` +
        `<line x1="48" y1="52" x2="48" y2="36" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>` +
        `</g>` +
        R(20, 78, 56, 18, '#0f172a', 'stroke="#334155"', 4) +
        `<text x="48" y="90.5" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${o.potVolts !== null && o.potVolts !== undefined ? '#facc15' : '#94a3b8'};direction:ltr">${o.potVolts !== null && o.potVolts !== undefined ? `${o.potVolts.toFixed(1)}V` : `${pct}%`}</text>`
      );
    },
  },

  // NEW 5: Inductive Proximity Sensor (PNP 24V DC)
  prox: {
    n: 'حساس تقاربي PNP · 24V',
    w: 96,
    h: 112,
    category: 'new',
    job: 'حساس حثي M18 · تغذية 24V DC (+ / −) · خرج PNP NO (+24V على طرف OUT عند الاستشعار).',
    tap: 'p',
    t: [
      ['+', 22, 112, '#fb7185'],
      ['OUT', 48, 112, '#facc15'],
      ['−', 74, 112, '#60a5fa'],
    ],
    d: (s, o) => {
      const trig = Boolean(o.on && s.p);
      return (
        body(0, 0, 96, 112, 'url(#dark)') +
        // Blue sensing face on top + threaded M18 brass barrel
        R(32, 8, 32, 14, '#0284c7', 'stroke="#38bdf8" stroke-width="1.2"', 4) +
        R(30, 22, 36, 48, 'url(#brass)', 'stroke="#713f12" stroke-width="1.2"', 2) +
        [28, 34, 40, 46, 52, 58, 64]
          .map((y) => `<line x1="31" y1="${y}" x2="65" y2="${y}" stroke="#713f12" stroke-width="1.1" opacity=".55"/>`)
          .join('') +
        R(24, 42, 48, 10, '#cbd5e1', 'stroke="#475569"', 2) +
        led(48, 82, trig, '#facc15', 6) +
        `<text x="48" y="101" style="font:800 9px 'IBM Plex Mono',monospace;text-anchor:middle;fill:${trig ? '#facc15' : '#94a3b8'};direction:ltr">${trig ? 'DETECT ●' : 'PNP NO'}</text>`
      );
    },
  },

  // NEW 6: 6-Way DIN Terminal Distribution Block
  tb: {
    n: 'روزيتا توزيع 6 أطراف · DIN',
    w: 168,
    h: 84,
    category: 'new',
    dinSnap: true,
    job: 'روزيتا توزيع 6 مسارات معزولة (1↔1B حتى 6↔6B) · تثبيت DIN Rail.',
    t: [
      ...row(['1', '2', '3', '4', '5', '6'], 0, 168),
      ...row(['1B', '2B', '3B', '4B', '5B', '6B'], 84, 168),
    ],
    c: () => [
      ['1', '1B'],
      ['2', '2B'],
      ['3', '3B'],
      ['4', '4B'],
      ['5', '5B'],
      ['6', '6B'],
    ],
    d: () => {
      let svg = R(0, 26, 168, 32, 'url(#metal)', 'stroke="#64748b"', 2);
      for (let i = 0; i < 6; i++) {
        const x = i * 28;
        const cx = x + 14;
        svg +=
          R(x + 1, 2, 26, 80, '#64748b', 'stroke="#334155" stroke-width="1"', 2) +
          R(x + 3, 24, 22, 36, '#1e293b', 'stroke="#475569" stroke-width=".8"', 1.5) +
          screw(cx, 14, 5.2) +
          screw(cx, 70, 5.2) +
          `<text x="${cx}" y="46" style="font:800 10px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#e2e8f0;direction:ltr">${i + 1}</text>`;
      }
      return svg;
    },
  },

  ol: {
    n: 'أوفرلود حراري 3 فاز · Thermal Overload',
    w: 150,
    h: 145,
    category: 'new',
    dinSnap: true,
    job: 'ريليه حماية حراري 3P (L1-T1 / L2-T2 / L3-T3) · نقاط مساعدة: 95-96 NC (فصل دائرة التحكم) + 97-98 NO (إشارة عطل).',
    tap: 'trip',
    t: [
      ...row(['L1', 'L2', 'L3'], 0, 150),
      ...row(['T1', 'T2', 'T3', '95', '96', '97', '98'], 145, 150),
    ],
    c: (s) => [
      ['L1', 'T1'],
      ['L2', 'T2'],
      ['L3', 'T3'],
      s.trip ? ['97', '98'] : ['95', '96'],
    ],
    d: (s) => {
      const trip = Boolean(s.trip);
      return (
        body(0, 0, 150, 145, 'url(#lc1d)') +
        R(0, 16, 150, 22, '#334155', '', 0) +
        T(75, 31, 'OVERLOAD LRD', 10, 'l') +
        R(16, 46, 52, 40, '#1e293b', 'stroke="#64748b"', 4) +
        C(42, 66, 13, '#cbd5e1', 'stroke="#475569"') +
        `<path d="M42 56v20M35 66h14" stroke="#0f172a" stroke-width="2" transform="rotate(35 42 66)"/>` +
        R(82, 46, 52, 20, trip ? '#dc2626' : '#16a34a', '', 4) +
        T(108, 60, trip ? 'TRIPPED' : 'OK / RUN', 9, 'l') +
        R(82, 74, 24, 18, '#dc2626', 'stroke="#7f1d1d"', 3) +
        T(94, 86, 'T', 10, 'l') +
        R(110, 74, 24, 18, '#2563eb', 'stroke="#1e40af"', 3) +
        T(122, 86, 'R', 10, 'l') +
        T(75, 118, '95-96 NC · 97-98 NO', 9, 'l')
      );
    },
  },

  tmr: {
    n: 'تايمر تشغيل متأخر · On-Delay (24-240V)',
    w: 114,
    h: 142,
    category: 'new',
    dinSnap: true,
    job: 'تايمر On-Delay متعدد الجهد (24V DC / 220V AC على A1-A2) · تلامس تبديل SPDT: مشترك 15 · مغلق 16 NC · مفتوح 18 NO.',
    t: [...row(['A1', 'A2'], 0, 114), ...row(['15', '16', '18'], 142, 114)],
    c: (s) => [s.timed ? ['15', '18'] : ['15', '16']],
    coil: ['A1', 'A2'],
    coilType: 'any',
    d: (s, o) => {
      const delay = s.delay ?? 3;
      const timed = Boolean(s.timed);
      const timing = Boolean(o.timing);
      const rem = o.rem ?? delay;
      return (
        body(6, 0, 102, 142, 'url(#lc1d)') +
        R(14, 16, 86, 22, '#0f172a', 'stroke="#334155"', 3) +
        T(57, 31, `ON-DELAY ${delay}s`, 9.5, 'l') +
        C(57, 72, 22, '#e2e8f0', 'stroke="#64748b" stroke-width="2"') +
        `<path d="M57 72l12-12" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>` +
        led(28, 110, Boolean(s.k), '#22c55e', 4.5) +
        T(38, 113, 'U', 9, 'l') +
        led(64, 110, timed || timing, timed ? '#ef4444' : '#f59e0b', 4.5) +
        T(86, 113, timing ? `${rem.toFixed(1)}s` : timed ? 'ON' : 'R', 9, 'l')
      );
    },
  },

  mot: {
    n: 'موتور 3 فاز (U-V-W)',
    w: 164,
    h: 202,
    category: 'classic',
    job: 'محرك حثي ثلاثي الأوجه 380V AC · 50Hz (3 أطراف U-V-W) · اتجاه الدوران يمين (L1-L2-L3) أو شمال بعكس فازتين · تيار التشغيل المقنن 3.2A.',
    t: [
      ['U', 56, 4, null, 'U', -1],
      ['V', 82, 4, null, 'V', -1],
      ['W', 108, 4, null, 'W', -1],
    ],
    d: (_s, o, rotAngle = 0) => {
      const dir = o.motDir || (o.run ? 'cw' : 'stop');
      const spinDeg = dir === 'cw' ? rotAngle : dir === 'ccw' ? -rotAngle : 0;
      const isRunning = dir === 'cw' || dir === 'ccw';
      const cy = 114;
      const badgeCol =
        dir === 'cw'
          ? '#15803d'
          : dir === 'ccw'
            ? '#0369a1'
            : dir === 'phase_loss'
              ? '#b91c1c'
              : '#0f172a';
      const badgeBorder =
        dir === 'cw'
          ? '#4ade80'
          : dir === 'ccw'
            ? '#38bdf8'
            : dir === 'phase_loss'
              ? '#f87171'
              : '#334155';
      const badgeTxt =
        dir === 'cw'
          ? `↻ يمين · ${o.amps?.toFixed(1) ?? '3.2'}A`
          : dir === 'ccw'
            ? `↺ شمال · ${o.amps?.toFixed(1) ?? '3.2'}A`
            : dir === 'phase_loss'
              ? '⚠ فقد فازة'
              : 'واقف · 0.0A';
      const ringCol = dir === 'cw' ? '#4ade80' : dir === 'ccw' ? '#38bdf8' : '#ef4444';
      // Bold curved rotation arrow on right (CW) or left (CCW) with clear Arabic label
      const dirArrow =
        dir === 'cw'
          ? `<g>` +
            `<path d="M 110.3 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 1 113.6 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#052e16" stroke-width="6.5" stroke-linecap="round"/>` +
            `<path d="M 110.3 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 1 113.6 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#4ade80" stroke-width="3.6" stroke-linecap="round"/>` +
            `<polygon points="108.5,${(cy + 34.8).toFixed(1)} 114.2,${(cy + 22.8).toFixed(1)} 122.2,${(cy + 31.6).toFixed(1)}" fill="#4ade80" stroke="#052e16" stroke-width="1.2" stroke-linejoin="round"/>` +
            `<rect x="122" y="${cy - 10}" width="38" height="20" rx="4" fill="#052e16" stroke="#4ade80" stroke-width="1.2"/>` +
            `<text x="141" y="${cy + 3.5}" style="font:800 10.5px 'Cairo',sans-serif;text-anchor:middle;fill:#bbf7d0">يمين</text>` +
            `</g>`
          : dir === 'ccw'
            ? `<g>` +
              `<path d="M 53.7 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 0 50.4 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#0c4a6e" stroke-width="6.5" stroke-linecap="round"/>` +
              `<path d="M 53.7 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 0 50.4 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/>` +
              `<polygon points="55.5,${(cy + 34.8).toFixed(1)} 49.8,${(cy + 22.8).toFixed(1)} 41.8,${(cy + 31.6).toFixed(1)}" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.2" stroke-linejoin="round"/>` +
              `<rect x="4" y="${cy - 10}" width="38" height="20" rx="4" fill="#0c4a6e" stroke="#38bdf8" stroke-width="1.2"/>` +
              `<text x="23" y="${cy + 3.5}" style="font:800 10.5px 'Cairo',sans-serif;text-anchor:middle;fill:#bae6fd">شمال</text>` +
              `</g>`
            : '';
      return (
        `<image href="${PART_PHOTOS.motor3ph}" x="14" y="6" width="136" height="174" preserveAspectRatio="xMidYMid meet"/>` +
        (isRunning
          ? `<circle cx="82" cy="${cy}" r="24" fill="none" stroke="${ringCol}" stroke-width="1.8" stroke-dasharray="10 6" opacity=".82" transform="rotate(${spinDeg} 82 ${cy})"/>`
          : dir === 'phase_loss'
            ? `<circle cx="82" cy="${cy}" r="26" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-dasharray="6 4" opacity=".92"/>`
            : '') +
        `<g transform="rotate(${spinDeg} 82 ${cy})">` +
        `<circle cx="82" cy="${cy}" r="14.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.3"/>` +
        `<circle cx="82" cy="${cy}" r="12" fill="url(#metal)" opacity=".92"/>` +
        `<rect x="79.4" y="${cy - 13.8}" width="5.2" height="6.2" rx="1" fill="#0f172a" stroke="#cbd5e1" stroke-width=".6"/>` +
        `<rect x="80.3" y="${cy - 12.9}" width="3.4" height="4.4" rx=".6" fill="#e2e8f0"/>` +
        `<circle cx="82" cy="${cy}" r="4.2" fill="#0f172a" stroke="#64748b" stroke-width=".8"/>` +
        `<line x1="82" y1="${cy + 4.2}" x2="82" y2="${cy + 11.5}" stroke="#475569" stroke-width="1.1" stroke-linecap="round"/>` +
        '</g>' +
        dirArrow +
        R(18, 179, 128, 21, badgeCol, `stroke="${badgeBorder}" stroke-width="1.1"`, 5) +
        `<text x="82" y="193" style="font:700 10px 'Cairo',sans-serif;text-anchor:middle;fill:#f8fafc">${badgeTxt}</text>`
      );
    },
  },
  mot6: {
    n: 'موتور 3 فاز 6 أطراف (ستار / دلتا)',
    w: 164,
    h: 224,
    category: 'new',
    job: 'محرك حثي ثلاثي الأوجه 380V AC · 6 أطراف IEC (البدايات U1-V1-W1 · النهايات W2-U2-V2) · الملفات (U1-U2 / V1-V2 / W1-W2) · توصيل نجمة Y: ربط W2-U2-V2 (1.8A) · توصيل مثلث Δ: ربط U1-W2 / V1-U2 / W1-V2 (5.4A).',
    t: [
      ['U1', 50, 6, null, 'U1', -1],
      ['V1', 82, 6, null, 'V1', -1],
      ['W1', 114, 6, null, 'W1', -1],
      ['W2', 50, 42, null, 'W2', 1],
      ['U2', 82, 42, null, 'U2', 1],
      ['V2', 114, 42, null, 'V2', 1],
    ],
    d: (_s, o, rotAngle = 0) => {
      const dir = o.motDir || (o.run ? 'cw' : 'stop');
      const conn = o.motConn || 'open';
      const spinDeg = dir === 'cw' ? rotAngle : dir === 'ccw' ? -rotAngle : 0;
      const isRunning = dir === 'cw' || dir === 'ccw';
      const cy = 136;
      const connLabel = conn === 'star' ? 'Y ستار' : conn === 'delta' ? 'Δ دلتا' : '';
      const badgeCol =
        conn === 'fault'
          ? '#991b1b'
          : dir === 'cw'
            ? '#15803d'
            : dir === 'ccw'
              ? '#0369a1'
              : dir === 'phase_loss'
                ? '#b91c1c'
                : '#0f172a';
      const badgeBorder =
        conn === 'fault'
          ? '#f87171'
          : dir === 'cw'
            ? '#4ade80'
            : dir === 'ccw'
              ? '#38bdf8'
              : dir === 'phase_loss'
                ? '#f87171'
                : '#334155';
      const badgeTxt =
        conn === 'fault'
          ? '⚠ خطأ ربط الملفات'
          : dir === 'cw'
            ? `↻ يمين · ${connLabel} · ${o.amps?.toFixed(1) ?? '1.8'}A`
            : dir === 'ccw'
              ? `↺ شمال · ${connLabel} · ${o.amps?.toFixed(1) ?? '1.8'}A`
              : dir === 'phase_loss'
                ? `⚠ فقد فازة · ${o.amps?.toFixed(1) ?? '3.8'}A`
                : conn === 'star'
                  ? 'واقف · Y ستار · 0.0A'
                  : 'واقف · أطراف مفتوحة';
      const ringCol = dir === 'cw' ? '#4ade80' : dir === 'ccw' ? '#38bdf8' : '#ef4444';
      const dirArrow =
        dir === 'cw'
          ? `<g>` +
            `<path d="M 110.3 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 1 113.6 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#052e16" stroke-width="6.5" stroke-linecap="round"/>` +
            `<path d="M 110.3 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 1 113.6 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#4ade80" stroke-width="3.6" stroke-linecap="round"/>` +
            `<polygon points="108.5,${(cy + 34.8).toFixed(1)} 114.2,${(cy + 22.8).toFixed(1)} 122.2,${(cy + 31.6).toFixed(1)}" fill="#4ade80" stroke="#052e16" stroke-width="1.2" stroke-linejoin="round"/>` +
            `<rect x="122" y="${cy - 10}" width="38" height="20" rx="4" fill="#052e16" stroke="#4ade80" stroke-width="1.2"/>` +
            `<text x="141" y="${cy + 3.5}" style="font:800 10.5px 'Cairo',sans-serif;text-anchor:middle;fill:#bbf7d0">يمين</text>` +
            `</g>`
          : dir === 'ccw'
            ? `<g>` +
              `<path d="M 53.7 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 0 50.4 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#0c4a6e" stroke-width="6.5" stroke-linecap="round"/>` +
              `<path d="M 53.7 ${(cy - 33.7).toFixed(1)} A 44 44 0 0 0 50.4 ${(cy + 30.6).toFixed(1)}" fill="none" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/>` +
              `<polygon points="55.5,${(cy + 34.8).toFixed(1)} 49.8,${(cy + 22.8).toFixed(1)} 41.8,${(cy + 31.6).toFixed(1)}" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.2" stroke-linejoin="round"/>` +
              `<rect x="4" y="${cy - 10}" width="38" height="20" rx="4" fill="#0c4a6e" stroke="#38bdf8" stroke-width="1.2"/>` +
              `<text x="23" y="${cy + 3.5}" style="font:800 10.5px 'Cairo',sans-serif;text-anchor:middle;fill:#bae6fd">شمال</text>` +
              `</g>`
            : '';
      // Open IEC 6-stud bakelite terminal rosette on top of motor box
      const rosette =
        `<rect x="30" y="0" width="104" height="48" rx="4" fill="#182230" stroke="#475569" stroke-width="1.2"/>` +
        `<rect x="34" y="3" width="96" height="42" rx="2.5" fill="#0f172a" stroke="#334155" stroke-width="0.8"/>` +
        `<line x1="38" y1="24" x2="126" y2="24" stroke="#334155" stroke-width="0.9" stroke-dasharray="3 2"/>` +
        `<text x="82" y="27" style="font:700 7.5px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#64748b;direction:ltr">IEC 6-TERM · Y/Δ</text>`;
      return (
        `<image href="${PART_PHOTOS.motor3ph}" x="14" y="28" width="136" height="174" preserveAspectRatio="xMidYMid meet"/>` +
        rosette +
        (isRunning
          ? `<circle cx="82" cy="${cy}" r="24" fill="none" stroke="${ringCol}" stroke-width="1.8" stroke-dasharray="10 6" opacity=".82" transform="rotate(${spinDeg} 82 ${cy})"/>`
          : dir === 'phase_loss' || conn === 'fault'
            ? `<circle cx="82" cy="${cy}" r="26" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-dasharray="6 4" opacity=".92"/>`
            : '') +
        `<g transform="rotate(${spinDeg} 82 ${cy})">` +
        `<circle cx="82" cy="${cy}" r="14.5" fill="#1e293b" stroke="#94a3b8" stroke-width="1.3"/>` +
        `<circle cx="82" cy="${cy}" r="12" fill="url(#metal)" opacity=".92"/>` +
        `<rect x="79.4" y="${cy - 13.8}" width="5.2" height="6.2" rx="1" fill="#0f172a" stroke="#cbd5e1" stroke-width=".6"/>` +
        `<rect x="80.3" y="${cy - 12.9}" width="3.4" height="4.4" rx=".6" fill="#e2e8f0"/>` +
        `<circle cx="82" cy="${cy}" r="4.2" fill="#0f172a" stroke="#64748b" stroke-width=".8"/>` +
        `<line x1="82" y1="${cy + 4.2}" x2="82" y2="${cy + 11.5}" stroke="#475569" stroke-width="1.1" stroke-linecap="round"/>` +
        '</g>' +
        dirArrow +
        R(10, 201, 144, 21, badgeCol, `stroke="${badgeBorder}" stroke-width="1.1"`, 5) +
        `<text x="82" y="215" style="font:700 9.5px 'Cairo',sans-serif;text-anchor:middle;fill:#f8fafc">${badgeTxt}</text>`
      );
    },
  },
  hg: {
    n: 'لمبة خضرا (24V/220V)',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'لمبة بيان LED خضراء · جهد التشغيل 24V DC / 220V AC · الأطراف X1-X2.',
    t: [['X1', 40, 0], ['X2', 40, 90]],
    d: (_s, o) =>
      btnBody(
        C(40, 42, 27, 'url(#metal)', 'stroke="#475569"') +
          C(40, 42, 21, '#22c55e', o.on ? glow('#22c55e') : 'opacity=".25"') +
          C(33, 35, 5, '#fff', 'opacity=".6"'),
        'RUN',
      ),
  },
  hr: {
    n: 'لمبة حمرا (24V/220V)',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'لمبة بيان LED حمراء · جهد التشغيل 24V DC / 220V AC · الأطراف X1-X2.',
    t: [['X1', 40, 0], ['X2', 40, 90]],
    d: (_s, o) =>
      btnBody(
        C(40, 42, 27, 'url(#metal)', 'stroke="#475569"') +
          C(40, 42, 21, '#ef4444', o.on ? glow('#ef4444') : 'opacity=".25"') +
          C(33, 35, 5, '#fff', 'opacity=".6"'),
        'FAULT',
      ),
  },
  bk: {
    n: 'فلاشر برتقالي (24V/220V)',
    w: 90,
    h: 90,
    category: 'classic',
    job: 'وحدة إنذار ضوئي برتقالي · جهد التشغيل 24V DC / 220V AC · الأطراف (+ / −).',
    t: [['+', 22, 90], ['−', 68, 90]],
    d: (_s, o) => R(5, 56, 80, 34, '#1f2937') + beacon(45, 70, 80, Boolean(o.on)),
  },

  // Panel-grade devices
  p_f: {
    ...wrapPanelPart('p_f', (s) => fuseFaceSvg(s.label || 'F1', Boolean(s.trip))),
    tap: 'trip',
    c: (s) => (s.trip ? [] : [['1', '2']]),
  },
  p_k1: {
    ...wrapPanelPart('p_k1', (s) =>
      k1FaceSvg(Boolean(s.k), false, false, '24VDC', s.label || 'K1') +
      `<circle cx="164" cy="68" r="3.6" fill="${s.k ? '#4ade80' : '#475569'}"/>`,
    ),
    n: 'كونتاكتور 24V DC · Eaton DILM9-10',
    job: 'كونتاكتور Eaton DILM9-10 · بوبينة 24V DC (A1-A2) · تيار التشغيل AC-3: 9A · أقطاب القوى (L1-T1 / L2-T2 / L3-T3) · نقطة مساعدة 13-14 NO.',
    coil: ['A1', 'A2'],
    coilType: 'dc24',
    c: (s) =>
      s.k
        ? [
            ['L1', 'T1'],
            ['L2', 'T2'],
            ['L3', 'T3'],
            ['13', '14'],
          ]
        : [],
  },
  p_k220: {
    ...wrapPanelPart('p_k1', (s) =>
      k1FaceSvg(Boolean(s.k), false, false, '220VAC', s.label || 'KM1') +
      `<circle cx="164" cy="68" r="3.6" fill="${s.k ? '#4ade80' : '#475569'}"/>`,
    ),
    n: 'كونتاكتور 220V AC · Eaton DILM9-10',
    job: 'كونتاكتور Eaton DILM9-10 · بوبينة 220V AC 50Hz (A1-A2) · تيار التشغيل AC-3: 9A · أقطاب القوى (L1-T1 / L2-T2 / L3-T3) · نقطة مساعدة 13-14 NO.',
    coil: ['A1', 'A2'],
    coilType: 'ac220',
    c: (s) =>
      s.k
        ? [
            ['L1', 'T1'],
            ['L2', 'T2'],
            ['L3', 'T3'],
            ['13', '14'],
          ]
        : [],
  },
  p_r: {
    ...wrapPanelPart('p_r', (s) => rslFaceSvg(s.label || 'R1', Boolean(s.k))),
    job: 'ريليه تحكم رفيع 6A / 250V · بوبينة 24V DC (A1-A2) · تلامس تبديل SPDT: مشترك 11 · مفتوح 14 NO · مغلق 12 NC.',
    coil: ['A1', 'A2'],
    coilType: 'dc24',
    c: (s) => [s.k ? ['11', '14'] : ['11', '12']],
  },
  p_inv: {
    ...wrapPanelPart('p_inv', (s, o, _rot, lod) => {
      const f = 280 / 900;
      const v20Defaults = { P0700: 2, P1000: 2, P1080: 0, P1082: 50, P1120: 10, P1121: 10, P0970: 0 };
      const v20Keys = ['P0700', 'P1000', 'P1080', 'P1082', 'P1120', 'P1121', 'P0970'] as const;
      const params = { ...v20Defaults, ...(s.invParams || {}) };
      const hasAi = o?.invAinVolts !== null && o?.invAinVolts !== undefined;
      const statusLed = o?.fault ? '#ef4444' : o?.run ? '#4ade80' : '#f59e0b';
      const menu = s.invMenu || 'disp';
      const pi = s.invPi ?? 0;
      const di = s.invDi ?? 0;
      const hz = o?.hz || 0;

      let mainText = '';
      let topLbl = '';
      let subUnit = '';

      if (o?.fault) {
        mainText = o.fault;
        topLbl = 'FAULT !';
        subUnit = 'CHECK WIRING';
      } else if (menu === 'par') {
        const pKey = v20Keys[pi] || 'P0700';
        mainText = s.invEdit ? String(params[pKey]) : pKey;
        topLbl = s.invEdit ? `${pKey} · EDIT` : 'PARAM';
        subUnit = s.invEdit ? '▲▼ · OK SAVE' : 'OK EDIT · M EXIT';
      } else {
        const amps = hz > 0.1 ? 1.1 + hz * 0.045 : 0;
        const volts = Math.round((hz / Math.max(1, params.P1082 || 50)) * 230);
        const tg = o?.invTargetHz ?? 0;
        const vals = [hz.toFixed(2), String(volts), amps.toFixed(2), '325', tg.toFixed(2)];
        const units = ['Hz', 'V', 'A', 'V DC', 'SET Hz'];
        mainText = vals[di % 5];
        subUnit = units[di % 5];
        const dirMark = o?.run ? (o?.invRev ? ' ◀REV' : ' ▶') : '';
        topLbl = o?.noJumper
          ? 'NO 12-14!'
          : o?.noload
            ? 'A922'
            : s.invHand
              ? `HAND ✋${dirMark}`
              : params.P0700 === 0
                ? 'CMD OFF'
                : params.P0700 === 1
                  ? `BOP${dirMark}`
                  : params.P1000 === 1
                    ? `DI·MOP${dirMark}`
                    : params.P1000 === 2
                      ? `AI1 ${(hasAi ? o.invAinVolts! : 0).toFixed(1)}V${dirMark}`
                      : `SPD OFF${dirMark}`;
      }

      return (
        PANEL_K.p_inv.d(lod) +
        (o && o.on
          ? `<g transform="scale(${f})" pointer-events="none">` +
            `<rect x="212" y="548" width="478" height="194" rx="6" fill="#b9c7a4"/>` +
            `<rect x="772" y="556" width="22" height="22" rx="4" fill="${statusLed}"/>` +
            `<text x="668" y="690" style="text-anchor:end;direction:ltr;font:700 108px monospace;fill:#1d241b">${mainText}</text>` +
            `<text x="232" y="590" style="text-anchor:start;direction:ltr;font:700 30px monospace;fill:#1d241b">${topLbl}</text>` +
            `<text x="668" y="728" style="text-anchor:end;direction:ltr;font:700 26px monospace;fill:#1d241b">${subUnit}</text>` +
            '</g>'
          : '') +
        // Full interactive Siemens V20 BOP buttons + clickable LCD (opens close-up BOP screen)
        `<g transform="scale(${f})">` +
        `<rect data-invb="ZOOM" x="212" y="548" width="478" height="194" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="O" x="196" y="833" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="I" x="330" y="833" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="M" x="462" y="833" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="OK" x="596" y="836" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="UP" x="727" y="600" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="DN" x="726" y="758" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
        `<rect data-invb="HAND" x="488" y="944" width="194" height="54" rx="12" fill="${s.invHand ? '#38bdf8' : '#ffffff'}" fill-opacity="${s.invHand ? '0.26' : '0.08'}" stroke="${s.invHand ? '#38bdf8' : '#94a3b8'}" stroke-opacity="${s.invHand ? '0.9' : '0.45'}" stroke-width="3" style="cursor:pointer"/>` +
        `</g>`
      );
    }),
    n: 'إنفرتر Siemens SINAMICS V20',
    job: 'إنفرتر 1 فاز 230V (L1/L2) يخرج 3 فاز متغير التردد (U/V/W) للموتور. التحكم: 8=DI1 تشغيل أمامي، 9=DI2 تشغيل عكسي، 13=+24V، 14↔12 كومن، 1=+10V، 2=AI1 سرعة 0–10V، 5=0V.',
  },
  p_psu: {
    ...wrapPanelPart('p_psu', (s, o) => psuFaceSvg(Boolean(o.on), s.label || 'PSU', !o.on)),
    n: 'باور سبلاي 24V DC · Mean Well 120W',
    job: 'مصدر تغذية 24V DC 5A (دخل 220V AC على L و N تحت، وخرج 24V DC على +V و -V فوق لتغذية الـ PLC والـ HMI والسويتش والريليهات والحساسات).',
    c: () => [
      ['-V', '-V#2'],
      ['+V', '+V#2'],
    ],
  },
  p_sk: {
    ...wrapPanelPart('p_sk', (_s, o, _rot, lod) =>
      PANEL_K.p_sk.d(lod) +
      (o.on
        ? '<rect x="74" y="10" width="38" height="16" rx="4" fill="#14532d" stroke="#4ade80" stroke-width="1"/>' +
          '<circle cx="82" cy="18" r="3" fill="#4ade80"/>' +
          '<text x="98" y="21" style="font:800 8px \'IBM Plex Mono\',sans-serif;fill:#bbf7d0;text-anchor:middle;direction:ltr">220V</text>'
        : '<rect x="74" y="10" width="38" height="16" rx="4" fill="#1e293b" stroke="#475569" stroke-width="0.9"/>' +
          '<circle cx="82" cy="18" r="3" fill="#475569"/>' +
          '<text x="98" y="21" style="font:800 8px \'IBM Plex Mono\',sans-serif;fill:#94a3b8;text-anchor:middle;direction:ltr">OFF</text>'),
    ),
    n: 'بريزة خدمة 220V (DIN)',
    job: 'بريزة 220V AC (فازة على L + نيوترال على N) للاستخدام العام والاختبار — لا تعمل على 24V DC.',
  },
  p_sw: {
    ...wrapPanelPart('p_sw', (_s, o) =>
      swFaceSvg({ powered: Boolean(o.on), ports: o.swPorts || [] }),
    ),
    n: 'سويتش شبكة إيثرنت صناعي 5 منافذ (PROFINET)',
    job: 'سويتش إيثرنت صناعي 5 منافذ (LAN 1–5) بتغذية 24V DC لربط الـ PLC بشاشة الـ HMI والأجهزة.',
  },
  p_plc: {
    ...wrapPanelPart('p_plc', (s, o) => {
      const powered = Boolean(o.on);
      const di = WS_DI_BITS.map((b, idx) =>
        powered &&
        (o.diBits ? Boolean(o.diBits[b]) : idx === 0 ? Boolean(o.i0) : idx === 1 ? Boolean(o.i1) : false),
      );
      const dq = WS_DQ_BITS.map((b, idx) =>
        powered &&
        (o.dqBits ? Boolean(o.dqBits[b]) : idx === 0 ? Boolean(s.q0) : idx === 1 ? Boolean(s.q1) : false),
      );
      const cfg = s.plc;
      const forceActive = Boolean(
        cfg &&
          (Object.keys(cfg.forceI || {}).length > 0 ||
            Object.keys(cfg.forceQ || {}).length > 0 ||
            (cfg.forceAqVolts !== null && cfg.forceAqVolts !== undefined)),
      );
      return plcFaceSvg({
        label: s.label || 'PLC1',
        powered,
        run: cfg ? cfg.cpuMode === 'RUN' && cfg.mcInserted !== false : powered,
        error: Boolean(o.plcFault),
        maint: Boolean(o.plcFault || forceActive),
        di,
        dq,
        aqOn: Boolean((o.aqVolts ?? 0) > 0.05),
        p1Link: Boolean(powered && o.p1Link),
        p1RxTx: Boolean(powered && o.netActive),
        p2Link: Boolean(powered && o.p2Link),
        doorsOpen: true,
        withExpansion: false,
        mcInserted: cfg ? cfg.mcInserted !== false : true,
        sb1232Installed: cfg ? cfg.sbInserted !== false : true,
        showBusPort: (o.smCount ?? 0) === 0,
      });
    }),
    n: 'PLC · Siemens S7-1200 CPU 1215C',
    w: 1002,
    h: 645,
    job: 'وحدة PLC سيمنس CPU 1215C مستقلة: 16 مدخل 24V DC + 11 مخرج + أنالوج + منفذين شبكة PROFINET (P1R / P2R) للربط مع شاشة HMI.',
    t: (PANEL_K.p_plc.t as TerminalDef[]).filter((pin) => pin[1] < 1002),
    c: (s) => {
      const qb = s.plcQBits || { 'Q0.0': Boolean(s.q0), 'Q0.1': Boolean(s.q1) };
      const links: Array<[string, string]> = [];
      WS_DQ_BITS.forEach((bit, idx) => {
        if (qb[bit]) {
          // Q0.0..Q0.4 feed from 1L, Q0.5..Q1.1 feed from 2L, X19 SB output Q1.2 feeds from onboard +24V L+o
          links.push([idx < 5 ? '1L' : idx < 10 ? '2L' : 'L+o', bit]);
        }
      });
      return links;
    },
  },
  p_sm1221: {
    n: 'SM 1221 DC · وحدة توسعة مداخل 24VDC',
    w: 298,
    h: 645,
    job: 'وحدة توسعة مداخل ديجيتال 24V DC (DI a: I2.0–I2.7 و DI b: I3.0–I3.7 + مداخل إضافية I4.0–I4.7) — كل المسامير مفعّلة مع الأسلاك واللادر.',
    category: 'panel',
    t: [
      ['I4.0', 52.0, 36.0, null, 'I4.0', -1],
      ['I4.1', 81.5, 36.0, null, 'I4.1', -1],
      ['1M', 111.0, 36.0, null, '1M', -1],
      ['I2.0', 140.5, 36.0, null, 'I2.0', -1],
      ['I2.1', 170.0, 36.0, null, 'I2.1', -1],
      ['I2.2', 199.5, 36.0, null, 'I2.2', -1],
      ['I2.3', 229.0, 36.0, null, 'I2.3', -1],
      ['I4.2', 66.5, 93.0, null, 'I4.2', -1],
      ['I4.3', 96.0, 93.0, null, 'I4.3', -1],
      ['2M', 125.5, 93.0, null, '2M', -1],
      ['I2.4', 155.0, 93.0, null, 'I2.4', -1],
      ['I2.5', 184.5, 93.0, null, 'I2.5', -1],
      ['I2.6', 214.0, 93.0, null, 'I2.6', -1],
      ['I2.7', 243.5, 93.0, null, 'I2.7', -1],
      ['I4.4', 66.5, 551.0, null, 'I4.4', 1],
      ['I4.5', 96.0, 551.0, null, 'I4.5', 1],
      ['3M', 125.5, 551.0, null, '3M', 1],
      ['I3.0', 155.0, 551.0, null, 'I3.0', 1],
      ['I3.1', 184.5, 551.0, null, 'I3.1', 1],
      ['I3.2', 214.0, 551.0, null, 'I3.2', 1],
      ['I3.3', 243.5, 551.0, null, 'I3.3', 1],
      ['I4.6', 52.0, 608.0, null, 'I4.6', 1],
      ['I4.7', 81.5, 608.0, null, 'I4.7', 1],
      ['4M', 111.0, 608.0, null, '4M', 1],
      ['I3.4', 140.5, 608.0, null, 'I3.4', 1],
      ['I3.5', 170.0, 608.0, null, 'I3.5', 1],
      ['I3.6', 199.5, 608.0, null, 'I3.6', 1],
      ['I3.7', 229.0, 608.0, null, 'I3.7', 1],
    ],
    d: (_s, o) =>
      `<g transform="translate(-1002 0)">${sm1221ExpansionSvg(Boolean(o.on), o.smDiBits || [], Boolean(o.smDocked))}</g>`,
  },
  p_hmi: {
    n: 'شاشة سيمنس HMI · KTP700 Basic (PROFINET)',
    w: 320,
    h: 244,
    job: 'شاشة تاتش سيمنس KTP700 Basic بـ 8 أزرار (F1–F8) وتغذية 24V DC ومنفذ PROFINET (LAN): تتربط بالـ PLC مباشرة أو عبر السويتش وتتحكم في اللادر (HMI_1–HMI_8 و HMI_SP و MW0–MW7) وتعرض حالة المخارج والمداخل لايف.',
    category: 'panel',
    t: [
      ['L+', 84, 240, '#ef4444', '+24V', 1],
      ['M', 120, 240, '#38bdf8', '0V', 1],
      ['LAN', 228, 240, '#22c55e', 'PROFINET', 1],
    ],
    d: (s, o) => {
      const screen = o.on ? renderKtp400CanvasScreenSvg(s, o, 41.6, 43.4, 237.5, 132.2) : '';
      return (
        `<rect x="4" y="6" width="320" height="236" rx="10" fill="#000" opacity=".35"/>` +
        `<image href="${PART_PHOTOS.ktp}" x="0" y="0" width="320" height="236" preserveAspectRatio="none"/>` +
        screen +
        // Bottom rear terminal strip hint (24V + PROFINET RJ45)
        `<rect x="64" y="228" width="76" height="16" rx="3" fill="#0f172a" stroke="#334155" stroke-width="1"/>` +
        `<rect x="200" y="228" width="56" height="16" rx="3" fill="#052e16" stroke="#22c55e" stroke-width="1"/>` +
        `<text x="228" y="239" style="font:700 8.5px 'IBM Plex Mono',sans-serif;fill:#86efac;text-anchor:middle;direction:ltr">LAN</text>`
      );
    },
  },
  p_x1: {
    n: 'شريط روزتات توزيع كبير (X1)',
    w: PANEL_K.p_x1.w,
    h: PANEL_K.p_x1.h,
    job: 'شريط روزتات تجميع وتوزيع سلوك متعددة لتنظيم أي دايرة كهرباء أو تحكم.',
    category: 'panel',
    t: PANEL_K.p_x1.t as TerminalDef[],
    d: () => {
      const slotS = (sx: number, sy: number, r: number, ang: number, bright = false) => {
        const rad = (ang * Math.PI) / 180;
        const dx = Math.cos(rad) * r * 0.72;
        const dy = Math.sin(rad) * r * 0.72;
        return (
          `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${bright ? '#eef2f6' : '#cbd5e1'}" stroke="#334155" stroke-width="0.9"/>` +
          `<path d="M${(sx - dx).toFixed(2)} ${(sy - dy).toFixed(2)}L${(sx + dx).toFixed(2)} ${(sy + dy).toFixed(2)}" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>`
        );
      };
      const TL = PANEL_K.p_x1.t;
      const bridgePairs: Array<[string, string]> = [
        ['N1', 'N1#2'],
        ['+24', '+24#2'],
        ['024', '024#2'],
      ];
      const bridged = new Set<number>();
      const spans: Array<[number, number]> = [];
      bridgePairs.forEach(([aName, bName]) => {
        const a = TL.findIndex((q) => q[0] === aName);
        const b = TL.findIndex((q) => q[0] === bName);
        if (a < 0 || b < 0) return;
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        for (let k = lo; k <= hi; k++) bridged.add(k);
        spans.push([lo, hi]);
      });

      let svg = R(0, 22, PANEL_K.p_x1.w, 26, 'url(#metal)', 'stroke="#64748b" stroke-width=".6"', 2);
      TL.forEach((q, i) => {
        const l = q[4] || q[0];
        const x = i * 34;
        const cx = x + 17;
        const pe = /^PE/.test(l);
        const ang = (i * 47 + 22) % 180;
        if (pe) {
          svg +=
            `<rect x="${x + 1}" y="1" width="16" height="68" rx="2" fill="#16a34a" stroke="#14532d" stroke-width=".8"/>` +
            `<rect x="${x + 17}" y="1" width="15.5" height="68" rx="2" fill="#eab308" stroke="#713f12" stroke-width=".8"/>` +
            `<circle cx="${cx}" cy="13.5" r="7.2" fill="#0b0f14" stroke="#1f2937" stroke-width=".8"/>` +
            slotS(cx, 13.5, 4.6, ang) +
            `<rect x="${x + 3}" y="26" width="28" height="18" rx="1.5" fill="#1b222c" stroke="#374151" stroke-width=".7"/>` +
            `<rect x="${x + 7}" y="28" width="20" height="14" rx="1" fill="#b45309" opacity=".35"/>` +
            slotS(cx, 35, 5.2, (i * 29 + 55) % 180, true) +
            `<rect x="${x + 6}" y="51" width="22" height="17" rx="2" fill="#111827" stroke="#374151" stroke-width=".7"/>` +
            `<rect x="${x + 8}" y="56" width="18" height="12" rx="1" fill="#070a0f"/>`;
          return;
        }
        svg +=
          `<rect x="${x + 1}" y="1" width="31.5" height="68" rx="2" fill="#8f97a3" stroke="#3f4752" stroke-width=".8"/>` +
          `<rect x="${x + 31.2}" y="1.5" width="2.2" height="67" rx=".8" fill="#5b636e"/>` +
          `<rect x="${x + 2.5}" y="3" width="28" height="21" rx="1.5" fill="#9ca4b0" stroke="#64748b" stroke-width=".6"/>` +
          `<circle cx="${cx}" cy="13.5" r="7.2" fill="#0b0f14" stroke="#334155" stroke-width=".8"/>` +
          slotS(cx, 13.5, 4.6, ang) +
          `<rect x="${x + 1}" y="25.5" width="31.5" height="19" fill="#232a35" stroke="#475569" stroke-width=".6"/>` +
          `<rect x="${x + 3}" y="27.5" width="27.5" height="15" rx="1" fill="#141920"/>` +
          (bridged.has(i)
            ? ''
            : `<rect x="${x + 9}" y="30" width="16" height="10" rx="1.5" fill="#334155" stroke="#1e293b" stroke-width=".6"/>` +
              `<circle cx="${cx}" cy="35" r="3.4" fill="#090d12" stroke="#64748b" stroke-width=".6"/>`) +
          `<rect x="${x + 2.5}" y="46" width="28" height="6" rx="1" fill="#939ba7"/>` +
          `<rect x="${x + 6}" y="51" width="22" height="17" rx="2" fill="#171d25" stroke="#475569" stroke-width=".7"/>` +
          `<rect x="${x + 8}" y="56" width="18" height="12" rx="1" fill="#090c10"/>`;
      });
      spans.forEach(([lo, hi]) => {
        const xs = lo * 34 + 9;
        const xe = hi * 34 + 25;
        svg +=
          `<rect x="${xs}" y="31" width="${xe - xs}" height="8" rx="1.8" fill="#d4dbe3" stroke="#475569" stroke-width=".8"/>` +
          `<line x1="${xs + 2}" y1="32.3" x2="${xe - 2}" y2="32.3" stroke="#ffffff" stroke-width=".9" opacity=".7"/>`;
        for (let k = lo; k <= hi; k++) {
          svg += slotS(k * 34 + 17, 35, 5.2, (k * 53 + 35) % 180, true);
        }
      });
      return svg;
    },
  },
  p_x2: {
    n: 'شريط روزتات توزيع صغير (X2)',
    w: PANEL_K.p_x2.w,
    h: PANEL_K.p_x2.h,
    job: 'شريط روزتات توزيع مضغوط: أول 5 أطراف (+24V) مربوطين بكوبري داخلي، وآخر 5 أطراف (L1) مربوطين بكوبري داخلي، والطرف الأوسط PE.',
    category: 'panel',
    t: PANEL_K.p_x2.t.map((q, i) => [
      q[0],
      +(i * 12.7 + 6.35).toFixed(1),
      120,
      q[3] ?? null,
      q[4] ?? q[0],
      1,
    ]) as TerminalDef[],
    c: () => [
      ['+24', '+24#2'],
      ['+24#2', '+24#3'],
      ['+24#3', '+24#4'],
      ['+24#4', '+24#5'],
      ['L1', 'L1#2'],
      ['L1#2', 'L1#3'],
      ['L1#3', 'L1#4'],
      ['L1#4', 'L1#5'],
    ],
    d: () => {
      const slotS = (sx: number, sy: number, r: number, ang: number, bright = false) => {
        const rad = (ang * Math.PI) / 180;
        const dx = Math.cos(rad) * r * 0.72;
        const dy = Math.sin(rad) * r * 0.72;
        return (
          `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${bright ? '#eef2f6' : '#cbd5e1'}" stroke="#334155" stroke-width="0.6"/>` +
          `<path d="M${(sx - dx).toFixed(2)} ${(sy - dy).toFixed(2)}L${(sx + dx).toFixed(2)} ${(sy + dy).toFixed(2)}" stroke="#1e293b" stroke-width="0.95" stroke-linecap="round"/>`
        );
      };
      const TL = PANEL_K.p_x2.t;
      const pitch = 12.7;
      let svg = R(0, 53, 140, 24, 'url(#metal)', 'stroke="#64748b" stroke-width=".6"', 2);
      TL.forEach((q, i) => {
        const l = q[4] || q[0];
        const x = i * pitch;
        const cx = x + pitch / 2;
        const pe = /^PE/.test(l);
        if (pe) {
          svg +=
            `<rect x="${x + 0.3}" y="0" width="6" height="130" rx="1.2" fill="#16a34a" stroke="#14532d" stroke-width=".6"/>` +
            `<rect x="${x + 6.3}" y="0" width="6" height="130" rx="1.2" fill="#eab308" stroke="#713f12" stroke-width=".6"/>` +
            `<rect x="${x + 2}" y="3" width="8.6" height="15" rx="1.5" fill="#111827"/>` +
            `<rect x="${x + 2}" y="112" width="8.6" height="15" rx="1.5" fill="#111827"/>` +
            `<circle cx="${cx}" cy="36" r="3.9" fill="#0b0f14"/>` +
            slotS(cx, 36, 2.4, (i * 47 + 22) % 180) +
            `<circle cx="${cx}" cy="94" r="3.9" fill="#0b0f14"/>` +
            slotS(cx, 94, 2.4, (i * 71 + 108) % 180) +
            `<rect x="${x + 1}" y="55" width="10.6" height="20" rx="1" fill="#1b222c"/>` +
            slotS(cx, 65, 3.1, 55, true);
          return;
        }
        svg +=
          `<rect x="${x + 0.3}" y="0" width="12" height="130" rx="1.4" fill="#8f97a3" stroke="#3f4752" stroke-width=".6"/>` +
          `<rect x="${x + 11.4}" y="0.5" width="1.2" height="129" fill="#5b636e"/>` +
          `<rect x="${x + 2}" y="3" width="8.6" height="15" rx="1.5" fill="#171d25"/>` +
          `<rect x="${x + 2}" y="112" width="8.6" height="15" rx="1.5" fill="#171d25"/>` +
          `<rect x="${x + 1}" y="20" width="10.5" height="32" rx="1" fill="#9ca4b0"/>` +
          `<rect x="${x + 1}" y="78" width="10.5" height="32" rx="1" fill="#939ba7"/>` +
          `<circle cx="${cx}" cy="36" r="3.9" fill="#0b0f14"/>` +
          slotS(cx, 36, 2.4, (i * 47 + 22) % 180) +
          `<circle cx="${cx}" cy="94" r="3.9" fill="#0b0f14"/>` +
          slotS(cx, 94, 2.4, (i * 71 + 108) % 180) +
          `<rect x="${x + 0.4}" y="54" width="12" height="22" fill="#141920"/>`;
      });
      (
        [
          [0, 4],
          [6, 10],
        ] as const
      ).forEach(([lo, hi]) => {
        const xs = lo * pitch + 2.5;
        const xe = hi * pitch + 10.2;
        svg += `<rect x="${xs}" y="61.5" width="${xe - xs}" height="7" rx="1.2" fill="#d4dbe3" stroke="#475569" stroke-width=".6"/>`;
        for (let k = lo; k <= hi; k++) {
          svg += slotS(k * pitch + pitch / 2, 65, 3.2, (k * 53 + 35) % 180, true);
        }
      });
      return svg;
    },
  },
};

export const WORKSHOP_WIRES = [
  ['تلقائي', ''],
  ['أحمر L1', '#ef4444'],
  ['أصفر L2', '#facc15'],
  ['أزرق L3', '#3b82f6'],
  ['سماوي N', '#38bdf8'],
  ['برتقالي +24', '#fb923c'],
  ['رمادي', '#94a3b8'],
  ['أخضر LAN', '#22c55e'],
] as const;

export const PANEL_DEVICE_KEYS = new Set<DeviceType>([
  'p_f',
  'p_k1',
  'p_k220',
  'p_r',
  'p_inv',
  'p_psu',
  'p_sk',
  'p_sw',
  'p_plc',
  'p_sm1221',
  'p_hmi',
  'p_x1',
  'p_x2',
]);
