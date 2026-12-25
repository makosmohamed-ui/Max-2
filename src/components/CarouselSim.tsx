import React, { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Gauge,
  Home,
  Info,
  Layers,
  Maximize2,
  MessageSquareText,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Unplug,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  AdvisorFocusTarget,
  AdvisorSimFault,
  AdvisorSimSnapshot,
} from '../types/faultAdvisor';
import type { FaultCode, InfoMeta, InverterParams, RelayKey, SimState, SimViewId } from '../types/sim';
import {
  ADMIN_PASSWORD,
  createInitialSimState,
  derive,
  diag,
  getWireTraceSummary,
  IV_PARAM_INFO,
  ivKey,
  IVL,
  ivStep,
  limHit,
  loadOpen,
  meta,
  speedFromTaskTime,
  stPlcSig,
  wireCutSummary,
} from '../engine/carouselLogic';
import {
  applyLineMotionNodes,
  collectLineAnimNodes,
  type LineAnimNodes,
  SIM_SVG_DEFS,
  SIM_TABS,
  SIM_VIEWS,
} from '../engine/carouselViews';
import { industrialAudio } from '../engine/industrialAudio';
import { ContactorReferenceModal } from './ContactorReferenceModal';
import { FuseReferenceModal } from './FuseReferenceModal';
import { HmiReferenceModal } from './HmiReferenceModal';
import { InfoSheet } from './InfoSheet';
import { InverterReferenceModal } from './InverterReferenceModal';
import { InverterTrainer } from './InverterTrainer';
import { type MotorModalTab, MotorTerminalModal } from './MotorTerminalModal';
import { PlcReferenceModal } from './PlcReferenceModal';
import { PowerSupplyReferenceModal } from './PowerSupplyReferenceModal';
import { PullCordReferenceModal } from './PullCordReferenceModal';
import { RelayLiveCard } from './RelayLiveCard';
import { RelayReferenceModal } from './RelayReferenceModal';
const KooshaLadderModal = lazy(() =>
  import('./KooshaLadderModal').then((m) => ({ default: m.KooshaLadderModal })),
);
const KooshaHmiProgramModal = lazy(() =>
  import('./KooshaHmiProgramModal').then((m) => ({ default: m.KooshaHmiProgramModal })),
);
const FaultAdvisorModal = lazy(() =>
  import('./FaultAdvisorModal').then((m) => ({ default: m.FaultAdvisorModal })),
);

interface CarouselSimProps {
  initialView: SimViewId;
  onBackHome: () => void;
}

interface CamBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FlowBucket {
  path: Path2D;
  kind: 'halo' | 'flow' | 'trace';
  color: string;
  width: number;
}

interface StageMetrics {
  sw: number;
  sh: number;
  ox: number;
  oy: number;
  padX: number;
  padY: number;
}

function computeStageMetrics(sw: number, sh: number): StageMetrics {
  if (sw <= 0 || sh <= 0) {
    return { sw: 0, sh: 0, ox: 0, oy: 0, padX: 0, padY: 0 };
  }
  const isMobile = sw <= 768 || (typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches);
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 2.5);
  const targetOverscan = isMobile ? 0.22 : 0.3;
  const maxTexPx = isMobile ? 1920 : 2560;
  const maxOx = Math.max(0.12, (maxTexPx / dpr / sw - 1) / 2);
  const maxOy = Math.max(0.12, (maxTexPx / dpr / sh - 1) / 2);
  const ox = Math.min(targetOverscan, maxOx);
  const oy = Math.min(targetOverscan, maxOy);
  return {
    sw,
    sh,
    ox,
    oy,
    padX: Math.round(sw * ox),
    padY: Math.round(sh * oy),
  };
}

function computeOverscanBox(cam: CamBox, m: StageMetrics) {
  if (m.sw <= 0 || m.sh <= 0 || cam.w <= 0 || cam.h <= 0) {
    return {
      scale: 1,
      vis: cam,
      vb: cam,
    };
  }
  const scale = Math.min(m.sw / cam.w, m.sh / cam.h);
  const visW = m.sw / scale;
  const visH = m.sh / scale;
  const visX = cam.x - (visW - cam.w) / 2;
  const visY = cam.y - (visH - cam.h) / 2;
  const effOx = m.padX / m.sw;
  const effOy = m.padY / m.sh;
  return {
    scale,
    vis: { x: visX, y: visY, w: visW, h: visH },
    vb: {
      x: visX - effOx * visW,
      y: visY - effOy * visH,
      w: visW * (1 + 2 * effOx),
      h: visH * (1 + 2 * effOy),
    },
  };
}

const FAULT_OPTIONS: Array<{ value: FaultCode; label: string }> = [
  { value: '', label: 'من غير أعطال' },
  { value: 'psu', label: 'عطل: الباور سبلاي' },
  { value: 'f1', label: 'عطل: فيوز F1' },
  { value: 'f2', label: 'عطل: فيوز F2' },
  { value: 'rel', label: 'عطل: ريليه R2' },
  { value: 'inv', label: 'عطل: الإنفرتر' },
  { value: 'lim', label: 'عطل: سويتش الحبل' },
  { value: 'k1latch', label: 'عطل: لاتش الكونتاكتور K1 (13-14)' },
  { value: 'hot', label: 'عطل: حساس حرارة الموتور (I0.1)' },
  { value: 'cnt', label: 'عطل: سنسور العدّاد (I0.2)' },
  { value: 'r3', label: 'عطل: ريليه R3 (لمبة اليمين)' },
  { value: 'ststop', label: 'عطل: سلك STOP جوه العلبة فاصل' },
  { value: 'st24', label: 'عطل: سلك +24V جوه العلبة فاصل (سلك 6)' },
];

const SVG_NS = 'http://www.w3.org/2000/svg';
let scratchSvg: SVGSVGElement | null = null;

function syncAttributes(target: Element, source: Element) {
  const srcAttrs = source.attributes;
  const tgtAttrs = target.attributes;
  for (let i = tgtAttrs.length - 1; i >= 0; i--) {
    const name = tgtAttrs[i].name;
    if (!source.hasAttribute(name)) {
      target.removeAttribute(name);
    }
  }
  for (let i = 0; i < srcAttrs.length; i++) {
    const { name, value } = srcAttrs[i];
    if (target.getAttribute(name) !== value) {
      target.setAttribute(name, value);
    }
  }
}

function reconcileChildren(target: Node, source: Node) {
  const srcChildren = source.childNodes;
  const tgtChildren = target.childNodes;
  const srcLen = srcChildren.length;

  while (tgtChildren.length > srcLen) {
    target.removeChild(tgtChildren[tgtChildren.length - 1]);
  }

  for (let i = 0; i < srcLen; i++) {
    const srcChild = srcChildren[i];
    const tgtChild = tgtChildren[i];
    if (!tgtChild) {
      target.appendChild(srcChild.cloneNode(true));
      continue;
    }
    if (tgtChild.nodeType !== srcChild.nodeType) {
      target.replaceChild(srcChild.cloneNode(true), tgtChild);
      continue;
    }
    if (srcChild.nodeType === Node.TEXT_NODE || srcChild.nodeType === Node.COMMENT_NODE) {
      if (tgtChild.textContent !== srcChild.textContent) {
        tgtChild.textContent = srcChild.textContent;
      }
      continue;
    }
    if (tgtChild instanceof Element && srcChild instanceof Element) {
      if (tgtChild.tagName !== srcChild.tagName) {
        target.replaceChild(srcChild.cloneNode(true), tgtChild);
        continue;
      }
      if (tgtChild.tagName === 'defs' && tgtChild.childNodes.length > 0) {
        continue;
      }
      syncAttributes(tgtChild, srcChild);
      reconcileChildren(tgtChild, srcChild);
    }
  }
}

function patchSvg(target: SVGSVGElement, markup: string) {
  if (!scratchSvg) {
    scratchSvg = document.createElementNS(SVG_NS, 'svg');
  }
  scratchSvg.innerHTML = markup;
  reconcileChildren(target, scratchSvg);
}

