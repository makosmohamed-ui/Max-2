import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Cable,
  Copy,
  Cpu,
  Download,
  FolderOpen,
  Gauge,
  Hand,
  Info,
  Layers,
  Maximize2,
  Menu,
  Monitor,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Square,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PART_PHOTOS } from '../assets/mediaMap';
import { V20_FACE_SVG } from '../data/v20FaceSvg';
import {
  PANEL_DEVICE_KEYS,
  WORKSHOP_CATALOG,
  WORKSHOP_SVG_DEFS,
  WORKSHOP_WIRES,
} from '../data/workshopCatalog';
import { industrialAudio } from '../engine/industrialAudio';
import { WorkshopHmiModal } from './WorkshopHmiModal';
import {
  buildPreset,
  createInitialWorkshopState,
  findDevice,
  findDockedRackPlc,
  findDockSnapCandidate,
  getDefaultWorkshopPlcConfig,
  getDefaultWorkshopV20Params,
  getDeviceScale,
  getDockedSmChain,
  isEthPinRef,
  type DockSnapCandidate,
  measureWorkshopProbes,
  nearTerminal,
  NET_COLORS,
  restoreWorkshop,
  roundWirePath,
  routeCustomWire,
  routePanelWire,
  routeSmartWires,
  runWorkshopSim,
  snapWorkshop,
  STORAGE_AUTO,
  STORAGE_PROJECTS,
  terminalPos,
  WORKSHOP_V20_DEFAULT_RESET,
  WORKSHOP_V20_PARAM_INFO,
  WORKSHOP_V20_PARAM_LIST,
} from '../engine/workshopSolver';
import type {
  DeviceType,
  WireGauge,
  WorkshopDevice,
  WorkshopPlcConfig,
  WorkshopPresetKey,
  WorkshopState,
  WorkshopToolMode,
  WorkshopWire,
} from '../types/workshop';

const S71200Modal = lazy(() =>
  import('./S71200Modal').then((m) => ({ default: m.S71200Modal })),
);

interface WiringWorkshopProps {
  onBackHome: () => void;
  initialPreset?: WorkshopPresetKey;
}

interface CamBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type LibraryCategory = 'power' | 'control' | 'panel';

const POWER_KEYS: DeviceType[] = ['src', 'q1', 'q3', 'gv2', 'p_k220', 'km220', 'ol', 'mot', 'mot6', 'p_inv', 'p_psu', 'p_f', 'p_sk', 'tb'];
const CONTROL_KEYS: DeviceType[] = ['go', 'stp', 'es', 'sw', 'sel3', 'pot', 'prox', 'tmr', 'hg', 'hr', 'bk', 'p_k1', 'p_k220', 'p_r'];
const PANEL_LIB_KEYS: DeviceType[] = ['p_plc', 'p_sm1221', 'p_hmi', 'p_sw', 'p_inv', 'p_psu', 'p_k1', 'p_k220', 'p_r', 'p_f', 'p_x1', 'p_x2'];

const PRESET_CARDS: Array<{
  key: WorkshopPresetKey;
  title: string;
  desc: string;
  accent: string;
}> = [
  {
    key: 'inv',
    title: 'إنفرتر V20 + مقاومة سرعة',
    desc: 'تشغيل إنفرتر سيمنس حقيقي + بوتنشوميتر 0–10V + موتور 3 فاز',
    accent: 'border-[#e59a4b]/45 bg-[#e59a4b]/10 text-[#f3ba78]',
  },
  {
    key: 'dol',
    title: 'تشغيل وإيقاف موتور (DOL)',
    desc: 'قاطع 3 فاز + كونتاكتور 220V + لاتش ذاتي + أوفرلود + لمبات بيان',
    accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  },
  {
    key: 'rev',
    title: 'عكس حركة موتور (يمين / شمال)',
    desc: 'كونتاكتورين بقلب فازتين + إنترلوك كهربي متقاطع 21-22',
    accent: 'border-sky-500/40 bg-sky-500/10 text-sky-200',
  },
  {
    key: 'car',
    title: 'دائرة تحكم 24V بالريليه والكونتاكتور',
    desc: 'باور سبلاي 24V + طوارئ + كونتاكتور + ريليه + إنفرتر V20 + تنبيه',
    accent: 'border-indigo-400/40 bg-indigo-500/10 text-indigo-200',
  },
  {
    key: 'plc',
    title: 'تجربة PLC S7-1200 + وحدة توسعة SM 1221',
    desc: 'وحدة PLC مستقلة + وحدة توسعة مداخل مستقلة + باور 24V ومفاتيح ولمبة',
    accent: 'border-amber-400/50 bg-amber-500/12 text-amber-100',
  },
];

