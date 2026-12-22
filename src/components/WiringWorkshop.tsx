import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Copy,
  Cpu,
  Download,
  FolderOpen,
  Gauge,
  Info,
  Maximize2,
  Menu,
  Pencil,
  Play,
  Plus,
  Redo2,
  Save,
  Square,
  Trash2,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  PANEL_DEVICE_KEYS,
  WORKSHOP_CATALOG,
  WORKSHOP_SVG_DEFS,
  WORKSHOP_WIRES,
} from '../data/workshopCatalog';
import {
  buildPreset,
  createInitialWorkshopState,
  findDevice,
  getDefaultWorkshopPlcConfig,
  nearTerminal,
  NET_COLORS,
  restoreWorkshop,
  roundWirePath,
  routePanelWire,
  runWorkshopSim,
  snapWorkshop,
  STORAGE_AUTO,
  STORAGE_PROJECTS,
  terminalPos,
} from '../engine/workshopSolver';
import type { DeviceType, WorkshopDevice, WorkshopPlcConfig, WorkshopState } from '../types/workshop';
import { ContactorReferenceModal } from './ContactorReferenceModal';
import { FuseReferenceModal } from './FuseReferenceModal';
import { InverterReferenceModal } from './InverterReferenceModal';
import { PowerSupplyReferenceModal } from './PowerSupplyReferenceModal';
import { RelayReferenceModal } from './RelayReferenceModal';
const S71200Modal = lazy(() =>
  import('./S71200Modal').then((m) => ({ default: m.S71200Modal })),
);

interface WiringWorkshopProps {
  onBackHome: () => void;
  initialPreset?: 'inv' | 'car' | 'pan';
}

