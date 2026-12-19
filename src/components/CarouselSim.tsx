import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  Gauge,
  Home,
  Info,
  Layers,
  Maximize2,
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
import type { FaultCode, InfoMeta, RelayKey, SimState, SimViewId } from '../types/sim';
import {
  ADMIN_PASSWORD,
  createInitialSimState,
  derive,
  diag,
  getWireTraceSummary,
  ivKey,
  ivStep,
  limHit,
  meta,
  stPlcSig,
  wireCutSummary,
} from '../engine/carouselLogic';
import { SIM_SVG_DEFS, SIM_TABS, SIM_VIEWS } from '../engine/carouselViews';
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
import { S71200Modal } from './S71200Modal';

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

  const svgRef = useRef<SVGSVGElement | null>(null);
  const ptsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    moved: number;
    key: string | null;
    held: boolean;
    timer: number | null;
  }>({ moved: 0, key: null, held: false, timer: null });
  const pendingTapRef = useRef<{ key: string; timer: number } | null>(null);
  const panFrameRef = useRef<number | null>(null);
  const panThrottleRef = useRef<number | null>(null);
  const panUpdateRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const svgPatchFrameRef = useRef<number | null>(null);
  const pendingSvgContentRef = useRef<string | null>(null);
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
      if (panFrameRef.current !== null) {
        window.cancelAnimationFrame(panFrameRef.current);
      }
      if (panThrottleRef.current !== null) {
        window.clearTimeout(panThrottleRef.current);
        panThrottleRef.current = null;
      }
      if (svgPatchFrameRef.current !== null) {
        window.cancelAnimationFrame(svgPatchFrameRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    industrialAudio.setEnabled(soundOn);
    try {
      window.localStorage.setItem('maxpower_sound_on', soundOn ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }, [soundOn]);

  useEffect(() => () => industrialAudio.dispose(), []);

  const fitView = useCallback((viewId: SimViewId, doorOpen?: boolean) => {
    const v = SIM_VIEWS[viewId];
    const w = viewId === 'panel' && !(doorOpen ?? simRef.current.showDoorBack) ? 1100 : v.w;
    const topPad = viewId === 'panel' ? 90 : 0;
    setCam({ x: 0, y: -topPad, w, h: v.h + topPad });
  }, []);

  const switchView = useCallback(
    (viewId: SimViewId) => {
      clearPendingTap();
      setSim((prev) => ({ ...prev, view: viewId, selectedWire: null }));
      fitView(viewId);
    },
    [clearPendingTap, fitView],
  );

  // 200ms mobile clock / 80ms desktop clock for stable low-powered devices
  useEffect(() => {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const clockStep = isMobile ? 500 : 80;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setSim((prev) => {
        if (prev.paused) return prev;
        const dt = prev.paused ? 0 : clockStep;
        const next: SimState = {
          ...prev,
          iv: { ...prev.iv, P: { ...prev.iv.P } },
          sts: prev.sts,
          stt: [...prev.stt],
        };
        next.t += dt;
        if (next.start > 0) next.start -= dt;
        if (next.bell > 0) next.bell -= dt;
        next.hlp = next.sts.some((_, i) => stPlcSig(next, i).help) ? (next.hlp || 0) + dt : 0;

        const dPre = derive(next);
        if (dPre.v && dPre.plcRun && dPre.pcLink && dPre.plcLink && dt > 0) {
          next.sts.forEach((_, i) => {
            const sg = stPlcSig(next, i);
            if (sg.es || sg.stop || (sg.help && next.hlp >= 5000)) {
              next.stt[i] += dt / 1000;
            }
          });
        }
        if (!dPre.chainOk) next.k = false;
        if (!next.k || next.hot) next.req = false;

        const d = derive(next);
        if (next.pr !== undefined && next.pr !== d.run) {
          next.bell = Math.max(next.bell, 3000);
        }
        next.pr = d.run;

        ivStep(next, dt, d);
        const hzv = next.iv.hz;
        if (dt && hzv > 0.3) {
          // Exact angular lock to main track (r=105, LP=2179.73): prevents slip & reverse wagon-wheel strobe
          next.mot += (dt * hzv * 2) / 2101.85;
        }
        if (dt && d.move) {
          const h0 = limHit(next.pos);
          next.pos += (dt * hzv * 2) / 2500000;
          if (!h0 && limHit(next.pos) && next.f !== 'cnt') next.count += 1;
        }
        return next;
      });
    }, clockStep);
    return () => window.clearInterval(id);
  }, []);

  const openInfoForKey = useCallback((rawKey: string) => {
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
      } else if (k === 'plc') {
        setShowPlcBook(true);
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

        // HMI Navigation & Touch Keypad (no window.prompt!)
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
        if (k === 'kpS') next.kp = { t: 'spd', v: '' };
        if (k === 'kpT') next.kp = { t: 'tgt', v: '' };
        if (k === 'hL') next.kp = { t: 'pw', v: '' };

        if (next.kp) {
          if (/^kd[0-9.]$/.test(k) && next.kp.v.length < 6) {
            next.kp = { ...next.kp, v: next.kp.v + k[2] };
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
              const num = parseFloat(next.kp.v);
              if (!Number.isNaN(num)) {
                if (next.kp.t === 'tgt') {
                  next.tgt = Math.max(0, Math.round(num));
                } else {
                  next.spd = Math.min(100, Math.max(10, Math.round(num / 0.0576)));
                }
              }
              next.kp = null;
            }
          }
        }

        if (k === 'hS') next.hs = 'set';
        if (k === 'hT') next.hs = 'tgt';
        if (k === 'hu') next.spd = Math.min(100, next.spd + 1);
        if (k === 'hd') next.spd = Math.max(10, next.spd - 1);
        if (k === 'gu') next.tgt += 1;
        if (k === 'gd') next.tgt = Math.max(0, next.tgt - 1);
        if (k === 'hr') {
          next.count = 0;
          next.stt = Array(16).fill(0);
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
      const el = svgRef.current;
      const viewDef = SIM_VIEWS[simRef.current.view];
      if (!el) return;
      const ctm = el.getScreenCTM();
      if (!ctm) return;
      const rect = el.getBoundingClientRect();
      const pt = new DOMPoint(cx ?? rect.x + rect.width / 2, cy ?? rect.y + rect.height / 2).matrixTransform(
        ctm.inverse(),
      );
      const vb = el.viewBox.baseVal;
      const w = Math.min(viewDef.w * 1.5, Math.max(viewDef.w / 12, vb.width * factor));
      const ratio = w / vb.width;
      const x = pt.x - (pt.x - vb.x) * ratio;
      const y = pt.y - (pt.y - vb.y) * ratio;
      const h = vb.height * ratio;
      el.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
      panUpdateRef.current = { x, y, w, h };
      if (panFrameRef.current === null && panThrottleRef.current === null) {
        panFrameRef.current = window.requestAnimationFrame(() => {
          panFrameRef.current = null;
          const pending = panUpdateRef.current;
          if (pending) {
            panUpdateRef.current = null;
            setCam(pending);
          }
        });
        panThrottleRef.current = window.setTimeout(() => {
          panThrottleRef.current = null;
        }, 80);
      }
    },
    [],
  );

  const releaseTouch = useCallback(() => {
    if (gestureRef.current.timer) {
      window.clearTimeout(gestureRef.current.timer);
      gestureRef.current.timer = null;
    }
    setSim((prev) => (prev.down ? { ...prev, down: '' } : prev));
  }, []);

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
    industrialAudio.setMotorHz(soundOn && !sim.paused ? sim.iv.hz : 0, sim.paused);
  }, [
    derived.bell,
    derived.k,
    derived.main,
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

  const svgContent = useMemo(() => {
    const viewDef = SIM_VIEWS[sim.view];
    let bodySvg = SIM_SVG_DEFS + viewDef.draw(sim, derived, cam.w);
    const hlBox = !sim.hidden && diagnostic[2] === sim.view ? viewDef.box(diagnostic[3]) : null;
    if (hlBox) {
      bodySvg += `<rect class="hl" x="${hlBox[0] - 8}" y="${hlBox[1] - 8}" width="${hlBox[2] + 16}" height="${hlBox[3] + 16}" rx="12" pointer-events="none"/>`;
    }
    return bodySvg;
  }, [sim, derived, cam.w, diagnostic]);

  useLayoutEffect(() => {
    if (!svgRef.current) return;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    if (!isMobile) {
      patchSvg(svgRef.current, svgContent);
      return;
    }

    pendingSvgContentRef.current = svgContent;
    if (svgPatchFrameRef.current === null) {
      svgPatchFrameRef.current = window.requestAnimationFrame(() => {
        svgPatchFrameRef.current = null;
        const pending = pendingSvgContentRef.current;
        pendingSvgContentRef.current = null;
        if (pending && svgRef.current) {
          patchSvg(svgRef.current, pending);
        }
      });
    }
  }, [svgContent]);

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
    ? 'border-amber-400 bg-amber-950/35 text-amber-100'
    : diagnostic[0] === 'bad'
      ? 'border-rose-500 bg-rose-950/35 text-rose-100'
      : diagnostic[0] === 'warn'
        ? 'border-amber-400 bg-amber-950/30 text-amber-100'
        : 'border-sky-400/70 bg-[#152035] text-slate-100';

  if (showTrainer) {
    return (
      <InverterTrainer
        initialState={{ pw: derived.inv, r2: derived.r2, aq: sim.spd / 10 }}
        onBack={() => setShowTrainer(false)}
      />
    );
  }

  const activeCut = sheetKey ? wireCutSummary(sim, sheetKey) : null;

  return (
    <div
      className="fixed inset-0 flex flex-col bg-[#0b111e] text-slate-100"
      dir="rtl"
      onPointerDownCapture={() => industrialAudio.unlock()}
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#101829] px-3 py-1.5 sm:px-4">
        <button
          type="button"
          onClick={onBackHome}
          className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-3 text-xs font-bold text-slate-100 hover:border-sky-400 sm:text-sm"
        >
          <Home className="h-4 w-4 text-amber-400" />
          <span>ماكس باور</span>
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
          className="min-h-[38px] flex-1 rounded-xl border border-slate-700 bg-[#172236] px-2.5 text-xs font-medium text-slate-100 focus:border-sky-400 focus:outline-none sm:text-sm"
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
            const pool: FaultCode[] = ['psu', 'f1', 'f2', 'rel', 'inv', 'lim', 'k1latch', 'hot', 'cnt', 'r3', 'ststop', 'st24'];
            const picked = pool[Math.floor(Math.random() * pool.length)];
            setSim((prev) => ({
              ...prev,
              f: picked,
              stFault: picked === 'ststop' || picked === 'st24' ? Math.floor(Math.random() * 16) : undefined,
              hidden: true,
              req: false,
              k: false,
            }));
          }}
          className="flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 hover:bg-amber-500/25 sm:text-sm"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>اعرف العطل</span>
        </button>

        {isSecretFault && (
          <button
            type="button"
            onClick={() => setSim((prev) => ({ ...prev, hidden: false }))}
            className="flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-500 bg-rose-600/25 px-3 text-xs font-bold text-rose-200 hover:bg-rose-600/40"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>اكشف</span>
          </button>
        )}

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
          className={`flex min-h-[38px] w-[38px] items-center justify-center rounded-xl border transition ${
            soundOn
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
              : 'border-slate-700 bg-slate-800/80 text-slate-400 hover:border-slate-500 hover:text-slate-200'
          }`}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* View Switch Tabs */}
      <div className="grid grid-cols-4 gap-1.5 bg-[#0e1627] px-3 py-1.5 sm:px-4" role="tablist">
        {SIM_TABS.map((tab) => {
          const active = sim.view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchView(tab.id)}
              className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold transition sm:text-sm ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700/80 bg-[#172236] text-slate-300 hover:border-slate-500'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Diagnostic Banner */}
      <div className="bg-[#0e1627] px-3 pb-1.5 sm:px-4">
        <div className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold sm:text-sm ${bannerStyle}`} aria-live="polite">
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
      <div className="sim-stage-bg relative flex-1 min-h-0 overflow-hidden">
        {sim.view === 'panel' && (
          <div className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-slate-300/90 drop-shadow">
            ضغطة: تشغيل/تنوير سلك · ضغطتين: فتح/فك فيشة · مطوّلة: المعلومات
          </div>
        )}

        {sim.view === 'panel' && sim.panel.psuAdjOpen && (
          <div className="absolute right-3 top-9 z-30 flex items-center gap-3 rounded-xl border border-amber-400/70 bg-[#101829]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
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

        <svg
          ref={svgRef}
          className="sim-svg"
          viewBox={`${cam.x} ${cam.y} ${cam.w} ${cam.h}`}
          aria-label="المحاكي"
          onPointerDown={(e) => {
            const el = svgRef.current;
            if (!el) return;
            const pts = ptsRef.current;
            if (!pts.size) {
              gestureRef.current.moved = 0;
              gestureRef.current.held = false;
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
                if (!isCableKey) {
                  setSim((prev) => ({ ...prev, down: k }));
                }
                gestureRef.current.timer = window.setTimeout(() => {
                  if (gestureRef.current.moved <= 10) {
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
              releaseTouch();
            }
            pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
            el.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const pts = ptsRef.current;
            const p = pts.get(e.pointerId);
            if (!p) return;
            const n = { x: e.clientX, y: e.clientY };
            if (pts.size === 2) {
              const other = [...pts.entries()].find(([id]) => id !== e.pointerId)?.[1];
              if (other) {
                const a = Math.hypot(p.x - other.x, p.y - other.y);
                const b = Math.hypot(n.x - other.x, n.y - other.y);
                if (a && b) zoom(a / b, (n.x + other.x) / 2, (n.y + other.y) / 2);
              }
              gestureRef.current.moved = 99;
            } else {
              gestureRef.current.moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
              if (gestureRef.current.moved > 10) {
                releaseTouch();
                const ctm = svgRef.current?.getScreenCTM();
                if (ctm && ctm.a !== 0) {
                  const k = 1 / ctm.a;
                  const el = svgRef.current;
                  const vb = el?.viewBox.baseVal;
                  if (el && vb) {
                    const nextX = vb.x - (n.x - p.x) * k;
                    const nextY = vb.y - (n.y - p.y) * k;
                    el.setAttribute('viewBox', `${nextX} ${nextY} ${vb.width} ${vb.height}`);
                    panUpdateRef.current = { x: nextX, y: nextY, w: vb.width, h: vb.height };
                    if (panFrameRef.current === null && panThrottleRef.current === null) {
                      panFrameRef.current = window.requestAnimationFrame(() => {
                        panFrameRef.current = null;
                        const pending = panUpdateRef.current;
                        if (pending) {
                          panUpdateRef.current = null;
                          setCam(pending);
                        }
                      });
                      panThrottleRef.current = window.setTimeout(() => {
                        panThrottleRef.current = null;
                      }, 80);
                    }
                  }
                }
              }
            }
            pts.set(e.pointerId, n);
          }}
          onPointerUp={(e) => {
            ptsRef.current.delete(e.pointerId);
            releaseTouch();
            if (!ptsRef.current.size && gestureRef.current.moved <= 10 && !gestureRef.current.held) {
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
          }}
          onWheel={(e) => {
            e.preventDefault();
            zoom(e.deltaY > 0 ? 1.1 : 0.9, e.clientX, e.clientY);
          }}
          onContextMenu={(e) => e.preventDefault()}
        />

        {wireTrace && !sheetMeta && (
          <div className="absolute bottom-14 left-1/2 z-30 flex w-[min(94%,540px)] -translate-x-1/2 items-center justify-between gap-2 rounded-xl border border-slate-600/80 bg-[#0f172a]/95 px-3 py-2 text-xs shadow-2xl backdrop-blur">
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
        <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-xl border border-slate-700/80 bg-[#0d1424]/90 p-1 backdrop-blur">
          <button
            type="button"
            onClick={() => zoom(0.75)}
            aria-label="تكبير"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => zoom(1.33)}
            aria-label="تصغير"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fitView(sim.view)}
            aria-label="الكل"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 bg-[#101829] px-3 py-2 sm:px-4">
        <button
          type="button"
          onClick={() => setSim((prev) => ({ ...prev, paused: !prev.paused }))}
          className={`flex min-h-[42px] flex-[1.5] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold sm:text-sm ${
            sim.paused
              ? 'border-emerald-400 bg-emerald-700/40 text-emerald-200'
              : 'border-emerald-500/50 bg-emerald-900/40 text-emerald-200 hover:bg-emerald-800/50'
          }`}
        >
          {sim.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          <span>{sim.paused ? 'كمّل المحاكاة' : 'وقّف المحاكاة'}</span>
        </button>

        {sim.view === 'line' && (
          <button
            type="button"
            aria-pressed={sim.showCables}
            onClick={() => setSim((prev) => ({ ...prev, showCables: !prev.showCables }))}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
              sim.showCables
                ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-[#172236] text-slate-200 hover:border-slate-500'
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
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
                sim.showProbes
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-[#172236] text-slate-200 hover:border-slate-500'
              }`}
            >
              <Gauge className="h-4 w-4" />
              <span>فحص الفولت</span>
            </button>

            <button
              type="button"
              onClick={() => setSim((prev) => ({ ...prev, showDuctCovers: !prev.showDuctCovers }))}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
                sim.showDuctCovers
                  ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                  : 'border-slate-700 bg-[#172236] text-slate-200 hover:border-slate-500'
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
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition sm:text-sm ${
                sim.showDoorBack
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-[#172236] text-slate-200 hover:border-slate-500'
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
        onClose={() => {
          setSheetMeta(null);
          setSheetKey(null);
        }}
      />

      <S71200Modal
        mode="panel"
        open={showPlcBook}
        onClose={() => setShowPlcBook(false)}
        powered={derived.v}
        plcRun={derived.plcRun}
        plcStop={sim.panel.plcStop}
        doorsOpen={sim.panel.plcDoorsOpen}
        mcRemoved={sim.panel.plcMcRemoved}
        sbRemoved={sim.panel.plcSbRemoved}
        plcLink={derived.plcLink}
        ins={derived.ins}
        qs={derived.qs}
        aqVolts={derived.aqVolts}
        aqRaw={derived.aqRaw}
        forceDi={sim.panel.plcForceDi}
        forceDq={sim.panel.plcForceDq}
        forceAqMv={sim.panel.plcForceAqMv}
        onToggleStop={() =>
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcStop: !prev.panel.plcStop },
          }))
        }
        onToggleDoors={() =>
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcDoorsOpen: !prev.panel.plcDoorsOpen },
          }))
        }
        onToggleSb={() =>
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcSbRemoved: !prev.panel.plcSbRemoved },
          }))
        }
        onToggleMc={() =>
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcMcRemoved: !prev.panel.plcMcRemoved },
          }))
        }
        onSetForceDi={(idx, val) =>
          setSim((prev) => {
            const nextDi = { ...prev.panel.plcForceDi };
            if (val === undefined) delete nextDi[idx];
            else nextDi[idx] = val;
            return { ...prev, panel: { ...prev.panel, plcForceDi: nextDi } };
          })
        }
        onSetForceDq={(idx, val) =>
          setSim((prev) => {
            const nextDq = { ...prev.panel.plcForceDq };
            if (val === undefined) delete nextDq[idx];
            else nextDq[idx] = val;
            return { ...prev, panel: { ...prev.panel, plcForceDq: nextDq } };
          })
        }
        onSetForceAqMv={(mv) =>
          setSim((prev) => ({
            ...prev,
            panel: { ...prev.panel, plcForceAqMv: mv },
          }))
        }
        onClearForces={() =>
          setSim((prev) => ({
            ...prev,
            panel: {
              ...prev.panel,
              plcForceDi: {},
              plcForceDq: {},
              plcForceAqMv: null,
            },
          }))
        }
      />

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
      <PlcReferenceModal open={showPlcRef} onClose={() => setShowPlcRef(false)} />
    </div>
  );
};
