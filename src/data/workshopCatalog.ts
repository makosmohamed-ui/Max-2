import { fuseFaceSvg } from './fuseFaceSvg';
import { PANEL_K } from './panelData';
import { plcFaceSvg } from './plcFaceSvg';
import { psuFaceSvg } from './psuFaceSvg';
import { rslFaceSvg } from './rslFaceSvg';
import { swFaceSvg } from './swFaceSvg';
import type {
  DeviceSpec,
  DeviceType,
  PlcInputBit,
  PlcOutputBit,
  TerminalDef,
} from '../types/workshop';

const WS_DI_BITS: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5',
];

const WS_DQ_BITS: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1',
];

export const WORKSHOP_SVG_DEFS = `<defs>
  <linearGradient id="plastic" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4f6f7"/><stop offset="1" stop-color="#b6c0c6"/></linearGradient>
  <linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4b5563"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
  <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f1f5f9"/><stop offset=".5" stop-color="#94a3b8"/><stop offset="1" stop-color="#dbe3ea"/></linearGradient>
  <radialGradient id="redg" cx=".35" cy=".3"><stop stop-color="#fb7185"/><stop offset="1" stop-color="#b91c1c"/></radialGradient>
</defs>`;

const T = (x: number, y: number, t: string, z = 13, c = '') =>
  `<text x="${x}" y="${y}" class="${c}" style="font-size:${z}px">${t}</text>`;