export const CarouselSim: React.FC<CarouselSimProps> = ({ initialView, onBackHome }) => {
  const [sim, setSim] = useState<SimState>(() => createInitialSimState(initialView));
  const [cam, setCam] = useState<CamBox>(() => {
    const v = SIM_VIEWS[initialView];
    const topPad = initialView === 'panel' ? 90 : 0;
    return { x: 0, y: -topPad, w: v.w, h: v.h + topPad };
  });
  const [sheetKey, setSheetKey] = useState<string | null>(null);
  const [sheetMeta, setSheetMeta] = useState<InfoMeta | null>(null);
  const [showTrainer, setShowTrainer] = useState(false);
  const [showPlcBook, setShowPlcBook] = useState(false);
  const [showPlcRef, setShowPlcRef] = useState(false);
  const [showInvBook, setShowInvBook] = useState(false);
  const [showK1Book, setShowK1Book] = useState(false);
  const [showRelayBook, setShowRelayBook] = useState(false);
  const [activeRelayCard, setActiveRelayCard] = useState<RelayKey | null>(null);
  const [showFuseBook, setShowFuseBook] = useState(false);
  const [showPsuBook, setShowPsuBook] = useState(false);
  const [showMotorModal, setShowMotorModal] = useState(false);
  const [motorModalTab, setMotorModalTab] = useState<MotorModalTab>('wiring');
  const [showPullBook, setShowPullBook] = useState(false);
  const [showHmiBook, setShowHmiBook] = useState(false);
  const [showHmiProgram, setShowHmiProgram] = useState(false);
  const [showFaultAdvisor, setShowFaultAdvisor] = useState(false);
  const [faultAdvisorLoaded, setFaultAdvisorLoaded] = useState(false);
  const [advisorHighlight, setAdvisorHighlight] = useState<{
    view: SimViewId;
    box: [number, number, number, number];
  } | null>(null);
  const [panelToast, setPanelToast] = useState<{ msg: string; warn?: boolean } | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('maxpower_sound_on');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const toastTimerRef = useRef<number | null>(null);
  const advisorHlTimerRef = useRef<number | null>(null);
  const prevAudioRef = useRef<{
    k: boolean;
    main: boolean;
    es: boolean;
    stEsCount: number;
    liml: boolean;
    limr: boolean;
    r1: boolean;
    r2: boolean;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const panWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const overlaySvgRef = useRef<SVGSVGElement | null>(null);
  const flowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flowBucketsRef = useRef<FlowBucket[]>([]);
  const lineNodesRef = useRef<LineAnimNodes | null>(null);
  const motionAnchorRef = useRef<{ pos: number; mot: number; at: number; hz: number; moving: boolean }>({
    pos: 0,
    mot: 0,
    at: 0,
    hz: 0,
    moving: false,
  });
  const flowClockRef = useRef<{ elapsedMs: number; lastNow: number; rafId: number | null }>({
    elapsedMs: 0,
    lastNow: 0,
    rafId: null,
  });
  const drawFlowFrameRef = useRef<(advance?: boolean) => void>(() => {});
  const syncFlowLoopRef = useRef<() => void>(() => {});
  const activeDownElRef = useRef<Element | null>(null);
  const activeDownKeyRef = useRef<string | null>(null);
  const [stageMetrics, setStageMetrics] = useState<StageMetrics>({
    sw: 0,
    sh: 0,
    ox: 0,
    oy: 0,
    padX: 0,
    padY: 0,
  });
  const stageMetricsRef = useRef<StageMetrics>(stageMetrics);
  stageMetricsRef.current = stageMetrics;
  const camRef = useRef<CamBox>(cam);
  camRef.current = cam;
  const ptsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPointerAtRef = useRef<number>(0);
  const lodOverviewRef = useRef<boolean>(true);
  const gestureRef = useRef<{
    moved: number;
    key: string | null;
    held: boolean;
    pinched: boolean;
    timer: number | null;
  }>({ moved: 0, key: null, held: false, pinched: false, timer: null });
  const pendingTapRef = useRef<{ key: string; timer: number } | null>(null);
  const panGpuRef = useRef<{
    active: boolean;
    stageRect: DOMRect;
    metrics: StageMetrics;
    startVis: CamBox;
    startScale: number;
    tx: number;
    ty: number;
    scale: number;
    lastRebaseAt: number;
    wheelTimer: number | null;
  } | null>(null);
  const simRef = useRef(sim);
  simRef.current = sim;

  const showToast = useCallback((msg: string, warn = false) => {
    setPanelToast({ msg, warn });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setPanelToast(null), warn ? 3200 : 2100);
  }, []);

  const clearPendingTap = useCallback(() => {
    if (pendingTapRef.current) {
      window.clearTimeout(pendingTapRef.current.timer);
      pendingTapRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPendingTap(), [clearPendingTap]);
  useEffect(
    () => () => {
      const g = panGpuRef.current;
      if (g?.wheelTimer !== null && g?.wheelTimer !== undefined) {
        window.clearTimeout(g.wheelTimer);
      }
      panGpuRef.current = null;
      if (activeDownElRef.current) {
        activeDownElRef.current.classList.remove('down');
        activeDownElRef.current = null;
      }
      activeDownKeyRef.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const measure = () => {
      const r = stageEl.getBoundingClientRect();
      const sw = Math.round(r.width);
      const sh = Math.round(r.height);
      if (sw <= 0 || sh <= 0) return;
      setStageMetrics((prev) => {
        if (prev.sw === sw && prev.sh === sh) return prev;
        return computeStageMetrics(sw, sh);
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    industrialAudio.setEnabled(soundOn);
    try {
      window.localStorage.setItem('maxpower_sound_on', soundOn ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }, [soundOn]);

  useEffect(() => () => industrialAudio.dispose(), []);

  const cancelGpuTransform = useCallback(() => {
    const g = panGpuRef.current;
    if (g?.wheelTimer !== null && g?.wheelTimer !== undefined) {
      window.clearTimeout(g.wheelTimer);
    }
    panGpuRef.current = null;
    const wrap = panWrapRef.current;
    if (wrap) {
      wrap.style.transform = 'translate3d(0px, 0px, 0)';
    }
    drawFlowFrameRef.current(false);
  }, []);

  const beginGpuTransform = useCallback(() => {
    const stageEl = stageRef.current;
    const wrap = panWrapRef.current;
    const m = stageMetricsRef.current;
    if (!stageEl || !wrap || m.sw <= 0 || m.sh <= 0) return null;
    if (panGpuRef.current?.active) return panGpuRef.current;
    const rect = stageEl.getBoundingClientRect();
    const box = computeOverscanBox(camRef.current, m);
    const g = {
      active: true,
      stageRect: rect,
      metrics: m,
      startVis: box.vis,
      startScale: box.scale,
      tx: 0,
      ty: 0,
      scale: 1,
      lastRebaseAt: performance.now(),
      wheelTimer: null as number | null,
    };
    panGpuRef.current = g;
    return g;
  }, []);

  const applyGpuTransform = useCallback((g: NonNullable<typeof panGpuRef.current>) => {
    const wrap = panWrapRef.current;
    if (!wrap) return;
    wrap.style.transform = `translate3d(${g.tx}px, ${g.ty}px, 0) scale(${g.scale})`;
    drawFlowFrameRef.current(false);
  }, []);

  const rebaseGpuTransform = useCallback((syncState: boolean) => {
    const g = panGpuRef.current;
    const el = svgRef.current;
    const wrap = panWrapRef.current;
    if (!g) return null;
    const nextCam: CamBox = {
      x: g.startVis.x + (0 - g.tx) / (g.scale * g.startScale),
      y: g.startVis.y + (0 - g.ty) / (g.scale * g.startScale),
      w: g.startVis.w / g.scale,
      h: g.startVis.h / g.scale,
    };
    const nextBox = computeOverscanBox(nextCam, g.metrics);
    const vbStr = `${nextBox.vb.x} ${nextBox.vb.y} ${nextBox.vb.w} ${nextBox.vb.h}`;
    if (el) {
      el.setAttribute('viewBox', vbStr);
    }
    if (overlaySvgRef.current) {
      overlaySvgRef.current.setAttribute('viewBox', vbStr);
    }
    if (wrap) {
      wrap.style.transform = 'translate3d(0px, 0px, 0)';
    }
    g.startVis = nextBox.vis;
    g.startScale = nextBox.scale;
    g.tx = 0;
    g.ty = 0;
    g.scale = 1;
    g.lastRebaseAt = performance.now();
    camRef.current = nextCam;
    drawFlowFrameRef.current(false);
    if (syncState) {
      setCam(nextCam);
    }
    return nextCam;
  }, []);

  const commitGpuTransform = useCallback(
    (syncState = true) => {
      const g = panGpuRef.current;
      if (!g) return;
      if (g.wheelTimer !== null) {
        window.clearTimeout(g.wheelTimer);
        g.wheelTimer = null;
      }
      const nextCam = rebaseGpuTransform(false);
      panGpuRef.current = null;
      const wrap = panWrapRef.current;
      if (wrap) {
        wrap.style.transform = 'translate3d(0px, 0px, 0)';
      }
      if (syncState && nextCam) {
        setCam(nextCam);
      }
    },
    [rebaseGpuTransform],
  );

  const scheduleRebaseIfNeeded = useCallback(
    (g: NonNullable<typeof panGpuRef.current>, isWheel = false) => {
      const { sw, sh, padX, padY } = g.metrics;
      const remLeft = g.scale * padX - g.tx;
      const remRight = g.tx + g.scale * (sw + padX) - sw;
      const remTop = g.scale * padY - g.ty;
      const remBottom = g.ty + g.scale * (sh + padY) - sh;

      const minRem = Math.min(remLeft, remRight, remTop, remBottom);
      const threshX = Math.min(24, padX * 0.16);
      const threshY = Math.min(24, padY * 0.16);
      const nearEdge =
        remLeft < threshX ||
        remRight < threshX ||
        remTop < threshY ||
        remBottom < threshY;

      const now = performance.now();
      if (minRem < 4 || (nearEdge && now - g.lastRebaseAt > 180)) {
        rebaseGpuTransform(false);
      }

      if (isWheel) {
        if (g.wheelTimer !== null) window.clearTimeout(g.wheelTimer);
        g.wheelTimer = window.setTimeout(() => {
          commitGpuTransform(true);
        }, 160);
      }
    },
    [commitGpuTransform, rebaseGpuTransform],
  );

  const fitView = useCallback(
    (viewId: SimViewId, doorOpen?: boolean) => {
      ptsRef.current.clear();
      gestureRef.current.moved = 0;
      gestureRef.current.held = false;
      gestureRef.current.pinched = false;
      cancelGpuTransform();
      const v = SIM_VIEWS[viewId];
      const w = viewId === 'panel' && !(doorOpen ?? simRef.current.showDoorBack) ? 1100 : v.w;
      const topPad = viewId === 'panel' ? 90 : 0;
      const next = { x: 0, y: -topPad, w, h: v.h + topPad };
      camRef.current = next;
      setCam(next);
    },
    [cancelGpuTransform],
  );

  const switchView = useCallback(
    (viewId: SimViewId) => {
      clearPendingTap();
      if (activeDownElRef.current) {
        activeDownElRef.current.classList.remove('down');
        activeDownElRef.current = null;
      }
      activeDownKeyRef.current = null;
      setSim((prev) => ({ ...prev, view: viewId, selectedWire: null }));
      fitView(viewId);
    },
    [clearPendingTap, fitView],
  );

  useEffect(
    () => () => {
      if (advisorHlTimerRef.current) window.clearTimeout(advisorHlTimerRef.current);
    },
    [],
  );

  const resolveAdvisorBox = useCallback(
    (view: SimViewId, part: string): [number, number, number, number] | null => {
      const base = SIM_VIEWS[view].box(part);
      if (base && (base[2] > 0 || base[3] > 0)) return base;
      if (view === 'panel') {
        const extraPanel: Record<string, [number, number, number, number]> = {
          k1: [220, 436, 102, 140],
          r1: [484, 435, 26, 140],
          r2: [509, 435, 26, 140],
          r3: [534, 435, 26, 140],
          r4: [559, 435, 26, 140],
          x1: [82, 165, 920, 125],
          sw: [754, 968, 125, 185],
          pc: [38, 940, 390, 210],
          sk: [628, 982, 95, 110],
          adp: [452, 1118, 160, 105],
        };
        return extraPanel[part] ?? null;
      }
      if (view === 'door' && part === 'hmi') {
        return [60, 315, 340, 252];
      }
      return null;
    },
    [],
  );

  const getAdvisorSnapshot = useCallback((): AdvisorSimSnapshot => {
    const s = simRef.current;
    const d = derivedRef.current;
    const activeDiag = diag(s, d)[1];
    return {
      view: s.view,
      main: d.main,
      f1: d.f1,
      f2: d.f2,
      psuOk: d.psu,
      psuVolts: s.panel.psuVolts,
      plcPow: d.plcPow,
      plcRun: d.plcRun,
      plcFault: d.plcFault,
      chainOk: d.chainOk,
      k1On: d.k,
      doorEs: s.es,
      ropeLeft: s.liml,
      ropeRight: s.limr,
      motorHot: s.hot,
      invPowered: d.inv,
      invOk: d.invok,
      invHz: s.iv.hz,
      invHand: s.iv.hand,
      invP0700: s.iv.P.P0700,
      invP1000: s.iv.P.P1000,
      motorMoving: d.move,
      motorPhaseCut: loadOpen(s),
      aqVolts: d.aqVolts,
      redLamp: d.red,
      grnLamp: d.grn,
      yelLamp: d.yel,
      bellOn: d.bell,
      r1: d.r1,
      r2: d.r2,
      r3: d.r3,
      r4: d.r4,
      hmiLink: d.hmiLink,
      plcLink: d.plcLink,
      pcLink: d.pcLink,
      swPow: d.swPow,
      pcPow: d.pcPow,
      activeFault: s.f,
      activeDiag,
      ins: [...d.ins],
      qs: [...d.qs],
      cutWiresCount: Object.values(s.cut).filter(Boolean).length,
    };
  }, []);

  const handleAdvisorFocus = useCallback(
    (target: AdvisorFocusTarget) => {
      setShowFaultAdvisor(false);
      clearPendingTap();
      cancelGpuTransform();
      setSim((prev) => ({ ...prev, view: target.view, selectedWire: null }));

      const box = resolveAdvisorBox(target.view, target.part);
      if (box) {
        const padX = Math.max(120, box[2] * 1.15);
        const padY = Math.max(110, box[3] * 1.15);
        const viewDef = SIM_VIEWS[target.view];
        const maxW = target.view === 'panel' && !simRef.current.showDoorBack ? 1100 : viewDef.w;
        const nextW = Math.min(maxW, box[2] + padX * 2);
        const nextH = Math.min(viewDef.h, box[3] + padY * 2);
        const nextX = Math.max(0, Math.min(maxW - nextW, box[0] + box[2] / 2 - nextW / 2));
        const nextY = Math.max(
          target.view === 'panel' ? -90 : 0,
          Math.min(viewDef.h - nextH, box[1] + box[3] / 2 - nextH / 2),
        );
        const nextCam: CamBox = { x: nextX, y: nextY, w: nextW, h: nextH };
        camRef.current = nextCam;
        setCam(nextCam);

        setAdvisorHighlight({ view: target.view, box });
        if (advisorHlTimerRef.current) window.clearTimeout(advisorHlTimerRef.current);
        advisorHlTimerRef.current = window.setTimeout(() => setAdvisorHighlight(null), 6000);
      } else {
        fitView(target.view);
        setAdvisorHighlight(null);
      }

      if (target.label) {
        showToast(`مكان الجزء: ${target.label}`, false);
      }
    },
    [cancelGpuTransform, clearPendingTap, fitView, resolveAdvisorBox, showToast],
  );

  const handleAdvisorSimFault = useCallback(
    (simFault: AdvisorSimFault) => {
      setShowFaultAdvisor(false);
      if (simFault.kind === 'fault') {
        const code = simFault.code;
        const targetView: SimViewId =
          code === 'lim' || code === 'hot' || code === 'cnt'
            ? 'line'
            : code === 'ststop' || code === 'st24'
              ? 'station'
              : 'panel';
        const dropsK1 =
          code === 'k1latch' || code === 'lim' || code === 'psu' || code === 'f2';
        setSim((prev) => ({
          ...prev,
          view: targetView,
          main: true,
          es: false,
          liml: false,
          limr: false,
          hot: false,
          f: code,
          stFault: code === 'ststop' || code === 'st24' ? (simFault.stationIdx ?? 2) : undefined,
          hidden: false,
          req: !dropsK1,
          k: dropsK1 ? false : true,
        }));
        fitView(targetView);
        showToast(`تم تفعيل التجربة: ${simFault.label || 'عطل بالمحاكي'}`, true);
        return;
      }

      switch (simFault.action) {
        case 'door_es':
          setSim((prev) => ({ ...prev, view: 'door', main: true, f: '', es: true, k: false, req: false, hidden: false }));
          fitView('door');
          showToast('تم ضغط زر طوارئ الباب للتجربة — راقب I0.0 واللمبة الحمراء', true);
          break;
        case 'rope_left':
          setSim((prev) => ({ ...prev, view: 'line', main: true, f: '', es: false, liml: true, k: false, req: false, hidden: false }));
          fitView('line');
          showToast('تم سحب حبل الطوارئ الشمال للتجربة', true);
          break;
        case 'rope_right':
          setSim((prev) => ({ ...prev, view: 'line', main: true, f: '', es: false, limr: true, k: false, req: false, hidden: false }));
          fitView('line');
          showToast('تم سحب حبل الطوارئ اليمين للتجربة', true);
          break;
        case 'hmi_eth_unplug':
          setSim((prev) => ({
            ...prev,
            view: 'door',
            main: true,
            f: '',
            panel: { ...prev.panel, psuOff: false, swOff: false, eth3Out: true },
          }));
          fitView('door');
          showToast('تم فصل كابل إيثرنت شاشة KTP400 (ETH3) — راقب الشاشة', true);
          break;
        case 'motor_phase_cut':
          setSim((prev) => ({
            ...prev,
            view: 'line',
            main: true,
            f: '',
            es: false,
            liml: false,
            limr: false,
            hot: false,
            k: true,
            req: true,
            cut: { ...prev.cut, 1011: true },
          }));
          fitView('line');
          showToast('تم قطع فازة U من كابل الموتور للتجربة — راقب السير والإنفرتر', true);
          break;
        case 'plc_stop':
          setSim((prev) => ({
            ...prev,
            view: 'panel',
            main: true,
            f: '',
            panel: { ...prev.panel, psuOff: false, plcStop: true },
          }));
          fitView('panel');
          showToast('تم تحويل الـ PLC لوضع STOP للتجربة', true);
          break;
        case 'psu_off':
          setSim((prev) => ({
            ...prev,
            view: 'panel',
            main: true,
            f: '',
            panel: { ...prev.panel, psuOff: true },
            k: false,
            req: false,
          }));
          fitView('panel');
          showToast('تم فصل خرج الباور سبلاي 24V للتجربة', true);
          break;
        case 'sw_off':
          setSim((prev) => ({
            ...prev,
            view: 'panel',
            main: true,
            f: '',
            panel: { ...prev.panel, psuOff: false, swOff: true },
          }));
          fitView('panel');
          showToast('تم إطفاء سويتش الشبكة SW-1 للتجربة', true);
          break;
        case 'reset':
          setSim((prev) => ({
            ...prev,
            f: '',
            stFault: undefined,
            hidden: false,
            es: false,
            liml: false,
            limr: false,
            hot: false,
            cut: {},
            panel: {
              ...prev.panel,
              f1Open: false,
              f2Open: false,
              psuOff: false,
              plcStop: false,
              swOff: false,
              eth3Out: false,
            },
          }));
          showToast('تم مسح الأعطال وإرجاع اللوحة للحالة الطبيعية', false);
          break;
      }
    },
    [fitView, showToast],
  );

  // Simulation clock runs identically regardless of touch, pan, pinch, or wheel interaction
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const clockStep = isMobile ? 200 : 80;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const cur = simRef.current;
      if (cur.paused) return;
      // Avoid triggering heavy full-panel SVG reparses mid-pan/pinch gesture
      if (cur.view === 'panel' && panGpuRef.current?.active) return;

      // Fast pre-check: reuse cached derivedRef and skip React setSim dispatch when quiescent
      const dCur = derivedRef.current;
      const anyHelp = dCur.plcRun && (dCur.ins[3] || dCur.ins[6]);
      const anyBlink =
        dCur.plcRun &&
        (!dCur.ins[0] ||
          dCur.ins[1] ||
          dCur.ins[3] ||
          dCur.ins[4] ||
          dCur.ins[5] ||
          dCur.ins[6] ||
          dCur.ins[7] ||
          dCur.ins[8]);
      const anyStt =
        dCur.plcRun &&
        dCur.pcLink &&
        dCur.plcLink &&
        !dCur.q1 &&
        dCur.smIns.some(Boolean);
      const kNext = !dCur.chainOk ? false : cur.k;
      const ivProbe = { ...cur, k: kNext, iv: { ...cur.iv, P: cur.iv.P } };
      const dProbe = kNext === cur.k ? dCur : derive(ivProbe);
      ivStep(ivProbe, clockStep, dProbe);

      const q1Tracked = dProbe.plcRun ? dProbe.q1 : false;
      const isQuiescent =
        cur.start <= 0 &&
        cur.bell <= 0 &&
        !anyHelp &&
        !anyBlink &&
        (cur.hlp || 0) === 0 &&
        !anyStt &&
        kNext === cur.k &&
        cur.pr === q1Tracked &&
        ivProbe.iv.hz === cur.iv.hz &&
        ivProbe.iv.bop === cur.iv.bop &&
        !(ivProbe.iv.hz > 0.3 && (cur.view === 'line' || dProbe.move));

      if (isQuiescent) return;

      setSim((prev) => {
        if (prev.paused) return prev;
        const dt = clockStep;
        const next: SimState = {
          ...prev,
          iv: { ...prev.iv, P: { ...prev.iv.P } },
          sts: prev.sts,
          stt: [...prev.stt],
        };
        next.t += dt;
        if (next.start > 0) next.start -= dt;
        if (next.bell > 0) next.bell -= dt;

        // Evaluate current PLC inputs first so T1_HELP (Network 2) runs strictly from %I0.3 / %I0.6 while PLC is in RUN
        const dPre = derive(next);
        const prevHlp = next.hlp || 0;
        next.hlp = dPre.plcRun && (dPre.ins[3] || dPre.ins[6]) ? prevHlp + dt : 0;

        // Network 10 (%IB2 / %IB3 -> DB2): PC downtime only increments for stations seen on SM 1221 while line is stopped
        if (dPre.plcRun && dPre.pcLink && dPre.plcLink && !dPre.q1 && dt > 0) {
          dPre.smIns.forEach((on, i) => {
            if (on) next.stt[i] += dt / 1000;
          });
        }
        const prevK = next.k;
        if (!dPre.chainOk) next.k = false;

        // Re-derive if K1 dropped or T1_HELP just crossed 5000ms threshold
        const hlpCrossed = (prevHlp < 5000 && next.hlp >= 5000) || (prevHlp >= 5000 && next.hlp < 5000);
        const d = next.k === prevK && !hlpCrossed ? dPre : derive(next);

        // Network 10: TP T2_BELL (3s) triggers on rising (P) OR falling (N) edge of %Q0.1 while PLC is in RUN
        const curQ1 = d.plcRun ? d.q1 : false;
        if (d.plcRun && next.pr !== undefined && next.pr !== curQ1) {
          next.bell = Math.max(next.bell, 3000);
        }
        next.pr = curQ1;

        ivStep(next, dt, d);
        const hzv = next.iv.hz;
        if (dt && d.move) {
          // Exact angular lock to main track (r=105, LP=2179.73): motor, gear, chain, and trolleys stop together if any U/V/W phase is open
          next.mot += (dt * hzv * 2) / 2101.85;
          // Network 5: CTU C1_PROD counts strictly on rising edge of %I0.2 while PLC is in RUN
          const i02Before = d.ins[2];
          next.pos += (dt * hzv * 2) / 2500000;
          if (d.plcRun && !i02Before && derive(next).ins[2]) next.count += 1;
        }
        motionAnchorRef.current = {
          pos: next.pos,
          mot: next.mot,
          at: performance.now(),
          hz: hzv,
          moving: d.move,
        };
        return next;
      });
    }, clockStep);
    return () => window.clearInterval(id);
  }, []);

  const openInfoForKey = useCallback((rawKey: string) => {
    ptsRef.current.clear();
    gestureRef.current.moved = 0;
    gestureRef.current.pinched = false;
    if (rawKey === 'r1' || rawKey === 'r2' || rawKey === 'r3' || rawKey === 'r4') {
      setSheetMeta(null);
      setSheetKey(null);
      setActiveRelayCard(rawKey);
      return;
    }
    const normalized = /^p\d$/.test(rawKey)
      ? 'sel'
      : /^i[oim]/.test(rawKey)
        ? 'inv'
        : rawKey;
    const m = meta(simRef.current, normalized);
    if (m) {
      setSheetKey(normalized);
      setSheetMeta(m);
    }
  }, []);

  const handlePanelDoubleAction = useCallback(
    (k: string) => {
      const cur = simRef.current;
      const dCur = derive(cur);

      if (k === 'f1') {
        const opening = !cur.panel.f1Open;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, f1Open: !prev.panel.f1Open } }));
        if (opening && cur.main && dCur.k) {
          showToast('⚠ تحذير: DO NOT OPERATE UNDER LOAD — لا تفتح الفيوز تحت حمل!', true);
        } else {
          showToast(opening ? 'F1: تم فتح حامل الفيوز (10×38)' : 'F1: تم قفل حامل الفيوز');
        }
        return;
      }

      if (k === 'f2') {
        const opening = !cur.panel.f2Open;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, f2Open: !prev.panel.f2Open } }));
        if (opening && dCur.psu) {
          showToast('⚠ تحذير: DO NOT OPERATE UNDER LOAD — لا تفتح الفيوز تحت حمل!', true);
        } else {
          showToast(opening ? 'F2: تم فتح حامل الفيوز (10×38)' : 'F2: تم قفل حامل الفيوز');
        }
        return;
      }

      if (k === 'r1' || k === 'r2' || k === 'r3' || k === 'r4') {
        const rk = k as RelayKey;
        setSheetMeta(null);
        setSheetKey(null);
        setActiveRelayCard(rk);
        return;
      }

      if (k === 'k1') {
        const open = !cur.panel.kCoverOpen;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, kCoverOpen: !prev.panel.kCoverOpen } }));
        showToast(open ? 'K1: تم فتح غطاء نقاط التلامس' : 'K1: تم قفل غطاء نقاط التلامس');
        return;
      }

      if (k === 'psu') {
        const open = !cur.panel.psuAdjOpen;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, psuAdjOpen: !prev.panel.psuAdjOpen } }));
        showToast(open ? 'G-1: فتح معايرة الجهد +V ADJ' : 'G-1: إغلاق معايرة الجهد');
        return;
      }

      if (k === 'inv') {
        const open = !cur.panel.invCoverOpen;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, invCoverOpen: !prev.panel.invCoverOpen } }));
        showToast(open ? 'INV-1: تم فتح غطاء الأطراف' : 'INV-1: تم قفل غطاء الأطراف');
        return;
      }

      if (k === 'plg' || k === 'sk') {
        const out = !cur.panel.plugOut;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, plugOut: !prev.panel.plugOut } }));
        showToast(out ? 'SK-1: تم نزع فيشة الشاحن' : 'SK-1: تم تركيب فيشة الشاحن', out);
        return;
      }

      if (k === 'sw') {
        const open = !cur.panel.swPortsOpen;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, swPortsOpen: open } }));
        showToast(open ? 'SW-1: تم إظهار خريطة المنافذ (P1..P5)' : 'SW-1: تم إخفاء خريطة المنافذ');
        return;
      }

      if (k === 'pc') {
        const open = !cur.panel.pcPortsOpen;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, pcPortsOpen: open } }));
        showToast(open ? 'PC1: تم إظهار تسميات المنافذ الخلفية' : 'PC1: تم إخفاء تسميات المنافذ');
        return;
      }

      if (k === 'cswp') {
        const out = !cur.panel.swPowerOut;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, swPowerOut: out } }));
        showToast(out ? 'SW-1: تم خلع فيشة الإبرة 24V' : 'SW-1: تم تركيب فيشة الإبرة 24V', out);
        return;
      }

      if (k === 'ceth1') {
        const out = !cur.panel.eth1Out;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, eth1Out: out } }));
        showToast(out ? 'كابل شبكة PC1: تم نزع الفيشة' : 'كابل شبكة PC1: تم توصيل الفيشة', out);
        return;
      }

      if (k === 'ceth2') {
        const out = !cur.panel.eth2Out;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, eth2Out: out } }));
        showToast(out ? 'كابل PROFINET P1: تم نزع الفيشة' : 'كابل PROFINET P1: تم توصيل الفيشة', out);
        return;
      }

      if (k === 'ceth3') {
        const out = !cur.panel.eth3Out;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, eth3Out: out } }));
        showToast(out ? 'كابل شاشة سيمنز: تم نزع الفيشة' : 'كابل شاشة سيمنز: تم توصيل الفيشة', out);
        return;
      }

      if (k === 'cdp') {
        const out = !cur.panel.dpOut;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, dpOut: out } }));
        showToast(out ? 'كابل DisplayPort: تم نزع الفيشة من PC1' : 'كابل DisplayPort: تم توصيل الفيشة', out);
        return;
      }

      if (k === 'cpw') {
        const out = !cur.panel.c13Out;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, c13Out: out } }));
        showToast(out ? 'كابل الشاحن C13: تم خلعه من الشاحن' : 'كابل الشاحن C13: تم تركيبه في الشاحن', out);
        return;
      }

      if (k === 'adp') {
        const out = !cur.panel.adpDcOut;
        setSim((prev) => ({ ...prev, panel: { ...prev.panel, adpDcOut: out } }));
        showToast(out ? 'شاحن HP: تم فصل فيشة 19.5V عن PC1' : 'شاحن HP: تم توصيل فيشة 19.5V بـ PC1', out);
        return;
      }

      if (k === 'cdoor') {
        const nextMain = !cur.main;
        setSim((prev) => ({ ...prev, main: nextMain }));
        showToast(nextMain ? 'المفتاح الرئيسي EMAS 20A: ON' : 'المفتاح الرئيسي EMAS 20A: OFF', !nextMain);
      }
    },
    [showToast],
  );

  const handleAction = useCallback(
    (k: string) => {
      if (k === 'openDoor') {
        switchView('door');
        return;
      }

      if (k === 'openPanel') {
        switchView('panel');
        showToast('فتح اللوحة — ضغطة: تبديل/تنوير سلك · ضغطتين: فتح/خلع · مطوّلة: معلومات');
        return;
      }

      if (k === 'term') {
        setShowTrainer(true);
        return;
      }

      const isTraceableWireOrCable =
        /^pw\d+$/.test(k) ||
        k === 'cpwr' ||
        k === 'cdisp' ||
        k === 'cmot' ||
        k === 'crope1' ||
        k === 'crope2' ||
        k === 'ctherm' ||
        k === 'ccnt' ||
        k === 'cblR' ||
        k === 'cblL' ||
        k === 'ctower' ||
        k === 'cstL' ||
        k === 'cstR' ||
        k === 'cdoor' ||
        k === 'chmi24' ||
        k === 'ceth1' ||
        k === 'ceth2' ||
        k === 'ceth3' ||
        k === 'cdp' ||
        k === 'cswp' ||
        k === 'cpw' ||
        k === 'adp' ||
        k.startsWith('sw_');
      if (isTraceableWireOrCable) {
        setSim((prev) => ({
          ...prev,
          selectedWire: prev.selectedWire === k ? null : k,
        }));
        return;
      }

      if (k.startsWith('swb_')) {
        setSim((prev) => ({
          ...prev,
          selectedWire: prev.selectedWire === k ? prev.selectedWire : k,
        }));
        openInfoForKey(k);
        return;
      }

      if (k === 'motBox') {
        setSheetMeta(null);
        setSheetKey(null);
        setMotorModalTab('wiring');
        setShowMotorModal(true);
        return;
      }

      if (k === 'limlInfo' || k === 'limrInfo') {
        setSheetMeta(null);
        setSheetKey(null);
        setShowPullBook(true);
        return;
      }

      const infoOnlyKeys = new Set([
        'bcn', 'pcb', 'cont', 'cm', 'sm',
        'x1', 'x2', 'mot', 'chain', 'cart',
        'tower', 'bl', 'br', 'tv', 'hmi', 'cnt', 'sock', 'cusb',
      ]);
      if (infoOnlyKeys.has(k) || /^gland(Top|Bot)\d+$/.test(k)) {
        openInfoForKey(k);
        return;
      }

      const cur = simRef.current;
      const dCur = derive(cur);
      if (k === 'f1') {
        showToast(!cur.f1 ? 'F1: الفيوز سليم' : 'F1: الفيوز فاصل (محروق)', cur.f1);
      } else if (k === 'f2') {
        showToast(!cur.f2 ? 'F2: الفيوز سليم' : 'F2: الفيوز فاصل (محروق)', cur.f2);
      } else if (k === 'r1' || k === 'r2' || k === 'r3' || k === 'r4') {
        const rk = k as RelayKey;
        const pulled = !cur.panel.rPulled[rk];
        showToast(
          pulled
            ? `${rk.toUpperCase()}: تم خلع الريليه من القاعدة`
            : `${rk.toUpperCase()}: تم تركيب الريليه في القاعدة`,
          pulled,
        );
      } else if (k === 'k1') {
        const nextForce = !cur.panel.kForce;
        showToast(nextForce ? 'K1: سحب يدوي للاختبار (PLUNGER)' : 'K1: رجوع للوضع التلقائي');
      } else if (k === 'psu') {
        const nextOff = !cur.panel.psuOff;
        showToast(nextOff ? 'G-1: فصل خرج 24V (اختبار)' : 'G-1: تشغيل خرج 24V (DC OK)', nextOff);
      } else if (k === 'inv') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الإنفرتر مفصول عن الكهرباء', true);
          return;
        }
        const names = ['التردد (Hz)', 'الجهد (V)', 'التيار (A)', 'جهد DC Bus', 'التردد المطلوب'];
        const nextDi = (cur.iv.di + 1) % 5;
        showToast(`INV-1: عرض ${names[nextDi]}`);
      } else if (k === 'ihand') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: وصّل الكهرباء للإنفرتر (K1 و F1) الأول عشان تغيّر لـ HAND', true);
          return;
        }
        const nextHand = !cur.iv.hand;
        showToast(
          nextHand
            ? 'INV-1: وضع يدوي (HAND) — متجاهل إشارة الـ PLC، التشغيل من زرار I فقط'
            : 'INV-1: وضع تلقائي (AUTO) — التشغيل والسرعة من الـ PLC',
          nextHand,
        );
      } else if (k === 'ii') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الإنفرتر مفصول عن الكهرباء', true);
          return;
        }
        const isManual = cur.iv.hand || cur.iv.P.P0700 === 1;
        showToast(
          isManual
            ? 'INV-1: تشغيل يدوي (زرار I)'
            : 'INV-1: الإنفرتر في وضع AUTO — دوس M+OK للتحويل لـ HAND الأول',
          !isManual,
        );
      } else if (k === 'io') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الشاشة مطفية — وصّل الكهرباء (المفتاح العمومي + K1 + F1) الأول', true);
          return;
        }
        if (cur.iv.hand || cur.iv.P.P0700 === 1) {
          showToast('INV-1: إيقاف يدوي (زرار O)');
        }
      } else if (k === 'im') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الشاشة مطفية — وصّل الكهرباء (المفتاح العمومي + K1 + F1) الأول', true);
          return;
        }
        const vCur = cur.iv;
        const pKey = IVL[vCur.pi][0];
        const info = IV_PARAM_INFO[pKey];
        if (vCur.edit) {
          showToast(`INV-1: إلغاء تعديل ${pKey} (رجعت ${vCur.eb})`);
        } else if (vCur.menu === 'disp') {
          showToast(`INV-1: قائمة البارامترات — ${pKey} (${info.name}) = ${vCur.P[pKey]} · ▲▼ للتقليب و OK للتعديل`);
        } else {
          showToast('INV-1: الخروج لشاشة العرض');
        }
      } else if (k === 'iok') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الشاشة مطفية — وصّل الكهرباء (المفتاح العمومي + K1 + F1) الأول', true);
          return;
        }
        const vCur = cur.iv;
        if (vCur.menu === 'disp') {
          const names = ['التردد (Hz)', 'الجهد (V)', 'التيار (A)', 'جهد DC Bus', 'التردد المطلوب'];
          const nextDi = (vCur.di + 1) % 5;
          showToast(`INV-1: عرض ${names[nextDi]} (لدخول البارامترات دوس M)`);
        } else {
          const pKey = IVL[vCur.pi][0];
          const info = IV_PARAM_INFO[pKey];
          if (!vCur.edit) {
            showToast(`INV-1: تعديل ${pKey} (${info.name}) = ${vCur.P[pKey]} — غيّر بـ ▲▼ ثم OK للحفظ`);
          } else if (pKey === 'P0970' && vCur.P.P0970 === 1) {
            showToast('INV-1: تم إعادة ضبط المصنع (P0700=1، P1000=1، P1082=50)');
          } else {
            showToast(`INV-1: تم حفظ ${pKey} = ${vCur.P[pKey]} (${info.name})`);
          }
        }
      } else if (k === 'up' || k === 'dn') {
        if (!dCur.inv || cur.f === 'inv') {
          showToast('INV-1: الشاشة مطفية — وصّل الكهرباء (المفتاح العمومي + K1 + F1) الأول', true);
          return;
        }
        const vCur = cur.iv;
        const dir = k === 'up' ? 1 : -1;
        if (vCur.menu === 'disp') {
          if (vCur.hand || vCur.P.P1000 === 1) {
            const nextMop = Math.max(0, Math.min(vCur.P.P1082, +(vCur.mop + dir * 0.5).toFixed(2)));
            showToast(`INV-1: التردد اليدوي ${nextMop} Hz`);
          } else {
            showToast('INV-1: السرعة من الـ PLC — دوس أيقونة اليد (M+OK) تحت M و OK للتحويل لـ HAND', true);
          }
        } else if (!vCur.edit) {
          const nextPi = (vCur.pi + dir + IVL.length) % IVL.length;
          const pKey = IVL[nextPi][0];
          const info = IV_PARAM_INFO[pKey];
          showToast(`INV-1: ${pKey} (${info.name}) = ${vCur.P[pKey]} — دوس OK للتعديل`);
        } else {
          const [pKey, lo, hi] = IVL[vCur.pi];
          const nextVal = Math.max(lo, Math.min(hi, vCur.P[pKey] + dir));
          showToast(`INV-1: ${pKey} ← ${nextVal} (دوس OK للحفظ)`);
        }
      } else if (k === 'plc') {
        const plcStateText = !dCur.plcPow
          ? 'الـ PLC: طافي (مفيش 24V)'
          : cur.panel.plcMcRemoved
            ? 'الـ PLC: ERROR (كارت الميموري MC منزوع)'
            : cur.panel.plcStop
              ? 'الـ PLC: متوقف (STOP) — ضغطة طويلة للتفاصيل وتحويله لـ RUN'
              : `الـ PLC: RUN · خرج السرعة ${dCur.aqVolts.toFixed(2)}V · أمر الإنفرتر Q0.1 ${dCur.qs[1] ? 'ON' : 'OFF'} (ضغطة طويلة للتفاصيل واللدر)`;
        showToast(plcStateText, !dCur.plcRun);
        return;
      } else if (k === 'plg') {
        const nextOut = !cur.panel.plugOut;
        showToast(nextOut ? 'SK-1: تم نزع فيشة الشاحن' : 'SK-1: تم تركيب فيشة الشاحن', nextOut);
      } else if (k === 'sk') {
        showToast(
          cur.panel.plugOut
            ? 'SK-1: الفيشة منزوعة (ضغطتين لتركيبها)'
            : 'SK-1: الفيشة راكبة (ضغطتين لنزعها)',
        );
        return;
      } else if (k === 'sw') {
        if (cur.panel.swPowerOut) {
          showToast('SW-1: فيشة الإبرة 24V منزوعة (ضغطتين على الكابل لتركيبها)', true);
        } else {
          const nextOff = !cur.panel.swOff;
          showToast(nextOff ? 'SW-1: فصل السويتش يدوياً (اختبار)' : 'SW-1: تشغيل السويتش', nextOff);
        }
      } else if (k === 'pc') {
        const nextOff = !cur.panel.pcOff;
        showToast(nextOff ? 'PC1: إطفاء الكمبيوتر يدوياً' : 'PC1: تشغيل الكمبيوتر', nextOff);
      } else if (k === 'liml') {
        const pulled = !cur.liml;
        showToast(
          pulled ? 'حبل الشمال: مشدود (فصل سلسلة الأمان 11–13)' : 'حبل الشمال: تم الإرجاع (Reset)',
          pulled,
        );
      } else if (k === 'limr') {
        const pulled = !cur.limr;
        showToast(
          pulled ? 'حبل اليمين: مشدود (فصل سلسلة الأمان 11–13)' : 'حبل اليمين: تم الإرجاع (Reset)',
          pulled,
        );
      } else if (
        k === 'kpT' ||
        k === 'kpS' ||
        k === 'gu' ||
        k === 'gd' ||
        k === 'hu' ||
        k === 'hd' ||
        k === 'hr' ||
        (k === 'ke' && cur.kp && cur.kp.t !== 'pw')
      ) {
        const dCur = derive(cur);
        const hmiPowCur = dCur.v && !cur.cut[1032] && !cur.cut[1033];
        const hmiPlcCur = hmiPowCur && dCur.hmiLink && dCur.plcLink && dCur.plcPow;
        if (hmiPowCur && !hmiPlcCur) {
          const reason = cur.panel.eth3Out
            ? 'كابل نتورك الشاشة (PROFINET) مفصول'
            : cur.panel.eth2Out
              ? 'كابل نتورك الـ PLC مفصول'
              : !dCur.swPow
                ? 'السويتش SW-1 طافي أو مفصول'
                : 'الـ PLC فاصل كهرباء';
          showToast(`فشل الاتصال بالـ PLC (${reason}) — التعديل مش هيوصل للـ PLC!`, true);
        }
      }

      setSim((prev) => {
        const next: SimState = {
          ...prev,
          iv: { ...prev.iv, P: { ...prev.iv.P } },
          sts: prev.sts.map((st) => ({ ...st })),
          panel: {
            ...prev.panel,
            rPulled: { ...prev.panel.rPulled },
            rForce: { ...prev.panel.rForce },
          },
        };
        const dPrev = derive(next);
        const q = next.sts[next.n - 1];

        if (/^st\d+$/.test(k)) {
          next.n = Number(k.slice(2));
          next.open = false;
          next.view = 'station';
          fitView('station');
          return next;
        }

        if (k === 'ses') {
          q.es = !q.es;
        }
        if (k === 'sel') {
          q.p = (q.p + 1) % 3;
        }
        if (/^p\d$/.test(k)) {
          q.p = Number(k[1]);
        }
        if (k === 'open') {
          next.open = !next.open;
          if (!next.open && (next.selectedWire?.startsWith('sw_') || next.selectedWire?.startsWith('swb_'))) {
            next.selectedWire = null;
          }
        }
        if (k === 'prev') {
          next.n = ((next.n + 14) % 16) + 1;
          if (next.selectedWire?.startsWith('sw_') || next.selectedWire?.startsWith('swb_')) {
            next.selectedWire = null;
          }
        }
        if (k === 'next') {
          next.n = (next.n % 16) + 1;
          if (next.selectedWire?.startsWith('sw_') || next.selectedWire?.startsWith('swb_')) {
            next.selectedWire = null;
          }
        }

        if (k === 'main') next.main = !next.main;
        if (k === 'f1') next.f1 = !next.f1;
        if (k === 'f2') next.f2 = !next.f2;
        if (k === 'r1' || k === 'r2' || k === 'r3' || k === 'r4') {
          const rk = k as RelayKey;
          next.panel.rPulled[rk] = !next.panel.rPulled[rk];
          next.panel.rForce[rk] = 'auto';
        }
        if (k === 'k1') next.panel.kForce = !next.panel.kForce;
        if (k === 'psu') next.panel.psuOff = !next.panel.psuOff;
        if (k === 'inv') next.iv.di = (next.iv.di + 1) % 5;
        if (k === 'plg') next.panel.plugOut = !next.panel.plugOut;
        if (k === 'sw') next.panel.swOff = !next.panel.swOff;
        if (k === 'pc') next.panel.pcOff = !next.panel.pcOff;

        if (k === 'es') next.es = !next.es;
        if (k === 'liml') next.liml = !next.liml;
        if (k === 'limr') next.limr = !next.limr;

        if (k === 'start') {
          industrialAudio.playButtonClick();
          next.start = 350;
          if (dPrev.chainOk) {
            next.k = true;
            if (!next.hot) next.req = true;
          }
        }

        // HMI Navigation & Touch Keypad (requires 24V HMI power; PLC-tag writes require live PROFINET link!)
        const hmiPow = dPrev.v && !next.cut[1032] && !next.cut[1033];
        const hmiPlcOnline = hmiPow && dPrev.hmiLink && dPrev.plcLink && dPrev.plcPow;
        if (hmiPow) {
          if (k === 'hh' || k === 'fk1') {
            next.kp = null;
            next.hs = 'home';
            next.adm = false;
            next.pwBad = false;
          }
          if (k === 'fk2') {
            next.hs = 'spd';
            next.kp = null;
          }
          if (k === 'kpS' || k === 'kpT') {
            if (hmiPlcOnline) {
              next.kp = { t: k === 'kpS' ? 'spd' : 'tgt', v: '' };
            } else {
              showToast('لا يوجد اتصال PROFINET مع الـ PLC (NO PLC)');
            }
          }
          if (k === 'hL') next.kp = { t: 'pw', v: '' };

          if (next.kp) {
            if (/^kd[0-9.]$/.test(k) && next.kp.v.length < 6) {
              const ch = k[2];
              const allowChar =
                ch !== '.' || (next.kp.t === 'spd' && !next.kp.v.includes('.'));
              if (allowChar) {
                next.kp = { ...next.kp, v: next.kp.v + ch };
              }
            } else if (k === 'kb') {
              next.kp = { ...next.kp, v: next.kp.v.slice(0, -1) };
            } else if (k === 'kx') {
              next.kp = null;
            } else if (k === 'ke') {
              if (next.kp.t === 'pw') {
                if (next.kp.v === ADMIN_PASSWORD) {
                  next.adm = true;
                  next.pwBad = false;
                } else {
                  next.pwBad = true;
                }
                next.kp = null;
              } else {
                if (hmiPlcOnline) {
                  const num = parseFloat(next.kp.v);
                  if (!Number.isNaN(num)) {
                    if (next.kp.t === 'tgt') {
                      next.tgt = Math.max(0, Math.round(num));
                    } else {
                      next.spd = speedFromTaskTime(num);
                    }
                  }
                }
                next.kp = null;
              }
            }
          }

          if (k === 'hS') {
            next.hs = 'set';
            next.kp = null;
            next.pwBad = false;
          }
          if (k === 'hT') {
            next.hs = 'tgt';
            next.kp = null;
            next.pwBad = false;
          }
          if (k === 'hr') {
            if (!hmiPlcOnline) {
              showToast('لا يوجد اتصال PROFINET مع الـ PLC (NO PLC)');
            } else if (!dPrev.plcRun) {
              showToast('الـ PLC في وضع STOP — حوّله إلى RUN لتنفيذ Reset Target');
            } else {
              next.count = 0;
              next.stt = Array(16).fill(0);
            }
          }
          if (hmiPlcOnline) {
            if (k === 'hu') next.spd = Math.min(100, next.spd + 1);
            if (k === 'hd') next.spd = Math.max(10, next.spd - 1);
            if (k === 'gu') next.tgt += 1;
            if (k === 'gd') next.tgt = Math.max(0, next.tgt - 1);
          }
        }

        if (/^(io|ii|im|iok|ihand|up|dn)$/.test(k)) {
          ivKey(next, k);
        }

        return next;
      });
    },
    [fitView, openInfoForKey, showToast, switchView],
  );

  const zoom = useCallback(
    (factor: number, cx?: number, cy?: number) => {
      commitGpuTransform(false);
      const stageEl = stageRef.current;
      const el = svgRef.current;
      const m = stageMetricsRef.current;
      const viewDef = SIM_VIEWS[simRef.current.view];
      if (!stageEl || !el || m.sw <= 0 || m.sh <= 0) return;
      const rect = stageEl.getBoundingClientRect();
      const box = computeOverscanBox(camRef.current, m);
      const lx = (cx ?? rect.left + rect.width / 2) - rect.left;
      const ly = (cy ?? rect.top + rect.height / 2) - rect.top;
      const ptX = box.vis.x + lx / box.scale;
      const ptY = box.vis.y + ly / box.scale;
      const w = Math.min(viewDef.w * 1.5, Math.max(viewDef.w / 12, box.vis.w * factor));
      const ratio = w / box.vis.w;
      const next: CamBox = {
        x: ptX - (ptX - box.vis.x) * ratio,
        y: ptY - (ptY - box.vis.y) * ratio,
        w,
        h: box.vis.h * ratio,
      };
      const nextBox = computeOverscanBox(next, m);
      const vbStr = `${nextBox.vb.x} ${nextBox.vb.y} ${nextBox.vb.w} ${nextBox.vb.h}`;
      el.setAttribute('viewBox', vbStr);
      if (overlaySvgRef.current) {
        overlaySvgRef.current.setAttribute('viewBox', vbStr);
      }
      camRef.current = next;
      setCam(next);
    },
    [commitGpuTransform],
  );

  const clearDownVisual = useCallback(() => {
    if (activeDownElRef.current) {
      activeDownElRef.current.classList.remove('down');
      activeDownElRef.current = null;
    }
    activeDownKeyRef.current = null;
  }, []);

  const setDownVisual = useCallback(
    (el: Element | null, key: string | null) => {
      clearDownVisual();
      if (el && key) {
        el.classList.add('down');
        activeDownElRef.current = el;
        activeDownKeyRef.current = key;
      }
    },
    [clearDownVisual],
  );

  const releaseTouch = useCallback(() => {
    if (gestureRef.current.timer) {
      window.clearTimeout(gestureRef.current.timer);
      gestureRef.current.timer = null;
    }
    clearDownVisual();
  }, [clearDownVisual]);

  const derived = useMemo(() => derive(sim), [sim]);
  const diagnostic = useMemo(() => diag(sim, derived), [sim, derived]);

  useEffect(() => {
    const stEsCount = sim.sts.filter((x) => x.es).length;
    const prev = prevAudioRef.current;
    if (!prev) {
      prevAudioRef.current = {
        k: derived.k,
        main: derived.main,
        es: sim.es,
        stEsCount,
        liml: sim.liml,
        limr: sim.limr,
        r1: derived.r1,
        r2: derived.r2,
      };
      industrialAudio.setBuzzer(Boolean(derived.bell) && soundOn);
      return;
    }
    if (prev.main !== derived.main) industrialAudio.playSwitchSnap();
    if (prev.k !== derived.k) industrialAudio.playContactor(derived.k);
    if (prev.es !== sim.es) industrialAudio.playEstop(sim.es);
    if (prev.stEsCount !== stEsCount) industrialAudio.playEstop(stEsCount > prev.stEsCount);
    if (prev.liml !== sim.liml) industrialAudio.playPullCord(sim.liml);
    if (prev.limr !== sim.limr) industrialAudio.playPullCord(sim.limr);
    if (prev.r1 !== derived.r1) industrialAudio.playRelayClick(derived.r1);
    else if (prev.r2 !== derived.r2) industrialAudio.playRelayClick(derived.r2);

    prevAudioRef.current = {
      k: derived.k,
      main: derived.main,
      es: sim.es,
      stEsCount,
      liml: sim.liml,
      limr: sim.limr,
      r1: derived.r1,
      r2: derived.r2,
    };
    industrialAudio.setBuzzer(Boolean(derived.bell) && soundOn);
    industrialAudio.setMotorHz(soundOn && !sim.paused && derived.move ? sim.iv.hz : 0, sim.paused);
  }, [
    derived.bell,
    derived.k,
    derived.main,
    derived.move,
    derived.r1,
    derived.r2,
    sim.es,
    sim.iv.hz,
    sim.liml,
    sim.limr,
    sim.paused,
    sim.sts,
    soundOn,
  ]);

  const wireTrace = useMemo(
    () =>
      sim.view === 'panel' || (sim.view === 'station' && sim.open)
        ? getWireTraceSummary(sim, sim.selectedWire, derived)
        : null,
    [sim, derived],
  );

  const derivedRef = useRef(derived);
  derivedRef.current = derived;
  const diagnosticRef = useRef(diagnostic);
  diagnosticRef.current = diagnostic;

  const activeOverscan = useMemo(
    () => computeOverscanBox(cam, stageMetrics),
    [cam, stageMetrics],
  );
  // Hysteresis prevents rapid LOD flipping (full SVG reparsing) when zooming near the 420px boundary
  const visW = activeOverscan.vis.w;
  if (visW > 460) {
    lodOverviewRef.current = true;
  } else if (visW < 360) {
    lodOverviewRef.current = false;
  }
  const isLodOverview = lodOverviewRef.current;

  // Structural signature excludes clock ticks (t) & continuous motion (mot/pos) — line view animates smoothly at 60 FPS via direct DOM
  const structKey = useMemo(() => {
    const { t: _t, mot: _mot, pos, down: _down, paused: _paused, pr: _pr, start, bell, hlp, iv, stt, ...rest } = sim;
    const { ot: _ot, hz, ...ivRest } = iv;
    const motionPart = limHit(pos) ? '1' : '0';
    return JSON.stringify({
      ...rest,
      iv: { ...ivRest, hz: Number(hz.toFixed(1)) },
      stt: stt.map((x) => Math.floor(x)),
      sOn: start > 0,
      bOn: bell > 0,
      hOn: hlp >= 5000,
      mot: motionPart,
      lod: isLodOverview,
      hl: [diagnostic[2], diagnostic[3]],
      d: derived,
    });
  }, [sim, isLodOverview, diagnostic, derived]);

  const hlBox = useMemo(() => {
    const viewDef = SIM_VIEWS[sim.view];
    return !sim.hidden && diagnostic[2] === sim.view ? viewDef.box(diagnostic[3]) : null;
  }, [sim.hidden, sim.view, diagnostic]);

  const svgContent = useMemo(() => {
    const curSim = simRef.current;
    const viewDef = SIM_VIEWS[curSim.view];
    const lodCamW = isLodOverview ? 1000 : 100;
    return SIM_SVG_DEFS + viewDef.draw(curSim, derivedRef.current, lodCamW);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structKey]);

  const drawFlowFrame = useCallback((advance = true) => {
    const canvas = flowCanvasRef.current;
    const m = stageMetricsRef.current;
    if (!canvas || m.sw <= 0 || m.sh <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, m.sw <= 768 ? 1.5 : 2);
    const targetW = Math.round(m.sw * dpr);
    const targetH = Math.round(m.sh * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${m.sw}px`;
      canvas.style.height = `${m.sh}px`;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buckets = flowBucketsRef.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, targetW, targetH);
    if (!buckets.length) return;

    const clk = flowClockRef.current;
    const now = performance.now();
    if (advance && !simRef.current.paused) {
      if (clk.lastNow > 0) {
        clk.elapsedMs += Math.min(80, Math.max(0, now - clk.lastNow));
      }
      clk.lastNow = now;
    } else if (simRef.current.paused) {
      clk.lastNow = 0;
    }

    const g = panGpuRef.current;
    let effScale: number;
    let effOx: number;
    let effOy: number;
    if (g && g.active) {
      effScale = g.startScale * g.scale;
      effOx = g.tx - g.startVis.x * effScale;
      effOy = g.ty - g.startVis.y * effScale;
    } else {
      const box = computeOverscanBox(camRef.current, m);
      effScale = box.scale;
      effOx = -box.vis.x * effScale;
      effOy = -box.vis.y * effScale;
    }

    ctx.setTransform(effScale * dpr, 0, 0, effScale * dpr, effOx * dpr, effOy * dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const flowOffset = -((clk.elapsedMs * 0.036) % 22);
    const traceOffset = -((clk.elapsedMs * 0.054) % 20);

    for (let i = 0; i < buckets.length; i++) {
      const b = buckets[i];
      ctx.strokeStyle = b.color;
      if (b.kind === 'halo') {
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = b.width;
      } else if (b.kind === 'trace') {
        ctx.setLineDash([6.5, 13.5]);
        ctx.lineDashOffset = traceOffset;
        ctx.globalAlpha = 1;
        ctx.lineWidth = Math.max(2.2, b.width);
      } else {
        ctx.setLineDash([4.2, 17.8]);
        ctx.lineDashOffset = flowOffset;
        ctx.globalAlpha = 0.96;
        ctx.lineWidth = Math.max(1.95, b.width);
      }
      ctx.stroke(b.path);
    }
    ctx.globalAlpha = 1;
  }, []);

  const stepLineMotionDom = useCallback((now: number) => {
    const nodes = lineNodesRef.current;
    if (!nodes || simRef.current.view !== 'line') return;
    const a = motionAnchorRef.current;
    const extraDt =
      a.moving && !simRef.current.paused ? Math.min(260, Math.max(0, now - a.at)) : 0;
    const visPos = a.pos + (extraDt * a.hz * 2) / 2500000;
    const visMot = a.mot + (extraDt * a.hz * 2) / 2101.85;
    applyLineMotionNodes(nodes, visPos, visMot);
  }, []);

  const syncFlowLoop = useCallback(() => {
    const clk = flowClockRef.current;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFlows = flowBucketsRef.current.length > 0;
    const hasLineAnim = simRef.current.view === 'line' && motionAnchorRef.current.moving;
    const shouldRun =
      (hasFlows || hasLineAnim) &&
      !simRef.current.paused &&
      !document.hidden &&
      !reduced;

    if (!shouldRun) {
      if (clk.rafId !== null) {
        window.cancelAnimationFrame(clk.rafId);
        clk.rafId = null;
      }
      clk.lastNow = 0;
      drawFlowFrame(false);
      stepLineMotionDom(performance.now());
      return;
    }

    if (clk.rafId !== null) return;
    clk.lastNow = performance.now();
    let lastDrawAt = 0;
    const tick = (now: number) => {
      const stillFlows = flowBucketsRef.current.length > 0;
      const stillLine = simRef.current.view === 'line' && motionAnchorRef.current.moving;
      if (
        (!stillFlows && !stillLine) ||
        simRef.current.paused ||
        document.hidden
      ) {
        clk.rafId = null;
        clk.lastNow = 0;
        return;
      }
      if (stillFlows) {
        const isMobilePanel =
          simRef.current.view === 'panel' && stageMetricsRef.current.sw <= 768;
        if (!isMobilePanel || now - lastDrawAt >= 33) {
          lastDrawAt = now;
          drawFlowFrame(true);
        }
      }
      if (stillLine) stepLineMotionDom(now);
      clk.rafId = window.requestAnimationFrame(tick);
    };
    clk.rafId = window.requestAnimationFrame(tick);
  }, [drawFlowFrame, stepLineMotionDom]);

  drawFlowFrameRef.current = drawFlowFrame;
  syncFlowLoopRef.current = syncFlowLoop;

  useEffect(() => {
    const resetStuckTouch = () => {
      ptsRef.current.clear();
      if (panGpuRef.current?.active) {
        commitGpuTransform(true);
      }
      gestureRef.current.moved = 0;
      gestureRef.current.held = false;
      gestureRef.current.pinched = false;
      releaseTouch();
    };
    const onVis = () => {
      if (document.hidden) resetStuckTouch();
      syncFlowLoopRef.current();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', resetStuckTouch);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', resetStuckTouch);
      const clk = flowClockRef.current;
      if (clk.rafId !== null) {
        window.cancelAnimationFrame(clk.rafId);
        clk.rafId = null;
      }
    };
  }, [commitGpuTransform, releaseTouch]);

  useEffect(() => {
    motionAnchorRef.current = {
      pos: sim.pos,
      mot: sim.mot,
      at: performance.now(),
      hz: sim.iv.hz,
      moving: derived.move,
    };
    syncFlowLoopRef.current();
  }, [derived.move, sim.paused, sim.view, sim.iv.hz, sim.pos, sim.mot]);

  useLayoutEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    patchSvg(svgEl, svgContent);
    lineNodesRef.current = simRef.current.view === 'line' ? collectLineAnimNodes(svgEl) : null;
    if (lineNodesRef.current) {
      stepLineMotionDom(performance.now());
    }

    // Batch all energized wire paths into 2-4 GPU-accelerated Path2D buckets (zero animation resets on updates)
    const srcFlows = svgEl.querySelectorAll<SVGPathElement>('[data-flow]');
    const bucketMap = new Map<string, FlowBucket>();
    let baseInv: DOMMatrix | null | undefined;
    const relMatrixCache = new WeakMap<Element, DOMMatrix | null>();

    for (let i = 0; i < srcFlows.length; i++) {
      const src = srcFlows[i];
      const dStr = src.getAttribute('d');
      if (!dStr) continue;

      const cls = src.getAttribute('class') || '';
      const kind: FlowBucket['kind'] = cls.includes('w-halo')
        ? 'halo'
        : cls.includes('w-flow-trace')
          ? 'trace'
          : 'flow';
      const color = src.getAttribute('stroke') || '#ff3b30';
      const rawW = parseFloat(src.getAttribute('stroke-width') || '1.9');
      const width = Number.isFinite(rawW) ? Math.round(rawW * 5) / 5 : 1.9;
      const key = `${kind}|${color}|${width.toFixed(1)}`;

      let bucket = bucketMap.get(key);
      if (!bucket) {
        bucket = { path: new Path2D(), kind, color, width };
        bucketMap.set(key, bucket);
      }

      const subPath = new Path2D(dStr);
      const parentG = src.parentElement;
      let rel: DOMMatrix | null = null;
      if (parentG) {
        if (relMatrixCache.has(parentG)) {
          rel = relMatrixCache.get(parentG) ?? null;
        } else {
          if (parentG.closest('[transform]')) {
            if (baseInv === undefined) {
              const baseCtm = svgEl.getCTM();
              baseInv = baseCtm ? baseCtm.inverse() : null;
            }
            const elCtm = (parentG as unknown as SVGGraphicsElement).getCTM?.();
            rel = baseInv && elCtm ? baseInv.multiply(elCtm) : null;
          }
          relMatrixCache.set(parentG, rel);
        }
      }
      if (rel) {
        bucket.path.addPath(subPath, rel);
      } else {
        bucket.path.addPath(subPath);
      }
    }

    const order: Record<FlowBucket['kind'], number> = { halo: 0, flow: 1, trace: 2 };
    flowBucketsRef.current = Array.from(bucketMap.values()).sort(
      (a, b) => order[a.kind] - order[b.kind],
    );
    drawFlowFrame(false);
    syncFlowLoop();

    // Preserve direct-DOM pressed feedback across simulation ticks without triggering React state
    if (activeDownKeyRef.current) {
      const target = svgEl.querySelector(`[data-k="${activeDownKeyRef.current}"]`);
      if (target) {
        target.classList.add('down');
        activeDownElRef.current = target;
      }
    }
  }, [svgContent, drawFlowFrame, syncFlowLoop]);

  useLayoutEffect(() => {
    drawFlowFrame(false);
    syncFlowLoop();
  }, [cam, stageMetrics, sim.paused, drawFlowFrame, syncFlowLoop]);

  const viewNames: Record<string, string> = {
    panel: 'جوه اللوحة',
    door: 'باب اللوحة',
    line: 'الكاروسيل',
    station: 'الستيشن',
  };
  const isSecretFault = sim.hidden && Boolean(sim.f);
  const bannerText =
    isSecretFault && sim.main
      ? 'في عطل مستخبي. جرّب وراقب اللمبات، وبعدين «اكشف».'
      : diagnostic[1] + (diagnostic[2] && diagnostic[2] !== sim.view ? ` ← ${viewNames[diagnostic[2]]}` : '');

  const bannerStyle = isSecretFault
    ? 'border-[#e59a4b]/50 bg-[#21190f] text-[#f5c78a]'
    : diagnostic[0] === 'bad'
      ? 'border-rose-500/50 bg-[#221216] text-rose-200'
      : diagnostic[0] === 'warn'
        ? 'border-[#e59a4b]/45 bg-[#201911] text-[#f3c388]'
        : 'border-white/[0.08] bg-[#101826] text-slate-200';

  const handleTrainerSync = useCallback(
    (st: { hand: boolean; hrun: boolean; hz: number; params: InverterParams }) => {
      setSim((prev) => {
        const sameParams = (Object.keys(st.params) as Array<keyof InverterParams>).every(
          (k) => prev.iv.P[k] === st.params[k],
        );
        if (
          prev.iv.hand === st.hand &&
          prev.iv.bop === st.hrun &&
          prev.iv.mop === st.hz &&
          sameParams
        ) {
          return prev;
        }
        return {
          ...prev,
          iv: {
            ...prev.iv,
            hand: st.hand,
            bop: st.hrun,
            mop: st.hz,
            P: { ...st.params },
          },
        };
      });
    },
    [],
  );

  if (showTrainer) {
    return (
      <InverterTrainer
        initialState={{
          pw: derived.inv,
          r2: derived.r2,
          aq: derived.aqVolts,
          hand: sim.iv.hand,
          hrun: sim.iv.bop,
          hz: sim.iv.mop,
          f: sim.iv.hz,
          params: sim.iv.P,
        }}
        onSyncMode={handleTrainerSync}
        onBack={() => setShowTrainer(false)}
      />
    );
  }

  const activeCut = sheetKey ? wireCutSummary(sim, sheetKey) : null;

  return (
    <div
      className="fixed inset-0 flex flex-col bg-[#0a0f18] text-slate-100"
      dir="rtl"
      onPointerDownCapture={() => industrialAudio.unlock()}
    >
      {/* Top Bar */}
      <div className="flex items-center gap-1.5 border-b border-white/[0.07] bg-[#0d1320] px-2.5 py-2 sm:gap-2 sm:px-4">
        <button
          type="button"
          onClick={onBackHome}
          aria-label="العودة للرئيسية"
          title="الرئيسية"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e59a4b]/40 bg-[#e59a4b]/10 text-[#f0aa60] transition hover:border-[#e59a4b]/70 hover:bg-[#e59a4b]/20 active:scale-[0.96]"
        >
          <Home className="h-[18px] w-[18px]" />
        </button>

        <select
          aria-label="اعمل عطل"
          value={sim.hidden ? '' : sim.f}
          onChange={(e) => {
            const val = e.target.value as FaultCode;
            setSim((prev) => ({
              ...prev,
              f: val,
              stFault: val === 'ststop' || val === 'st24' ? 2 : undefined,
              hidden: false,
              req: false,
              k: false,
            }));
          }}
          className="h-10 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#121b2a] px-2.5 text-xs font-medium text-slate-100 transition focus:border-[#e59a4b]/60 focus:outline-none sm:text-sm"
        >
          {FAULT_OPTIONS.map((opt) => (
            <option key={opt.value || 'none'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setFaultAdvisorLoaded(true);
            setShowFaultAdvisor(true);
          }}
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e59a4b]/45 bg-[#e59a4b]/12 px-3 text-xs font-bold text-[#f3ba78] transition hover:border-[#e59a4b]/75 hover:bg-[#e59a4b]/22 active:scale-[0.98] sm:text-sm"
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>اسأل عن العطل</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSoundOn((prev) => {
              const next = !prev;
              if (next) {
                industrialAudio.setEnabled(true);
                industrialAudio.unlock();
                industrialAudio.playButtonClick();
              }
              return next;
            });
          }}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'كتم الصوت' : 'تشغيل الصوت'}
          title={soundOn ? 'كتم المؤثرات الصوتية' : 'تشغيل المؤثرات الصوتية'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
            soundOn
              ? 'border-[#2bb59e]/45 bg-[#2bb59e]/12 text-[#55d3bd] hover:bg-[#2bb59e]/22'
              : 'border-white/[0.1] bg-[#121b2a] text-slate-400 hover:border-white/25 hover:text-slate-200'
          }`}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* View Switch Tabs */}
      <div className="bg-[#0a0f18] px-2.5 pt-1.5 sm:px-4">
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.06] bg-[#0e1522] p-1" role="tablist">
          {SIM_TABS.map((tab) => {
            const active = sim.view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchView(tab.id)}
                className={`min-h-[34px] whitespace-nowrap rounded-lg border px-1.5 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-[#e59a4b]/50 bg-[#e59a4b]/15 text-[#f3ba78]'
                    : 'border-transparent bg-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Diagnostic Banner */}
      <div className="bg-[#0a0f18] px-2.5 py-1.5 sm:px-4">
        <div className={`rounded-xl border px-3 py-1.5 text-xs font-semibold sm:text-sm ${bannerStyle}`} aria-live="polite">
          {bannerText}
        </div>
      </div>

      {panelToast && (
        <div
          className={`pointer-events-none fixed left-1/2 top-24 z-40 -translate-x-1/2 rounded-xl border px-4 py-2 text-xs font-bold shadow-lg sm:text-sm ${
            panelToast.warn
              ? 'border-amber-400 bg-amber-950/95 text-amber-100'
              : 'border-sky-400/70 bg-slate-900/95 text-sky-200'
          }`}
        >
          {panelToast.msg}
        </div>
      )}

      {/* Interactive Pan/Zoom SVG Stage */}
      <div ref={stageRef} className="sim-stage-bg relative flex-1 min-h-0 overflow-hidden">
        {sim.view === 'panel' && (
          <div className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-slate-300/90 drop-shadow">
            ضغطة: تشغيل/تنوير سلك · ضغطتين: فتح/فك فيشة · مطوّلة: المعلومات
          </div>
        )}

        {sim.view === 'panel' && sim.panel.psuAdjOpen && (
          <div className="absolute right-3 top-9 z-30 flex items-center gap-3 rounded-xl border border-amber-400/70 bg-[#101829]/98 px-3 py-2 text-xs shadow-xl">
            <div className="flex flex-col">
              <span className="font-bold text-amber-300" dir="ltr">
                +V ADJ · {sim.panel.psuVolts.toFixed(1)}V DC
              </span>
              <span className="text-[11px] text-slate-400">معايرة خرج الباور سبلاي</span>
            </div>
            <input
              type="range"
              min={24}
              max={28}
              step={0.1}
              value={sim.panel.psuVolts}
              aria-label="ضبط فولت الباور سبلاي"
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setSim((prev) => ({ ...prev, panel: { ...prev.panel, psuVolts: v } }));
              }}
              className="w-28 accent-amber-400"
            />
            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, panel: { ...prev.panel, psuVolts: 24.0 } }))}
              aria-label="إرجاع 24V"
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:border-amber-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, panel: { ...prev.panel, psuAdjOpen: false } }))}
              aria-label="إغلاق المعايرة"
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:border-rose-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div
          ref={panWrapRef}
          className="absolute inset-0"
          style={{
            transformOrigin: '0 0',
            willChange: 'transform',
            transform: 'translate3d(0px, 0px, 0)',
          }}
        >
          <svg
            ref={svgRef}
            className="sim-svg sim-svg-base"
            viewBox={`${activeOverscan.vb.x} ${activeOverscan.vb.y} ${activeOverscan.vb.w} ${activeOverscan.vb.h}`}
            style={
              stageMetrics.sw > 0 && stageMetrics.sh > 0
                ? {
                    position: 'absolute',
                    left: -stageMetrics.padX,
                    top: -stageMetrics.padY,
                    width: stageMetrics.sw + 2 * stageMetrics.padX,
                    height: stageMetrics.sh + 2 * stageMetrics.padY,
                    willChange: 'transform',
                  }
                : { willChange: 'transform' }
            }
            aria-label="المحاكي"
            onPointerDown={(e) => {
              const el = svgRef.current;
              if (!el) return;
              const pts = ptsRef.current;
              const now = performance.now();
              // Purge orphaned pointers (e.g., if a modal/OS gesture interrupted a prior touch)
              if (
                pts.size > 0 &&
                (e.pointerType === 'mouse' ||
                  (e.isPrimary && now - lastPointerAtRef.current > 1800))
              ) {
                pts.clear();
                if (panGpuRef.current?.active) {
                  commitGpuTransform(true);
                }
              }
              lastPointerAtRef.current = now;
              if (panGpuRef.current?.wheelTimer !== null && panGpuRef.current?.wheelTimer !== undefined) {
                commitGpuTransform(true);
              }
              if (!pts.size) {
                gestureRef.current.moved = 0;
                gestureRef.current.held = false;
                gestureRef.current.pinched = false;
                const hit = (e.target as Element).closest('[data-k]') as HTMLElement | null;
                const k = hit?.dataset.k ?? null;
                gestureRef.current.key = k;
                if (k) {
                  const isCableKey =
                    /^pw\d+$/.test(k) ||
                    k === 'cpwr' ||
                    k === 'cdisp' ||
                    k === 'cmot' ||
                    k === 'crope1' ||
                    k === 'crope2' ||
                    k === 'ctherm' ||
                    k === 'ccnt' ||
                    k === 'cblR' ||
                    k === 'cblL' ||
                    k === 'ctower' ||
                    k === 'cstL' ||
                    k === 'cstR' ||
                    k === 'cdoor' ||
                    k === 'chmi24' ||
                    k === 'ceth1' ||
                    k === 'ceth2' ||
                    k === 'ceth3' ||
                    k === 'cdp' ||
                    k === 'cswp' ||
                    k === 'cpw' ||
                    k === 'adp';
                  if (!isCableKey && hit) {
                    setDownVisual(hit, k);
                  }
                  gestureRef.current.timer = window.setTimeout(() => {
                    if (gestureRef.current.moved <= 10 && !gestureRef.current.pinched) {
                      gestureRef.current.held = true;
                      clearPendingTap();
                      releaseTouch();
                      if (isCableKey) {
                        setSim((prev) => ({ ...prev, selectedWire: k }));
                      }
                      openInfoForKey(k);
                    }
                  }, 480);
                }
              } else {
                gestureRef.current.pinched = true;
                gestureRef.current.moved = 99;
                clearPendingTap();
                releaseTouch();
              }
              pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
              try {
                el.setPointerCapture(e.pointerId);
              } catch {
                // Ignore capture failures on synthetic or interrupted pointers
              }
            }}
            onPointerMove={(e) => {
              const pts = ptsRef.current;
              const p = pts.get(e.pointerId);
              if (!p) return;
              lastPointerAtRef.current = performance.now();
              const n = { x: e.clientX, y: e.clientY };
              if (pts.size === 2) {
                const other = [...pts.entries()].find(([id]) => id !== e.pointerId)?.[1];
                if (other) {
                  const prevDist = Math.hypot(p.x - other.x, p.y - other.y);
                  const nextDist = Math.hypot(n.x - other.x, n.y - other.y);
                  if (prevDist > 0 && nextDist > 0) {
                    const g = beginGpuTransform();
                    if (g) {
                      const prevMidX = (p.x + other.x) / 2;
                      const prevMidY = (p.y + other.y) / 2;
                      const nextMidX = (n.x + other.x) / 2;
                      const nextMidY = (n.y + other.y) / 2;
                      g.tx += nextMidX - prevMidX;
                      g.ty += nextMidY - prevMidY;

                      const viewDef = SIM_VIEWS[simRef.current.view];
                      const baseVisibleW = g.startVis.w;
                      const minScale = baseVisibleW / (viewDef.w * 1.5);
                      const maxScale = baseVisibleW / (viewDef.w / 12);
                      const effMinScale = Math.min(minScale, g.scale);
                      const effMaxScale = Math.max(maxScale, g.scale);
                      const nextScale = Math.min(
                        effMaxScale,
                        Math.max(effMinScale, g.scale * (nextDist / prevDist)),
                      );
                      const r = nextScale / g.scale;
                      const lx = nextMidX - g.stageRect.left;
                      const ly = nextMidY - g.stageRect.top;
                      g.tx = lx - (lx - g.tx) * r;
                      g.ty = ly - (ly - g.ty) * r;
                      g.scale = nextScale;
                      applyGpuTransform(g);
                      scheduleRebaseIfNeeded(g, false);
                    }
                  }
                }
                gestureRef.current.pinched = true;
                gestureRef.current.moved = 99;
              } else {
                gestureRef.current.moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
                if (gestureRef.current.moved > 10) {
                  releaseTouch();
                  const g = beginGpuTransform();
                  if (g) {
                    g.tx += n.x - p.x;
                    g.ty += n.y - p.y;
                    applyGpuTransform(g);
                    scheduleRebaseIfNeeded(g, false);
                  }
                }
              }
              pts.set(e.pointerId, n);
            }}
            onPointerUp={(e) => {
              ptsRef.current.delete(e.pointerId);
              releaseTouch();
              if (ptsRef.current.size) {
                return;
              }
              if (panGpuRef.current?.active) {
                commitGpuTransform(true);
              }
              const wasTap =
                gestureRef.current.moved <= 10 &&
                !gestureRef.current.held &&
                !gestureRef.current.pinched;
              gestureRef.current.moved = 0;
              gestureRef.current.held = false;
              gestureRef.current.pinched = false;
              if (wasTap) {
                const k = gestureRef.current.key;
                if (!k) {
                  if (simRef.current.selectedWire) {
                    setSim((prev) => ({ ...prev, selectedWire: null }));
                  }
                  return;
                }
                if (
                  simRef.current.view === 'panel' &&
                  (k === 'f1' ||
                    k === 'f2' ||
                    k === 'r1' ||
                    k === 'r2' ||
                    k === 'r3' ||
                    k === 'r4' ||
                    k === 'k1' ||
                    k === 'psu' ||
                    k === 'inv' ||
                    k === 'plg' ||
                    k === 'sk' ||
                    k === 'sw' ||
                    k === 'pc' ||
                    k === 'ceth1' ||
                    k === 'ceth2' ||
                    k === 'ceth3' ||
                    k === 'cdp' ||
                    k === 'cswp' ||
                    k === 'cpw' ||
                    k === 'adp' ||
                    k === 'cdoor')
                ) {
                  if (pendingTapRef.current && pendingTapRef.current.key === k) {
                    clearPendingTap();
                    handlePanelDoubleAction(k);
                  } else {
                    if (pendingTapRef.current) {
                      const prevKey = pendingTapRef.current.key;
                      clearPendingTap();
                      handleAction(prevKey);
                    }
                    pendingTapRef.current = {
                      key: k,
                      timer: window.setTimeout(() => {
                        pendingTapRef.current = null;
                        handleAction(k);
                      }, 320),
                    };
                  }
                } else {
                  clearPendingTap();
                  handleAction(k);
                }
              }
            }}
            onPointerCancel={(e) => {
              ptsRef.current.delete(e.pointerId);
              releaseTouch();
              if (!ptsRef.current.size) {
                if (panGpuRef.current?.active) {
                  commitGpuTransform(true);
                }
                gestureRef.current.moved = 0;
                gestureRef.current.held = false;
                gestureRef.current.pinched = false;
              }
            }}
            onLostPointerCapture={(e) => {
              if (!ptsRef.current.has(e.pointerId)) return;
              ptsRef.current.delete(e.pointerId);
              releaseTouch();
              if (!ptsRef.current.size) {
                if (panGpuRef.current?.active) {
                  commitGpuTransform(true);
                }
                gestureRef.current.moved = 0;
                gestureRef.current.held = false;
                gestureRef.current.pinched = false;
              }
            }}
            onWheel={(e) => {
              e.preventDefault();
              const g = beginGpuTransform();
              if (!g) return;
              const scaleFactor = e.deltaY > 0 ? 1 / 1.1 : 1 / 0.9;
              const viewDef = SIM_VIEWS[simRef.current.view];
              const baseVisibleW = g.startVis.w;
              const minScale = baseVisibleW / (viewDef.w * 1.5);
              const maxScale = baseVisibleW / (viewDef.w / 12);
              const effMinScale = Math.min(minScale, g.scale);
              const effMaxScale = Math.max(maxScale, g.scale);
              const nextScale = Math.min(effMaxScale, Math.max(effMinScale, g.scale * scaleFactor));
              const r = nextScale / g.scale;
              const lx = e.clientX - g.stageRect.left;
              const ly = e.clientY - g.stageRect.top;
              g.tx = lx - (lx - g.tx) * r;
              g.ty = ly - (ly - g.ty) * r;
              g.scale = nextScale;
              applyGpuTransform(g);
              scheduleRebaseIfNeeded(g, true);
            }}
            onContextMenu={(e) => e.preventDefault()}
          />
          <svg
            ref={overlaySvgRef}
            className={sim.paused ? 'sim-svg sim-paused' : 'sim-svg'}
            viewBox={`${activeOverscan.vb.x} ${activeOverscan.vb.y} ${activeOverscan.vb.w} ${activeOverscan.vb.h}`}
            style={
              stageMetrics.sw > 0 && stageMetrics.sh > 0
                ? {
                    position: 'absolute',
                    left: -stageMetrics.padX,
                    top: -stageMetrics.padY,
                    width: stageMetrics.sw + 2 * stageMetrics.padX,
                    height: stageMetrics.sh + 2 * stageMetrics.padY,
                    pointerEvents: 'none',
                  }
                : {
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                  }
            }
            aria-hidden="true"
          >
            {hlBox && (
              <rect
                className="hl"
                x={hlBox[0] - 8}
                y={hlBox[1] - 8}
                width={hlBox[2] + 16}
                height={hlBox[3] + 16}
                rx={12}
                pointerEvents="none"
              />
            )}
            {advisorHighlight && advisorHighlight.view === sim.view && (
              <rect
                x={advisorHighlight.box[0] - 10}
                y={advisorHighlight.box[1] - 10}
                width={advisorHighlight.box[2] + 20}
                height={advisorHighlight.box[3] + 20}
                rx={14}
                fill="rgba(56, 189, 248, 0.14)"
                stroke="#38bdf8"
                strokeWidth={4}
                strokeDasharray="10 6"
                pointerEvents="none"
              />
            )}
          </svg>
        </div>
        <canvas
          ref={flowCanvasRef}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        />

        {wireTrace && !sheetMeta && (
          <div className="absolute bottom-14 left-1/2 z-30 flex w-[min(94%,540px)] -translate-x-1/2 items-center justify-between gap-2 rounded-xl border border-slate-600/80 bg-[#0f172a]/98 px-3 py-2 text-xs shadow-2xl">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-bold text-slate-100">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: wireTrace.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{wireTrace.title}</span>
                <span className="text-[11px] font-medium text-slate-400">·</span>
                <span className={wireTrace.isCut || wireTrace.unplugged ? 'text-rose-400' : wireTrace.live ? 'text-emerald-400' : 'text-slate-400'}>
                  {wireTrace.isCut ? 'مقطوع' : wireTrace.unplugged ? 'فيشة منزوعة' : wireTrace.live ? 'واصل/شغّال' : 'مفيش كهربا'}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                ضغطة مطولة على الكابل لعرض الوظيفة والمعلومات
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {wireTrace.canUnplug && (
                <button
                  type="button"
                  onClick={() => handlePanelDoubleAction(wireTrace.key)}
                  className="flex min-h-[32px] items-center gap-1 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
                >
                  <Unplug className="h-3.5 w-3.5" />
                  <span>{wireTrace.unplugged ? 'تركيب الفيشة' : 'خلع الفيشة'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openInfoForKey(wireTrace.key)}
                className="flex min-h-[32px] items-center gap-1 rounded-lg border border-sky-400/60 bg-sky-500/15 px-2.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25"
              >
                <Info className="h-3.5 w-3.5" />
                <span>المعلومات</span>
              </button>
              <button
                type="button"
                onClick={() => setSim((prev) => ({ ...prev, selectedWire: null }))}
                aria-label="إغلاق تتبع السلك"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:border-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Zoom Controls */}
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1 rounded-xl border border-white/[0.1] bg-[#0a0f18]/94 p-1">
          <button
            type="button"
            onClick={() => zoom(0.75)}
            aria-label="تكبير"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoom(1.33)}
            aria-label="تصغير"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fitView(sim.view)}
            aria-label="الكل"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/[0.08]"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] bg-[#0d1320] px-2.5 py-2 sm:gap-2 sm:px-4">
        <button
          type="button"
          onClick={() => setSim((prev) => ({ ...prev, paused: !prev.paused }))}
          className={`flex min-h-[42px] flex-[1.4] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition active:scale-[0.98] sm:text-sm ${
            sim.paused
              ? 'border-[#e59a4b]/55 bg-[#261b10] text-[#f3ba78] hover:bg-[#312214]'
              : 'border-[#4ade80]/35 bg-[#11241c] text-[#86efac] hover:border-[#4ade80]/60 hover:bg-[#163126]'
          }`}
        >
          {sim.paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
          <span>{sim.paused ? 'كمّل المحاكاة' : 'وقّف المحاكاة'}</span>
        </button>

        {sim.view === 'line' && (
          <button
            type="button"
            aria-pressed={sim.showCables}
            onClick={() => setSim((prev) => ({ ...prev, showCables: !prev.showCables }))}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
              sim.showCables
                ? 'border-[#7b8cde]/50 bg-[#7b8cde]/15 text-[#b1bdf6]'
                : 'border-white/[0.1] bg-[#121b2a] text-slate-300 hover:border-white/25 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>الكابلات</span>
          </button>
        )}

        {sim.view === 'panel' && (
          <>
            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, showProbes: !prev.showProbes }))}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                sim.showProbes
                  ? 'border-[#e59a4b]/55 bg-[#e59a4b]/15 text-[#f3ba78]'
                  : 'border-white/[0.1] bg-[#121b2a] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <Gauge className="h-4 w-4" />
              <span>فحص الفولت</span>
            </button>

            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, showDuctCovers: !prev.showDuctCovers }))}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                sim.showDuctCovers
                  ? 'border-[#7b8cde]/55 bg-[#7b8cde]/15 text-[#b1bdf6]'
                  : 'border-white/[0.1] bg-[#121b2a] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>غطاء المجاري</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextOpen = !sim.showDoorBack;
                setSim((prev) => ({ ...prev, showDoorBack: nextOpen }));
                fitView('panel', nextOpen);
              }}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                sim.showDoorBack
                  ? 'border-[#2bb59e]/55 bg-[#2bb59e]/15 text-[#67dec9]'
                  : 'border-white/[0.1] bg-[#121b2a] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <PanelRightOpen className="h-4 w-4" />
              <span>ضهر الباب</span>
            </button>
          </>
        )}
      </div>

      {/* Info Modal with PSU / PLC visual cards & Wire Cutting */}
      <InfoSheet
        open={Boolean(sheetMeta)}
        meta={sheetMeta}
        activeKey={sheetKey ?? undefined}
        derived={derived}
        simState={sim}
        wireCut={activeCut}
        onToggleWireCut={(wireId) => {
          setSim((prev) => {
            const cut = { ...prev.cut };
            if (cut[wireId]) delete cut[wireId];
            else cut[wireId] = true;
            return { ...prev, cut };
          });
          setSheetMeta(null);
          setSheetKey(null);
        }}
        onOpenPlcBook={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setShowPlcBook(true);
        }}
        onOpenPlcRef={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setShowPlcRef(true);
        }}
        onTogglePlcStop={() => {
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcStop: !prev.panel.plcStop },
          }));
        }}
        onOpenInvBook={() => setShowInvBook(true)}
        onOpenK1Book={() => setShowK1Book(true)}
        onOpenRelayBook={() => setShowRelayBook(true)}
        onOpenFuseBook={() => setShowFuseBook(true)}
        onOpenPsuBook={() => setShowPsuBook(true)}
        onOpenMotBox={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setMotorModalTab('wiring');
          setShowMotorModal(true);
        }}
        onOpenMotBook={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setMotorModalTab('reference');
          setShowMotorModal(true);
        }}
        onOpenPullBook={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setShowPullBook(true);
        }}
        onOpenHmiBook={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setShowHmiBook(true);
        }}
        onOpenHmiProgram={() => {
          setSheetMeta(null);
          setSheetKey(null);
          setShowHmiProgram(true);
        }}
        onClose={() => {
          setSheetMeta(null);
          setSheetKey(null);
        }}
      />

      {showPlcBook && (
        <Suspense fallback={null}>
          <KooshaLadderModal
            open={showPlcBook}
            sim={sim}
            derived={derived}
            onClose={() => setShowPlcBook(false)}
          />
        </Suspense>
      )}

      <InverterReferenceModal
        open={showInvBook}
        onClose={() => setShowInvBook(false)}
        onOpenTrainer={() => {
          setShowInvBook(false);
          setSheetMeta(null);
          setSheetKey(null);
          setShowTrainer(true);
        }}
      />

      <ContactorReferenceModal open={showK1Book} onClose={() => setShowK1Book(false)} />
      <RelayLiveCard
        open={activeRelayCard !== null}
        relayKey={activeRelayCard ?? 'r1'}
        sim={sim}
        derived={derived}
        onSelectRelay={(rk) => setActiveRelayCard(rk)}
        onTogglePull={(rk) =>
          setSim((prev) => ({
            ...prev,
            panel: {
              ...prev.panel,
              rPulled: { ...prev.panel.rPulled, [rk]: !prev.panel.rPulled[rk] },
              rForce: { ...prev.panel.rForce, [rk]: 'auto' },
            },
          }))
        }
        onOpenReference={() => {
          setActiveRelayCard(null);
          setShowRelayBook(true);
        }}
        onClose={() => setActiveRelayCard(null)}
      />
      <RelayReferenceModal open={showRelayBook} onClose={() => setShowRelayBook(false)} />
      <FuseReferenceModal open={showFuseBook} onClose={() => setShowFuseBook(false)} />
      <PowerSupplyReferenceModal open={showPsuBook} onClose={() => setShowPsuBook(false)} />
      <MotorTerminalModal
        open={showMotorModal}
        initialTab={motorModalTab}
        onClose={() => setShowMotorModal(false)}
        hot={sim.hot}
        derived={derived}
        hz={sim.iv.hz}
        onToggleHot={() => {
          const nextHot = !simRef.current.hot;
          setSim((prev) => ({ ...prev, hot: nextHot }));
          showToast(
            nextHot
              ? '🔥 سخونة الموتور: نقطة الحرارة NO قفلت وبعتت +24V إلى PLC I0.1'
              : '❄️ تبريد الموتور: نقطة الحرارة رجعت مفتوحة (NO)',
            nextHot,
          );
        }}
      />
      <PullCordReferenceModal
        open={showPullBook}
        onClose={() => setShowPullBook(false)}
        liml={sim.liml}
        limr={sim.limr}
        chainOk={derived.chainOk}
        onToggleLeft={() => setSim((prev) => ({ ...prev, liml: !prev.liml }))}
        onToggleRight={() => setSim((prev) => ({ ...prev, limr: !prev.limr }))}
      />
      <HmiReferenceModal open={showHmiBook} onClose={() => setShowHmiBook(false)} />
      {showHmiProgram && (
        <Suspense fallback={null}>
          <KooshaHmiProgramModal
            open={showHmiProgram}
            sim={sim}
            derived={derived}
            onClose={() => setShowHmiProgram(false)}
          />
        </Suspense>
      )}
      <PlcReferenceModal open={showPlcRef} onClose={() => setShowPlcRef(false)} />
      {faultAdvisorLoaded && (
        <Suspense fallback={null}>
          <FaultAdvisorModal
            open={showFaultAdvisor}
            onClose={() => setShowFaultAdvisor(false)}
            getSnapshot={getAdvisorSnapshot}
            onFocusPart={handleAdvisorFocus}
            onSimulateFault={handleAdvisorSimFault}
          />
        </Suspense>
      )}
    </div>
  );
};