interface CamBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const esc = (t: string) =>
  String(t).replace(/[&<>"]/g, (m) => `&#${m.charCodeAt(0)};`);

const fer = (x: number, y: number, d: number, c: string) =>
  `<g pointer-events="none"><rect x="${x - 3.2}" y="${d > 0 ? y : y - 11}" width="6.4" height="11" rx="1.6" fill="${c}" stroke="#050a14" stroke-opacity=".7" stroke-width=".8"/><rect x="${x - 2.4}" y="${d > 0 ? y - 2.4 : y - 1.2}" width="4.8" height="3.6" rx=".8" fill="#d1d5db" stroke="#6b7280" stroke-width=".5"/></g>`;

const sleeves = (t: string, x1: number, y1: number, d1: number, x2: number, y2: number, d2: number) =>
  [
    [x1, y1 + d1 * (16 + (Math.round(x1 / 12) % 2) * 13)],
    [x2, y2 + d2 * (16 + (Math.round(x2 / 12) % 2) * 13)],
  ]
    .map((a) => {
      const w = t.length * 6.2 + 8;
      return `<g pointer-events="none"><rect x="${a[0] - w / 2}" y="${a[1] - 6.5}" width="${w}" height="13" rx="2" fill="#fff" stroke="#6b7280" stroke-width=".8"/><text x="${a[0]}" y="${a[1] + 3.6}" style="font:700 9.5px sans-serif;text-anchor:middle;fill:#111;direction:ltr">${esc(t)}</text></g>`;
    })
    .join('');

function computeFitCam(cList: WorkshopDevice[], pan: boolean): CamBox {
  if (!cList.length) return { x: 0, y: 0, w: 680, h: 900 };
  const m = pan ? 300 : 0;
  const x = Math.min(...cList.map((c) => c.x)) - 50 - m;
  const y = Math.min(...cList.map((c) => c.y)) - 60;
  const X = Math.max(...cList.map((c) => c.x + WORKSHOP_CATALOG[c.k].w)) + 50 + m;
  const Y = Math.max(...cList.map((c) => c.y + WORKSHOP_CATALOG[c.k].h)) + 60 + (pan ? 200 : 0);
  return { x, y, w: X - x, h: Y - y };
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
  const [libTab, setLibTab] = useState<'classic' | 'panel'>('classic');
  const [infoDevId, setInfoDevId] = useState<number | null>(null);
  const [plcModalDevId, setPlcModalDevId] = useState<number | null>(null);
  const [refModal, setRefModal] = useState<'none' | 'inv' | 'k1' | 'relay' | 'fuse' | 'psu'>('none');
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

  const ptsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    multi?: boolean;
    before?: string;
    t?: string;
    c?: number;
    w?: number;
    x: number;
    y: number;
    ox?: number;
    oy?: number;
    moved: boolean;
    held?: boolean;
    wire?: boolean;
    timer?: number;
  } | null>(null);

  const autoSave = useCallback((state: WorkshopState) => {
    safeStore(STORAGE_AUTO, snapWorkshop(state));
  }, []);

  const pushHist = useCallback((state: WorkshopState): WorkshopState => {
    const nextHist = [...state.hist, snapWorkshop(state)];
    if (nextHist.length > 60) nextHist.shift();
    return { ...state, hist: nextHist, redo: [] };
  }, []);

  // Re-evaluate circuit & timers/motors periodically when running
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const clockStep = isMobile ? 200 : 80;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setWs((prev) => {
        if (!prev.run) return prev;
        const nextSim = runWorkshopSim(prev, clockStep / 1000);
        const hasMotor = Object.values(nextSim.out).some((o) => o.run);
        return {
          ...nextSim,
          a: hasMotor ? (prev.a + 27) % 360 : prev.a,
        };
      });
    }, clockStep);
    return () => window.clearInterval(id);
  }, []);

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
      const w = Math.min(3600, Math.max(220, prev.w * factor));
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
    setWs((prev) => {
      const next = runWorkshopSim({
        ...prev,
        run: !prev.run,
        sel: null,
        pick: null,
        selc: null,
        msg: '',
      });
      return next;
    });
  };

  const loadPreset = (key: 'inv' | 'car' | 'pan') => {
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
        run: false,
        msg: '',
      });
      autoSave(next);
      return next;
    });
    wfit(preset.c, preset.pan);
    setModal('none');
  };

  const addDevice = (k: DeviceType) => {
    const spec = WORKSHOP_CATALOG[k];
    const x = Math.round((cam.x + cam.w / 2 - spec.w / 2) / 10) * 10;
    const y = Math.round((cam.y + cam.h / 2 - spec.h / 2) / 10) * 10;
    setWs((prev) => {
      const withH = pushHist(prev);
      const newId = withH.id;
      const relayIdx = withH.c.filter((d) => d.k === 'p_r').length + 1;
      const fuseIdx = withH.c.filter((d) => d.k === 'p_f').length + 1;
      const psuIdx = withH.c.filter((d) => d.k === 'p_psu').length + 1;
      const devState =
        k === 'p_r'
          ? { label: `R${relayIdx}` }
          : k === 'p_f'
            ? { label: `F${fuseIdx}` }
            : k === 'p_psu'
              ? { label: `G-${psuIdx}` }
              : k === 'p_plc'
                ? { label: 'PLC1', plc: getDefaultWorkshopPlcConfig() }
                : {};
      const next = runWorkshopSim({
        ...withH,
        run: false,
        id: newId + 1,
        selc: newId,
        c: [...withH.c, { i: newId, k, x, y, s: devState }],
      });
      autoSave(next);
      return next;
    });
    setModal('none');
  };

  const simWs = useMemo(() => runWorkshopSim(ws), [ws]);

  // Build interactive SVG
  const svgMarkup = useMemo(() => {
    const WR = new Set(simWs.w.flatMap((w) => [w[0], w[1]]));
    const lod = cam.w > 900 ? '_s' : '';
    let o = WORKSHOP_SVG_DEFS;

    // Wires
    simWs.w.forEach((w, n) => {
      const [x1, y1, d1] = terminalPos(simWs.c, w[0]);
      const [x2, y2, d2] = terminalPos(simWs.c, w[1]);
      const off = 18 + (n % 7) * 5;
      const a = y1 + d1 * off;
      const b = y2 + d2 * off;
      const mx = (x1 + x2) / 2 + ((n % 9) - 4) * 9;
      const p = simWs.pan
        ? routePanelWire(simWs.c, n, w)
        : Math.abs(a - b) < 40
          ? `M${x1} ${y1}V${a}H${x2}V${y2}`
          : `M${x1} ${y1}V${a}H${mx}V${b}H${x2}V${y2}`;
      const rp = roundWirePath(p);
      const v = simWs.live?.[w[0] + w[1]];
      const base = w[2] || (v ? NET_COLORS[v] : '#64748b');
      const col = simWs.pick === n ? '#ffffff' : base;
      const pw =
        !simWs.pan &&
        [w[0], w[1]].some((r) => /^(L\d?|N|U|V|W|DC[+-]|PE|L2\/N)$/.test(r.split(':')[1] || ''));
      const th = simWs.pan ? 4 : pw ? 5.4 : 3.6;

      o +=
        `<g data-w="${n}" class="cursor-pointer">` +
        `<path d="${p}" fill="none" stroke="transparent" stroke-width="16"/>` +
        `<path d="${rp}" fill="none" stroke="#050a14" stroke-opacity=".75" stroke-width="${simWs.pick === n ? th + 5 : th + 2.4}" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path d="${rp}" fill="none" stroke="${col}" stroke-width="${simWs.pick === n ? th + 2 : th}" stroke-linejoin="round" stroke-linecap="round" ${v ? `style="filter:drop-shadow(0 0 8px ${col})"` : ''} ${simWs.run && v ? 'stroke-dasharray="14 3"' : ''}/>` +
        `<path d="${rp}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1" stroke-linecap="round" transform="translate(-.9 -.9)"/>` +
        fer(x1, y1, d1, col) +
        fer(x2, y2, d2, col) +
        '</g>' +
        (simWs.pan && w[3] ? sleeves(w[3], x1, y1, d1, x2, y2, d2) : '');
    });

    // Live drag-from-terminal wire preview
    if (simWs.drag && gestureRef.current?.t) {
      const [dx1, dy1] = terminalPos(simWs.c, gestureRef.current.t);
      o += `<path d="M${dx1} ${dy1}L${simWs.drag.x} ${simWs.drag.y}" fill="none" stroke="${simWs.col || '#94a3b8'}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="2 6" pointer-events="none"/>`;
      if (simWs.tgt) {
        const [tx, ty] = terminalPos(simWs.c, simWs.tgt);
        o += `<circle cx="${tx}" cy="${ty}" r="13" fill="none" stroke="#38bdf8" stroke-width="3" pointer-events="none"/>`;
      }
    }

    // Devices & terminals
    simWs.c.forEach((c) => {
      const k = WORKSHOP_CATALOG[c.k];
      const isPanelPhoto = PANEL_DEVICE_KEYS.has(c.k);
      o += `<g transform="translate(${c.x} ${c.y})">`;
      if (simWs.selc === c.i) {
        o += `<rect x="-12" y="-30" width="${k.w + 24}" height="${k.h + 62}" rx="10" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="10 6"/>`;
      }
      if (c.s.label) {
        o += `<text x="${k.w / 2}" y="-34" style="font-size:16px;font-weight:700;fill:#e2e8f0;text-anchor:middle">${esc(c.s.label)}</text>`;
      }
      o += `<g data-c="${c.i}" class="tap" role="button" tabindex="0" aria-label="${esc(k.n)}">${k.d(c.s, simWs.out[c.i] || {}, simWs.a, lod)}</g>`;
      o += k.t
        .map((t) => {
          const r = `${c.i}:${t[0]}`;
          const y = t[2];
          const isSel = simWs.sel === r;
          const vLabel = simWs.showProbes ? simWs.nodeVolt?.[r] : undefined;
          const vBadge = vLabel
            ? `<g pointer-events="none"><rect x="${t[1] - 28}" y="${y === 0 ? -42 : y + 30}" width="56" height="16" rx="4" fill="#0f172a" stroke="#facc15" stroke-width="1"/><text x="${t[1]}" y="${y === 0 ? -31 : y + 41}" style="font:700 8px 'IBM Plex Mono',monospace;text-anchor:middle;fill:#facc15;direction:ltr">${vLabel}</text></g>`
            : '';

          if (isPanelPhoto) {
            const hidePinText = c.k === 'p_plc' || t[4] === '';
            const ringR = c.k === 'p_plc' ? (WR.has(r) ? 7.8 : 7.0) : (WR.has(r) ? 6.5 : 5.5);
            return (
              `<g data-t="${r}" class="tap">` +
              `<circle cx="${t[1]}" cy="${y}" r="13" fill="transparent"/>` +
              (WR.has(r)
                ? `<circle cx="${t[1]}" cy="${y}" r="${ringR}" fill="none" stroke="#fde68a" stroke-width="1.6" stroke-opacity=".95"/>`
                : `<circle cx="${t[1]}" cy="${y}" r="${ringR}" fill="none" stroke="#fde68a" stroke-width="1" stroke-opacity=".34"/>`) +
              (isSel ? `<circle cx="${t[1]}" cy="${y}" r="13" fill="none" stroke="#38bdf8" stroke-width="3.5"/>` : '') +
              (hidePinText ? '' : `<text x="${t[1]}" y="${y ? y + 23 : -13}" class="l" style="font-size:11px;font-weight:700">${t[4] ?? t[0]}</text>`) +
              vBadge +
              '</g>'
            );
          }

          return (
            `<g data-t="${r}" class="tap">` +
            `<circle cx="${t[1]}" cy="${y}" r="13" fill="transparent"/>` +
            `<circle cx="${t[1]}" cy="${y}" r="9" fill="${t[3] || 'url(#metal)'}" stroke="#334155" stroke-width="1.5"/>` +
            `<path d="M${t[1] - 5} ${y + 3}l10-6" stroke="#1f2937" stroke-width="2"/>` +
            (isSel ? `<circle cx="${t[1]}" cy="${y}" r="15" fill="none" stroke="#38bdf8" stroke-width="4"/>` : '') +
            `<text x="${t[1]}" y="${y ? y + 23 : -13}" class="l" style="font-size:11px;font-weight:700">${t[4] ?? t[0]}</text>` +
            vBadge +
            '</g>'
          );
        })
        .join('');
      o += '</g>';
    });

    return o;
  }, [simWs, cam.w]);

  const statusMsg = simWs.short
    ? 'قصر! طرفين جهد مختلف اتوصلوا ببعض. شيل السلك الغلط.'
    : simWs.buzz
      ? 'الدايرة بتزنّ: ملف بيفصل نفسه. راجع التوصيل.'
      : simWs.sel
        ? 'دوس على الطرف التاني.'
        : simWs.msg ||
          (simWs.pan
            ? 'لوحة الكاروسيل: دوس على سلك تغيّر لونه أو رقمه أو تنقل طرفه أو تنسخه. اسحب أي جهاز.'
            : simWs.run
              ? 'شغّالة. دوس على القواطع والأوفرلود والزراير، أو فعّل فحص الجهد.'
              : 'اضغط «+ جهاز» أو اسحب من أي طرف لأي طرف تمد سلك. ضغطة مطوّلة على جهاز = معلومات.');

  const selectedDev = simWs.selc !== null ? findDevice(simWs.c, simWs.selc) : undefined;
  const pickedWire = simWs.pick !== null ? simWs.w[simWs.pick] : undefined;
  const infoDev = infoDevId !== null ? findDevice(simWs.c, infoDevId) : undefined;

  const formatEndpoint = (ref: string) => {
    const [iStr, t] = ref.split(':');
    const dev = findDevice(simWs.c, Number(iStr));
    if (!dev) return ref;
    const spec = WORKSHOP_CATALOG[dev.k];
    const q = spec.t.find((a) => a[0] === t);
    const label = (dev.s.label || spec.n.split(' ·')[0]).slice(0, 9);
    return `${label}.${q?.[4] ?? t}`;
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0a0f18] text-slate-100" dir="rtl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.07] bg-[#0d1320] px-2.5 py-2 sm:gap-2 sm:px-4">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="رجوع"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e59a4b]/40 bg-[#e59a4b]/10 text-[#f0aa60] transition hover:border-[#e59a4b]/70 hover:bg-[#e59a4b]/20"
        >
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleRun}
          className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition active:scale-[0.98] sm:text-sm ${
            simWs.run
              ? 'border-rose-500/55 bg-[#281318] text-rose-200 hover:bg-[#33181f]'
              : 'border-[#4ade80]/35 bg-[#11241c] text-[#86efac] hover:border-[#4ade80]/60 hover:bg-[#163126]'
          }`}
        >
          {simWs.run ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
          <span>{simWs.run ? 'إيقاف' : 'تشغيل'}</span>
        </button>

        <button
          type="button"
          onClick={() => setModal('add')}
          className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#7b8cde]/45 bg-[#7b8cde]/12 px-3 text-xs font-bold text-[#b1bdf6] transition hover:bg-[#7b8cde]/22 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>جهاز</span>
        </button>

        <button
          type="button"
          onClick={() => setWs((p) => ({ ...p, showProbes: !p.showProbes }))}
          className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition ${
            simWs.showProbes
              ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
              : 'border-white/[0.1] bg-[#121b2a] text-slate-300 hover:border-white/25 hover:text-white'
          }`}
          title="فحص الجهد (أفوميتر)"
        >
          <Gauge className="h-4 w-4" />
          <span className="hidden sm:inline">فحص الجهد</span>
        </button>

        <button
          type="button"
          disabled={!ws.hist.length}
          onClick={undo}
          aria-label="تراجع"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121b2a] text-slate-200 transition hover:border-white/25 disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={!ws.redo.length}
          onClick={redo}
          aria-label="إعادة"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121b2a] text-slate-200 transition hover:border-white/25 disabled:opacity-40"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setProjectMsg('');
            setModal('menu');
          }}
          aria-label="المشروع"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#121b2a] text-slate-200 transition hover:border-[#e59a4b]/50"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Stage */}
      <div className="workshop-stage-bg relative flex-1 min-h-0 overflow-hidden">
        <svg
          ref={svgRef}
          className="sim-svg"
          viewBox={`${cam.x} ${cam.y} ${cam.w} ${cam.h}`}
          aria-label="ورشة التوصيل"
          onPointerDown={(e) => {
            e.preventDefault();
            const svgEl = svgRef.current;
            if (!svgEl) return;
            ptsRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            svgEl.setPointerCapture(e.pointerId);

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
            const t = (targetEl.closest('[data-t]') as HTMLElement | null)?.dataset.t;
            const ciStr = (targetEl.closest('[data-c]') as HTMLElement | null)?.dataset.c;
            const wStr = (targetEl.closest('[data-w]') as HTMLElement | null)?.dataset.w;
            const ci = ciStr ? Number(ciStr) : undefined;
            const c = ci ? findDevice(wsRef.current.c, ci) : undefined;

            const g: NonNullable<typeof gestureRef.current> = {
              before: snapWorkshop(wsRef.current),
              t,
              c: ci,
              w: wStr !== undefined ? Number(wStr) : undefined,
              x: e.clientX,
              y: e.clientY,
              ox: c?.x,
              oy: c?.y,
              moved: false,
            };

            if (c) {
              const spec = WORKSHOP_CATALOG[c.k];
              if (wsRef.current.run && spec.hold) {
                setWs((p) => ({
                  ...p,
                  c: p.c.map((dev) => (dev.i === c.i ? { ...dev, s: { ...dev.s, p: true } } : dev)),
                }));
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
              if (Math.hypot(n.x - g.x, n.y - g.y) > 9) {
                g.moved = true;
                if (g.timer) window.clearTimeout(g.timer);
              }
              if (g.moved) {
                const ctm = svgRef.current?.getScreenCTM();
                const k = ctm && ctm.a !== 0 ? 1 / ctm.a : 1;
                if (g.t) {
                  g.wire = true;
                  const dragPt = toSvgPt(n.x, n.y);
                  const tgt = nearTerminal(wsRef.current.c, dragPt);
                  setWs((prev) => ({ ...prev, drag: dragPt, tgt, sel: null }));
                } else if (g.c !== undefined && g.ox !== undefined && g.oy !== undefined) {
                  const nx = Math.round((g.ox + (n.x - g.x) * k) / 10) * 10;
                  const ny = Math.round((g.oy + (n.y - g.y) * k) / 10) * 10;
                  setWs((prev) => ({
                    ...prev,
                    c: prev.c.map((dev) => (dev.i === g.c ? { ...dev, x: nx, y: ny } : dev)),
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
            const g = gestureRef.current;
            if (!g) return;
            if (g.timer) window.clearTimeout(g.timer);

            // Release momentary hold buttons
            setWs((prev) => ({
              ...prev,
              drag: null,
              tgt: null,
              c: prev.c.map((dev) =>
                WORKSHOP_CATALOG[dev.k].hold ? { ...dev, s: { ...dev.s, p: false } } : dev,
              ),
            }));

            if (g.wire && g.t) {
              const tg = nearTerminal(wsRef.current.c, toSvgPt(e.clientX, e.clientY));
              const startT = g.t;
              if (tg && tg !== startT) {
                setWs((prev) => {
                  const exists = prev.w.some((w) => [w[0], w[1]].includes(tg) && [w[0], w[1]].includes(startT));
                  if (exists) return prev;
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    w: [...withH.w, [startT, tg, withH.col || undefined] as [string, string, string?]],
                  };
                  autoSave(next);
                  return next;
                });
              }
              if (!ptsRef.current.size) gestureRef.current = null;
              return;
            }

            if (!g.multi && !g.moved && !g.held) {
              if (g.t) {
                const termRef = g.t;
                setWs((prev) => {
                  if (!prev.sel) return { ...prev, pick: null, msg: '', sel: termRef };
                  if (prev.sel === termRef) return { ...prev, sel: null, pick: null, carry: null };
                  const exists = prev.w.some(
                    (w) => [w[0], w[1]].includes(termRef) && [w[0], w[1]].includes(prev.sel!),
                  );
                  if (exists) return { ...prev, sel: null, pick: null, carry: null };
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    sel: null,
                    pick: null,
                    carry: null,
                    msg: '',
                    w: [
                      ...withH.w,
                      [prev.sel!, termRef, withH.carry?.[0] || withH.col || undefined, withH.carry?.[1]] as [
                        string,
                        string,
                        string?,
                        string?,
                      ],
                    ],
                  };
                  autoSave(next);
                  return next;
                });
              } else if (g.c !== undefined) {
                const devId = g.c;
                const tappedDev = findDevice(wsRef.current.c, devId);
                if (wsRef.current.run && tappedDev?.k === 'p_plc') {
                  setPlcModalDevId(devId);
                } else {
                  setWs((prev) => {
                    const dev = findDevice(prev.c, devId);
                    if (!dev) return prev;
                    const spec = WORKSHOP_CATALOG[dev.k];
                    if (spec.tap && prev.run) {
                      const tapKey = spec.tap;
                      return {
                        ...prev,
                        msg: '',
                        c: prev.c.map((d) =>
                          d.i === devId ? { ...d, s: { ...d.s, [tapKey]: !d.s[tapKey] } } : d,
                        ),
                      };
                    }
                    if (!prev.run) return { ...prev, selc: devId, pick: null, msg: '' };
                    return prev;
                  });
                }
              } else if (g.w !== undefined) {
                const wIdx = g.w;
                setWs((prev) => ({ ...prev, pick: wIdx, sel: null, selc: null, msg: '' }));
              } else {
                setWs((prev) => ({ ...prev, sel: null, pick: null, selc: null, msg: '' }));
              }
            }

            if (g.moved && g.c !== undefined && !g.t && !g.multi && g.before) {
              setWs((prev) => {
                const next = { ...prev, hist: [...prev.hist, g.before!], redo: [] };
                autoSave(next);
                return next;
              });
            }

            if (!ptsRef.current.size) gestureRef.current = null;
          }}
          onPointerCancel={(e) => {
            ptsRef.current.delete(e.pointerId);
            if (!ptsRef.current.size) gestureRef.current = null;
            setWs((prev) => ({ ...prev, drag: null, tgt: null }));
          }}
          onWheel={(e) => {
            e.preventDefault();
            wzoom(e.deltaY > 0 ? 1.1 : 0.9, toSvgPt(e.clientX, e.clientY));
          }}
          onContextMenu={(e) => e.preventDefault()}
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />

        {/* Floating Message */}
        <div
          className={`pointer-events-none absolute top-2 left-4 right-4 rounded-xl border px-3 py-1.5 text-center text-xs font-medium backdrop-blur-md ${
            simWs.short
              ? 'border-rose-500/60 bg-[#251217]/92 text-rose-100'
              : simWs.buzz
                ? 'border-[#e59a4b]/60 bg-[#22190f]/92 text-[#f5c78a]'
                : 'border-white/[0.1] bg-[#0a0f18]/88 text-slate-200'
          }`}
          aria-live="polite"
        >
          {statusMsg}
        </div>

        {/* Zoom Controls */}
        <div className="absolute right-3 bottom-3 flex flex-col gap-1 rounded-xl border border-white/[0.1] bg-[#0a0f18]/88 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => wzoom(0.75)}
            aria-label="تكبير"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wzoom(1.33)}
            aria-label="تصغير"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => wfit()}
            aria-label="الكل"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Context Edit Bar (Device / Wire / Default Color) */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-t border-white/[0.07] bg-[#0d1320] px-3 py-2">
        {selectedDev ? (
          <>
            <b className="shrink-0 text-xs text-[#f0aa60]">
              {WORKSHOP_CATALOG[selectedDev.k].n.split(' ·')[0]}
            </b>
            {selectedDev.k === 'p_plc' && (
              <button
                type="button"
                onClick={() => setPlcModalDevId(selectedDev.i)}
                className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-teal-400/70 bg-teal-500/20 px-2.5 text-xs font-bold text-teal-200 hover:bg-teal-500/30"
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>برمجة / Online</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setInfoDevId(selectedDev.i);
                setModal('info');
              }}
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 text-xs text-slate-100"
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
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 text-xs text-slate-100"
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
                        s: { label: selectedDev.s.label },
                      },
                    ],
                  };
                  autoSave(next);
                  return next;
                });
              }}
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 text-xs text-slate-100"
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
                      (w) =>
                        ![w[0], w[1]].some((r) => r.split(':')[0] === String(selectedDev.i)),
                    ),
                  };
                  autoSave(next);
                  return next;
                });
              }}
              className="flex h-9 items-center gap-1 rounded-lg border border-rose-500/60 bg-rose-900/50 px-2.5 text-xs text-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>مسح</span>
            </button>
          </>
        ) : pickedWire ? (
          <>
            <b className="shrink-0 text-xs text-sky-300">السلك</b>
            {WORKSHOP_WIRES.map(([label, hex]) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={() => {
                  setWs((prev) => {
                    const withH = pushHist(prev);
                    const nextW = withH.w.map((w, idx) =>
                      idx === prev.pick ? ([w[0], w[1], hex || undefined, w[3]] as typeof w) : w,
                    );
                    const next = { ...withH, col: hex || undefined, w: nextW };
                    autoSave(next);
                    return next;
                  });
                }}
                className="h-8 min-w-[38px] shrink-0 rounded-lg border border-slate-600 px-2 text-xs font-bold"
                style={{ backgroundColor: hex || '#1e293b' }}
              >
                {hex ? '' : 'تلقائي'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const clone = [...withH.w[prev.pick!]] as (typeof withH.w)[number];
                  const nextW = [...withH.w, clone];
                  const next = { ...withH, w: nextW, pick: nextW.length - 1 };
                  autoSave(next);
                  return next;
                });
              }}
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 text-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>نسخ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWireLabelInput(pickedWire[3] || '');
                setModal('wireLabel');
              }}
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>رقم</span>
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
              className="h-8 shrink-0 rounded-lg border border-slate-600 bg-slate-800 px-2 text-xs font-mono-tech"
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
              className="h-8 shrink-0 rounded-lg border border-slate-600 bg-slate-800 px-2 text-xs font-mono-tech"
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
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-rose-500/60 bg-rose-900/50 px-2 text-xs text-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <b className="shrink-0 text-xs text-slate-300">لون السلك</b>
            {WORKSHOP_WIRES.slice(1).map(([label, hex]) => {
              const active = (ws.col || '#94a3b8') === hex;
              return (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => setWs((p) => ({ ...p, col: hex || undefined }))}
                  className={`h-7 min-w-[34px] shrink-0 rounded-lg border border-slate-600 ${
                    active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141e30]' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </>
        )}
      </div>

      {/* Footer stats */}
      <div className="bg-[#0e1627] py-1 text-center text-xs text-slate-400">
        {simWs.c.length} جهاز · {simWs.w.length} سلك · {simWs.run ? '● شغّال' : '○ تصميم'}
      </div>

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

      {/* Device Library Modal */}
      {modal === 'add' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]" onClick={() => setModal('none')}>
          <div
            className="max-h-[82vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0e1522] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-base font-bold text-white">مكتبة الأجهزة</h2>
              <button type="button" onClick={() => setModal('none')} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/[0.08]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.06] bg-[#090e17] p-1">
              <button
                type="button"
                onClick={() => setLibTab('classic')}
                className={`min-h-[36px] rounded-lg border text-xs font-bold transition ${
                  libTab === 'classic'
                    ? 'border-[#e59a4b]/50 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                الأجهزة الأساسية + الإنفرتر
              </button>
              <button
                type="button"
                onClick={() => setLibTab('panel')}
                className={`min-h-[36px] rounded-lg border text-xs font-bold transition ${
                  libTab === 'panel'
                    ? 'border-[#e59a4b]/50 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                أجهزة لوحة الكاروسيل
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(Object.entries(WORKSHOP_CATALOG) as Array<[DeviceType, (typeof WORKSHOP_CATALOG)[DeviceType]]>)
                .filter(([key, spec]) =>
                  libTab === 'classic'
                    ? spec.category !== 'panel' ||
                      key === 'p_inv' ||
                      key === 'p_k1' ||
                      key === 'p_r' ||
                      key === 'p_f' ||
                      key === 'p_psu'
                    : spec.category === 'panel',
                )
                .sort(([ka], [kb]) => {
                  if (libTab !== 'classic') return 0;
                  if (ka === 'p_inv') return -1;
                  if (kb === 'p_inv') return 1;
                  return 0;
                })
                .map(([key, spec]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => addDevice(key)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition hover:border-[#e59a4b]/60 ${
                      spec.category === 'new'
                        ? 'border-[#e59a4b]/45 bg-[#231910]/60'
                        : 'border-white/[0.08] bg-[#090e17]'
                    }`}
                  >
                    <svg
                      viewBox={`-10 -10 ${spec.w + 20} ${spec.h + 20}`}
                      className="h-16 w-full"
                      dangerouslySetInnerHTML={{ __html: WORKSHOP_SVG_DEFS + spec.d({}, {}) }}
                    />
                    <span className="text-[11px] font-semibold leading-tight text-slate-200">
                      {spec.n.split(' ·')[0]}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Project Menu Modal */}
      {modal === 'menu' && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]" onClick={() => setModal('none')}>
          <div
            className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0e1522] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="m-0 text-base font-bold text-white">المشروع والأمثلة الجاهزة</h2>
              <button type="button" onClick={() => setModal('none')} className="rounded-lg p-1.5 text-slate-300 hover:bg-white/[0.08]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => loadPreset('inv')}
                  className="min-h-[42px] rounded-xl border border-slate-600 bg-slate-800 text-xs font-bold text-slate-100 hover:border-sky-400"
                >
                  ورشة الإنفرتر V20
                </button>
                <button
                  type="button"
                  onClick={() => loadPreset('car')}
                  className="min-h-[42px] rounded-xl border border-slate-600 bg-slate-800 text-xs font-bold text-slate-100 hover:border-sky-400"
                >
                  مثال الكاروسيل
                </button>
              </div>

              <button
                type="button"
                onClick={() => loadPreset('pan')}
                className="min-h-[44px] w-full rounded-xl border border-sky-500/60 bg-sky-500/15 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
              >
                لوحة الكاروسيل الحقيقية (التسليك الكامل)
              </button>

              <div className="flex gap-2">
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="اسم المشروع"
                  maxLength={30}
                  className="min-h-[42px] flex-1 rounded-xl border border-slate-600 bg-[#0b111e] px-3 text-sm text-white"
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
                    setProjectMsg(ok ? 'اتحفظ المشروع.' : 'الحفظ مش متاح هنا. استخدم تصدير ملف.');
                  }}
                  className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-500/60 bg-emerald-800/50 px-3 text-xs font-bold text-emerald-100"
                >
                  <Save className="h-4 w-4" />
                  <span>حفظ</span>
                </button>
              </div>

              {projectMsg && <p className="m-0 text-xs text-amber-300">{projectMsg}</p>}

              {savedNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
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
                      className="flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:border-sky-400"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                      <span>{n}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([snapWorkshop(ws)], { type: 'application/json' });
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = 'maxpower-project.json';
                    a.click();
                  }}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-slate-600 bg-slate-800 text-xs text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تصدير</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-slate-600 bg-slate-800 text-xs text-slate-100"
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
                        run: false,
                        pan: false,
                        msg: '',
                      };
                      autoSave(next);
                      return next;
                    });
                    setCam({ x: 0, y: 0, w: 680, h: 900 });
                    setModal('none');
                  }}
                  className="flex min-h-[40px] items-center justify-center rounded-xl border border-rose-500/50 bg-rose-900/40 text-xs font-bold text-rose-200"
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]" onClick={() => setModal('none')}>
          <div
            className="max-h-[75vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0e1522] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-bold text-white">
                {WORKSHOP_CATALOG[infoDev.k].n}
              </h2>
              {infoDev.k === 'p_k1' && (
                <button
                  type="button"
                  onClick={() => setRefModal('k1')}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
                >
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>مرجع الكونتاكتور</span>
                </button>
              )}
              {infoDev.k === 'p_inv' && (
                <button
                  type="button"
                  onClick={() => setRefModal('inv')}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
                >
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>مرجع V20</span>
                </button>
              )}
              {infoDev.k === 'p_r' && (
                <button
                  type="button"
                  onClick={() => setRefModal('relay')}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-extrabold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25"
                >
                  <BookOpen className="h-4 w-4 text-emerald-300" />
                  <span>مرجع الريليه</span>
                </button>
              )}
              {infoDev.k === 'p_f' && (
                <button
                  type="button"
                  onClick={() => setRefModal('fuse')}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-orange-400/60 bg-orange-500/15 px-2.5 text-xs font-extrabold text-orange-200 transition hover:border-orange-300 hover:bg-orange-500/25"
                >
                  <BookOpen className="h-4 w-4 text-orange-300" />
                  <span>مرجع الفيوز</span>
                </button>
              )}
              {infoDev.k === 'p_psu' && (
                <button
                  type="button"
                  onClick={() => setRefModal('psu')}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-2.5 text-xs font-extrabold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/25"
                >
                  <BookOpen className="h-4 w-4 text-cyan-300" />
                  <span>مرجع الباور سبلاي</span>
                </button>
              )}
              {infoDev.k === 'p_plc' && (
                <button
                  type="button"
                  onClick={() => {
                    setModal('none');
                    setPlcModalDevId(infoDev.i);
                  }}
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-teal-400/60 bg-teal-500/15 px-2.5 text-xs font-extrabold text-teal-200 transition hover:border-teal-300 hover:bg-teal-500/25"
                >
                  <Cpu className="h-4 w-4 text-teal-300" />
                  <span>برمجة و Online الـ PLC</span>
                </button>
              )}
            </div>
            <p className="m-0 mb-3 text-xs leading-relaxed text-slate-300">
              {WORKSHOP_CATALOG[infoDev.k].job}
            </p>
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
                    return `${otherDev ? WORKSHOP_CATALOG[otherDev.k].n.split(' ·')[0] : jStr} (${u})`;
                  });
                if (!to.length) return null;
                return (
                  <div key={t[0]} className="rounded-lg bg-slate-900/60 px-2.5 py-1.5 text-slate-200">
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
                className="min-h-[42px] rounded-xl border border-rose-500/60 bg-rose-900/50 text-xs font-bold text-rose-100"
              >
                شيل الجهاز
              </button>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="min-h-[42px] rounded-xl border border-slate-600 bg-slate-800 text-xs font-bold text-slate-100"
              >
                اقفل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Device Modal */}
      {modal === 'rename' && selectedDev && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]" onClick={() => setModal('none')}>
          <div className="w-full max-w-md rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0e1522] p-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="m-0 mb-2 text-base font-bold text-white">اسم الجهاز على الرسمة</h2>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={30}
              className="mb-3 min-h-[42px] w-full rounded-xl border border-white/[0.1] bg-[#090e17] px-3 text-sm text-white focus:border-[#e59a4b]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const next = {
                    ...withH,
                    c: withH.c.map((d) =>
                      d.i === selectedDev.i ? { ...d, s: { ...d.s, label: nameInput.trim() || undefined } } : d,
                    ),
                  };
                  autoSave(next);
                  return next;
                });
                setModal('none');
              }}
              className="min-h-[42px] w-full rounded-xl bg-sky-600 text-sm font-bold text-white"
            >
              حفظ الاسم
            </button>
          </div>
        </div>
      )}

      {/* Edit Wire Label Modal */}
      {modal === 'wireLabel' && pickedWire && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-[2px]" onClick={() => setModal('none')}>
          <div className="w-full max-w-md rounded-t-3xl border-t border-[#e59a4b]/50 bg-[#0e1522] p-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="m-0 mb-2 text-base font-bold text-white">رقم السلك (الترميلة)</h2>
            <input
              value={wireLabelInput}
              onChange={(e) => setWireLabelInput(e.target.value)}
              maxLength={12}
              dir="ltr"
              className="mb-3 min-h-[42px] w-full rounded-xl border border-white/[0.1] bg-[#090e17] px-3 text-sm text-white focus:border-[#e59a4b]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const nextW = withH.w.map((w, idx) =>
                    idx === prev.pick
                      ? ([w[0], w[1], w[2], wireLabelInput.trim() || undefined] as typeof w)
                      : w,
                  );
                  const next = { ...withH, w: nextW };
                  autoSave(next);
                  return next;
                });
                setModal('none');
              }}
              className="min-h-[42px] w-full rounded-xl bg-sky-600 text-sm font-bold text-white"
            >
              حفظ
            </button>
          </div>
        </div>
      )}
      <ContactorReferenceModal open={refModal === 'k1'} onClose={() => setRefModal('none')} />
      <InverterReferenceModal open={refModal === 'inv'} onClose={() => setRefModal('none')} />
      <RelayReferenceModal open={refModal === 'relay'} onClose={() => setRefModal('none')} />
      <FuseReferenceModal open={refModal === 'fuse'} onClose={() => setRefModal('none')} />
      <PowerSupplyReferenceModal open={refModal === 'psu'} onClose={() => setRefModal('none')} />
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
              config={cfg}
              onChangeConfig={(nextCfg) => {
                setWs((prev) => {
                  const withH = pushHist(prev);
                  const updated = runWorkshopSim({
                    ...withH,
                    c: withH.c.map((d) =>
                      d.i === plcDev.i ? { ...d, s: { ...d.s, plc: nextCfg } } : d,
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
    </div>
  );
};