const esc = (t: string) =>
  String(t).replace(/[&<>"]/g, (m) => `&#${m.charCodeAt(0)};`);

/** Scopes locally declared SVG <defs> IDs so hidden sidebars or multiple identical devices never break url(#id) gradients */
function scopeSvgDefs(svg: string, prefix: string): string {
  const localIds = new Set<string>();
  const idRe = /\bid="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = idRe.exec(svg)) !== null) {
    localIds.add(m[1]);
  }
  if (localIds.size === 0) return svg;
  let out = svg;
  localIds.forEach((id) => {
    const scoped = `${prefix}${id}`;
    out = out
      .replaceAll(`id="${id}"`, `id="${scoped}"`)
      .replaceAll(`url(#${id})`, `url(#${scoped})`);
  });
  return out;
}

/** Boosts saturation & brightness of a wire's hex color so live/selected wires glow vividly in their own color */
function intensifyWireColor(hex: string, boost = 0.32): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  const nextS = s > 0.02 ? Math.min(1, s + boost * 0.65) : s;
  const minL = boost >= 0.25 ? 0.44 : 0.28;
  const nextL = Math.min(0.76, Math.max(minL, l + (1 - l) * boost * 0.58));
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let ro: number;
  let go: number;
  let bo: number;
  if (nextS === 0) {
    ro = go = bo = nextL;
  } else {
    const q = nextL < 0.5 ? nextL * (1 + nextS) : nextL + nextS - nextL * nextS;
    const p = 2 * nextL - q;
    ro = hue2rgb(p, q, h + 1 / 3);
    go = hue2rgb(p, q, h);
    bo = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(255, v * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(ro)}${toHex(go)}${toHex(bo)}`;
}

const fer = (x: number, y: number, d: number, c: string) =>
  `<g pointer-events="none"><rect x="${x - 3.2}" y="${d > 0 ? y : y - 11}" width="6.4" height="11" rx="1.6" fill="${c}" stroke="#050a14" stroke-opacity=".75" stroke-width=".8"/><rect x="${x - 2.4}" y="${d > 0 ? y - 2.4 : y - 1.2}" width="4.8" height="3.6" rx=".8" fill="#d1d5db" stroke="#6b7280" stroke-width=".5"/></g>`;

/** Sleek compact RJ45 modular plug + strain-relief boot (fits cleanly inside smart router stub) */
const rj45Plug = (x: number, y: number, d: number, active: boolean, jacketCol: string) => {
  const down = d >= 0;
  const headY = down ? y - 3 : y - 8;
  const bodyY = down ? y + 5 : y - 15;
  const bootY = down ? y + 14 : y - 21;
  const ledY = down ? y + 9.5 : y - 10.5;
  const pinY = down ? y - 2 : y - 7;
  return (
    `<g pointer-events="none">` +
    // Shielded metal RJ45 connector nose + gold pins
    `<rect x="${x - 5.5}" y="${headY}" width="11" height="9" rx="1.5" fill="#e2e8f0" stroke="#334155" stroke-width=".9"/>` +
    `<rect x="${x - 3.6}" y="${pinY}" width="1.2" height="3.6" rx=".3" fill="#eab308"/>` +
    `<rect x="${x - 1.5}" y="${pinY}" width="1.2" height="3.6" rx=".3" fill="#eab308"/>` +
    `<rect x="${x + 0.6}" y="${pinY}" width="1.2" height="3.6" rx=".3" fill="#eab308"/>` +
    `<rect x="${x + 2.7}" y="${pinY}" width="1.2" height="3.6" rx=".3" fill="#eab308"/>` +
    // Molded RJ45 housing with live Link/Act LEDs
    `<rect x="${x - 6.6}" y="${bodyY}" width="13.2" height="9.5" rx="2" fill="#1e293b" stroke="${active ? '#4ade80' : '#64748b'}" stroke-width="1"/>` +
    `<rect x="${x - 4.4}" y="${bodyY + 1.4}" width="8.8" height="1.8" rx=".6" fill="${jacketCol}"/>` +
    `<circle cx="${x - 3}" cy="${ledY}" r="1.7" fill="${active ? '#4ade80' : '#475569'}"${active ? ' style="filter:drop-shadow(0 0 3px #4ade80)"' : ''}/>` +
    `<circle cx="${x + 3}" cy="${ledY}" r="1.5" fill="${active ? '#facc15' : '#475569'}"/>` +
    // Compact strain-relief boot gripping the white Cat6 jacket
    `<rect x="${x - 4.2}" y="${bootY}" width="8.4" height="7" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width=".85"/>` +
    `<line x1="${x - 3.4}" y1="${bootY + 3.5}" x2="${x + 3.4}" y2="${bootY + 3.5}" stroke="#64748b" stroke-width=".9"/>` +
    `</g>`
  );
};

const sleeves = (
  t: string,
  x1: number,
  y1: number,
  d1: number,
  x2: number,
  y2: number,
  d2: number,
) =>
  [
    [x1, y1 + d1 * (16 + (Math.round(x1 / 12) % 2) * 12)],
    [x2, y2 + d2 * (16 + (Math.round(x2 / 12) % 2) * 12)],
  ]
    .map((a) => {
      const w = Math.max(18, t.length * 6.2 + 8);
      return `<g pointer-events="none"><rect x="${a[0] - w / 2}" y="${a[1] - 6.5}" width="${w}" height="13" rx="2.5" fill="#fefce8" stroke="#475569" stroke-width=".9"/><text x="${a[0]}" y="${a[1] + 3.4}" style="font:700 9px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#0f172a;direction:ltr">${esc(t)}</text></g>`;
    })
    .join('');

function computeFitCam(cList: WorkshopDevice[], pan: boolean): CamBox {
  if (!cList.length) return { x: -30, y: -30, w: 940, h: 920 };
  const m = pan ? 280 : 60;
  const x = Math.min(...cList.map((c) => c.x)) - 55 - (pan ? m : 20);
  const y = Math.min(...cList.map((c) => c.y)) - 65;
  const X =
    Math.max(...cList.map((c) => c.x + WORKSHOP_CATALOG[c.k].w * getDeviceScale(c))) +
    55 +
    (pan ? m : 20);
  const Y =
    Math.max(...cList.map((c) => c.y + WORKSHOP_CATALOG[c.k].h * getDeviceScale(c))) +
    75 +
    (pan ? 180 : 20);
  return { x, y, w: Math.max(420, X - x), h: Math.max(420, Y - y) };
}

function safeStore(k: string, v?: string): string | boolean | null {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
    return true;
  } catch {
    return null;
  }
}

export const WiringWorkshop: React.FC<WiringWorkshopProps> = ({
  onBackHome,
  initialPreset,
}) => {
  const [ws, setWs] = useState<WorkshopState>(() => {
    const base = createInitialWorkshopState();
    if (initialPreset) {
      const p = buildPreset(initialPreset);
      return {
        ...base,
        c: p.c,
        w: p.w,
        pan: p.pan,
        id: p.c.length + 1,
      };
    }
    const saved = safeStore(STORAGE_AUTO);
    if (typeof saved === 'string' && saved.trim()) {
      try {
        const restored = restoreWorkshop(saved, base);
        const isLegacyDefaultPlc =
          !restored.pan &&
          restored.c.length === 11 &&
          restored.w.length === 27 &&
          restored.c.some((d) => d.k === 'p_plc') &&
          !restored.c.some((d) => d.k === 'p_inv');
        if (restored.c.length > 0 && !isLegacyDefaultPlc) return restored;
      } catch {
        // Fallback to inverter workbench preset
      }
    }
    const preset = buildPreset('inv');
    return {
      ...base,
      c: preset.c,
      w: preset.w,
      pan: preset.pan,
      id: preset.c.length + 1,
    };
  });

  const [cam, setCam] = useState<CamBox>(() => computeFitCam(ws.c, ws.pan));
  const [modal, setModal] = useState<'none' | 'add' | 'menu' | 'info' | 'rename' | 'wireLabel'>('none');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1100 && !initialPreset : false,
  );
  const [libTab, setLibTab] = useState<LibraryCategory>('power');
  const [libSearch, setLibSearch] = useState('');
  const [hoverTerm, setHoverTerm] = useState<string | null>(null);
  const [hoverPt, setHoverPt] = useState<{ x: number; y: number } | null>(null);
  const [wireWaypoints, setWireWaypoints] = useState<Array<[number, number]>>([]);
  const [movingWireIdx, setMovingWireIdx] = useState<number | null>(null);
  const [movingWireWpIdx, setMovingWireWpIdx] = useState<number | null>(null);
  const [dockPreview, setDockPreview] = useState<DockSnapCandidate | null>(null);
  const [activeProbeSlot, setActiveProbeSlot] = useState<'A' | 'B'>('A');
  const [soundOn, setSoundOn] = useState<boolean>(() => industrialAudio.isEnabled());

  const [infoDevId, setInfoDevId] = useState<number | null>(null);
  const [plcModalDevId, setPlcModalDevId] = useState<number | null>(null);
  const [hmiModalDevId, setHmiModalDevId] = useState<number | null>(null);
  const [v20ModalDevId, setV20ModalDevId] = useState<number | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [wireLabelInput, setWireLabelInput] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectMsg, setProjectMsg] = useState('');
  const [savedNames, setSavedNames] = useState<string[]>(() => {
    try {
      return Object.keys(JSON.parse((safeStore(STORAGE_PROJECTS) as string) || '{}'));
    } catch {
      return [];
    }
  });

  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wsRef = useRef(ws);
  wsRef.current = ws;
  const wireWaypointsRef = useRef(wireWaypoints);
  wireWaypointsRef.current = wireWaypoints;

  const prevTripRef = useRef<string>('');
  const prevBeepKeyRef = useRef<string>('');
  const prevVoltAlarmKeyRef = useRef<string>('');

  const ptsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    multi?: boolean;
    before?: string;
    t?: string;
    invb?: string;
    c?: number;
    w?: number;
    wpIdx?: number;
    movingWire?: boolean;
    wireMoved?: boolean;
    x: number;
    y: number;
    ox?: number;
    oy?: number;
    rz?: number;
    origW?: number;
    origH?: number;
    moved: boolean;
    held?: boolean;
    wire?: boolean;
    timer?: number;
    dockChain?: Array<{ id: number; dx: number; dy: number }>;
    dockSnapped?: boolean;
  } | null>(null);

  const autoSave = useCallback((state: WorkshopState) => {
    safeStore(STORAGE_AUTO, snapWorkshop(state));
  }, []);

  const pushHist = useCallback((state: WorkshopState): WorkshopState => {
    const nextHist = [...state.hist, snapWorkshop(state)];
    if (nextHist.length > 60) nextHist.shift();
    return { ...state, hist: nextHist, redo: [] };
  }, []);

  // Safe cleanup if window loses focus mid-gesture (prevents stuck drag or held buttons)
  const resetActiveGesture = useCallback(() => {
    if (gestureRef.current?.timer) window.clearTimeout(gestureRef.current.timer);
    ptsRef.current.clear();
    gestureRef.current = null;
    setMovingWireIdx(null);
    setMovingWireWpIdx(null);
    setDockPreview(null);
    setWs((prev) => {
      const hasHeld = prev.c.some((d) => WORKSHOP_CATALOG[d.k].hold && d.s.p);
      if (!prev.drag && !prev.tgt && !hasHeld) return prev;
      return {
        ...prev,
        drag: null,
        tgt: null,
        c: hasHeld
          ? prev.c.map((dev) =>
              WORKSHOP_CATALOG[dev.k].hold ? { ...dev, s: { ...dev.s, p: false } } : dev,
            )
          : prev.c,
      };
    });
  }, []);

  // Always clear draft waypoints whenever no starting terminal is active
  useEffect(() => {
    if (!ws.sel) {
      setWireWaypoints([]);
      setHoverPt(null);
    }
  }, [ws.sel]);

  // Keyboard helpers: Esc cancels active draft wire & path, Backspace undoes last waypoint
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!wsRef.current.sel) return;
      if (e.key === 'Escape') {
        setWireWaypoints([]);
        setHoverPt(null);
        setWs((prev) => ({ ...prev, sel: null, carry: null, msg: '' }));
      } else if (e.key === 'Backspace' && wireWaypointsRef.current.length > 0) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        setWireWaypoints((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    window.addEventListener('blur', resetActiveGesture);
    return () => {
      window.removeEventListener('blur', resetActiveGesture);
      industrialAudio.stopMotor();
    };
  }, [resetActiveGesture]);

  // Simulation tick when energized — skips state updates when the circuit is completely steady
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const clockStep = isMobile ? 160 : 80;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setWs((prev) => {
        if (!prev.run) return prev;
        const nextSim = runWorkshopSim(prev, clockStep / 1000);
        const runningMot = nextSim.c.find(
          (d) => (d.k === 'mot' || d.k === 'mot6') && nextSim.out[d.i]?.run,
        );
        const activeInv = nextSim.c.find((d) => d.k === 'p_inv' && (nextSim.out[d.i]?.hz ?? 0) > 0.1);

        let changed = Boolean(runningMot);
        if (!changed) {
          for (let idx = 0; idx < nextSim.c.length; idx++) {
            const nd = nextSim.c[idx];
            const pd = prev.c[idx];
            if (!pd || nd.i !== pd.i) {
              changed = true;
              break;
            }
            if (nd.k === 'p_inv' && (nd.s.invHz ?? 0) !== (pd.s.invHz ?? 0)) {
              changed = true;
              break;
            }
            if (
              nd.k === 'tmr' &&
              ((nd.s.elapsed ?? 0) !== (pd.s.elapsed ?? 0) || Boolean(nd.s.timed) !== Boolean(pd.s.timed))
            ) {
              changed = true;
              break;
            }
            if (nd.k === 'p_plc') {
              const prevQ = JSON.stringify([pd.s.plcQBits, pd.s.plcAqVolts, pd.s.plcLadderState]);
              const nextQ = JSON.stringify([nd.s.plcQBits, nd.s.plcAqVolts, nd.s.plcLadderState]);
              if (prevQ !== nextQ) {
                changed = true;
                break;
              }
            }
            if (Boolean(nd.s.k) !== Boolean(pd.s.k) || Boolean(nd.s.trip) !== Boolean(pd.s.trip)) {
              changed = true;
              break;
            }
          }
        }
        if (!changed) return prev;

        const speedRatio = activeInv ? Math.max(0.12, Math.min(1.4, (nextSim.out[activeInv.i]?.hz ?? 50) / 50)) : 1;
        const magDeg = Math.round(24 * speedRatio);
        return {
          ...nextSim,
          a: runningMot ? (prev.a + magDeg) % 360 : prev.a,
        };
      });
    }, clockStep);
    return () => window.clearInterval(id);
  }, []);

  const simWs = useMemo(() => runWorkshopSim(ws), [ws]);

  // Play breaker trip audio when an upstream breaker/fuse trips on short circuit
  useEffect(() => {
    const msg = simWs.shortTripMsg || '';
    if (msg && msg !== prevTripRef.current) {
      industrialAudio.playContactor(false);
    }
    prevTripRef.current = msg;
  }, [simWs.shortTripMsg]);

  // Play unmistakable industrial alarm when 220V/380V hits a 24V/220V device (or soft chime on wrong voltage)
  useEffect(() => {
    const alarms = simWs.voltageAlarms || [];
    const key = simWs.run
      ? alarms.map((a) => `${a.devId}:${a.severity}:${a.code}:${a.shortTag}`).join('|')
      : '';
    if (key && key !== prevVoltAlarmKeyRef.current) {
      if (alarms.some((a) => a.severity === 'danger')) {
        industrialAudio.playOvervoltageAlarm();
      } else {
        industrialAudio.playWarningTone();
      }
    }
    prevVoltAlarmKeyRef.current = key;
  }, [simWs.run, simWs.voltageAlarms]);

  // Continuous realistic 3-phase induction motor hum + cooling fan sound while any motor is running
  useEffect(() => {
    if (!soundOn || !simWs.run || simWs.short) {
      industrialAudio.setMotorHz(0, true, false);
      return;
    }
    const runningMots = simWs.c.filter(
      (d) => (d.k === 'mot' || d.k === 'mot6') && Boolean(simWs.out[d.i]?.run),
    );
    if (runningMots.length === 0) {
      industrialAudio.setMotorHz(0, true, false);
      return;
    }
    const vfdDriven = runningMots.some((m) => {
      const pins = m.k === 'mot6' ? ['U1', 'V1', 'W1', 'U2', 'V2', 'W2'] : ['U', 'V', 'W'];
      return pins.some((p) => (simWs.nodeVolt?.[`${m.i}:${p}`] || '').includes('VFD'));
    });
    const activeInv = vfdDriven
      ? simWs.c.find((d) => d.k === 'p_inv' && (simWs.out[d.i]?.hz ?? 0) > 0.3)
      : undefined;
    if (activeInv) {
      industrialAudio.setMotorHz(simWs.out[activeInv.i]?.hz ?? 50, false, true);
    } else {
      industrialAudio.setMotorHz(50, false, false);
    }
  }, [soundOn, simWs.run, simWs.short, simWs.c, simWs.out, simWs.nodeVolt]);

  // Live Digital Multimeter measurement
  const meterMode = simWs.meterMode || 'v';
  const toolMode: WorkshopToolMode = simWs.toolMode || 'interact';
  const meterReading = useMemo(
    () => measureWorkshopProbes(simWs, simWs.meterA, simWs.meterB, meterMode),
    [simWs, meterMode],
  );

  useEffect(() => {
    if (toolMode === 'meter' && meterReading.beep && simWs.meterA && simWs.meterB) {
      const key = `${simWs.meterA}|${simWs.meterB}|${meterMode}`;
      if (key !== prevBeepKeyRef.current) {
        industrialAudio.playContinuityBeep();
        prevBeepKeyRef.current = key;
      }
    } else {
      prevBeepKeyRef.current = '';
    }
  }, [toolMode, meterReading.beep, simWs.meterA, simWs.meterB, meterMode]);

  const toSvgPt = useCallback((clientX: number, clientY: number) => {
    const svgEl = svgRef.current;
    if (!svgEl) return { x: 0, y: 0 };
    const ctm = svgEl.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }, []);

  const wzoom = useCallback((factor: number, centerPt?: { x: number; y: number }) => {
    setCam((prev) => {
      const p = centerPt ?? { x: prev.x + prev.w / 2, y: prev.y + prev.h / 2 };
      const w = Math.min(3800, Math.max(240, prev.w * factor));
      const k = w / prev.w;
      return {
        x: p.x - (p.x - prev.x) * k,
        y: p.y - (p.y - prev.y) * k,
        w,
        h: prev.h * k,
      };
    });
  }, []);

  const wfit = useCallback((cList?: WorkshopDevice[], panFlag?: boolean) => {
    const targetC = cList ?? wsRef.current.c;
    const targetPan = panFlag ?? wsRef.current.pan;
    setCam(computeFitCam(targetC, targetPan));
  }, []);

  const undo = () => {
    setWs((prev) => {
      if (!prev.hist.length) return prev;
      const hist = [...prev.hist];
      const snapshot = hist.pop()!;
      const redo = [...prev.redo, snapWorkshop(prev)];
      const restored = runWorkshopSim(restoreWorkshop(snapshot, { ...prev, hist, redo }));
      autoSave(restored);
      return restored;
    });
  };

  const redo = () => {
    setWs((prev) => {
      if (!prev.redo.length) return prev;
      const rArr = [...prev.redo];
      const snapshot = rArr.pop()!;
      const hist = [...prev.hist, snapWorkshop(prev)];
      const restored = runWorkshopSim(restoreWorkshop(snapshot, { ...prev, hist, redo: rArr }));
      autoSave(restored);
      return restored;
    });
  };

  const toggleRun = () => {
    industrialAudio.unlock();
    industrialAudio.playSwitchSnap();
    setWs((prev) =>
      runWorkshopSim({
        ...prev,
        run: !prev.run,
        sel: null,
        pick: null,
        shortTripMsg: '',
        msg: '',
      }),
    );
  };

  const setToolMode = (mode: WorkshopToolMode) => {
    industrialAudio.unlock();
    industrialAudio.playButtonClick();
    setWs((prev) => ({
      ...prev,
      toolMode: mode,
      sel: null,
      pick: null,
      msg:
        mode === 'wire'
          ? 'وضع التسليك: اسحب أو دوس على مسمارين لمد السلك بدون ما الأجهزة تتحرك.'
          : mode === 'meter'
            ? 'وضع الأفوميتر: دوس على مسمار للطرف الأحمر (+)، والتاني للأسود (COM).'
            : '',
    }));
  };

  const loadPreset = (key: WorkshopPresetKey) => {
    industrialAudio.unlock();
    const preset = buildPreset(key);
    setWs((prev) => {
      const hist = [...prev.hist, snapWorkshop(prev)];
      const next = runWorkshopSim({
        ...prev,
        hist,
        redo: [],
        c: preset.c,
        w: preset.w,
        pan: preset.pan,
        id: preset.c.length + 1,
        sel: null,
        pick: null,
        selc: null,
        meterA: null,
        meterB: null,
        run: false,
        shortTripMsg: '',
        msg: '',
      });
      autoSave(next);
      return next;
    });
    wfit(preset.c, preset.pan);
    setModal('none');
  };

  const addDevice = (k: DeviceType) => {
    industrialAudio.unlock();
    industrialAudio.playButtonClick();
    const spec = WORKSHOP_CATALOG[k];
    setWs((prev) => {
      const withH = pushHist(prev);
      const newId = withH.id;

      // Free placement near viewport center, nudging slightly if another device is on the exact spot
      let baseX = Math.round((cam.x + cam.w / 2 - spec.w / 2) / 10) * 10;
      const baseY = Math.round((cam.y + cam.h / 2 - spec.h / 2) / 10) * 10;
      // Nudge horizontally if another device sits right on that coordinate
      let tries = 0;
      while (
        tries < 10 &&
        withH.c.some((d) => Math.abs(d.x - baseX) < 35 && Math.abs(d.y - baseY) < 35)
      ) {
        baseX += Math.max(70, Math.round((spec.w + 20) / 10) * 10);
        tries++;
      }

      const countOf = (dt: DeviceType) => withH.c.filter((d) => d.k === dt).length + 1;
      const devState =
        k === 'p_r'
          ? { label: `R${countOf('p_r')}` }
          : k === 'p_f'
            ? { label: `F${countOf('p_f')}` }
            : k === 'p_psu'
              ? { label: `PSU${countOf('p_psu')}` }
              : k === 'p_k220'
                ? { label: `KM${countOf('p_k220')}` }
                : k === 'p_k1'
                  ? { label: `K${countOf('p_k1')}` }
                  : k === 'km220'
                    ? { label: `KM${countOf('km220')}` }
                    : k === 'mot' || k === 'mot6'
                      ? { label: `M${withH.c.filter((d) => d.k === 'mot' || d.k === 'mot6').length + 1}` }
                : k === 'gv2'
                  ? { label: `GV${countOf('gv2')}`, on: true }
                  : k === 'q1' || k === 'q3'
                    ? { label: `Q${withH.c.filter((d) => d.k === 'q1' || d.k === 'q3').length + 1}`, on: true }
                    : k === 'pot'
                      ? { label: 'السرعة', potPct: 50 }
                      : k === 'tmr'
                        ? { label: `T${countOf('tmr')}`, delay: 4 }
                        : k === 'tb'
                          ? { label: `X${countOf('tb')}` }
                          : k === 'sel3'
                            ? { label: 'S1', pos3: 0 as const }
                            : k === 'prox'
                              ? { label: `B${countOf('prox')}` }
                              : k === 'p_plc'
                                ? { label: 'PLC1', plc: getDefaultWorkshopPlcConfig() }
                                : k === 'p_sm1221'
                                  ? { label: `SM${countOf('p_sm1221')}` }
                                  : k === 'p_hmi'
                                    ? {
                                        label: `HMI${countOf('p_hmi')}`,
                                        hmiBtns: [false, false, false, false] as [boolean, boolean, boolean, boolean],
                                        hmiSp: 50,
                                      }
                                    : {};

      const next = runWorkshopSim({
        ...withH,
        run: false,
        id: newId + 1,
        selc: newId,
        pick: null,
        c: [...withH.c, { i: newId, k, x: baseX, y: baseY, s: devState }],
      });
      autoSave(next);
      return next;
    });
    setModal('none');
  };

  const handleV20Button = (devId: number, btn: string) => {
    industrialAudio.unlock();
    industrialAudio.playButtonClick();

    if (btn === 'ZOOM') {
      setWs((prev) => ({ ...prev, selc: devId, pick: null }));
      setV20ModalDevId(devId);
      return;
    }

    const dispNames = ['التردد (Hz)', 'جهد الخرج (V)', 'التيار (A)', 'جهد DC Bus (V)', 'التردد المطلوب (SET Hz)'];

    setWs((prev) => {
      const dev = findDevice(prev.c, devId);
      if (!dev) return prev;
      const out = runWorkshopSim(prev).out[devId] || {};
      if (!prev.run) {
        return { ...prev, selc: devId, msg: 'شغّل الكهرباء الأول علشان شاشة الإنفرتر V20 تنوّر وتتفاعل.' };
      }
      if (!out.on) {
        return { ...prev, selc: devId, msg: 'الإنفرتر مش واصل له كهرباء 220V على أطراف L1 و L2.' };
      }
      if (out.fault) {
        return { ...prev, selc: devId, msg: `عطل ${out.fault} على الإنفرتر — راجع توصيل الأسلاك الأول.` };
      }

      let nextMsg = '';
      let shouldSave = false;
      const nextC: WorkshopDevice[] = prev.c.map((d): WorkshopDevice => {
        if (d.i !== devId) return d;
        const params = { ...getDefaultWorkshopV20Params(), ...(d.s.invParams || {}) };
        const hand = Boolean(d.s.invHand);
        const menu = d.s.invMenu || 'disp';
        const pi = d.s.invPi ?? 0;
        const di = d.s.invDi ?? 0;
        const edit = Boolean(d.s.invEdit);
        const isManualCmd = hand || params.P0700 === 1;
        const isManualSpd = hand || params.P1000 === 1;
        const maxHz = Math.max(1, params.P1082 || 50);

        if (btn === 'HAND') {
          const nextHand = !hand;
          const cmdLbl =
            params.P0700 === 1
              ? 'P0700=1 (أزرار BOP)'
              : params.P0700 === 2
                ? 'P0700=2 (أطراف DI1/DI2)'
                : 'P0700=0 (أمر معطّل)';
          const spdLbl =
            params.P1000 === 1
              ? 'P1000=1 (أسهم الشاشة)'
              : params.P1000 === 2
                ? 'P1000=2 (مدخل AI1 0–10V)'
                : 'P1000=0 (سرعة معطّلة)';
          nextMsg = nextHand
            ? 'تحوّل إلى وضع HAND (يدوي) — التشغيل من I/O والسرعة من ▲/▼ فقط (أطراف DI و AI1 معطّلة).'
            : `رجع لوضع AUTO (${cmdLbl} · ${spdLbl}).`;
          shouldSave = true;
          return {
            ...d,
            s: {
              ...d.s,
              invHand: nextHand,
              invBop: nextHand ? Boolean(d.s.invBop) : false,
              invMenu: 'disp',
              invEdit: false,
            },
          };
        }

        if (btn === 'M') {
          if (edit) {
            const pKey = WORKSHOP_V20_PARAM_LIST[pi]?.[0] || 'P0700';
            const backup = d.s.invEditBackup ?? params[pKey];
            nextMsg = `لغيت تعديل ${pKey} (رجعتها ${backup}). دوس M تاني للخروج لشاشة العرض.`;
            return {
              ...d,
              s: { ...d.s, invEdit: false, invParams: { ...params, [pKey]: backup } },
            };
          }
          if (menu === 'disp') {
            const pKey = WORKSHOP_V20_PARAM_LIST[pi]?.[0] || 'P0700';
            const info = WORKSHOP_V20_PARAM_INFO[pKey];
            nextMsg = `قائمة البارامترات: ${pKey} (${info.name}) = ${params[pKey]} — ${info.hint}. قلّب بـ ▲▼ أو دوس OK للتعديل.`;
            return { ...d, s: { ...d.s, invMenu: 'par', invEdit: false } };
          }
          nextMsg = 'خرجت من قائمة البارامترات لشاشة العرض.';
          return { ...d, s: { ...d.s, invMenu: 'disp', invEdit: false } };
        }

        if (btn === 'OK') {
          if (menu === 'disp') {
            const nextDi = (di + 1) % 5;
            nextMsg = `شاشة العرض: ${dispNames[nextDi]} (للدخول للبارامترات دوس M).`;
            return { ...d, s: { ...d.s, invDi: nextDi } };
          }
          const pKey = WORKSHOP_V20_PARAM_LIST[pi]?.[0] || 'P0700';
          const info = WORKSHOP_V20_PARAM_INFO[pKey];
          if (!edit) {
            nextMsg = `تعديل ${pKey} (${info.name}): القيمة ${params[pKey]} — غيّر بـ ▲▼ ثم OK للحفظ (أو M للإلغاء).`;
            return { ...d, s: { ...d.s, invEdit: true, invEditBackup: params[pKey] } };
          }
          shouldSave = true;
          if (pKey === 'P0970' && params.P0970 === 1) {
            nextMsg = 'تمت إعادة ضبط البارامترات للإعداد الافتراضي (P0700=1، P1000=1، P1082=50).';
            return {
              ...d,
              s: {
                ...d.s,
                invEdit: false,
                invHand: false,
                invBop: false,
                invMop: 0,
                invParams: { ...WORKSHOP_V20_DEFAULT_RESET },
              },
            };
          }
          nextMsg = `تم حفظ ${pKey} = ${params[pKey]} (${info.name}).`;
          return {
            ...d,
            s: {
              ...d.s,
              invEdit: false,
              invBop: pKey === 'P0700' && params.P0700 !== 1 && !hand ? false : d.s.invBop,
              invParams: params,
            },
          };
        }

        if (btn === 'I') {
          if (!isManualCmd) {
            nextMsg =
              params.P0700 === 2
                ? 'الإنفرتر مضبوط على P0700=2 (أطراف DI1/DI2): زرار I معطّل. للتشغيل من الشاشة غيّر P0700 إلى 1 أو فعّل HAND.'
                : 'الإنفرتر مضبوط على P0700=0 (أمر التشغيل معطّل): غيّر P0700 إلى 1 للشاشة أو 2 للأطراف.';
            return d;
          }
          nextMsg = 'أمر تشغيل من الشاشة (I).';
          return { ...d, s: { ...d.s, invBop: true } };
        }

        if (btn === 'O') {
          if (!isManualCmd) {
            nextMsg =
              params.P0700 === 2
                ? 'الإنفرتر مضبوط على P0700=2 (أطراف DI1/DI2): الإيقاف من فصل طرف DI1/DI2 أو تحويل الوضع.'
                : 'الإنفرتر مضبوط على P0700=0 (أمر التشغيل معطّل).';
            return d;
          }
          nextMsg = 'أمر إيقاف من الشاشة (O).';
          return { ...d, s: { ...d.s, invBop: false } };
        }

        if (btn === 'UP' || btn === 'DN') {
          const dir = btn === 'UP' ? 1 : -1;
          if (menu === 'par') {
            if (!edit) {
              const nextPi = (pi + dir + WORKSHOP_V20_PARAM_LIST.length) % WORKSHOP_V20_PARAM_LIST.length;
              const pKey = WORKSHOP_V20_PARAM_LIST[nextPi][0];
              const info = WORKSHOP_V20_PARAM_INFO[pKey];
              nextMsg = `${pKey} (${info.name}) = ${params[pKey]} — ${info.hint}. دوس OK للتعديل.`;
              return { ...d, s: { ...d.s, invPi: nextPi } };
            }
            const [pKey, lo, hi] = WORKSHOP_V20_PARAM_LIST[pi] || WORKSHOP_V20_PARAM_LIST[0];
            const info = WORKSHOP_V20_PARAM_INFO[pKey];
            const nextVal = Math.max(lo, Math.min(hi, params[pKey] + dir));
            nextMsg = `تعديل ${pKey} (${info.name}): ${nextVal} — دوس OK للحفظ.`;
            return { ...d, s: { ...d.s, invParams: { ...params, [pKey]: nextVal } } };
          }
          if (!isManualSpd) {
            nextMsg =
              params.P1000 === 2
                ? 'الإنفرتر مضبوط على P1000=2 (مدخل AI1 0–10V): الأسهم معطّلة. للتحكم بالأسهم غيّر P1000 إلى 1 أو فعّل HAND.'
                : 'الإنفرتر مضبوط على P1000=0 (مصدر السرعة معطّل): غيّر P1000 إلى 1 للأسهم أو 2 لـ AI1.';
            return d;
          }
          const curMop = d.s.invMop ?? 30;
          const nextMop = Math.max(0, Math.min(maxHz, +(curMop + dir * 2.5).toFixed(1)));
          nextMsg = `التردد المطلوب من الشاشة: ${nextMop} Hz`;
          shouldSave = true;
          return { ...d, s: { ...d.s, invMop: nextMop } };
        }

        return d;
      });

      const nextState = runWorkshopSim({ ...prev, c: nextC, selc: devId, msg: nextMsg });
      if (shouldSave) autoSave(nextState);
      return nextState;
    });
  };

  const formatEndpoint = useCallback(
    (ref: string | null | undefined) => {
      if (!ref) return '—';
      const [iStr, t] = ref.split(':');
      const dev = findDevice(simWs.c, Number(iStr));
      if (!dev) return ref;
      const spec = WORKSHOP_CATALOG[dev.k];
      const q = spec.t.find((a) => a[0] === t);
      const label = (dev.s.label || spec.n.split(' ·')[0]).slice(0, 12);
      return `${label} · ${q?.[4] || t}`;
    },
    [simWs.c],
  );

  // Build interactive SVG
  const svgMarkup = useMemo(() => {
    const WR = new Set(simWs.w.flatMap((w) => [w[0], w[1]]));
    const lod = cam.w > 980 ? '_s' : '';
    const isWireMode = toolMode === 'wire';
    const isMeterMode = toolMode === 'meter';
    let o = WORKSHOP_SVG_DEFS;

    // Layer 1: Device bodies & labels — outer <g> uses exact same translate+scale(0,0) as Layer 4 terminals (never splits!)
    simWs.c.forEach((c) => {
      const k = WORKSHOP_CATALOG[c.k];
      const sc = getDeviceScale(c);
      const sw = k.w * sc;
      const sh = k.h * sc;
      const vFault = simWs.run ? simWs.out[c.i]?.voltFault : undefined;
      o += `<g transform="translate(${c.x} ${c.y})">`;
      if (vFault) {
        const isDanger = vFault.severity === 'danger';
        const fCol = isDanger ? '#ef4444' : '#f59e0b';
        const fBg = isDanger ? '#7f1d1d' : '#78350f';
        const badgeW = Math.max(118, vFault.tag.length * 6.8 + 20);
        const badgeY = c.s.label ? -72 : -50;
        o += `<rect x="-12" y="-28" width="${sw + 24}" height="${sh + 56}" rx="12" fill="${fCol}" fill-opacity="${isDanger ? '.14' : '.08'}" stroke="${fCol}" stroke-width="${isDanger ? '3.4' : '2.4'}" stroke-dasharray="${isDanger ? '10 5' : '7 5'}" class="${isDanger ? 'hl' : ''}" pointer-events="none"/>`;
        o += `<g pointer-events="none">`;
        o += `<rect x="${sw / 2 - badgeW / 2}" y="${badgeY}" width="${badgeW}" height="22" rx="6" fill="${fBg}" fill-opacity=".96" stroke="${fCol}" stroke-width="1.6"/>`;
        o += `<text x="${sw / 2}" y="${badgeY + 14.5}" style="font-size:11px;font-weight:800;fill:#ffffff;text-anchor:middle">${esc(vFault.tag)}</text>`;
        o += `</g>`;
      }
      if (simWs.selc === c.i) {
        o += `<rect x="-10" y="-26" width="${sw + 20}" height="${sh + 52}" rx="10" fill="#38bdf8" fill-opacity=".04" stroke="#38bdf8" stroke-width="2.4" stroke-dasharray="8 5"/>`;
      }
      if (c.s.label) {
        o += `<rect x="${sw / 2 - Math.max(32, c.s.label.length * 4.6 + 10)}" y="-46" width="${Math.max(64, c.s.label.length * 9.2 + 20)}" height="18" rx="4" fill="#0b111d" fill-opacity=".9" stroke="#334155" stroke-width=".9"/>`;
        o += `<text x="${sw / 2}" y="-33" style="font-size:12px;font-weight:700;fill:#e2e8f0;text-anchor:middle">${esc(c.s.label)}</text>`;
      }
      const rawDevSvg = scopeSvgDefs(k.d(c.s, simWs.out[c.i] || {}, simWs.a, lod), `wd${c.i}_`);
      const devSvg =
        c.k === 'p_hmi'
          ? rawDevSvg.replace(
              `<image href="${PART_PHOTOS.ktp}" x="0" y="0" width="320" height="236" preserveAspectRatio="none"/>`,
              '<use href="#ws_cached_ktp_face"/>',
            )
          : c.k === 'p_plc'
            ? rawDevSvg.replace(
                `<image href="${PART_PHOTOS.plc1215c}" x="0" y="0" width="1002" height="645" preserveAspectRatio="none"/>`,
                '<use href="#ws_cached_plc_face"/>',
              )
            : c.k === 'mot'
              ? rawDevSvg.replace(
                  `<image href="${PART_PHOTOS.motor3ph}" x="14" y="6" width="136" height="174" preserveAspectRatio="xMidYMid meet"/>`,
                  '<use href="#ws_cached_motor_3ph"/>',
                )
              : c.k === 'mot6'
                ? rawDevSvg.replace(
                    `<image href="${PART_PHOTOS.motor3ph}" x="14" y="28" width="136" height="174" preserveAspectRatio="xMidYMid meet"/>`,
                    '<use href="#ws_cached_motor_3ph_6"/>',
                  )
                : rawDevSvg;
      o += `<g${sc === 1 ? '' : ` transform="scale(${sc})"`}><g data-c="${c.i}" class="${isWireMode ? '' : 'ws-dev'}" role="button" tabindex="0" aria-label="${esc(k.n)}">${devSvg}</g></g>`;
      o += '</g>';
    });

    // Layer 3: Smart obstacle-avoiding orthogonal wires & industrial PROFINET RJ45 network cables
    const dangerVoltWireSet = new Set<number>(
      (simWs.voltageAlarms || [])
        .filter((a) => a.severity === 'danger')
        .flatMap((a) => a.wires),
    );
    const smartRouted = routeSmartWires(simWs.c, simWs.w, Boolean(simWs.pan));
    simWs.w.forEach((w, n) => {
      const [x1, y1, d1] = terminalPos(simWs.c, w[0]);
      const [x2, y2, d2] = terminalPos(simWs.c, w[1]);
      const bend = w[5];
      const waypoints = w[6];
      const routed = smartRouted[n];
      const p = routed
        ? routed.path
        : simWs.pan
          ? routePanelWire(simWs.c, n, w)
          : routeCustomWire(x1, y1, d1, x2, y2, d2, (x1 + x2) / 2, (y1 + y2) / 2);
      const isEthCable = isEthPinRef(simWs.c, w[0]) && isEthPinRef(simWs.c, w[1]);
      const rp = roundWirePath(p, isEthCable ? 13 : 10);
      const v = simWs.live?.[w[0] + w[1]];
      const isLive = Boolean(simWs.run && v);
      const isMovingThis = movingWireIdx === n;
      const isPicked = simWs.pick === n;
      const isSelected = isPicked || isMovingThis;
      const isShorted = Boolean(
        !isEthCable &&
          ((simWs.short && simWs.shortWires?.includes(n)) || (simWs.run && dangerVoltWireSet.has(n))),
      );

      if (isEthCable) {
        // Sleek White Cat6 Ethernet / PROFINET Patch Cable + RJ45 Connectors (smart orthogonal routing identical to normal wires)
        const ethCol = !w[2] || w[2] === '#16a34a' ? '#f1f5f9' : w[2];
        const ethTh = 6.0;
        const ethGlow = isSelected
          ? `<path d="${rp}" fill="none" stroke="#38bdf8" stroke-opacity=".34" stroke-width="${ethTh + 12}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>` +
            `<path d="${rp}" fill="none" stroke="#38bdf8" stroke-opacity=".55" stroke-width="${ethTh + 6}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`
          : isLive
            ? `<path d="${rp}" fill="none" stroke="#e2e8f0" stroke-opacity=".22" stroke-width="${ethTh + 9}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`
            : '';
        o +=
          `<g data-w="${n}" class="cursor-pointer">` +
          `<path d="${p}" fill="none" stroke="transparent" stroke-width="16"/>` +
          ethGlow +
          // Crisp dark outer edge so white cable pops cleanly against the dark workbench
          `<path d="${rp}" fill="none" stroke="#050a14" stroke-opacity=".9" stroke-width="${isSelected ? ethTh + 4.8 : ethTh + 2.8}" stroke-linejoin="round" stroke-linecap="round"/>` +
          // Thick round white Cat6 outer jacket
          `<path d="${rp}" fill="none" stroke="${ethCol}" stroke-width="${isSelected ? ethTh + 1.4 : ethTh}" stroke-linejoin="round" stroke-linecap="round"${isSelected ? ' style="filter:drop-shadow(0 0 8px #38bdf8)"' : isLive ? ' style="filter:drop-shadow(0 0 5px rgba(241,245,249,0.45))"' : ''}/>` +
          // Subtle Cat6 jacket shading stripe along cable
          `<path d="${rp}" fill="none" stroke="#94a3b8" stroke-opacity=".35" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" transform="translate(.9 .9)" pointer-events="none"/>` +
          `<path d="${rp}" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" transform="translate(-.8 -.8)" pointer-events="none"/>` +
          // Sleek RJ45 modular plugs at both ends
          rj45Plug(x1, y1, d1, isLive, ethCol) +
          rj45Plug(x2, y2, d2, isLive, ethCol) +
          '</g>' +
          (w[3] ? sleeves(w[3], x1, y1, d1, x2, y2, d2) : '');
      } else {
        const base = w[2] || (v ? NET_COLORS[v] : '#64748b');
        const vividCol = intensifyWireColor(base, isSelected ? 0.36 : 0.16);
        const col = isShorted ? '#ff3b30' : isSelected || isLive ? vividCol : base;

        const explicitGauge = w[4];
        const isPowerAuto =
          !simWs.pan &&
          [w[0], w[1]].some((r) => /^(L\d?|N|U[12]?|V[12]?|W[12]?|T[123]|DC[+-]|PE|L2\/N)$/.test(r.split(':')[1] || ''));
        const th =
          explicitGauge === 'power'
            ? 5.8
            : explicitGauge === 'ctrl'
              ? 3.4
              : simWs.pan
                ? 4
                : isPowerAuto
                  ? 5.5
                  : 3.5;

        // Steady luminous glow when live or tapped/selected
        const glowLayers = isShorted
          ? `<path d="${rp}" fill="none" stroke="#ff3b30" stroke-opacity=".55" stroke-width="${th + 11}" stroke-linejoin="round" stroke-linecap="round" class="hl" pointer-events="none"/>`
          : isSelected
            ? `<path d="${rp}" fill="none" stroke="${col}" stroke-opacity="${isLive ? '.34' : '.26'}" stroke-width="${th + (isLive ? 17 : 14)}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>` +
              `<path d="${rp}" fill="none" stroke="${col}" stroke-opacity="${isLive ? '.62' : '.48'}" stroke-width="${th + (isLive ? 9 : 7)}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`
            : isLive
              ? `<path d="${rp}" fill="none" stroke="${col}" stroke-opacity=".26" stroke-width="${th + 12}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>` +
                `<path d="${rp}" fill="none" stroke="${col}" stroke-opacity=".5" stroke-width="${th + 5.5}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`
              : '';

        const coreStrokeW = isShorted ? th + 2.4 : isSelected ? th + 2.4 : isLive ? th + 0.6 : th;
        const coreFilter =
          isShorted || isSelected || isLive
            ? `style="filter:drop-shadow(0 0 ${isSelected ? 10 : 7}px ${col})"`
            : '';

        o +=
          `<g data-w="${n}" class="cursor-pointer">` +
          `<path d="${p}" fill="none" stroke="transparent" stroke-width="15"/>` +
          glowLayers +
          `<path d="${rp}" fill="none" stroke="#050a14" stroke-opacity=".82" stroke-width="${isSelected ? th + 5.2 : th + 2.4}" stroke-linejoin="round" stroke-linecap="round"/>` +
          `<path d="${rp}" fill="none" stroke="${col}" stroke-width="${coreStrokeW}" stroke-linejoin="round" stroke-linecap="round" ${coreFilter}/>` +
          (isLive || isSelected
            ? `<path d="${rp}" fill="none" stroke="#ffffff" stroke-opacity="${isSelected && isLive ? '.48' : isSelected ? '.36' : '.32'}" stroke-width="${Math.max(1.2, th * 0.28)}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`
            : `<path d="${rp}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1" stroke-linecap="round" transform="translate(-.8 -.8)" pointer-events="none"/>`) +
          fer(x1, y1, d1, col) +
          fer(x2, y2, d2, col) +
          '</g>' +
          (w[3] ? sleeves(w[3], x1, y1, d1, x2, y2, d2) : '');
      }

      const handleCol = isEthCable ? '#f1f5f9' : w[2] || (v ? NET_COLORS[v] : '#38bdf8');
      // Interactive waypoint / bend handles when wire is picked or actively being dragged
      if ((isMovingThis || (isPicked && toolMode === 'interact')) && !isMeterMode) {
        if (waypoints && waypoints.length > 0) {
          waypoints.forEach(([wx, wy], wpIdx) => {
            const activeWp = isMovingThis && movingWireWpIdx === wpIdx;
            o +=
              `<g data-wh="${n}:${wpIdx}" class="ws-term" style="cursor:grab">` +
              `<circle cx="${wx}" cy="${wy}" r="18" fill="transparent"/>` +
              (activeWp
                ? `<circle cx="${wx}" cy="${wy}" r="13" fill="${handleCol}" fill-opacity=".28" stroke="${handleCol}" stroke-width="2"/>`
                : '') +
              `<circle cx="${wx}" cy="${wy}" r="${activeWp ? 7.2 : 6}" fill="${activeWp ? '#f59e0b' : handleCol}" stroke="#090d14" stroke-width="2"/>` +
              `<circle cx="${wx}" cy="${wy}" r="2.2" fill="#ffffff"/>` +
              `</g>`;
          });
        } else {
          const [hx, hy] = bend ? bend : routed ? routed.handle : [(x1 + x2) / 2, (y1 + y2) / 2];
          o +=
            `<g data-wh="${n}" class="ws-term" style="cursor:grab">` +
            `<circle cx="${hx}" cy="${hy}" r="18" fill="transparent"/>` +
            (isMovingThis
              ? `<circle cx="${hx}" cy="${hy}" r="14" fill="${handleCol}" fill-opacity=".24" stroke="${handleCol}" stroke-width="2.2" stroke-dasharray="4 3"/>`
              : '') +
            `<circle cx="${hx}" cy="${hy}" r="${isMovingThis ? 7.5 : 6.5}" fill="${isMovingThis ? '#f59e0b' : handleCol}" stroke="#090d14" stroke-width="2"/>` +
            `<circle cx="${hx}" cy="${hy}" r="2.2" fill="#ffffff"/>` +
            `</g>`;
        }
      }
    });

    // Layer 4: Screw terminals, RJ45 ports, voltage probe badges & multimeter probes (exact same translate+scale(0,0) as Layer 1)
    const activeEthDraft =
      isEthPinRef(simWs.c, simWs.sel) ||
      Boolean(simWs.drag && gestureRef.current?.t && isEthPinRef(simWs.c, gestureRef.current.t));
    simWs.c.forEach((c) => {
      const k = WORKSHOP_CATALOG[c.k];
      const sc = getDeviceScale(c);
      const isPanelPhoto = PANEL_DEVICE_KEYS.has(c.k);
      const hitBoost = sc < 1 ? 1 / sc : 1;
      o += `<g transform="translate(${c.x} ${c.y})${sc === 1 ? '' : ` scale(${sc})`}">`;
      o += k.t
        .map((t) => {
          const r = `${c.i}:${t[0]}`;
          const y = t[2];
          const isSel = simWs.sel === r;
          const isProbeA = isMeterMode && simWs.meterA === r;
          const isProbeB = isMeterMode && simWs.meterB === r;
          const vLabel = simWs.showProbes ? simWs.nodeVolt?.[r] : undefined;
          const vBadge = vLabel
            ? `<g pointer-events="none"><rect x="${t[1] - 29}" y="${y === 0 ? -42 : y + 29}" width="58" height="16" rx="3.5" fill="#0b111e" stroke="#e59a4b" stroke-width="1"/><text x="${t[1]}" y="${y === 0 ? -31 : y + 40}" style="font:700 8px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#fbbf24;direction:ltr">${vLabel}</text></g>`
            : '';

          const probeOverlay = isProbeA
            ? `<g pointer-events="none"><circle cx="${t[1]}" cy="${y}" r="15" fill="#ef4444" fill-opacity=".22" stroke="#ef4444" stroke-width="3"/><circle cx="${t[1] + 13}" cy="${y - 13}" r="7.5" fill="#dc2626" stroke="#fff" stroke-width="1.2"/><text x="${t[1] + 13}" y="${y - 9.5}" style="font:700 10px monospace;fill:#fff;text-anchor:middle">+</text></g>`
            : isProbeB
              ? `<g pointer-events="none"><circle cx="${t[1]}" cy="${y}" r="15" fill="#94a3b8" fill-opacity=".22" stroke="#cbd5e1" stroke-width="3"/><circle cx="${t[1] - 13}" cy="${y - 13}" r="7.5" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.2"/><text x="${t[1] - 13}" y="${y - 9.5}" style="font:700 10px monospace;fill:#fff;text-anchor:middle">−</text></g>`
              : '';

          const isInvDenseCtrl = c.k === 'p_inv' && /^\d+$/.test(t[0]);
          const isPsuDense = c.k === 'p_psu';
          const modeHalo =
            isWireMode || isMeterMode
              ? `<circle cx="${t[1]}" cy="${y}" r="${isPsuDense || isInvDenseCtrl ? 7.2 : 11.5}" fill="none" stroke="${isMeterMode ? '#f59e0b' : '#38bdf8'}" stroke-opacity=".38" stroke-width="1.2" stroke-dasharray="3 3"/>`
              : '';

          if (isPanelPhoto) {
            const isEthPort =
              (c.k === 'p_plc' && (t[0] === 'P1R' || t[0] === 'P2R')) ||
              (c.k === 'p_sw' && /^P[1-5]$/.test(t[0])) ||
              (c.k === 'p_hmi' && t[0] === 'LAN');
            const hidePinText =
              c.k === 'p_plc' ||
              c.k === 'p_sm1221' ||
              c.k === 'p_psu' ||
              (c.k === 'p_sw' && /^P[1-5]$/.test(t[0])) ||
              t[4] === '' ||
              (c.k === 'p_inv' && (t[0] === 'L1' || t[0] === 'L2'));
            const baseHitR = isEthPort
              ? 16
              : isPsuDense
                ? 7.2
                : isInvDenseCtrl
                  ? 7.5
                  : c.k === 'p_inv'
                    ? 12.5
                    : 14;
            const hitR = baseHitR * hitBoost;
            const ringR = isEthPort
              ? WR.has(r)
                ? 9.5
                : 8.5
              : c.k === 'p_plc' || c.k === 'p_sm1221'
                ? WR.has(r)
                  ? 7.8
                  : 7.0
                : c.k === 'p_inv' && (t[0] === 'L1' || t[0] === 'L2')
                  ? 9.5
                  : WR.has(r)
                    ? 6.5
                    : 5.5;
            const ringCol = isEthPort
              ? '#22c55e'
              : (c.k === 'p_inv' && t[0] === 'L1') ||
                  (c.k === 'p_psu' && (t[0] === '+V' || t[0] === '+V#2' || t[0] === 'L')) ||
                  (c.k === 'p_hmi' && t[0] === 'L+')
                ? '#f87171'
                : (c.k === 'p_inv' && t[0] === 'L2') ||
                    (c.k === 'p_psu' && (t[0] === '-V' || t[0] === '-V#2' || t[0] === 'N')) ||
                    (c.k === 'p_hmi' && t[0] === 'M')
                  ? '#38bdf8'
                  : c.k === 'p_psu' && t[0] === 'PE'
                    ? '#4ade80'
                    : '#fde68a';
            const ethPortHint =
              isEthPort && activeEthDraft && !isSel
                ? `<rect x="${t[1] - 12}" y="${y - 10}" width="24" height="20" rx="4" fill="#22c55e" fill-opacity=".22" stroke="#4ade80" stroke-width="2" stroke-dasharray="4 3" pointer-events="none"/>`
                : '';
            return (
              `<g data-t="${r}" class="ws-term">` +
              `<circle cx="${t[1]}" cy="${y}" r="${hitR}" fill="transparent"/>` +
              modeHalo +
              ethPortHint +
              (isEthPort
                ? `<rect x="${t[1] - 9}" y="${y - 7.5}" width="18" height="15" rx="3" fill="${WR.has(r) ? '#16a34a' : '#052e16'}" fill-opacity="${WR.has(r) ? '.24' : '.45'}" stroke="${ringCol}" stroke-width="${WR.has(r) ? '2' : '1.6'}"/>`
                : WR.has(r)
                  ? `<circle cx="${t[1]}" cy="${y}" r="${ringR}" fill="none" stroke="${ringCol}" stroke-width="2.2" stroke-opacity=".95"/>`
                  : `<circle cx="${t[1]}" cy="${y}" r="${ringR}" fill="none" stroke="${ringCol}" stroke-width="1.3" stroke-opacity=".55"/>`) +
              (isSel ? `<circle cx="${t[1]}" cy="${y}" r="${Math.max(11, baseHitR)}" fill="${isEthPort ? '#22c55e' : '#38bdf8'}" fill-opacity=".24" stroke="${isEthPort ? '#4ade80' : '#38bdf8'}" stroke-width="3"/>` : '') +
              (hidePinText ? '' : `<text x="${t[1]}" y="${y ? y + 23 : -13}" class="l" style="font-size:10.5px;font-weight:700">${t[4] ?? t[0]}</text>`) +
              vBadge +
              probeOverlay +
              '</g>'
            );
          }

          return (
            `<g data-t="${r}" class="ws-term">` +
            `<circle cx="${t[1]}" cy="${y}" r="${14 * hitBoost}" fill="transparent"/>` +
            modeHalo +
            `<circle cx="${t[1]}" cy="${y}" r="8.8" fill="${t[3] || 'url(#metal)'}" stroke="#334155" stroke-width="1.5"/>` +
            `<path d="M${t[1] - 4.8} ${y + 2.8}l9.6-5.6" stroke="#1f2937" stroke-width="2"/>` +
            (isSel ? `<circle cx="${t[1]}" cy="${y}" r="14.5" fill="#38bdf8" fill-opacity=".18" stroke="#38bdf8" stroke-width="3.2"/>` : '') +
            `<text x="${t[1]}" y="${t[5] === -1 || y === 0 ? y - 13 : y + 21}" class="l" style="font-size:10.5px;font-weight:700">${t[4] ?? t[0]}</text>` +
            vBadge +
            probeOverlay +
            '</g>'
          );
        })
        .join('');
      o += '</g>';
    });

    // Topmost interactive corner resize handle on selected device
    if (simWs.selc !== null && toolMode === 'interact') {
      const selDev = findDevice(simWs.c, simWs.selc);
      if (selDev) {
        const sk = WORKSHOP_CATALOG[selDev.k];
        const sc = getDeviceScale(selDev);
        const rx = selDev.x + sk.w * sc + 10;
        const ry = selDev.y + sk.h * sc + 26;
        o +=
          `<g data-rz="${selDev.i}" class="ws-term" style="cursor:nwse-resize">` +
          `<circle cx="${rx}" cy="${ry}" r="22" fill="transparent"/>` +
          `<rect x="${rx - 10}" y="${ry - 10}" width="20" height="20" rx="5" fill="#0ea5e9" stroke="#090d14" stroke-width="2.2"/>` +
          `<path d="M${rx - 4} ${ry + 4}L${rx + 4} ${ry - 4}M${rx + 0.5} ${ry + 4}L${rx + 4} ${ry + 4}L${rx + 4} ${ry + 0.5}M${rx - 0.5} ${ry - 4}L${rx - 4} ${ry - 4}L${rx - 4} ${ry - 0.5}" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
          `</g>`;
      }
    }

    // Live custom-path draft wire / PROFINET cable preview when a starting terminal is active (sel)
    if (simWs.sel && !simWs.drag) {
      const [sx, sy] = terminalPos(simWs.c, simWs.sel);
      const isDraftEth = isEthPinRef(simWs.c, simWs.sel);
      const previewCol = isDraftEth
        ? '#f1f5f9'
        : intensifyWireColor(simWs.carry?.[0] || simWs.col || '#38bdf8', 0.25);
      const pts: Array<[number, number]> = [[sx, sy], ...wireWaypoints];
      if (pts.length >= 2) {
        // Ensure draft preview segments are also strictly orthogonal (never diagonal)
        const orthDraft: Array<[number, number]> = [pts[0]];
        for (let idx = 1; idx < pts.length; idx++) {
          const prev = orthDraft[orthDraft.length - 1];
          const cur = pts[idx];
          if (Math.abs(prev[0] - cur[0]) > 1 && Math.abs(prev[1] - cur[1]) > 1) {
            orthDraft.push([cur[0], prev[1]]);
          }
          orthDraft.push(cur);
        }
        const draftPath = orthDraft.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt[0]} ${pt[1]}`).join('');
        const draftRounded = roundWirePath(draftPath, isDraftEth ? 13 : 10);
        o += `<path d="${draftRounded}" fill="none" stroke="${previewCol}" stroke-opacity=".3" stroke-width="${isDraftEth ? 13 : 11}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
        o += `<path d="${draftRounded}" fill="none" stroke="#050a14" stroke-opacity=".82" stroke-width="${isDraftEth ? 8.8 : 6.4}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
        o += `<path d="${draftRounded}" fill="none" stroke="${previewCol}" stroke-width="${isDraftEth ? 5.8 : 4}" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
      }
      // Draw waypoint markers along the draft path
      wireWaypoints.forEach(([wx, wy], idx) => {
        const isLast = idx === wireWaypoints.length - 1;
        o += `<g pointer-events="none">`;
        if (isLast) {
          o += `<circle cx="${wx}" cy="${wy}" r="11" fill="${previewCol}" fill-opacity=".22" stroke="${previewCol}" stroke-width="1.8"/>`;
        }
        o += `<circle cx="${wx}" cy="${wy}" r="${isLast ? 5.2 : 4}" fill="${previewCol}" stroke="#090d14" stroke-width="1.8"/>`;
        o += `</g>`;
      });
      // Desktop elastic guide from latest point to pointer hover
      if (hoverPt) {
        const [lx, ly] = pts[pts.length - 1];
        const snapT = nearTerminal(simWs.c, hoverPt);
        let ex = hoverPt.x;
        let ey = hoverPt.y;
        if (snapT && snapT !== simWs.sel) {
          const [tx, ty] = terminalPos(simWs.c, snapT);
          ex = tx;
          ey = ty;
          const validPair = isDraftEth === isEthPinRef(simWs.c, snapT);
          o += `<circle cx="${tx}" cy="${ty}" r="14" fill="${validPair ? previewCol : '#ef4444'}" fill-opacity=".22" stroke="${validPair ? previewCol : '#ef4444'}" stroke-width="2.6" pointer-events="none"/>`;
        } else {
          if (Math.abs(ex - lx) <= 24) ex = lx;
          if (Math.abs(ey - ly) <= 24) ey = ly;
        }
        const guidePath =
          Math.abs(ex - lx) > 2 && Math.abs(ey - ly) > 2
            ? roundWirePath(
                Math.abs(ex - lx) >= Math.abs(ey - ly)
                  ? `M${lx} ${ly}L${ex} ${ly}L${ex} ${ey}`
                  : `M${lx} ${ly}L${lx} ${ey}L${ex} ${ey}`,
                8,
              )
            : `M${lx} ${ly}L${ex} ${ey}`;
        o += `<path d="${guidePath}" fill="none" stroke="${previewCol}" stroke-opacity=".86" stroke-width="${isDraftEth ? 4.4 : 2.8}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 5" pointer-events="none"/>`;
      }
    }

    // Live drag-from-terminal wire / PROFINET cable preview (topmost, strictly 90° orthogonal)
    if (simWs.drag && gestureRef.current?.t) {
      const [dx1, dy1, dd1] = terminalPos(simWs.c, gestureRef.current.t);
      const isDragEth = isEthPinRef(simWs.c, gestureRef.current.t);
      const previewCol = isDragEth ? '#f1f5f9' : intensifyWireColor(simWs.col || '#38bdf8', 0.25);
      let ex = simWs.drag.x;
      let ey = simWs.drag.y;
      let ed = -dd1;
      if (simWs.tgt) {
        const [tx, ty, td] = terminalPos(simWs.c, simWs.tgt);
        ex = tx;
        ey = ty;
        ed = td;
      }
      const dragStub = isDragEth ? 26 : 20;
      const dragRaw = simWs.tgt
        ? routeCustomWire(dx1, dy1, dd1, ex, ey, ed, (dx1 + ex) / 2, (dy1 + ey) / 2, dragStub)
        : (() => {
            const onExit = (ey - dy1) * dd1 >= dragStub - 4;
            if (Math.abs(ex - dx1) < 2 && onExit) return `M${dx1} ${dy1}L${ex} ${ey}`;
            const turnY = onExit ? ey : dy1 + dd1 * dragStub;
            return Math.abs(ey - turnY) < 2
              ? `M${dx1} ${dy1}L${dx1} ${turnY}L${ex} ${turnY}`
              : `M${dx1} ${dy1}L${dx1} ${turnY}L${ex} ${turnY}L${ex} ${ey}`;
          })();
      const dragPath = roundWirePath(dragRaw, isDragEth ? 12 : 9);
      o += `<path d="${dragPath}" fill="none" stroke="#050a14" stroke-width="${isDragEth ? 8.5 : 6}" stroke-linejoin="round" stroke-linecap="round" stroke-opacity=".65" pointer-events="none"/>`;
      o += `<path d="${dragPath}" fill="none" stroke="${previewCol}" stroke-width="${isDragEth ? 5.5 : 3.6}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="6 6" pointer-events="none"/>`;
      if (simWs.tgt) {
        const [tx, ty] = terminalPos(simWs.c, simWs.tgt);
        const validPair = isDragEth === isEthPinRef(simWs.c, simWs.tgt);
        o += `<circle cx="${tx}" cy="${ty}" r="14" fill="${validPair ? previewCol : '#ef4444'}" fill-opacity=".22" stroke="${validPair ? previewCol : '#ef4444'}" stroke-width="2.6" pointer-events="none"/>`;
      }
    }

    // Live magnetic S7-1200 Backplane Bus alignment guide while dragging SM 1221 or PLC near a dock slot
    if (dockPreview) {
      const { previewBox: pb, seamX, seamY, seamH, snapped, hostLabel } = dockPreview;
      const col = snapped ? '#22c55e' : '#38bdf8';
      const bgCol = snapped ? '#052e16' : '#082f49';
      const midY = seamY + seamH * 0.52;
      const labelTxt = snapped
        ? `✓ تم الدمج · BACKPLANE BUS`
        : `◀ قرّب للدمج مع ${esc(hostLabel)} ▶`;
      const pillW = Math.max(180, labelTxt.length * 6.8 + 26);
      o += `<g pointer-events="none">`;
      if (!snapped) {
        o += `<rect x="${pb.x}" y="${pb.y}" width="${pb.w}" height="${pb.h}" rx="8" fill="${col}" fill-opacity="0.09" stroke="${col}" stroke-width="3.2" stroke-dasharray="12 8"/>`;
      }
      o += `<line x1="${seamX}" y1="${seamY - 12}" x2="${seamX}" y2="${seamY + seamH + 12}" stroke="${col}" stroke-width="${snapped ? '5.5' : '3.5'}" stroke-opacity="${snapped ? '0.92' : '0.8'}" ${snapped ? '' : 'stroke-dasharray="10 6"'} style="filter:drop-shadow(0 0 8px ${col})"/>`;
      o += `<rect x="${seamX - 9}" y="${midY - 34}" width="18" height="68" rx="4" fill="${bgCol}" stroke="${col}" stroke-width="2.4" style="filter:drop-shadow(0 0 8px ${col})"/>`;
      o += `<circle cx="${seamX}" cy="${midY}" r="4.5" fill="${col}"/>`;
      o += `<rect x="${seamX - pillW / 2}" y="${seamY - 46}" width="${pillW}" height="26" rx="7" fill="${bgCol}" fill-opacity="0.96" stroke="${col}" stroke-width="1.8"/>`;
      o += `<text x="${seamX}" y="${seamY - 29}" style="font-size:12px;font-weight:800;fill:#ffffff;text-anchor:middle">${labelTxt}</text>`;
      o += `</g>`;
    }

    return o;
  }, [simWs, cam.w, toolMode, movingWireIdx, movingWireWpIdx, wireWaypoints, hoverPt, dockPreview]);

  const voltageAlarms = simWs.run ? simWs.voltageAlarms || [] : [];
  const primaryVoltAlarm = voltageAlarms[0];
  const dangerVoltAlarms = voltageAlarms.filter((a) => a.severity === 'danger');

  const statusTone: 'danger' | 'warn' | 'live' | 'info' =
    simWs.short || dangerVoltAlarms.length > 0
      ? 'danger'
      : simWs.shortTripMsg || simWs.buzz || voltageAlarms.length > 0
        ? 'warn'
        : simWs.run
          ? 'live'
          : 'info';

  const voltAlarmSummary = primaryVoltAlarm
    ? dangerVoltAlarms.length > 1
      ? `${primaryVoltAlarm.message} (و${dangerVoltAlarms.length - 1} قطعة تانية في خطر: ${dangerVoltAlarms
          .slice(1)
          .map((a) => a.devLabel)
          .join('، ')})`
      : primaryVoltAlarm.message
    : '';

  const statusMsg = simWs.short
    ? simWs.shortDetail || 'قصر مباشر! طرفين جهد مختلف اتوصلوا ببعض بدون قاطع حماية — شيل السلك المتعلّم بالأحمر.'
    : dangerVoltAlarms.length > 0
      ? voltAlarmSummary
      : simWs.shortTripMsg
        ? simWs.shortTripMsg
        : simWs.buzz
          ? 'الدايرة بتزنّ: ملف بيفصل نفسه. راجع التوصيل.'
          : primaryVoltAlarm
            ? voltAlarmSummary
            : simWs.sel
              ? wireWaypoints.length > 0
                ? `المسار (${wireWaypoints.length} نقطة) — اضغط في أي مكان فاضي لتكملة المسار، أو على المسمار التاني للتوصيل.`
                : `متحدد الطرف ${formatEndpoint(simWs.sel)} — اضغط في أي مكان فاضي لرسم المسار، أو على المسمار التاني للتوصيل.`
              : simWs.msg ||
                (toolMode === 'meter'
                  ? 'الأفوميتر شغّال: دوس على مسمار للطرف الأحمر (+) والتاني للأسود (COM).'
                  : toolMode === 'wire'
                    ? 'وضع التسليك: دوس على أول مسمار، واضغط في الفراغ لرسم المسار اللي عاوزه، وبعدها المسمار التاني.'
                    : simWs.run
                      ? 'الكهرباء شغّالة: السلوك اللي عليها كهربا بتتوهّج — ودوس على أي سلك لونه يزيد أو اضغط مطوّل لتحريكه.'
                      : 'وضع التحريك: اسحب أي قطعة أو اضغط مطوّل على أي سلك لتحريك مساره، أو دوس على مسمار لرسم سلك.');

  const selectedDev = simWs.selc !== null ? findDevice(simWs.c, simWs.selc) : undefined;
  const pickedWire = simWs.pick !== null ? simWs.w[simWs.pick] : undefined;
  const infoDev = infoDevId !== null ? findDevice(simWs.c, infoDevId) : undefined;

  const filteredLibKeys = useMemo(() => {
    const base =
      libTab === 'power' ? POWER_KEYS : libTab === 'control' ? CONTROL_KEYS : PANEL_LIB_KEYS;
    const q = libSearch.trim().toLowerCase();
    if (!q) return base;
    const allKeys = Object.keys(WORKSHOP_CATALOG) as DeviceType[];
    return allKeys.filter((k) => {
      const spec = WORKSHOP_CATALOG[k];
      return spec.n.toLowerCase().includes(q) || spec.job.toLowerCase().includes(q);
    });
  }, [libTab, libSearch]);

  const activeTooltipRef = simWs.tgt || hoverTerm;
  const activeTooltipVolt = activeTooltipRef && simWs.run ? simWs.nodeVolt?.[activeTooltipRef] : undefined;

  const renderPartsList = (compact: boolean) => (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/[0.07] p-2.5">
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={libSearch}
            onChange={(e) => setLibSearch(e.target.value)}
            placeholder="ابحث عن قطعة..."
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#080c14] pr-8 pl-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#e59a4b]/60 focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#080c14] p-0.5">
          {(
            [
              ['power', 'قوى'],
              ['control', 'تحكم'],
              ['panel', 'PLC وأتمتة'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setLibTab(id);
                setLibSearch('');
              }}
              className={`min-h-[32px] whitespace-nowrap rounded-md text-[11px] font-bold transition ${
                libTab === id && !libSearch
                  ? 'bg-[#e59a4b]/20 text-[#f3ba78]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid flex-1 gap-2 overflow-y-auto p-2.5 ${
          compact ? 'grid-cols-2 content-start' : 'grid-cols-3 content-start'
        }`}
      >
        {filteredLibKeys.map((key) => {
          const spec = WORKSHOP_CATALOG[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => addDevice(key)}
              title={spec.n}
              className="group flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.07] bg-[#0b101b] p-2 text-center transition hover:border-[#e59a4b]/55 hover:bg-[#121a2a] active:scale-[0.98]"
            >
              <svg
                viewBox={`-10 -10 ${spec.w + 20} ${spec.h + 20}`}
                className="h-14 w-full transition group-hover:scale-[1.03]"
                dangerouslySetInnerHTML={{
                  __html: scopeSvgDefs(
                    WORKSHOP_SVG_DEFS + spec.d({}, {}),
                    `lib_${compact ? 'd' : 'm'}_${key}_`,
                  ),
                }}
              />
              <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-slate-200">
                {spec.n.split(' ·')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex flex-col bg-[#080c14] text-slate-100" dir="rtl">
      {/* Top Industrial Control Header */}
      <header className="flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.08] bg-[#0d1320] px-2.5 py-2 sm:gap-2 sm:px-3.5">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="رجوع للرئيسية"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121a2a] text-slate-200 transition hover:border-[#e59a4b]/60 hover:text-[#f3ba78]"
        >
          <ArrowRight className="h-4 w-4" />
        </button>

        {/* Primary Power Run / Stop Button */}
        <button
          type="button"
          onClick={toggleRun}
          className={`flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 text-xs font-extrabold transition active:scale-[0.98] sm:text-sm ${
            simWs.run
              ? 'border-rose-500/60 bg-rose-950/75 text-rose-200 hover:bg-rose-900/70'
              : 'border-emerald-500/50 bg-emerald-950/65 text-emerald-300 hover:border-emerald-400/75 hover:bg-emerald-900/60'
          }`}
        >
          {simWs.run ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          <span>{simWs.run ? 'فصل الكهرباء' : 'تشغيل الكهرباء'}</span>
        </button>

        {/* 3-Mode Segmented Control: Move & Interact / Wire / Multimeter */}
        <div
          role="group"
          aria-label="وضع الورشة"
          className="flex h-10 shrink-0 items-center rounded-xl border border-white/[0.09] bg-[#080c14] p-0.5"
        >
          {(
            [
              ['interact', 'تحريك', Hand],
              ['wire', 'تسليك', Cable],
              ['meter', 'أفوميتر', Activity],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = toolMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setToolMode(id)}
                className={`flex h-full items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-bold transition ${
                  active
                    ? id === 'meter'
                      ? 'bg-[#e59a4b]/20 text-[#f3ba78]'
                      : id === 'wire'
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-white/[0.11] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1" />

        {/* Add Part / Toggle Parts Drawer */}
        <button
          type="button"
          onClick={() => {
            if (window.innerWidth >= 1024) {
              setDrawerOpen((v) => !v);
            } else {
              setModal('add');
            }
          }}
          className={`flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition ${
            drawerOpen
              ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
              : 'border-white/[0.1] bg-[#121a2a] text-slate-200 hover:border-[#e59a4b]/50'
          }`}
        >
          <span className="hidden lg:inline-flex">
            {drawerOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRightOpen className="h-4 w-4" />}
          </span>
          <Plus className="h-4 w-4 lg:hidden" />
          <span>المكتبة</span>
        </button>

        {/* Voltage Labels Overlay Toggle */}
        <button
          type="button"
          onClick={() => setWs((p) => ({ ...p, showProbes: !p.showProbes }))}
          title="إظهار الجهود على كل المسمار"
          className={`flex h-10 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2.5 text-xs font-bold transition ${
            simWs.showProbes
              ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
              : 'border-white/[0.1] bg-[#121a2a] text-slate-300 hover:border-white/25 hover:text-white'
          }`}
        >
          <Gauge className="h-4 w-4" />
          <span className="hidden md:inline">جهد الأطراف</span>
        </button>

        {/* Audio Mute Toggle */}
        <button
          type="button"
          onClick={() => {
            const next = !soundOn;
            setSoundOn(next);
            industrialAudio.setEnabled(next);
            if (next) {
              industrialAudio.unlock();
              industrialAudio.playButtonClick();
            }
          }}
          aria-label={soundOn ? 'كتم الصوت' : 'تشغيل الصوت'}
          className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121a2a] text-slate-300 transition hover:border-white/25 sm:flex"
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
        </button>

        {/* Undo / Redo */}
        <button
          type="button"
          disabled={!ws.hist.length}
          onClick={undo}
          aria-label="تراجع"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121a2a] text-slate-200 transition hover:border-white/25 disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={!ws.redo.length}
          onClick={redo}
          aria-label="إعادة"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121a2a] text-slate-200 transition hover:border-white/25 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        {/* Presets & Project Menu */}
        <button
          type="button"
          onClick={() => {
            setProjectMsg('');
            setModal('menu');
          }}
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.1] bg-[#121a2a] px-2.5 text-xs font-bold text-slate-200 transition hover:border-[#e59a4b]/55"
        >
          <Menu className="h-4 w-4" />
          <span className="hidden sm:inline">أمثلة ومشاريع</span>
        </button>
      </header>

      {/* Main Split Workspace: Collapsible Desktop Parts Rail + Interactive Steel Workbench */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Collapsible Parts Sidebar (RTL Right Side) */}
        {drawerOpen && (
          <aside className="hidden w-64 shrink-0 border-l border-white/[0.08] bg-[#0c121e] lg:flex lg:flex-col">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-100">
                <Layers className="h-3.5 w-3.5 text-[#e59a4b]" />
                <span>مكتبة القطع الحقيقية</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق المكتبة"
                className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.07] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderPartsList(true)}</div>
          </aside>
        )}

        {/* Interactive SVG Workbench Stage */}
        <main className="workshop-stage-bg relative min-h-0 flex-1 overflow-hidden">
          <svg
            ref={svgRef}
            className="sim-svg"
            viewBox={`${cam.x} ${cam.y} ${cam.w} ${cam.h}`}
            aria-label="ورشة التوصيل الكهربائي"
            onPointerDown={(e) => {
              e.preventDefault();
              industrialAudio.unlock();
              const svgEl = svgRef.current;
              if (!svgEl) return;
              ptsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              try {
                svgEl.setPointerCapture(e.pointerId);
              } catch {
                // Ignore capture failures on synthetic/unsupported pointers
              }

              if (ptsRef.current.size > 1) {
                if (gestureRef.current?.timer) window.clearTimeout(gestureRef.current.timer);
                setWs((p) => ({
                  ...p,
                  c: p.c.map((dev) =>
                    WORKSHOP_CATALOG[dev.k].hold ? { ...dev, s: { ...dev.s, p: false } } : dev,
                  ),
                }));
                gestureRef.current = { multi: true, x: 0, y: 0, moved: true };
                return;
              }

              const targetEl = e.target as Element;
              const rzStr = (targetEl.closest('[data-rz]') as HTMLElement | null)?.dataset.rz;
              const t = (targetEl.closest('[data-t]') as HTMLElement | null)?.dataset.t;
              const invb = (targetEl.closest('[data-invb]') as HTMLElement | null)?.dataset.invb;
              const whStr = (targetEl.closest('[data-wh]') as HTMLElement | null)?.dataset.wh;
              const ciStr = (targetEl.closest('[data-c]') as HTMLElement | null)?.dataset.c;
              const wStr = (targetEl.closest('[data-w]') as HTMLElement | null)?.dataset.w;
              const ci = ciStr ? Number(ciStr) : undefined;
              const c = ci ? findDevice(wsRef.current.c, ci) : undefined;
              const mode = wsRef.current.toolMode || 'interact';

              // Corner drag-to-resize handle on selected device (scales entire docked S7-1200 rack together)
              if (rzStr && mode === 'interact') {
                const rzDev = findDevice(wsRef.current.c, Number(rzStr));
                if (rzDev) {
                  const hostPlc =
                    rzDev.k === 'p_sm1221' ? findDockedRackPlc(wsRef.current.c, rzDev) : undefined;
                  const anchorDev = hostPlc ?? rzDev;
                  const anchorSpec = WORKSHOP_CATALOG[anchorDev.k];
                  const chainCount =
                    anchorDev.k === 'p_plc' ? getDockedSmChain(wsRef.current.c, anchorDev.i).length : 0;
                  const totalOrigW =
                    hostPlc && rzDev.k === 'p_sm1221'
                      ? WORKSHOP_CATALOG.p_plc.w + chainCount * WORKSHOP_CATALOG.p_sm1221.w
                      : anchorSpec.w;
                  industrialAudio.playButtonClick();
                  gestureRef.current = {
                    before: snapWorkshop(wsRef.current),
                    rz: anchorDev.i,
                    ox: anchorDev.x,
                    oy: anchorDev.y,
                    origW: totalOrigW,
                    origH: anchorSpec.h,
                    x: e.clientX,
                    y: e.clientY,
                    moved: false,
                    held: true,
                  };
                  return;
                }
              }

              const whParts = whStr !== undefined ? whStr.split(':') : null;
              const whWireIdx = whParts ? Number(whParts[0]) : undefined;
              const whWpIdx = whParts && whParts.length > 1 ? Number(whParts[1]) : undefined;

              const dockChain =
                c && (c.k === 'p_plc' || c.k === 'p_sm1221')
                  ? getDockedSmChain(wsRef.current.c, c.i).map((sm) => ({
                      id: sm.i,
                      dx: sm.x - c.x,
                      dy: sm.y - c.y,
                    }))
                  : undefined;
              const dockSnapped = Boolean(c && c.k === 'p_sm1221' && findDockedRackPlc(wsRef.current.c, c));

              const g: NonNullable<typeof gestureRef.current> = {
                before: snapWorkshop(wsRef.current),
                t,
                invb,
                c: ci,
                w: whWireIdx !== undefined ? whWireIdx : wStr !== undefined ? Number(wStr) : undefined,
                wpIdx: whWpIdx,
                x: e.clientX,
                y: e.clientY,
                ox: c?.x,
                oy: c?.y,
                moved: false,
                dockChain,
                dockSnapped,
              };

              // Immediate wire-bend or waypoint drag when grabbing a visible handle on a selected wire
              if (whWireIdx !== undefined && mode === 'interact') {
                g.movingWire = true;
                g.held = true;
                setMovingWireIdx(whWireIdx);
                setMovingWireWpIdx(whWpIdx ?? null);
                industrialAudio.playButtonClick();
                gestureRef.current = g;
                return;
              }

              // Long-press on any wire in Move mode grabs and moves its routed path
              if (g.w !== undefined && !t && !invb && mode === 'interact') {
                const wIdx = g.w;
                g.timer = window.setTimeout(() => {
                  if (!g.moved) {
                    g.held = true;
                    g.movingWire = true;
                    setMovingWireIdx(wIdx);
                    industrialAudio.playRelayClick(true);
                    try {
                      navigator.vibrate?.(18);
                    } catch {
                      // Ignore unsupported haptics
                    }
                    const pt = toSvgPt(g.x, g.y);
                    const bx = Math.round(pt.x / 10) * 10;
                    const by = Math.round(pt.y / 10) * 10;
                    setWs((prev) => ({
                      ...prev,
                      pick: wIdx,
                      sel: null,
                      selc: null,
                      msg: 'السلك جاهز للتحريك — اسحبه لمكانه الجديد وسيب إيدك للتثبيت.',
                      w: prev.w.map((wire, idx) =>
                        idx === wIdx
                          ? ([wire[0], wire[1], wire[2], wire[3], wire[4], wire[5] || [bx, by]] as WorkshopWire)
                          : wire,
                      ),
                    }));
                  }
                }, 300);
              } else if (c && !invb && !t && mode === 'interact') {
                const spec = WORKSHOP_CATALOG[c.k];
                if (wsRef.current.run && spec.hold) {
                  industrialAudio.playButtonClick();
                  setWs((p) => {
                    const nextState = {
                      ...p,
                      c: p.c.map((dev) => (dev.i === c.i ? { ...dev, s: { ...dev.s, p: true } } : dev)),
                    };
                    return p.run ? runWorkshopSim(nextState, 0.001) : nextState;
                  });
                }
                g.timer = window.setTimeout(() => {
                  if (!g.moved && !(wsRef.current.run && spec.hold)) {
                    g.held = true;
                    setInfoDevId(c.i);
                    setModal('info');
                  }
                }, 550);
              }
              gestureRef.current = g;
            }}
            onPointerMove={(e) => {
              // Lightweight hover terminal + elastic wire preview on desktop when not dragging
              if (!ptsRef.current.size) {
                const hovered = ((e.target as Element)?.closest('[data-t]') as HTMLElement | null)?.dataset.t || null;
                setHoverTerm((prev) => (prev === hovered ? prev : hovered));
                if (wsRef.current.sel && e.pointerType === 'mouse') {
                  setHoverPt(toSvgPt(e.clientX, e.clientY));
                } else {
                  setHoverPt((prev) => (prev ? null : prev));
                }
                return;
              }

              const p = ptsRef.current.get(e.pointerId);
              const g = gestureRef.current;
              if (!p || !g) return;
              const n = { x: e.clientX, y: e.clientY };

              if (ptsRef.current.size === 2) {
                const q = [...ptsRef.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
                if (q) {
                  const a = Math.hypot(p.x - q.x, p.y - q.y);
                  const b = Math.hypot(n.x - q.x, n.y - q.y);
                  if (a && b) wzoom(a / b, toSvgPt((n.x + q.x) / 2, (n.y + q.y) / 2));
                }
                g.moved = true;
              } else if (!g.multi) {
                if (
                  g.rz !== undefined &&
                  g.ox !== undefined &&
                  g.oy !== undefined &&
                  g.origW &&
                  g.origH
                ) {
                  g.moved = true;
                  const pt = toSvgPt(n.x, n.y);
                  const rawScale = Math.max(
                    (pt.x - g.ox - 10) / g.origW,
                    (pt.y - g.oy - 26) / g.origH,
                  );
                  const clamped = Math.max(0.4, Math.min(2.2, Math.round(rawScale * 20) / 20));
                  const rzId = g.rz;
                  setWs((prev) => {
                    const rzTarget = findDevice(prev.c, rzId);
                    const dockedChain =
                      rzTarget?.k === 'p_plc' ? getDockedSmChain(prev.c, rzId) : [];
                    const chainPosMap = new Map<number, { x: number; y: number }>();
                    if (rzTarget && dockedChain.length > 0) {
                      let curX = rzTarget.x + WORKSHOP_CATALOG.p_plc.w * clamped;
                      dockedChain.forEach((sm) => {
                        chainPosMap.set(sm.i, { x: Math.round(curX), y: rzTarget.y });
                        curX += WORKSHOP_CATALOG.p_sm1221.w * clamped;
                      });
                    }
                    return {
                      ...prev,
                      msg: `حجم القطعة: ${Math.round(clamped * 100)}%`,
                      c: prev.c.map((item) => {
                        if (item.i === rzId) return { ...item, s: { ...item.s, scale: clamped } };
                        const smPos = chainPosMap.get(item.i);
                        if (smPos) {
                          return {
                            ...item,
                            x: smPos.x,
                            y: smPos.y,
                            s: { ...item.s, scale: clamped },
                          };
                        }
                        return item;
                      }),
                    };
                  });
                  ptsRef.current.set(e.pointerId, n);
                  return;
                }

                if (g.movingWire && g.w !== undefined) {
                  g.moved = true;
                  g.wireMoved = true;
                  const pt = toSvgPt(n.x, n.y);
                  const bx = Math.round(pt.x / 10) * 10;
                  const by = Math.round(pt.y / 10) * 10;
                  const wIdx = g.w;
                  const wpIdx = g.wpIdx;
                  setWs((prev) => ({
                    ...prev,
                    w: prev.w.map((wire, idx) => {
                      if (idx !== wIdx) return wire;
                      if (wpIdx !== undefined && wire[6] && wire[6][wpIdx]) {
                        const nextWps = wire[6].map((wp, wi) =>
                          wi === wpIdx ? ([bx, by] as [number, number]) : wp,
                        );
                        return [wire[0], wire[1], wire[2], wire[3], wire[4], wire[5], nextWps] as WorkshopWire;
                      }
                      return [wire[0], wire[1], wire[2], wire[3], wire[4], [bx, by], undefined] as WorkshopWire;
                    }),
                  }));
                  ptsRef.current.set(e.pointerId, n);
                  return;
                }

                const moveThreshold = g.t && wsRef.current.sel ? 18 : 8;
                if (Math.hypot(n.x - g.x, n.y - g.y) > moveThreshold) {
                  g.moved = true;
                  if (g.timer) window.clearTimeout(g.timer);
                }
                if (g.moved) {
                  const ctm = svgRef.current?.getScreenCTM();
                  const k = ctm && ctm.a !== 0 ? 1 / ctm.a : 1;
                  const mode = wsRef.current.toolMode || 'interact';
                  if (g.t && mode !== 'meter' && !wsRef.current.sel) {
                    g.wire = true;
                    const dragPt = toSvgPt(n.x, n.y);
                    const tgt = nearTerminal(wsRef.current.c, dragPt);
                    setWs((prev) => ({ ...prev, drag: dragPt, tgt, sel: null }));
                  } else if (
                    g.c !== undefined &&
                    g.ox !== undefined &&
                    g.oy !== undefined &&
                    mode === 'interact' &&
                    !g.invb
                  ) {
                    const rawX = Math.round((g.ox + (n.x - g.x) * k) / 10) * 10;
                    const rawY = Math.round((g.oy + (n.y - g.y) * k) / 10) * 10;
                    const draggedId = g.c;
                    const draggedDev = findDevice(wsRef.current.c, draggedId);
                    const snapCand =
                      draggedDev && (draggedDev.k === 'p_sm1221' || draggedDev.k === 'p_plc')
                        ? findDockSnapCandidate(
                            wsRef.current.c,
                            draggedId,
                            rawX,
                            rawY,
                            Boolean(g.dockSnapped),
                          )
                        : null;

                    let nx = rawX;
                    let ny = rawY;
                    let snapScale: number | undefined;
                    let dockMsg: string | undefined;

                    if (snapCand?.snapped) {
                      nx = snapCand.snapX;
                      ny = snapCand.snapY;
                      snapScale = snapCand.scale;
                      if (!g.dockSnapped) {
                        g.dockSnapped = true;
                        industrialAudio.playDockSnap(true);
                        try {
                          navigator.vibrate?.(16);
                        } catch {
                          // Ignore unsupported haptics
                        }
                        dockMsg = 'تم دمج وحدة التوسعة SM 1221 مع الـ PLC عبر ناقل الـ Backplane بنجاح ✓';
                      }
                    } else {
                      if (g.dockSnapped) {
                        g.dockSnapped = false;
                        industrialAudio.playDockSnap(false);
                        dockMsg = 'تم فصل وحدة التوسعة SM 1221 عن الـ PLC.';
                      }
                    }
                    setDockPreview(snapCand);

                    const chainPosMap = new Map<number, { x: number; y: number }>();
                    (g.dockChain || []).forEach((ch, idx) => {
                      if (snapScale !== undefined && draggedDev?.k === 'p_sm1221') {
                        chainPosMap.set(ch.id, {
                          x: Math.round(nx + WORKSHOP_CATALOG.p_sm1221.w * snapScale * (idx + 1)),
                          y: ny,
                        });
                      } else {
                        chainPosMap.set(ch.id, { x: nx + ch.dx, y: ny + ch.dy });
                      }
                    });
                    const movedPrefixes = [
                      `${draggedId}:`,
                      ...(g.dockChain || []).map((ch) => `${ch.id}:`),
                    ];

                    setWs((prev) => ({
                      ...prev,
                      ...(dockMsg ? { msg: dockMsg } : {}),
                      c: prev.c.map((item) => {
                        if (item.i === draggedId) {
                          return {
                            ...item,
                            x: nx,
                            y: ny,
                            ...(snapScale !== undefined
                              ? { s: { ...item.s, scale: snapScale } }
                              : {}),
                          };
                        }
                        const smPos = chainPosMap.get(item.i);
                        if (smPos) {
                          return {
                            ...item,
                            x: smPos.x,
                            y: smPos.y,
                            ...(snapScale !== undefined
                              ? { s: { ...item.s, scale: snapScale } }
                              : {}),
                          };
                        }
                        return item;
                      }),
                      // Re-route any manually bent wires attached to the dragged device (or rack) so nothing trails behind
                      w: prev.w.map((wire) =>
                        (wire[5] || wire[6]) &&
                        movedPrefixes.some((pf) => wire[0].startsWith(pf) || wire[1].startsWith(pf))
                          ? ([wire[0], wire[1], wire[2], wire[3], wire[4]] as WorkshopWire)
                          : wire,
                      ),
                    }));
                  } else {
                    setCam((prev) => ({
                      ...prev,
                      x: prev.x - (n.x - p.x) * k,
                      y: prev.y - (n.y - p.y) * k,
                    }));
                  }
                }
              }
              ptsRef.current.set(e.pointerId, n);
            }}
            onPointerUp={(e) => {
              ptsRef.current.delete(e.pointerId);
              setMovingWireIdx(null);
              setMovingWireWpIdx(null);
              setDockPreview(null);
              const g = gestureRef.current;
              if (!g) return;
              if (g.timer) window.clearTimeout(g.timer);

              // Release momentary hold buttons and immediately scan PLC (0.001s) so fast taps & falling edges are never missed
              setWs((prev) => {
                const hadHeld = prev.c.some((dev) => WORKSHOP_CATALOG[dev.k].hold && dev.s.p);
                const nextState = {
                  ...prev,
                  drag: null,
                  tgt: null,
                  c: hadHeld
                    ? prev.c.map((dev) =>
                        WORKSHOP_CATALOG[dev.k].hold ? { ...dev, s: { ...dev.s, p: false } } : dev,
                      )
                    : prev.c,
                };
                return hadHeld && prev.run ? runWorkshopSim(nextState, 0.001) : nextState;
              });

              const mode = wsRef.current.toolMode || 'interact';

              // Finish resizing a device from its corner handle
              if (g.rz !== undefined) {
                if (g.moved && g.before) {
                  industrialAudio.playButtonClick();
                  setWs((prev) => {
                    const next = {
                      ...prev,
                      hist: [...prev.hist, g.before!],
                      redo: [],
                    };
                    autoSave(next);
                    return next;
                  });
                }
                if (!ptsRef.current.size) gestureRef.current = null;
                return;
              }

              // Finish moving a wire's routed path
              if (g.movingWire) {
                if (g.wireMoved && g.before) {
                  industrialAudio.playButtonClick();
                  setWs((prev) => {
                    const next = {
                      ...prev,
                      hist: [...prev.hist, g.before!],
                      redo: [],
                      msg: 'اتثبّت السلك على وضعه الجديد.',
                    };
                    autoSave(next);
                    return next;
                  });
                }
                if (!ptsRef.current.size) gestureRef.current = null;
                return;
              }

              // Finish dragged wire — if released away from a target terminal, the draft wire disappears cleanly
              if (g.wire && g.t && mode !== 'meter') {
                const tg = nearTerminal(wsRef.current.c, toSvgPt(e.clientX, e.clientY));
                const startT = g.t;
                if (tg && tg !== startT) {
                  const ethA = isEthPinRef(wsRef.current.c, startT);
                  const ethB = isEthPinRef(wsRef.current.c, tg);
                  if (ethA !== ethB) {
                    industrialAudio.playEstop(true);
                    setWs((prev) => ({
                      ...prev,
                      sel: null,
                      carry: null,
                      msg: 'منفذ الشبكة (PROFINET RJ45) يتربط بكابل نتورك مع منفذ شبكة تاني فقط (PLC / Switch / HMI) — مش سلك كهرباء!',
                    }));
                  } else {
                    industrialAudio.playRelayClick(true);
                    setWs((prev) => {
                      const exists = prev.w.some((w) => [w[0], w[1]].includes(tg) && [w[0], w[1]].includes(startT));
                      if (exists) return prev;
                      const withH = pushHist(prev);
                      const isEth = ethA && ethB;
                      const gVal = isEth ? undefined : withH.wireGauge === 'auto' ? undefined : withH.wireGauge;
                      const nextW: WorkshopWire = [
                        startT,
                        tg,
                        isEth ? '#f1f5f9' : withH.col || undefined,
                        undefined,
                        gVal,
                      ];
                      const next = {
                        ...withH,
                        sel: null,
                        carry: null,
                        msg: isEth ? 'تم توصيل كابل شبكة PROFINET (RJ45) بنجاح.' : withH.msg,
                        w: [...withH.w, nextW],
                      };
                      autoSave(next);
                      return next;
                    });
                  }
                } else {
                  setWireWaypoints([]);
                  setWs((prev) => ({ ...prev, sel: null, carry: null }));
                }
                if (!ptsRef.current.size) gestureRef.current = null;
                return;
              }

              if (!g.multi && !g.moved && !g.held) {
                if (g.t) {
                  const termRef = g.t;
                  // Multimeter probing mode
                  if (mode === 'meter') {
                    industrialAudio.playButtonClick();
                    setWs((prev) => {
                      if (!prev.meterA || activeProbeSlot === 'A') {
                        setActiveProbeSlot('B');
                        return { ...prev, meterA: termRef };
                      }
                      setActiveProbeSlot('A');
                      return { ...prev, meterB: termRef };
                    });
                  } else {
                    // Tap-to-tap & multi-waypoint custom routing
                    const curSel = wsRef.current.sel;
                    const curWaypoints = wireWaypointsRef.current;
                    if (!curSel) {
                      industrialAudio.playButtonClick();
                      setWireWaypoints([]);
                      const isEthStart = isEthPinRef(wsRef.current.c, termRef);
                      setWs((prev) => ({
                        ...prev,
                        pick: null,
                        selc: null,
                        msg: isEthStart
                          ? 'توصيل كابل شبكة PROFINET (RJ45) — دوس على منفذ شبكة تاني (PLC P1R/P2R أو Switch أو HMI LAN).'
                          : '',
                        sel: termRef,
                      }));
                    } else if (curSel === termRef) {
                      // Tapping the starting terminal again cancels the unfinished wire & its path
                      industrialAudio.playButtonClick();
                      setWireWaypoints([]);
                      setWs((prev) => ({ ...prev, sel: null, pick: null, carry: null, msg: '' }));
                    } else {
                      const ethA = isEthPinRef(wsRef.current.c, curSel);
                      const ethB = isEthPinRef(wsRef.current.c, termRef);
                      if (ethA !== ethB) {
                        industrialAudio.playEstop(true);
                        setWireWaypoints([]);
                        setWs((prev) => ({
                          ...prev,
                          sel: null,
                          pick: null,
                          carry: null,
                          msg: 'منفذ الشبكة (PROFINET RJ45) يتربط بكابل نتورك مع منفذ شبكة تاني فقط (PLC / Switch / HMI) — مش سلك كهرباء!',
                        }));
                      } else {
                        const savedWps = curWaypoints.length > 0 ? [...curWaypoints] : undefined;
                        industrialAudio.playRelayClick(true);
                        setWireWaypoints([]);
                        setWs((prev) => {
                          const exists = prev.w.some(
                            (w) => [w[0], w[1]].includes(termRef) && [w[0], w[1]].includes(curSel),
                          );
                          if (exists) return { ...prev, sel: null, pick: null, carry: null };
                          const withH = pushHist(prev);
                          const isEth = ethA && ethB;
                          const gVal = isEth ? undefined : withH.wireGauge === 'auto' ? undefined : withH.wireGauge;
                          const nextW: WorkshopWire = [
                            curSel,
                            termRef,
                            isEth ? '#f1f5f9' : withH.carry?.[0] || withH.col || undefined,
                            withH.carry?.[1],
                            gVal,
                            undefined,
                            savedWps,
                          ];
                          const next = {
                            ...withH,
                            sel: null,
                            pick: null,
                            carry: null,
                            msg: isEth ? 'تم توصيل كابل شبكة PROFINET (RJ45) بنجاح.' : '',
                            w: [...withH.w, nextW],
                          };
                          autoSave(next);
                          return next;
                        });
                      }
                    }
                  }
                } else if (
                  wsRef.current.sel &&
                  mode !== 'meter' &&
                  (mode === 'wire' || (!g.c && g.w === undefined && !g.invb))
                ) {
                  // Tap on a spot with no screw terminal while routing a wire → add custom path waypoint!
                  const pt = toSvgPt(e.clientX, e.clientY);
                  const curWps = wireWaypointsRef.current;
                  const prevPt: [number, number] =
                    curWps.length > 0
                      ? curWps[curWps.length - 1]
                      : (() => {
                          const [sx, sy] = terminalPos(wsRef.current.c, wsRef.current.sel!);
                          return [sx, sy];
                        })();
                  let nx = Math.round(pt.x / 10) * 10;
                  let ny = Math.round(pt.y / 10) * 10;
                  // Strong magnetic orthogonal snap so custom wire runs stay 90° clean
                  if (Math.abs(nx - prevPt[0]) <= 24) nx = prevPt[0];
                  if (Math.abs(ny - prevPt[1]) <= 24) ny = prevPt[1];
                  if (Math.hypot(nx - prevPt[0], ny - prevPt[1]) >= 8) {
                    industrialAudio.playButtonClick();
                    const dx = Math.abs(nx - prevPt[0]);
                    const dy = Math.abs(ny - prevPt[1]);
                    if (dx > 2 && dy > 2) {
                      const elbow: [number, number] = dx >= dy ? [nx, prevPt[1]] : [prevPt[0], ny];
                      setWireWaypoints((prev) => [...prev, elbow, [nx, ny]]);
                    } else {
                      setWireWaypoints((prev) => [...prev, [nx, ny]]);
                    }
                  }
                } else if (g.invb && g.c !== undefined && mode === 'interact') {
                  handleV20Button(g.c, g.invb);
                } else if (g.c !== undefined) {
                  const devId = g.c;
                  const tappedDev = findDevice(wsRef.current.c, devId);
                  if (mode === 'interact' && wsRef.current.run && tappedDev?.k === 'p_plc') {
                    setPlcModalDevId(devId);
                  } else if (mode === 'interact' && wsRef.current.run && tappedDev?.k === 'p_hmi') {
                    industrialAudio.playButtonClick();
                    setHmiModalDevId(devId);
                  } else if (mode === 'interact' && wsRef.current.run && tappedDev?.k === 'pot') {
                    // Selecting potentiometer in Run mode opens the live 0-100% speed slider in the bottom bar
                    industrialAudio.playButtonClick();
                    setWs((prev) => ({
                      ...prev,
                      selc: devId,
                      pick: null,
                      msg: 'حرّك شريط المقاومة تحت علشان تغيّر سرعة الموتور من 0V لـ 10V.',
                    }));
                  } else {
                    setWs((prev) => {
                      const dev = findDevice(prev.c, devId);
                      if (!dev) return prev;
                      const spec = WORKSHOP_CATALOG[dev.k];
                      if (mode === 'interact' && spec.tap && prev.run) {
                        const tapKey = spec.tap;
                        if (tapKey === 'pos3') {
                          industrialAudio.playSwitchSnap();
                          const nextPos = (((dev.s.pos3 ?? 0) + 1) % 3) as 0 | 1 | 2;
                          return runWorkshopSim(
                            {
                              ...prev,
                              selc: devId,
                              msg:
                                nextPos === 0
                                  ? 'المفتاح الثلاثي: وضع 0 (إيقاف)'
                                  : nextPos === 1
                                    ? 'المفتاح الثلاثي: وضع 1 (يدوي)'
                                    : 'المفتاح الثلاثي: وضع 2 (أوتوماتيك)',
                              c: prev.c.map((d) =>
                                d.i === devId ? { ...d, s: { ...d.s, pos3: nextPos } } : d,
                              ),
                            },
                            0.001,
                          );
                        }
                        if (dev.k === 'es') {
                          industrialAudio.playEstop(!dev.s.p);
                        } else if (tapKey === 'on' || dev.k === 'sw' || dev.k === 'p_sw') {
                          industrialAudio.playSwitchSnap();
                        } else {
                          industrialAudio.playButtonClick();
                        }
                        const nextState = {
                          ...prev,
                          shortTripMsg: '',
                          msg: '',
                          c: prev.c.map((d) =>
                            d.i === devId
                              ? {
                                  ...d,
                                  s: {
                                    ...d.s,
                                    [tapKey]: !d.s[tapKey],
                                    // Re-closing a tripped breaker clears its TRIP flag
                                    ...(tapKey === 'on' ? { trip: false } : {}),
                                  },
                                }
                              : d,
                          ),
                        };
                        return runWorkshopSim(nextState, 0.001);
                      }
                      return { ...prev, sel: null, carry: null, selc: devId, pick: null, msg: '' };
                    });
                  }
                } else if (g.w !== undefined && mode !== 'meter') {
                  const wIdx = g.w;
                  industrialAudio.playButtonClick();
                  setWireWaypoints([]);
                  setWs((prev) => ({ ...prev, pick: wIdx, sel: null, carry: null, selc: null, msg: '' }));
                } else {
                  setWireWaypoints([]);
                  setWs((prev) => ({ ...prev, sel: null, carry: null, pick: null, selc: null, msg: '' }));
                }
              }

              if (g.moved && g.c !== undefined && !g.t && !g.multi && g.before && mode === 'interact' && !g.invb) {
                setWs((prev) => {
                  const next = { ...prev, hist: [...prev.hist, g.before!], redo: [] };
                  autoSave(next);
                  return next;
                });
              }

              if (!ptsRef.current.size) gestureRef.current = null;
            }}
            onPointerCancel={resetActiveGesture}
            onLostPointerCapture={resetActiveGesture}
            onPointerLeave={() => {
              setHoverTerm(null);
              setHoverPt(null);
            }}
            onWheel={(e) => {
              e.preventDefault();
              wzoom(e.deltaY > 0 ? 1.1 : 0.9, toSvgPt(e.clientX, e.clientY));
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <defs>
              <image
                id="ws_cached_ktp_face"
                href={PART_PHOTOS.ktp}
                x="0"
                y="0"
                width="320"
                height="236"
                preserveAspectRatio="none"
              />
              <image
                id="ws_cached_plc_face"
                href={PART_PHOTOS.plc1215c}
                x="0"
                y="0"
                width="1002"
                height="645"
                preserveAspectRatio="none"
              />
              <image
                id="ws_cached_motor_3ph"
                href={PART_PHOTOS.motor3ph}
                x="14"
                y="6"
                width="136"
                height="174"
                preserveAspectRatio="xMidYMid meet"
              />
              <image
                id="ws_cached_motor_3ph_6"
                href={PART_PHOTOS.motor3ph}
                x="14"
                y="28"
                width="136"
                height="174"
                preserveAspectRatio="xMidYMid meet"
              />
            </defs>
            <g dangerouslySetInnerHTML={{ __html: svgMarkup }} />
          </svg>

          {/* Compact Top Status Banner */}
          <div
            className={`absolute top-2.5 right-3 left-3 mx-auto max-w-2xl rounded-xl border px-3 py-1.5 text-center text-xs font-semibold backdrop-blur-md transition-colors ${
              (simWs.short && simWs.shortWires && simWs.shortWires.length > 0) ||
              primaryVoltAlarm ||
              simWs.sel
                ? 'pointer-events-auto'
                : 'pointer-events-none'
            } ${
              statusTone === 'danger'
                ? 'border-rose-500/80 bg-rose-950/94 text-rose-100 shadow-lg shadow-rose-950/60'
                : statusTone === 'warn'
                  ? 'border-amber-500/65 bg-amber-950/90 text-amber-100'
                  : statusTone === 'live'
                    ? 'border-emerald-500/35 bg-[#0c1914]/90 text-emerald-100'
                    : 'border-white/[0.09] bg-[#0b111d]/88 text-slate-200'
            }`}
            aria-live="polite"
          >
            <div>{statusMsg}</div>
            {simWs.sel && !simWs.short && !dangerVoltAlarms.length && (
              <div className="mt-1.5 flex items-center justify-center gap-2">
                {wireWaypoints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      industrialAudio.playButtonClick();
                      setWireWaypoints((prev) => prev.slice(0, -1));
                    }}
                    className="h-7 rounded-lg border border-white/20 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
                  >
                    تراجع نقطة
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    industrialAudio.playButtonClick();
                    setWireWaypoints([]);
                    setHoverPt(null);
                    setWs((prev) => ({ ...prev, sel: null, carry: null, msg: '' }));
                  }}
                  className="h-7 rounded-lg border border-rose-400/50 bg-rose-600/80 px-2.5 text-[11px] font-extrabold text-white hover:bg-rose-500"
                >
                  إلغاء المسار
                </button>
              </div>
            )}
            {!simWs.short && primaryVoltAlarm && (
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const dev = findDevice(simWs.c, primaryVoltAlarm.devId);
                    if (!dev) return;
                    const spec = WORKSHOP_CATALOG[dev.k];
                    const sc = getDeviceScale(dev);
                    const cx = dev.x + (spec.w * sc) / 2;
                    const cy = dev.y + (spec.h * sc) / 2;
                    setCam({ x: cx - 220, y: cy - 220, w: 440, h: 440 });
                    setWs((prev) => ({ ...prev, selc: dev.i, pick: null, sel: null }));
                  }}
                  className="h-7 rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
                >
                  قرّب على {primaryVoltAlarm.devLabel}
                </button>
                {primaryVoltAlarm.severity === 'danger' && (
                  <button
                    type="button"
                    onClick={() => {
                      industrialAudio.playSwitchSnap();
                      setWs((prev) =>
                        runWorkshopSim({
                          ...prev,
                          run: false,
                          msg: 'تم فصل الكهرباء فوراً لحماية القطع من الاحتراق — راجع التوصيلات.',
                        }),
                      );
                    }}
                    className="h-7 rounded-lg border border-rose-300/60 bg-rose-600 px-2.5 text-[11px] font-extrabold text-white hover:bg-rose-500"
                  >
                    افصل الكهرباء فوراً
                  </button>
                )}
              </div>
            )}
            {simWs.short && simWs.shortWires && simWs.shortWires.length > 0 && (
              <div className="mt-1.5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const wIdx = simWs.shortWires![0];
                    const wire = simWs.w[wIdx];
                    if (!wire) return;
                    const [x1, y1] = terminalPos(simWs.c, wire[0]);
                    const [x2, y2] = terminalPos(simWs.c, wire[1]);
                    const cx = (x1 + x2) / 2;
                    const cy = (y1 + y2) / 2;
                    setCam({ x: cx - 180, y: cy - 180, w: 360, h: 360 });
                    setWs((prev) => ({ ...prev, pick: wIdx, sel: null, selc: null }));
                  }}
                  className="h-7 rounded-lg border border-white/25 bg-white/10 px-2.5 text-[11px] font-bold text-white hover:bg-white/20"
                >
                  قرّب على السلك الغلط
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const badIdx = simWs.shortWires![0];
                    industrialAudio.playButtonClick();
                    setWs((prev) => {
                      const withH = pushHist(prev);
                      const next = runWorkshopSim({
                        ...withH,
                        pick: null,
                        sel: null,
                        w: withH.w.filter((_, idx) => idx !== badIdx),
                        msg: 'تم مسح السلك المسبب للقصر بنجاح.',
                      });
                      autoSave(next);
                      return next;
                    });
                  }}
                  className="h-7 rounded-lg border border-rose-300/60 bg-rose-600 px-2.5 text-[11px] font-extrabold text-white hover:bg-rose-500"
                >
                  مسح السلك المسبب للقصر
                </button>
              </div>
            )}
          </div>

          {/* Hover / Target Terminal Readout Badge */}
          {activeTooltipRef && (
            <div className="pointer-events-none absolute top-12 left-3 flex items-center gap-2 rounded-lg border border-sky-400/45 bg-[#0b111e]/95 px-2.5 py-1 text-xs shadow-lg">
              <span className="font-mono-tech font-bold text-sky-300" dir="ltr">
                {formatEndpoint(activeTooltipRef)}
              </span>
              {activeTooltipVolt && (
                <span className="font-mono-tech font-bold tabular-nums text-amber-300" dir="ltr">
                  {activeTooltipVolt}
                </span>
              )}
            </div>
          )}

          {/* Floating Industrial Digital Multimeter (Active in 'meter' mode) */}
          {toolMode === 'meter' && (
            <section
              aria-label="أفوميتر رقمي"
              className="absolute bottom-3 left-3 z-20 w-[264px] rounded-2xl border border-[#e59a4b]/50 bg-[#121926]/95 p-3 shadow-2xl backdrop-blur-md"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#f3ba78]">
                  <Zap className="h-3.5 w-3.5" />
                  <span>أفوميتر رقمي</span>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-[#080c14] p-0.5">
                  <button
                    type="button"
                    onClick={() => setWs((p) => ({ ...p, meterMode: 'v' }))}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                      meterMode === 'v' ? 'bg-[#e59a4b]/25 text-[#f3ba78]' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    V~/⎓
                  </button>
                  <button
                    type="button"
                    onClick={() => setWs((p) => ({ ...p, meterMode: 'ohm' }))}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                      meterMode === 'ohm' ? 'bg-emerald-500/25 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Ω 🔊
                  </button>
                </div>
              </div>

              {/* Digital LCD Display */}
              <div
                className={`mb-2.5 rounded-xl border px-3 py-2 text-left font-mono-tech ${
                  meterReading.tone === 'warn'
                    ? 'border-rose-500/60 bg-rose-950/60 text-rose-200'
                    : meterReading.tone === 'beep'
                      ? 'border-emerald-500/60 bg-emerald-950/55 text-emerald-300'
                      : meterReading.tone === 'ac'
                        ? 'border-amber-400/50 bg-[#18160d] text-amber-300'
                        : meterReading.tone === 'dc'
                          ? 'border-sky-400/50 bg-[#0c1623] text-sky-300'
                          : 'border-white/[0.1] bg-[#080d16] text-slate-200'
                }`}
                dir="ltr"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-extrabold tracking-tight tabular-nums">
                    {meterReading.value}
                  </span>
                  <span className="text-xs font-bold opacity-90">{meterReading.unit}</span>
                </div>
              </div>

              <p className="m-0 mb-2.5 text-[11px] leading-snug text-slate-300">
                {meterReading.subtitle}
              </p>

              {/* Probe Slot Selectors */}
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setActiveProbeSlot('A')}
                  className={`flex flex-col items-start rounded-lg border px-2 py-1.5 text-right transition ${
                    activeProbeSlot === 'A'
                      ? 'border-rose-400 bg-rose-950/50 text-rose-100'
                      : 'border-white/[0.08] bg-[#090e17] text-slate-300'
                  }`}
                >
                  <span className="font-bold text-rose-400">الأحمر (+)</span>
                  <span className="w-full truncate font-mono-tech text-[10px] text-slate-200" dir="ltr">
                    {formatEndpoint(simWs.meterA)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProbeSlot('B')}
                  className={`flex flex-col items-start rounded-lg border px-2 py-1.5 text-right transition ${
                    activeProbeSlot === 'B'
                      ? 'border-slate-300 bg-slate-800/80 text-white'
                      : 'border-white/[0.08] bg-[#090e17] text-slate-300'
                  }`}
                >
                  <span className="font-bold text-slate-300">الأسود (COM)</span>
                  <span className="w-full truncate font-mono-tech text-[10px] text-slate-200" dir="ltr">
                    {formatEndpoint(simWs.meterB)}
                  </span>
                </button>
              </div>

              {(simWs.meterA || simWs.meterB) && (
                <button
                  type="button"
                  onClick={() => {
                    setWs((p) => ({ ...p, meterA: null, meterB: null }));
                    setActiveProbeSlot('A');
                  }}
                  className="mt-2 h-8 w-full rounded-lg border border-white/[0.09] bg-[#090e17] text-[11px] font-bold text-slate-300 hover:border-white/25 hover:text-white"
                >
                  رفع المجسّات
                </button>
              )}
            </section>
          )}

          {/* Floating Zoom Controls */}
          <div className="absolute right-3 bottom-3 flex flex-col gap-1 rounded-xl border border-white/[0.1] bg-[#0b111d]/90 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => wzoom(0.75)}
              aria-label="تكبير"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.09]"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => wzoom(1.33)}
              aria-label="تصغير"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.09]"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => wfit()}
              aria-label="احتواء الكل"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.09]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </main>
      </div>

      {/* Bottom Context Dock: Live Hardware Controls / Wire Inspector / Wire Color & Gauge */}
      <div className="flex min-h-[52px] items-center gap-2 overflow-x-auto border-t border-white/[0.08] bg-[#0d1320] px-3 py-1.5">
        {selectedDev ? (
          <>
            <span className="shrink-0 text-xs font-extrabold text-[#f3ba78]">
              {selectedDev.s.label || WORKSHOP_CATALOG[selectedDev.k].n.split(' ·')[0]}
            </span>

            {/* Live Potentiometer 0-100% Speed Slider */}
            {selectedDev.k === 'pot' && (
              <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#e59a4b]/40 bg-[#141b2a] px-2.5 py-1">
                <Sliders className="h-3.5 w-3.5 text-[#f3ba78]" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={selectedDev.s.potPct ?? 50}
                  aria-label="نسبة مقاومة السرعة"
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    setWs((prev) =>
                      runWorkshopSim({
                        ...prev,
                        c: prev.c.map((d) =>
                          d.i === selectedDev.i ? { ...d, s: { ...d.s, potPct: pct } } : d,
                        ),
                      }),
                    );
                  }}
                  className="h-1.5 w-28 cursor-pointer accent-[#e59a4b] sm:w-36"
                />
                <span className="min-w-[66px] text-left font-mono-tech text-xs font-bold tabular-nums text-amber-300" dir="ltr">
                  {selectedDev.s.potPct ?? 50}% · {(((selectedDev.s.potPct ?? 50) * 10) / 100).toFixed(1)}V
                </span>
              </div>
            )}

            {/* Live Timer Delay Slider (1s - 30s) */}
            {selectedDev.k === 'tmr' && (
              <div className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-400/40 bg-[#141b2a] px-2.5 py-1">
                <span className="text-[11px] font-bold text-slate-300">الزمن:</span>
                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={selectedDev.s.delay ?? 4}
                  aria-label="زمن التايمر بالثواني"
                  onChange={(e) => {
                    const sec = Number(e.target.value);
                    setWs((prev) => ({
                      ...prev,
                      c: prev.c.map((d) =>
                        d.i === selectedDev.i ? { ...d, s: { ...d.s, delay: sec } } : d,
                      ),
                    }));
                  }}
                  className="h-1.5 w-24 cursor-pointer accent-[#e59a4b]"
                />
                <span className="font-mono-tech text-xs font-bold tabular-nums text-amber-300" dir="ltr">
                  {selectedDev.s.delay ?? 4}s
                </span>
              </div>
            )}

            {/* Live V20 Quick BOP Controls + Close-Up Screen Trigger */}
            {selectedDev.k === 'p_inv' && (
              <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[#e59a4b]/45 bg-[#141b2a] px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setV20ModalDevId(selectedDev.i)}
                  className="flex h-7 items-center gap-1 whitespace-nowrap rounded-lg border border-[#e59a4b]/60 bg-[#e59a4b]/18 px-2 text-[11px] font-extrabold text-[#f3ba78] hover:bg-[#e59a4b]/30"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>شاشة V20</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'HAND')}
                  className={`h-7 whitespace-nowrap rounded-lg px-2 text-[11px] font-extrabold ${
                    selectedDev.s.invHand
                      ? 'bg-[#e59a4b] text-[#090d14]'
                      : 'bg-[#0b101b] text-slate-300 hover:text-white'
                  }`}
                >
                  {selectedDev.s.invHand ? 'HAND' : 'AUTO'}
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'I')}
                  className="h-7 rounded-lg bg-emerald-700/85 px-2 text-[11px] font-extrabold text-white hover:bg-emerald-600"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'O')}
                  className="h-7 rounded-lg bg-rose-700/85 px-2 text-[11px] font-extrabold text-white hover:bg-rose-600"
                >
                  O
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'M')}
                  className="h-7 rounded-lg bg-slate-800 px-2 font-mono-tech text-[11px] font-extrabold text-amber-200 hover:bg-slate-700"
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'OK')}
                  className="h-7 rounded-lg bg-slate-800 px-2 font-mono-tech text-[11px] font-extrabold text-sky-200 hover:bg-slate-700"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'DN')}
                  className="h-7 rounded-lg bg-slate-800 px-2 font-mono-tech text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => handleV20Button(selectedDev.i, 'UP')}
                  className="h-7 rounded-lg bg-slate-800 px-2 font-mono-tech text-[11px] font-bold text-slate-200 hover:bg-slate-700"
                >
                  ▲
                </button>
              </div>
            )}

            {selectedDev.k === 'p_plc' && (
              <button
                type="button"
                onClick={() => setPlcModalDevId(selectedDev.i)}
                className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-teal-400/60 bg-teal-500/15 px-2.5 text-xs font-bold text-teal-200 hover:bg-teal-500/25"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>برمجة اللادر</span>
              </button>
            )}

            {selectedDev.k === 'p_hmi' && (
              <button
                type="button"
                onClick={() => setHmiModalDevId(selectedDev.i)}
                className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>شاشة وبرمجة WinCC</span>
              </button>
            )}

            {selectedDev.k === 'p_sm1221' && (() => {
              const isDocked = Boolean(simWs.out[selectedDev.i]?.smDocked);
              const anyPlc = simWs.c.find((d) => d.k === 'p_plc');
              if (isDocked) {
                return (
                  <button
                    type="button"
                    onClick={() => {
                      industrialAudio.playDockSnap(false);
                      setWs((prev) => {
                        const withH = pushHist(prev);
                        const smChain = getDockedSmChain(withH.c, selectedDev.i);
                        const moveIds = new Set([selectedDev.i, ...smChain.map((s) => s.i)]);
                        const movedPrefixes = [...moveIds].map((id) => `${id}:`);
                        const sc = getDeviceScale(selectedDev);
                        const shiftX = Math.round(70 * sc);
                        const next = {
                          ...withH,
                          msg: 'تم فصل وحدة التوسعة SM 1221 عن الـ PLC.',
                          c: withH.c.map((d) =>
                            moveIds.has(d.i) ? { ...d, x: d.x + shiftX } : d,
                          ),
                          w: withH.w.map((wire) =>
                            (wire[5] || wire[6]) &&
                            movedPrefixes.some((pf) => wire[0].startsWith(pf) || wire[1].startsWith(pf))
                              ? ([wire[0], wire[1], wire[2], wire[3], wire[4]] as WorkshopWire)
                              : wire,
                          ),
                        };
                        autoSave(next);
                        return next;
                      });
                    }}
                    className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                  >
                    <span>فصل عن الـ PLC</span>
                  </button>
                );
              }
              if (anyPlc) {
                return (
                  <button
                    type="button"
                    onClick={() => {
                      industrialAudio.playDockSnap(true);
                      setWs((prev) => {
                        const withH = pushHist(prev);
                        const curSm = findDevice(withH.c, selectedDev.i);
                        if (!curSm) return prev;
                        const plcs = withH.c.filter((d) => d.k === 'p_plc');
                        if (!plcs.length) return prev;
                        // Pick the nearest PLC on the workbench
                        const targetPlc = plcs.reduce((best, p) =>
                          Math.hypot(p.x - curSm.x, p.y - curSm.y) <
                          Math.hypot(best.x - curSm.x, best.y - curSm.y)
                            ? p
                            : best,
                        );
                        const sc = getDeviceScale(targetPlc);
                        const smChain = getDockedSmChain(withH.c, curSm.i);
                        const movingIds = new Set([curSm.i, ...smChain.map((s) => s.i)]);
                        const existingChain = getDockedSmChain(withH.c, targetPlc.i).filter(
                          (s) => !movingIds.has(s.i),
                        );
                        const startX =
                          targetPlc.x +
                          WORKSHOP_CATALOG.p_plc.w * sc +
                          existingChain.length * WORKSHOP_CATALOG.p_sm1221.w * sc;
                        const slotPosMap = new Map<number, { x: number; y: number }>();
                        [curSm, ...smChain].forEach((m, idx) => {
                          slotPosMap.set(m.i, {
                            x: Math.round(startX + idx * WORKSHOP_CATALOG.p_sm1221.w * sc),
                            y: targetPlc.y,
                          });
                        });
                        const movedPrefixes = [...movingIds].map((id) => `${id}:`);
                        const next = {
                          ...withH,
                          msg: 'تم دمج وحدة التوسعة SM 1221 مع الـ PLC عبر ناقل الـ Backplane بنجاح ✓',
                          c: withH.c.map((d) => {
                            const pos = slotPosMap.get(d.i);
                            return pos
                              ? { ...d, x: pos.x, y: pos.y, s: { ...d.s, scale: sc } }
                              : d;
                          }),
                          w: withH.w.map((wire) =>
                            (wire[5] || wire[6]) &&
                            movedPrefixes.some((pf) => wire[0].startsWith(pf) || wire[1].startsWith(pf))
                              ? ([wire[0], wire[1], wire[2], wire[3], wire[4]] as WorkshopWire)
                              : wire,
                          ),
                        };
                        autoSave(next);
                        return next;
                      });
                    }}
                    className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <span>دمج مع الـ PLC</span>
                  </button>
                );
              }
              return null;
            })()}

            {/* Per-device resize controls (- / 100% / +) */}
            {(() => {
              const curScale = getDeviceScale(selectedDev);
              const pct = Math.round(curScale * 100);
              const applyScale = (nextSc: number) => {
                const clamped = Math.max(0.4, Math.min(2.2, Math.round(nextSc * 20) / 20));
                industrialAudio.playButtonClick();
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const target = findDevice(withH.c, selectedDev.i);
                  const hostPlc =
                    target?.k === 'p_sm1221' ? findDockedRackPlc(withH.c, target) : undefined;
                  const anchor = hostPlc ?? target;
                  const dockedChain =
                    anchor?.k === 'p_plc' ? getDockedSmChain(withH.c, anchor.i) : [];
                  const chainPosMap = new Map<number, { x: number; y: number }>();
                  if (anchor && dockedChain.length > 0) {
                    let curX = anchor.x + WORKSHOP_CATALOG.p_plc.w * clamped;
                    dockedChain.forEach((sm) => {
                      chainPosMap.set(sm.i, { x: Math.round(curX), y: anchor.y });
                      curX += WORKSHOP_CATALOG.p_sm1221.w * clamped;
                    });
                  }
                  const next = {
                    ...withH,
                    msg: `حجم القطعة: ${Math.round(clamped * 100)}%`,
                    c: withH.c.map((d) => {
                      if (anchor && d.i === anchor.i) {
                        return { ...d, s: { ...d.s, scale: clamped } };
                      }
                      const smPos = chainPosMap.get(d.i);
                      if (smPos) {
                        return { ...d, x: smPos.x, y: smPos.y, s: { ...d.s, scale: clamped } };
                      }
                      return d;
                    }),
                  };
                  autoSave(next);
                  return next;
                });
              };
              return (
                <div className="flex h-9 shrink-0 items-center overflow-hidden rounded-lg border border-sky-400/40 bg-[#101827]">
                  <button
                    type="button"
                    onClick={() => applyScale(curScale - 0.1)}
                    disabled={curScale <= 0.41}
                    title="تصغير القطعة"
                    className="flex h-full items-center px-2 text-slate-200 hover:bg-sky-500/20 disabled:opacity-35"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyScale(1)}
                    title="إرجاع الحجم الطبيعي 100%"
                    className="h-full border-x border-white/10 px-2 font-mono-tech text-[11px] font-bold text-sky-200 hover:bg-sky-500/15"
                    dir="ltr"
                  >
                    {pct}%
                  </button>
                  <button
                    type="button"
                    onClick={() => applyScale(curScale + 0.1)}
                    disabled={curScale >= 2.19}
                    title="تكبير القطعة"
                    className="flex h-full items-center px-2 text-slate-200 hover:bg-sky-500/20 disabled:opacity-35"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => {
                setInfoDevId(selectedDev.i);
                setModal('info');
              }}
              className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2.5 text-xs text-slate-100 hover:border-white/25"
            >
              <Info className="h-3.5 w-3.5" />
              <span>معلومات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNameInput(selectedDev.s.label || '');
                setModal('rename');
              }}
              className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2.5 text-xs text-slate-100 hover:border-white/25"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>اسم</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const newId = withH.id;
                  const next = {
                    ...withH,
                    id: newId + 1,
                    selc: newId,
                    c: [
                      ...withH.c,
                      {
                        i: newId,
                        k: selectedDev.k,
                        x: selectedDev.x + 30,
                        y: selectedDev.y + 30,
                        s: { ...selectedDev.s, k: false, elapsed: 0, timed: false },
                      },
                    ],
                  };
                  autoSave(next);
                  return next;
                });
              }}
              className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2.5 text-xs text-slate-100 hover:border-white/25"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>نسخ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    selc: null,
                    c: withH.c.filter((d) => d.i !== selectedDev.i),
                    w: withH.w.filter(
                      (w) => ![w[0], w[1]].some((r) => r.split(':')[0] === String(selectedDev.i)),
                    ),
                  };
                  autoSave(next);
                  return next;
                });
              }}
              className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-500/50 bg-rose-950/60 px-2.5 text-xs text-rose-200 hover:bg-rose-900/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>مسح</span>
            </button>
          </>
        ) : pickedWire ? (
          (() => {
            const isPickedEth =
              isEthPinRef(simWs.c, pickedWire[0]) && isEthPinRef(simWs.c, pickedWire[1]);
            const pickedEthLive = Boolean(
              isPickedEth && simWs.run && simWs.live?.[pickedWire[0] + pickedWire[1]] === 'LAN',
            );
            const palette = isPickedEth
              ? ([
                  ['أبيض Cat6', '#f1f5f9'],
                  ['رمادي Cat5e', '#94a3b8'],
                  ['أزرق Cat6', '#2563eb'],
                  ['أخضر PROFINET', '#15803d'],
                ] as const)
              : WORKSHOP_WIRES;
            return (
              <>
                <span
                  className={`shrink-0 text-xs font-extrabold ${
                    isPickedEth ? 'text-emerald-300' : 'text-sky-300'
                  }`}
                >
                  {isPickedEth
                    ? pickedEthLive
                      ? 'كابل شبكة PROFINET (RJ45 · متصل)'
                      : 'كابل شبكة PROFINET (RJ45)'
                    : 'السلك'}
                </span>
                {palette.map(([label, hex]) => (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => {
                      setWs((prev) => {
                        const withH = pushHist(prev);
                        const nextW = withH.w.map((w, idx) =>
                          idx === prev.pick
                            ? ([w[0], w[1], hex || undefined, w[3], w[4], w[5], w[6]] as WorkshopWire)
                            : w,
                        );
                        const next = { ...withH, col: isPickedEth ? withH.col : hex || undefined, w: nextW };
                        autoSave(next);
                        return next;
                      });
                    }}
                    className="h-8 min-w-[34px] shrink-0 rounded-lg border border-white/20 px-1.5 text-[11px] font-bold text-slate-100"
                    style={{ backgroundColor: hex || '#1e293b' }}
                  >
                    {hex ? '' : 'تلقائي'}
                  </button>
                ))}

                {/* Wire Gauge Toggle for Electrical Wires Only (hidden for RJ45 PROFINET Cat6 cables) */}
                {!isPickedEth && (
                  <div className="flex shrink-0 items-center rounded-lg border border-white/[0.1] bg-[#080c14] p-0.5">
                    {(
                      [
                        [undefined, 'تلقائي'],
                        ['power', '2.5mm²'],
                        ['ctrl', '1.0mm²'],
                      ] as const
                    ).map(([gVal, gLabel]) => (
                      <button
                        key={gLabel}
                        type="button"
                        onClick={() => {
                          setWs((prev) => {
                            const withH = pushHist(prev);
                            const nextW = withH.w.map((w, idx) =>
                              idx === prev.pick
                                ? ([w[0], w[1], w[2], w[3], gVal, w[5], w[6]] as WorkshopWire)
                                : w,
                            );
                            const next = { ...withH, w: nextW };
                            autoSave(next);
                            return next;
                          });
                        }}
                        className={`h-7 whitespace-nowrap rounded-md px-2 text-[11px] font-bold ${
                          pickedWire[4] === gVal ? 'bg-sky-500/25 text-sky-200' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {gLabel}
                      </button>
                    ))}
                  </div>
                )}

            {(pickedWire[5] || (pickedWire[6] && pickedWire[6].length > 0)) && (
              <button
                type="button"
                onClick={() => {
                  industrialAudio.playButtonClick();
                  setWs((prev) => {
                    const withH = pushHist(prev);
                    const nextW = withH.w.map((w, idx) =>
                      idx === prev.pick
                        ? ([w[0], w[1], w[2], w[3], w[4], undefined, undefined] as WorkshopWire)
                        : w,
                    );
                    const next = { ...withH, w: nextW, msg: 'رجع السلك لمساره التلقائي.' };
                    autoSave(next);
                    return next;
                  });
                }}
                className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-sky-400/45 bg-sky-500/15 px-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة المسار</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setWireLabelInput(pickedWire[3] || '');
                setModal('wireLabel');
              }}
              className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2 text-xs text-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>ترميل</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const w = withH.w[prev.pick!];
                  return {
                    ...withH,
                    carry: [w[2], w[3]],
                    sel: w[1],
                    w: withH.w.filter((_, i) => i !== prev.pick),
                    pick: null,
                    msg: 'دوس على الطرف الجديد للسلك.',
                  };
                });
              }}
              className="h-8 shrink-0 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2 font-mono-tech text-[11px] text-slate-200"
            >
              ↔ {formatEndpoint(pickedWire[0])}
            </button>

            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const w = withH.w[prev.pick!];
                  return {
                    ...withH,
                    carry: [w[2], w[3]],
                    sel: w[0],
                    w: withH.w.filter((_, i) => i !== prev.pick),
                    pick: null,
                    msg: 'دوس على الطرف الجديد للسلك.',
                  };
                });
              }}
              className="h-8 shrink-0 whitespace-nowrap rounded-lg border border-white/[0.1] bg-[#131c2c] px-2 font-mono-tech text-[11px] text-slate-200"
            >
              ↔ {formatEndpoint(pickedWire[1])}
            </button>

            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    w: withH.w.filter((_, idx) => idx !== prev.pick),
                    pick: null,
                  };
                  autoSave(next);
                  return next;
                });
              }}
              aria-label="مسح السلك"
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-rose-500/50 bg-rose-950/60 px-2.5 text-xs text-rose-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
              </>
            );
          })()
        ) : (
          <>
            <span className="shrink-0 text-xs font-bold text-slate-400">لون السلك:</span>
            {WORKSHOP_WIRES.map(([label, hex]) => {
              const active = (ws.col || '') === hex;
              return (
                <button
                  key={label}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => setWs((p) => ({ ...p, col: hex || undefined }))}
                  className={`h-7 min-w-[30px] shrink-0 rounded-lg border border-white/20 px-1.5 text-[10px] font-bold transition ${
                    active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0d1320]' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex || '#1e293b' }}
                >
                  {hex ? '' : 'تلقائي'}
                </button>
              );
            })}

            <div className="mx-1 h-5 w-px shrink-0 bg-white/[0.08]" />

            {/* Default Wire Gauge Picker */}
            <span className="shrink-0 text-xs font-bold text-slate-400">السمك:</span>
            <div className="flex shrink-0 items-center rounded-lg border border-white/[0.08] bg-[#080c14] p-0.5">
              {(
                [
                  ['auto', 'تلقائي'],
                  ['power', 'باور 2.5mm²'],
                  ['ctrl', 'كنترول 1mm²'],
                ] as Array<[WireGauge, string]>
              ).map(([gVal, gLabel]) => (
                <button
                  key={gVal}
                  type="button"
                  onClick={() => setWs((p) => ({ ...p, wireGauge: gVal }))}
                  className={`h-7 whitespace-nowrap rounded-md px-2 text-[11px] font-bold transition ${
                    (ws.wireGauge || 'auto') === gVal
                      ? 'bg-[#e59a4b]/20 text-[#f3ba78]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {gLabel}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Minimal Inline Technical Footer (Zero Static Pills) */}
      <footer className="flex items-center justify-between border-t border-white/[0.06] bg-[#090e17] px-3 py-1 text-[11px] text-slate-400">
        <div className="font-mono-tech tabular-nums">
          {simWs.c.length} قطعة · {simWs.w.length} سلك
        </div>
        <div>
          {simWs.run ? 'الدائرة تحت الجهد' : 'وضع التصميم والتسليك'} ·{' '}
          {toolMode === 'wire' ? 'أداة التسليك' : toolMode === 'meter' ? 'أفوميتر رقمي' : 'تفاعل حر'}
        </div>
      </footer>

      {/* Hidden File Input for JSON Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const txt = await f.text();
            setWs((prev) => {
              const withH = pushHist(prev);
              const next = restoreWorkshop(txt, withH);
              wfit(next.c, next.pan);
              return next;
            });
            setModal('none');
          } catch {
            setWs((p) => ({ ...p, msg: 'الملف ده مش مشروع ماكس باور.' }));
            setModal('none');
          }
        }}
      />

      {/* Mobile / Tablet Parts Bottom Sheet */}
      {modal === 'add' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px]"
          onClick={() => setModal('none')}
        >
          <div
            className="flex h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0d1320] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <h2 className="m-0 text-sm font-extrabold text-white">مكتبة القطع الحقيقية</h2>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderPartsList(false)}</div>
          </div>
        </div>
      )}

      {/* Project & 5 Real Presets Modal */}
      {modal === 'menu' && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setModal('none')}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/[0.1] border-t-[#e59a4b]/55 bg-[#0e1522] p-4 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-base font-extrabold text-white">دوائر جاهزة ومشاريع الورشة</h2>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PRESET_CARDS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => loadPreset(p.key)}
                    className={`flex flex-col items-start gap-0.5 rounded-xl border p-3 text-right transition hover:brightness-110 active:scale-[0.99] ${p.accent} ${
                      p.key === 'plc' ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <span className="text-xs font-extrabold">{p.title}</span>
                    <span className="text-[11px] opacity-80">{p.desc}</span>
                  </button>
                ))}
              </div>

              <div className="border-t border-white/[0.08] pt-3">
                <div className="flex gap-2">
                  <input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="اكتب اسم المشروع لحفظه..."
                    maxLength={30}
                    className="min-h-[42px] flex-1 rounded-xl border border-white/[0.1] bg-[#080c14] px-3 text-sm text-white placeholder:text-slate-500 focus:border-[#e59a4b]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const n = projectName.trim();
                      if (!n) {
                        setProjectMsg('اكتب اسم للمشروع الأول.');
                        return;
                      }
                      const saved = JSON.parse((safeStore(STORAGE_PROJECTS) as string) || '{}') as Record<string, string>;
                      saved[n] = snapWorkshop(ws);
                      const ok = safeStore(STORAGE_PROJECTS, JSON.stringify(saved));
                      setSavedNames(Object.keys(saved));
                      setProjectMsg(ok ? 'اتحفظ المشروع بنجاح.' : 'الحفظ مش متاح هنا. استخدم تصدير ملف.');
                    }}
                    className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-500/55 bg-emerald-900/50 px-3.5 text-xs font-bold text-emerald-100 hover:bg-emerald-800/60"
                  >
                    <Save className="h-4 w-4" />
                    <span>حفظ</span>
                  </button>
                </div>

                {projectMsg && <p className="mt-1.5 mb-0 text-xs text-amber-300">{projectMsg}</p>}

                {savedNames.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {savedNames.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          const saved = JSON.parse((safeStore(STORAGE_PROJECTS) as string) || '{}') as Record<string, string>;
                          if (saved[n]) {
                            setWs((prev) => {
                              const withH = pushHist(prev);
                              const next = restoreWorkshop(saved[n], withH);
                              wfit(next.c, next.pan);
                              return next;
                            });
                            setModal('none');
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#131c2c] px-2.5 py-1.5 text-xs text-slate-200 hover:border-[#e59a4b]/55"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[#e59a4b]" />
                        <span>{n}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([snapWorkshop(ws)], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'maxpower-workshop.json';
                    a.click();
                  }}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-white/[0.1] bg-[#131c2c] text-xs font-bold text-slate-100 hover:border-white/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تصدير</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-white/[0.1] bg-[#131c2c] text-xs font-bold text-slate-100 hover:border-white/25"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>فتح ملف</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWs((prev) => {
                      const withH = pushHist(prev);
                      const next = {
                        ...withH,
                        c: [],
                        w: [],
                        sel: null,
                        pick: null,
                        selc: null,
                        meterA: null,
                        meterB: null,
                        run: false,
                        pan: false,
                        shortTripMsg: '',
                        msg: '',
                      };
                      autoSave(next);
                      return next;
                    });
                    setCam({ x: -30, y: -30, w: 940, h: 920 });
                    setModal('none');
                  }}
                  className="flex min-h-[40px] items-center justify-center rounded-xl border border-rose-500/45 bg-rose-950/60 text-xs font-bold text-rose-200 hover:bg-rose-900/60"
                >
                  ورشة فاضية
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Device Info Modal */}
      {modal === 'info' && infoDev && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setModal('none')}
        >
          <div
            className="max-h-[78vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/[0.1] border-t-[#e59a4b]/55 bg-[#0e1522] p-4 shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-extrabold text-white">
                {WORKSHOP_CATALOG[infoDev.k].n}
              </h2>
              {infoDev.k === 'p_inv' && (
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    setV20ModalDevId(infoDev.i);
                  }}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/55 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-500/25"
                >
                  <Sliders className="h-4 w-4 text-amber-300" />
                  <span>فتح شاشة V20</span>
                </button>
              )}
              {infoDev.k === 'p_plc' && (
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    setPlcModalDevId(infoDev.i);
                  }}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-teal-400/55 bg-teal-500/15 px-2.5 text-xs font-extrabold text-teal-200 hover:bg-teal-500/25"
                >
                  <Cpu className="h-4 w-4 text-teal-300" />
                  <span>برمجة اللادر (PLC)</span>
                </button>
              )}
              {infoDev.k === 'p_hmi' && (
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    setHmiModalDevId(infoDev.i);
                  }}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-400/55 bg-emerald-500/15 px-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Monitor className="h-4 w-4 text-emerald-300" />
                  <span>فتح شاشة HMI</span>
                </button>
              )}
            </div>

            <div className="mb-3 rounded-lg border border-white/10 bg-[#090e17] p-2.5">
              <div className="mb-1 text-[11px] font-bold text-sky-400">المواصفات الهندسية</div>
              <p className="m-0 text-xs leading-relaxed text-slate-200">
                {WORKSHOP_CATALOG[infoDev.k].job}
              </p>
              {(infoDev.k === 'mot' || infoDev.k === 'mot6') && (
                <div className="mt-2 flex flex-wrap gap-3 border-t border-white/10 pt-2 text-[11px] text-slate-300">
                  <span>
                    الحالة:{' '}
                    <b className="text-white">
                      {simWs.out[infoDev.i]?.motDir === 'cw'
                        ? 'دوران يمين (CW)'
                        : simWs.out[infoDev.i]?.motDir === 'ccw'
                          ? 'دوران شمال (CCW)'
                          : simWs.out[infoDev.i]?.motDir === 'phase_loss'
                            ? 'فقد فازة'
                            : 'متوقف'}
                    </b>
                  </span>
                  {infoDev.k === 'mot6' && (
                    <span>
                      التوصيل:{' '}
                      <b className="text-amber-300">
                        {simWs.out[infoDev.i]?.motConn === 'star'
                          ? 'نجمة (Y)'
                          : simWs.out[infoDev.i]?.motConn === 'delta'
                            ? 'مثلث (Δ)'
                            : simWs.out[infoDev.i]?.motConn === 'fault'
                              ? 'خطأ ربط الملفات'
                              : 'أطراف مفتوحة'}
                      </b>
                    </span>
                  )}
                  <span className="font-mono-tech tabular-nums">
                    التيار: <b className="text-emerald-300">{(simWs.out[infoDev.i]?.amps ?? 0).toFixed(1)} A</b>
                  </span>
                </div>
              )}
            </div>

            {/* Per-device size slider inside Info modal */}
            {(() => {
              const infoScale = getDeviceScale(infoDev);
              const pct = Math.round(infoScale * 100);
              const updateInfoScale = (val: number) => {
                const clamped = Math.max(0.4, Math.min(2.2, Math.round(val * 20) / 20));
                setWs((prev) => {
                  const next = {
                    ...prev,
                    c: prev.c.map((d) =>
                      d.i === infoDev.i ? { ...d, s: { ...d.s, scale: clamped } } : d,
                    ),
                  };
                  autoSave(next);
                  return next;
                });
              };
              return (
                <div className="mb-3 rounded-xl border border-white/10 bg-[#090e17] p-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">حجم القطعة على البوردة</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tech font-bold text-sky-300" dir="ltr">
                        {pct}%
                      </span>
                      {pct !== 100 && (
                        <button
                          type="button"
                          onClick={() => updateInfoScale(1)}
                          className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25"
                        >
                          100%
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={220}
                    step={5}
                    value={pct}
                    onChange={(e) => updateInfoScale(Number(e.target.value) / 100)}
                    className="h-2 w-full cursor-pointer accent-sky-400"
                  />
                </div>
              );
            })()}

            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-sky-400">الأطراف المتوصلة:</div>
              {WORKSHOP_CATALOG[infoDev.k].t.map((t) => {
                const ref = `${infoDev.i}:${t[0]}`;
                const to = simWs.w
                  .filter((w) => [w[0], w[1]].includes(ref))
                  .map((w) => {
                    const other = w[0] === ref ? w[1] : w[0];
                    const [jStr, u] = other.split(':');
                    const otherDev = findDevice(simWs.c, Number(jStr));
                    return `${otherDev ? otherDev.s.label || WORKSHOP_CATALOG[otherDev.k].n.split(' ·')[0] : jStr} (${u})`;
                  });
                if (!to.length) return null;
                return (
                  <div key={t[0]} className="rounded-lg bg-[#090e17] px-2.5 py-1.5 text-slate-200">
                    <b className="font-mono-tech text-amber-300">{t[0]}</b> ← {to.join('، ')}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setWs((prev) => {
                    const withH = pushHist(prev);
                    const next = {
                      ...withH,
                      sel: null,
                      pick: null,
                      selc: null,
                      c: withH.c.filter((d) => d.i !== infoDev.i),
                      w: withH.w.filter(
                        (w) => ![w[0], w[1]].some((r) => r.split(':')[0] === String(infoDev.i)),
                      ),
                    };
                    autoSave(next);
                    return next;
                  });
                  setModal('none');
                }}
                className="min-h-[42px] rounded-xl border border-rose-500/50 bg-rose-950/60 text-xs font-bold text-rose-100"
              >
                شيل الجهاز
              </button>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="min-h-[42px] rounded-xl border border-white/[0.1] bg-[#131c2c] text-xs font-bold text-slate-100"
              >
                اقفل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Device Modal */}
      {modal === 'rename' && selectedDev && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setModal('none')}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-white/[0.1] border-t-[#e59a4b]/55 bg-[#0e1522] p-4 sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="m-0 mb-2 text-base font-extrabold text-white">اسم الجهاز على اللوحة</h2>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={30}
              className="mb-3 min-h-[42px] w-full rounded-xl border border-white/[0.1] bg-[#080c14] px-3 text-sm text-white focus:border-[#e59a4b]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    c: withH.c.map((d) =>
                      d.i === selectedDev.i
                        ? { ...d, s: { ...d.s, label: nameInput.trim() || undefined } }
                        : d,
                    ),
                  };
                  autoSave(next);
                  return next;
                });
                setModal('none');
              }}
              className="min-h-[42px] w-full rounded-xl bg-[#e59a4b] text-sm font-extrabold text-[#090d14]"
            >
              حفظ الاسم
            </button>
          </div>
        </div>
      )}

      {/* Edit Wire Label Modal */}
      {modal === 'wireLabel' && pickedWire && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setModal('none')}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-white/[0.1] border-t-[#e59a4b]/55 bg-[#0e1522] p-4 sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="m-0 mb-2 text-base font-extrabold text-white">رقم السلك (الترميل)</h2>
            <input
              value={wireLabelInput}
              onChange={(e) => setWireLabelInput(e.target.value)}
              maxLength={12}
              dir="ltr"
              placeholder="L1 / 24V / DI1..."
              className="mb-3 min-h-[42px] w-full rounded-xl border border-white/[0.1] bg-[#080c14] px-3 font-mono-tech text-sm text-white focus:border-[#e59a4b]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const nextW = withH.w.map((w, idx) =>
                    idx === prev.pick
                      ? ([w[0], w[1], w[2], wireLabelInput.trim() || undefined, w[4], w[5], w[6]] as WorkshopWire)
                      : w,
                  );
                  const next = { ...withH, w: nextW };
                  autoSave(next);
                  return next;
                });
                setModal('none');
              }}
              className="min-h-[42px] w-full rounded-xl bg-[#e59a4b] text-sm font-extrabold text-[#090d14]"
            >
              حفظ الرقم
            </button>
          </div>
        </div>
      )}

      {(() => {
        const v20Dev = v20ModalDevId !== null ? findDevice(simWs.c, v20ModalDevId) : undefined;
        if (!v20Dev || v20Dev.k !== 'p_inv') return null;
        const v20Out = simWs.out[v20Dev.i] || {};
        const params = { ...getDefaultWorkshopV20Params(), ...(v20Dev.s.invParams || {}) };
        const menu = v20Dev.s.invMenu || 'disp';
        const pi = v20Dev.s.invPi ?? 0;
        const di = v20Dev.s.invDi ?? 0;
        const hz = v20Out.hz || 0;
        const hasAi = v20Out.invAinVolts !== null && v20Out.invAinVolts !== undefined;
        const statusLed = v20Out.fault ? '#ef4444' : v20Out.run ? '#22c55e' : '#f59e0b';

        let mainText = '';
        let topLeft = '';
        let subUnit = '';
        if (v20Out.fault) {
          mainText = v20Out.fault;
          topLeft = 'FAULT !';
          subUnit = 'CHECK WIRING';
        } else if (menu === 'par') {
          const pKey = WORKSHOP_V20_PARAM_LIST[pi]?.[0] || 'P0700';
          mainText = v20Dev.s.invEdit ? String(params[pKey]) : pKey;
          topLeft = v20Dev.s.invEdit ? `${pKey} · EDIT` : 'PARAM';
          subUnit = v20Dev.s.invEdit ? '▲▼ · OK SAVE' : 'OK EDIT · M EXIT';
        } else {
          const amps = hz > 0.1 ? 1.1 + hz * 0.045 : 0;
          const volts = Math.round((hz / Math.max(1, params.P1082 || 50)) * 230);
          const tg = v20Out.invTargetHz ?? 0;
          const vals = [hz.toFixed(2), String(volts), amps.toFixed(2), '325', tg.toFixed(2)];
          const units = ['Hz', 'V', 'A', 'V DC', 'SET Hz'];
          mainText = vals[di % 5];
          subUnit = units[di % 5];
          const dirMark = v20Out.run ? (v20Out.invRev ? ' ◀REV' : ' ▶') : '';
          topLeft = v20Out.noJumper
            ? 'NO 12-14!'
            : v20Out.noload
              ? 'A922'
              : v20Dev.s.invHand
                ? `HAND ✋${dirMark}`
                : params.P0700 === 0
                  ? 'CMD OFF'
                  : params.P0700 === 1
                    ? `BOP${dirMark}`
                    : params.P1000 === 1
                      ? `DI·MOP${dirMark}`
                      : params.P1000 === 2
                        ? `AI1 ${(hasAi ? v20Out.invAinVolts! : 0).toFixed(1)}V${dirMark}`
                        : `SPD OFF${dirMark}`;
        }

        const faceSvg =
          V20_FACE_SVG +
          (simWs.run && v20Out.on
            ? `<rect x="212" y="548" width="478" height="194" rx="6" fill="#b9c7a4"/>` +
              `<rect x="772" y="557" width="20" height="20" rx="2" fill="${statusLed}"/>` +
              `<text x="668" y="690" style="text-anchor:end;direction:ltr;font:700 108px monospace;fill:#1d241b">${mainText}</text>` +
              `<text x="232" y="590" style="text-anchor:start;direction:ltr;font:700 30px monospace;fill:#1d241b">${topLeft}</text>` +
              `<text x="668" y="728" style="text-anchor:end;direction:ltr;font:700 26px monospace;fill:#1d241b">${subUnit}</text>`
            : '') +
          [
            [196, 833, 'O'],
            [330, 833, 'I'],
            [462, 833, 'M'],
            [596, 836, 'OK'],
          ]
            .map(
              ([x, y, k]) =>
                `<rect data-bop="${k}" x="${x}" y="${y}" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>`,
            )
            .join('') +
          `<rect data-bop="UP" x="727" y="600" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
          `<rect data-bop="DN" x="726" y="758" width="108" height="105" rx="8" fill="transparent" style="cursor:pointer"/>` +
          `<rect data-bop="HAND" x="488" y="944" width="194" height="54" rx="12" fill="${v20Dev.s.invHand ? '#38bdf8' : '#ffffff'}" fill-opacity="${v20Dev.s.invHand ? '0.26' : '0.09'}" stroke="${v20Dev.s.invHand ? '#38bdf8' : '#94a3b8'}" stroke-opacity="${v20Dev.s.invHand ? '0.92' : '0.5'}" stroke-width="3" style="cursor:pointer"/>`;

        const pKey = WORKSHOP_V20_PARAM_LIST[pi]?.[0] || 'P0700';
        const pInfo = WORKSHOP_V20_PARAM_INFO[pKey];
        const cmdModeTxt =
          v20Dev.s.invHand || params.P0700 === 1
            ? 'أزرار الشاشة (I/O)'
            : params.P0700 === 2
              ? `أطراف DI1/DI2${v20Out.invRev ? ' (عكسي)' : ''}`
              : 'معطّل (P0700=0)';
        const spdModeTxt =
          v20Dev.s.invHand || params.P1000 === 1
            ? `أسهم MOP (${v20Dev.s.invMop ?? 30}Hz)`
            : params.P1000 === 2
              ? `أنالوج AI1 (${(hasAi ? v20Out.invAinVolts! : 0).toFixed(1)}V)`
              : 'معطّل (P1000=0)';

        return (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-[2px] sm:items-center sm:p-4"
            onClick={() => setV20ModalDevId(null)}
          >
            <div
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#e59a4b]/45 bg-[#0e1522] p-4 shadow-2xl sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-sm font-extrabold text-white">
                    شاشة الإنفرتر · SINAMICS V20 ({v20Dev.s.label || 'INV-1'})
                  </h2>
                  <p className="m-0 mt-0.5 text-[11px] text-slate-400">
                    M للبارامترات · OK للتعديل والحفظ · HAND (M+OK) للتشغيل اليدوي المستقل
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setV20ModalDevId(null)}
                  aria-label="إغلاق"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/[0.08]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Power reminder if workshop isn't energized */}
              {!simWs.run && (
                <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-500/45 bg-amber-950/50 px-3 py-2 text-xs text-amber-100">
                  <span>الكهرباء مفصولة — شغّل الكهرباء لتنوير الشاشة</span>
                  <button
                    type="button"
                    onClick={toggleRun}
                    className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-extrabold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>تشغيل</span>
                  </button>
                </div>
              )}

              {/* Authentic Interactive V20 BOP Face SVG */}
              <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#090d14] p-2">
                <svg
                  viewBox="110 470 760 560"
                  className="block w-full select-none"
                  onClick={(e) => {
                    const key = ((e.target as Element)?.closest('[data-bop]') as HTMLElement | null)?.dataset.bop;
                    if (key) handleV20Button(v20Dev.i, key);
                  }}
                  dangerouslySetInnerHTML={{ __html: scopeSvgDefs(faceSvg, 'v20m_') }}
                />
              </div>

              {/* Live status & strict parameter readout */}
              <div className="mt-2.5 rounded-xl border border-white/[0.08] bg-[#090e17] px-3 py-2 text-xs text-slate-200">
                <div className="font-semibold text-[#f3ba78]">
                  {simWs.msg ||
                    (menu === 'par'
                      ? `${pKey} (${pInfo.name}) = ${params[pKey]} — ${pInfo.hint}`
                      : `التردد الفعلي: ${hz.toFixed(1)} Hz · ${v20Dev.s.invHand ? 'وضع HAND يدوي' : `AUTO (P0700=${params.P0700}, P1000=${params.P1000})`}`)}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tech text-[11px] text-slate-400">
                  <span>تغذية: {simWs.run && v20Out.on ? '230V ✓' : 'مفصولة'}</span>
                  <span>·</span>
                  <span>أمر: {cmdModeTxt}</span>
                  <span>·</span>
                  <span>سرعة: {spdModeTxt}</span>
                </div>
              </div>

              {/* Quick tactile bar under face */}
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleV20Button(v20Dev.i, 'HAND')}
                  className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-extrabold transition ${
                    v20Dev.s.invHand
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                      : 'border-white/[0.1] bg-[#131c2c] text-slate-200 hover:border-white/25'
                  }`}
                >
                  <Hand className="h-3.5 w-3.5" />
                  <span>{v20Dev.s.invHand ? 'وضع HAND (رجوع لـ AUTO)' : 'تبديل لوضع HAND (M+OK)'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {(() => {
        const plcDev = plcModalDevId !== null ? findDevice(simWs.c, plcModalDevId) : undefined;
        if (!plcDev || plcDev.k !== 'p_plc') return null;
        const plcOut = simWs.out[plcDev.i] || {};
        const cfg: WorkshopPlcConfig = plcDev.s.plc || getDefaultWorkshopPlcConfig();
        return (
          <Suspense fallback={null}>
            <S71200Modal
              mode="workshop"
              open
              onClose={() => setPlcModalDevId(null)}
              powered={Boolean(plcOut.on)}
              simRunning={simWs.run}
              diBits={plcOut.diBits || {}}
              dqBits={plcOut.dqBits || {}}
              aqVolts={plcOut.aqVolts ?? 0}
              smCount={plcOut.smCount ?? 0}
              p1Link={Boolean(plcOut.p1Link)}
              p2Link={Boolean(plcOut.p2Link)}
              hmiOnline={Boolean(plcOut.ladderTrace?.bitState?.['HMI_OK'])}
              ladderTrace={plcOut.ladderTrace}
              config={cfg}
              onChangeConfig={(nextCfg) => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const updated = runWorkshopSim({
                    ...withH,
                    c: withH.c.map((d) =>
                      d.i === plcDev.i
                        ? {
                            ...d,
                            s: {
                              ...d.s,
                              plc: nextCfg,
                              ...(nextCfg.ladder !== d.s.plc?.ladder ||
                              nextCfg.ladderGrid !== d.s.plc?.ladderGrid
                                ? { plcLadderState: undefined }
                                : {}),
                            },
                          }
                        : d,
                    ),
                  });
                  autoSave(updated);
                  return updated;
                });
              }}
            />
          </Suspense>
        );
      })()}

      {/* Authentic Siemens SIMATIC KTP700 Basic Runtime & WinCC Basic Designer Modal */}
      {(() => {
        const hmiDev = hmiModalDevId !== null ? findDevice(simWs.c, hmiModalDevId) : undefined;
        if (!hmiDev || hmiDev.k !== 'p_hmi') return null;
        const hmiOut = simWs.out[hmiDev.i] || {};

        const applyHmiDevicePatch = (
          patchFn: (d: WorkshopDevice) => WorkshopDevice,
          recordHistory = false,
        ) => {
          setWs((prev) => {
            const base = recordHistory ? pushHist(prev) : prev;
            const nextC = base.c.map((d) => (d.i === hmiDev.i ? patchFn(d) : d));
            const nextState = base.run
              ? runWorkshopSim({ ...base, c: nextC }, 0.001)
              : { ...base, c: nextC };
            autoSave(nextState);
            return nextState;
          });
        };

        return (
          <WorkshopHmiModal
            device={hmiDev}
            out={hmiOut}
            workshopRunning={simWs.run}
            onClose={() => setHmiModalDevId(null)}
            onUpdateProject={(nextProject, nextActiveScreenId) => {
              applyHmiDevicePatch(
                (d) => ({
                  ...d,
                  s: {
                    ...d.s,
                    hmiProject: nextProject,
                    hmiActiveScreenId: nextActiveScreenId ?? d.s.hmiActiveScreenId,
                  },
                }),
                true,
              );
            }}
            onSwitchScreen={(screenId) => {
              applyHmiDevicePatch((d) => ({
                ...d,
                s: { ...d.s, hmiActiveScreenId: screenId },
              }));
            }}
            onSetBit={(tag, value) => {
              industrialAudio.unlock();
              applyHmiDevicePatch((d) => {
                const nextWriteBits = { ...(d.s.hmiWriteBits || {}), [tag]: value };
                const nextWriteSeq = {
                  ...(d.s.hmiWriteSeq || {}),
                  [tag]: ((d.s.hmiWriteSeq || {})[tag] || 0) + 1,
                };
                const prevBtns = d.s.hmiBtns || [false, false, false, false];
                const nextBtns: [boolean, boolean, boolean, boolean] = [
                  Boolean(prevBtns[0]),
                  Boolean(prevBtns[1]),
                  Boolean(prevBtns[2]),
                  Boolean(prevBtns[3]),
                ];
                if (tag.startsWith('HMI_')) {
                  const idx = Number(tag.slice(4)) - 1;
                  if (idx >= 0 && idx < 4) nextBtns[idx] = value;
                }
                return {
                  ...d,
                  s: {
                    ...d.s,
                    hmiWriteBits: nextWriteBits,
                    hmiWriteSeq: nextWriteSeq,
                    hmiBtns: nextBtns,
                  },
                };
              });
            }}
            onToggleBit={(tag) => {
              industrialAudio.unlock();
              applyHmiDevicePatch((d) => {
                const curMap = d.s.hmiWriteBits || {};
                const prevBtns = d.s.hmiBtns || [false, false, false, false];
                let curVal = Boolean(curMap[tag]);
                // For PLC Memory bits (M*), always read the LIVE PLC memory bit first so HMI toggle never fights PLC Set/Reset logic
                if (tag.startsWith('M') && hmiOut.hmiPlc?.memBits && tag in hmiOut.hmiPlc.memBits) {
                  curVal = Boolean(hmiOut.hmiPlc.memBits[tag]);
                } else if (!(tag in curMap) && tag.startsWith('HMI_')) {
                  const idx = Number(tag.slice(4)) - 1;
                  if (idx >= 0 && idx < 4) curVal = Boolean(prevBtns[idx]);
                }
                const nextVal = !curVal;
                const nextWriteBits = { ...curMap, [tag]: nextVal };
                const nextWriteSeq = {
                  ...(d.s.hmiWriteSeq || {}),
                  [tag]: ((d.s.hmiWriteSeq || {})[tag] || 0) + 1,
                };
                const nextBtns: [boolean, boolean, boolean, boolean] = [
                  Boolean(prevBtns[0]),
                  Boolean(prevBtns[1]),
                  Boolean(prevBtns[2]),
                  Boolean(prevBtns[3]),
                ];
                if (tag.startsWith('HMI_')) {
                  const idx = Number(tag.slice(4)) - 1;
                  if (idx >= 0 && idx < 4) nextBtns[idx] = nextVal;
                }
                return {
                  ...d,
                  s: {
                    ...d.s,
                    hmiWriteBits: nextWriteBits,
                    hmiWriteSeq: nextWriteSeq,
                    hmiBtns: nextBtns,
                  },
                };
              });
            }}
            onWriteNum={(tag, value) => {
              industrialAudio.unlock();
              applyHmiDevicePatch((d) => {
                const nextWords = { ...(d.s.hmiWriteWords || {}), [tag]: value };
                const nextWriteSeq = {
                  ...(d.s.hmiWriteSeq || {}),
                  [tag]: ((d.s.hmiWriteSeq || {})[tag] || 0) + 1,
                };
                return {
                  ...d,
                  s: {
                    ...d.s,
                    hmiWriteWords: nextWords,
                    hmiWriteSeq: nextWriteSeq,
                    ...(tag === 'HMI_SP'
                      ? { hmiSp: Math.max(0, Math.min(100, Math.round(value))) }
                      : {}),
                  },
                };
              });
            }}
          />
        );
      })()}
    </div>
  );
};