const R = (x: number, y: number, w: number, h: number, f: string, e = '', r = 6) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const C = (x: number, y: number, r: number, f: string, e = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const glow = (c: string) => `style="filter:drop-shadow(0 0 14px ${c})"`;
const screw = (x: number, y: number, r = 6) =>
  C(x, y, r, 'url(#metal)', 'stroke="#64748b"') +
  `<path d="M${x - r * 0.6} ${y + r * 0.4}l${r * 1.2} ${-r * 0.8}" stroke="#334155" stroke-width="1.6"/>`;
const led = (x: number, y: number, on: boolean, c = '#4ade80', r = 5) =>
  C(x, y, r, on ? c : '#1f2937', on ? glow(c) : '');
const body = (x: number, y: number, w: number, h: number, f = 'url(#plastic)') =>
  R(x + 5, y + 7, w, h, '#000', 'opacity=".35"') +
  R(x, y, w, h, f, 'stroke="#64748b"') +
  R(x + 3, y + 3, w - 6, 6, '#fff', 'opacity=".2"', 3);
const lamp = (x: number, y: number, on: boolean, c = '#a3ff4a') =>
  R(x - 6, y - 5, 12, 10, on ? c : '#14201a', on ? glow(c) : '', 2);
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

const brk = (w: number, n: number, name: string, on: boolean) => {
  let o = body(0, 0, w, 130, 'url(#plastic)');
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n;
    o +=
      R(x - 13, 24, 26, 24, '#e2e8f0', 'stroke="#94a3b8"', 2) +
      R(x - 9, 53, 18, 8, on ? '#16a34a' : '#dc2626', '', 2) +
      R(x - 7, 66, 14, 34, '#cbd5e1');
  }
  return o + R(8, on ? 66 : 84, w - 16, 16, '#1f2937') + T(w / 2, 41, name, 13, 'k l') + T(w / 2, 115, on ? 'I - ON' : 'O - OFF', 10, 'k l');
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
  T(40, 82, tag, 11, 'k l');

const wrapPanelPart = (key: keyof typeof PANEL_K, extraD?: DeviceSpec['d']): DeviceSpec => {
  const p = PANEL_K[key];
  return {
    n: p.n,
    w: p.w,
    h: p.h,
    job: p.job,
    category: 'panel',
    t: p.t as TerminalDef[],
    d: extraD ?? ((_s, _o, _rot, lod) => p.d(lod)),
  };
};

export const WORKSHOP_CATALOG: Record<DeviceType, DeviceSpec> = {
  src: {
    n: 'مصدر 3 فاز + نيوترال',
    w: 160,
    h: 80,
    category: 'classic',
    job: 'منبع الكهربا الرئيسي (L1 / L2 / L3 = 400V 3~، ومع N = 230V).',
    t: row(['L1', 'L2', 'L3', 'N'], 80, 160, ['#ef4444', '#facc15', '#3b82f6', '#7dd3fc']),
    d: () =>
      body(0, 0, 160, 80) +
      R(30, 10, 100, 22, '#1f2937') +
      T(80, 26, '3~ 400V + N', 12, 'l') +
      ['L1', 'L2', 'L3', 'N'].map((t, i) => T(20 + i * 40, 52, t, 12, 'k l')).join(''),
  },
  q1: {
    n: 'قاطع 2 قطب C6',
    w: 80,
    h: 130,
    category: 'classic',
    job: 'بيفصل ويحمي دايرة 220 فولت.',
    tap: 'on',
    t: [...row(['1', '3'], 0, 80), ...row(['2', '4'], 130, 80)],
    c: (s) => (s.on ? [['1', '2'], ['3', '4']] : []),
    d: (s) => brk(80, 2, 'C6', Boolean(s.on)),
  },
  q3: {
    n: 'قاطع 3 قطب C16',
    w: 120,
    h: 130,
    category: 'classic',
    job: 'بيفصل ويحمي دايرة القوى 3 فاز.',
    tap: 'on',
    t: [...row(['1', '3', '5'], 0, 120), ...row(['2', '4', '6'], 130, 120)],
    c: (s) => (s.on ? [['1', '2'], ['3', '4'], ['5', '6']] : []),
    d: (s) => brk(120, 3, 'C16', Boolean(s.on)),
  },
  go: {
    n: 'زرار ستارت أخضر NO',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'بيقفل الدايرة طول ما إنت دايس.',
    hold: 'p',
    t: [['3', 40, 0], ['4', 40, 90]],
    c: (s) => (s.p ? [['3', '4']] : []),
    d: (s) =>
      btnBody(
        C(40, 42, 28, 'url(#metal)') +
          C(40, 42, s.p ? 18 : 22, '#16a34a', s.p ? glow('#22c55e') : '') +
          T(40, 47, 'I', 14, 'l'),
        'NO',
      ),
  },
  stp: {
    n: 'زرار ستوب أحمر NC',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'بيفتح الدايرة طول ما إنت دايس.',
    hold: 'p',
    t: [['1', 40, 0], ['2', 40, 90]],
    c: (s) => (s.p ? [] : [['1', '2']]),
    d: (s) =>
      btnBody(
        C(40, 42, 28, 'url(#metal)') +
          C(40, 42, s.p ? 18 : 22, 'url(#redg)') +
          T(40, 47, 'O', 14, 'l'),
        'NC',
      ),
  },
  es: {
    n: 'طوارئ NC',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'بيفتح الدايرة ويفضل مقفول لحد ما تفكّه.',
    tap: 'p',
    t: [['1', 40, 0], ['2', 40, 90]],
    c: (s) => (s.p ? [] : [['1', '2']]),
    d: (s) => btnBody(mush(40, 40, 21, Boolean(s.p)), 'NC'),
  },
  sw: {
    n: 'سلكتور وضعين NO',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'بيقفل ويفضل على وضعه.',
    tap: 'p',
    t: [['3', 40, 0], ['4', 40, 90]],
    c: (s) => (s.p ? [['3', '4']] : []),
    d: (s) => btnBody(selector(40, 42, 25, s.p ? 2 : 0), '0 - 1'),
  },

  // NEW COMPONENT 1: 3-Phase Thermal Overload Relay
  ol: {
    n: 'أوفرلود حراري 3 فاز · Thermal Overload',
    w: 150,
    h: 145,
    category: 'new',
    job: 'حماية الموتور من زيادة التيار: بيمرّر 3 فاز (L1-T1, L2-T2, L3-T3) وفيه نقطة 95-96 NC بتفصل الكونتاكتور لو عمل Trip (دوس عليه في وضع التشغيل لتجربة Trip / Reset) ونقطة 97-98 NO للمبة العطل.',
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
        body(0, 0, 150, 145, 'url(#dark)') +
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

  // NEW COMPONENT 2: On-Delay Timer Relay (24V DC)
  tmr: {
    n: 'تايمر تشغيل متأخر 24V · On-Delay Timer',
    w: 110,
    h: 140,
    category: 'new',
    job: 'لما ملفه (A1-A2) ياخد 24V بيبدأ يعد 3 ثواني، وبعدها بيقفل نقطة 15-18 (NO) ويفتح نقطة 15-16 (NC).',
    t: [...row(['A1', 'A2'], 0, 110), ...row(['15', '16', '18'], 140, 110)],
    c: (s) => [s.timed ? ['15', '18'] : ['15', '16']],
    coil: ['A1', 'A2'],
    d: (s, o) => {
      const timed = Boolean(s.timed);
      const timing = Boolean(o.timing);
      const rem = o.rem ?? 0;
      return (
        body(8, 0, 94, 140, 'url(#dark)') +
        R(16, 18, 78, 22, '#0f172a', '', 3) +
        T(55, 33, 'ON-DELAY 3s', 10, 'l') +
        C(55, 72, 22, '#e2e8f0', 'stroke="#64748b" stroke-width="2"') +
        `<path d="M55 72l12-12" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>` +
        led(28, 108, Boolean(s.k), '#22c55e', 4.5) +
        T(38, 111, 'U', 9, 'l') +
        led(64, 108, timed || timing, timed ? '#ef4444' : '#f59e0b', 4.5) +
        T(84, 111, timing ? `${rem.toFixed(1)}s` : timed ? 'ON' : 'R', 9, 'l')
      );
    },
  },
  mot: {
    n: 'موتور 3 فاز',
    w: 150,
    h: 170,
    category: 'classic',
    job: 'يلف لما U و V و W ياخدوا تلات فازات مختلفة.',
    t: row(['U', 'V', 'W'], 0, 150),
    d: (_s, o, rotAngle = 0) =>
      R(10, 0, 130, 44, 'url(#metal)', 'stroke="#475569"') +
      R(20, 48, 110, 115, '#15803d', 'stroke="#4ade80" stroke-width="2"', 16) +
      [0, 1, 2, 3, 4, 5, 6].map((i) => R(26, 56 + i * 15, 98, 6, '#166534')).join('') +
      C(75, 106, 40, '#14532d', 'stroke="#86efac"') +
      `<g transform="rotate(${o.run ? rotAngle : 0} 75 106)">` +
      [0, 60, 120, 180, 240, 300]
        .map((a) => `<rect x="70" y="72" width="10" height="30" rx="4" fill="#bbf7d0" transform="rotate(${a} 75 106)"/>`)
        .join('') +
      '</g>' +
      C(75, 106, 9, 'url(#metal)'),
  },
  hg: {
    n: 'لمبة خضرا 24V',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'تنوّر لما طرفيها ياخدوا 24V.',
    t: [['X1', 40, 0], ['X2', 40, 90]],
    d: (_s, o) =>
      btnBody(
        C(40, 42, 28, 'url(#metal)') +
          C(40, 42, 21, '#22c55e', o.on ? glow('#22c55e') : 'opacity=".28"') +
          C(33, 35, 5, '#fff', 'opacity=".6"'),
        '24V',
      ),
  },
  hr: {
    n: 'لمبة حمرا 24V',
    w: 80,
    h: 90,
    category: 'classic',
    job: 'تنوّر لما طرفيها ياخدوا 24V.',
    t: [['X1', 40, 0], ['X2', 40, 90]],
    d: (_s, o) =>
      btnBody(
        C(40, 42, 28, 'url(#metal)') +
          C(40, 42, 21, '#ef4444', o.on ? glow('#ef4444') : 'opacity=".28"') +
          C(33, 35, 5, '#fff', 'opacity=".6"'),
        '24V',
      ),
  },
  bk: {
    n: 'فلاشر برتقالي 24V',
    w: 90,
    h: 90,
    category: 'classic',
    job: 'لمبة تنبيه زي اللي فوق الستيشن.',
    t: [['+', 22, 90], ['−', 68, 90]],
    d: (_s, o) => R(5, 56, 80, 34, '#1f2937') + beacon(45, 70, 80, Boolean(o.on)),
  },

  // Panel-grade v41 devices (used in EX.pan and panel library tab)
  p_f: {
    ...wrapPanelPart('p_f', (s) => fuseFaceSvg(s.label || 'F1', Boolean(s.trip))),
    tap: 'trip',
    c: (s) => (s.trip ? [] : [['1', '2']]),
  },
  p_k1: {
    ...wrapPanelPart('p_k1', (s, _o, _rot, lod) =>
      PANEL_K.p_k1.d(lod) +
      (s.k
        ? '<rect x="62" y="112" width="62" height="34" rx="2" fill="#4a2c24"/><rect x="65" y="115" width="56" height="28" rx="2" fill="#e5561f"/><circle cx="164" cy="64" r="4" fill="#4ade80"/>'
        : '<circle cx="164" cy="64" r="4" fill="#334155"/>'),
    ),
    coil: ['A1', 'A2'],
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
    coil: ['A1', 'A2'],
    c: (s) => [s.k ? ['11', '14'] : ['11', '12']],
  },
  p_inv: wrapPanelPart('p_inv', (_s, o, _rot, lod) => {
    const f = 280 / 900;
    const hasAi = o?.invAinVolts !== null && o?.invAinVolts !== undefined;
    const statusLed = o?.fault ? '#ef4444' : o?.run ? '#4ade80' : '#f59e0b';
    return (
      PANEL_K.p_inv.d(lod) +
      (o && o.on
        ? `<g transform="scale(${f})" pointer-events="none">` +
          `<rect x="212" y="548" width="478" height="194" rx="6" fill="#b9c7a4"/>` +
          `<rect x="772" y="556" width="22" height="22" rx="4" fill="${statusLed}"/>` +
          `<text x="668" y="690" style="text-anchor:end;direction:ltr;font:700 112px monospace;fill:#1d241b">${o.fault || (o.hz || 0).toFixed(2)}</text>` +
          `<text x="232" y="590" style="text-anchor:start;direction:ltr;font:700 30px monospace;fill:#1d241b">${o.noload ? 'A922' : hasAi ? `AI1 ${o.invAinVolts!.toFixed(1)}V` : 'AUTO'}${o.run ? ' ▶' : ''}</text>` +
          (o.fault ? '' : '<text x="668" y="728" style="text-anchor:end;direction:ltr;font:700 28px monospace;fill:#1d241b">Hz</text>') +
          '</g>'
        : '')
    );
  }),
  p_psu: {
    ...wrapPanelPart('p_psu', (s, o) => psuFaceSvg(Boolean(o.on), s.label || 'G-1')),
    c: () => [
      ['-V', '-V#2'],
      ['+V', '+V#2'],
    ],
  },
  p_sk: wrapPanelPart('p_sk'),
  p_sw: wrapPanelPart('p_sw', (_s, o) => swFaceSvg({ powered: Boolean(o.on) })),
  p_plc: {
    ...wrapPanelPart('p_plc', (s, o) => {
      const di = WS_DI_BITS.map((b, idx) =>
        o.diBits ? Boolean(o.diBits[b]) : idx === 0 ? Boolean(o.i0) : idx === 1 ? Boolean(o.i1) : false,
      );
      const dq = WS_DQ_BITS.map((b, idx) =>
        o.dqBits ? Boolean(o.dqBits[b]) : idx === 0 ? Boolean(s.q0) : idx === 1 ? Boolean(s.q1) : false,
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
        powered: Boolean(o.on),
        run: cfg ? cfg.cpuMode === 'RUN' && cfg.mcInserted !== false : Boolean(o.on),
        error: Boolean(o.plcFault),
        maint: Boolean(o.plcFault || forceActive),
        di,
        dq,
        aqOn: Boolean((o.aqVolts ?? 0) > 0.05),
        doorsOpen: true,
        mcInserted: cfg ? cfg.mcInserted !== false : true,
        sb1232Installed: cfg ? cfg.sbInserted !== false : true,
      });
    }),
    c: (s) => {
      const qb = s.plcQBits || { 'Q0.0': Boolean(s.q0), 'Q0.1': Boolean(s.q1) };
      const links: Array<[string, string]> = [];
      WS_DQ_BITS.forEach((bit, idx) => {
        if (qb[bit]) {
          links.push([idx < 5 ? '1L' : '2L', bit]);
        }
      });
      return links;
    },
  },
  p_x1: {
    n: PANEL_K.p_x1.n,
    w: PANEL_K.p_x1.w,
    h: PANEL_K.p_x1.h,
    job: PANEL_K.p_x1.job,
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
    n: PANEL_K.p_x2.n,
    w: PANEL_K.p_x2.w,
    h: PANEL_K.p_x2.h,
    job: PANEL_K.p_x2.job,
    category: 'panel',
    t: PANEL_K.p_x2.t as TerminalDef[],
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
  ['أحمر', '#ef4444'],
  ['أصفر', '#facc15'],
  ['أزرق', '#3b82f6'],
  ['أسود', '#94a3b8'],
  ['أخضر/أرضي', '#84cc16'],
  ['برتقالي', '#fb923c'],
] as const;

export const PANEL_DEVICE_KEYS = new Set<DeviceType>([
  'p_f',
  'p_k1',
  'p_r',
  'p_inv',
  'p_psu',
  'p_sk',
  'p_sw',
  'p_plc',
  'p_x1',
  'p_x2',
]);
