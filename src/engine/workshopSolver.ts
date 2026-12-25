import { PANN } from '../data/panelData';
import { WORKSHOP_CATALOG } from '../data/workshopCatalog';
import {
  configToLadderGrid,
  createDefaultLadderGrid,
  runLadderGridScan,
} from './ladderEngine';
import type { InverterParams } from '../types/sim';
import type {
  DeviceType,
  MotorDir,
  MultimeterReading,
  PlcInputBit,
  PlcOutputBit,
  WorkshopDevice,
  WorkshopOutputState,
  WorkshopPlcConfig,
  WorkshopPresetKey,
  WorkshopState,
  WorkshopVoltageAlarm,
  WorkshopWire,
} from '../types/workshop';

export const WORKSHOP_V20_DEFAULT_RESET: InverterParams = {
  P0700: 1,
  P1000: 1,
  P1080: 0,
  P1082: 50,
  P1120: 10,
  P1121: 10,
  P0970: 0,
};

export const WORKSHOP_V20_PARAM_LIST: Array<[keyof InverterParams, number, number]> = [
  ['P0700', 0, 2],
  ['P1000', 0, 2],
  ['P1080', 0, 550],
  ['P1082', 1, 550],
  ['P1120', 0, 650],
  ['P1121', 0, 650],
  ['P0970', 0, 1],
];

export const WORKSHOP_V20_PARAM_INFO: Record<keyof InverterParams, { name: string; hint: string }> = {
  P0700: { name: 'مصدر أمر التشغيل', hint: '0 = معطّل · 1 = أزرار الشاشة (I/O) · 2 = أطراف التوصيل (DI1 أمامي / DI2 عكسي)' },
  P1000: { name: 'مصدر ضبط السرعة', hint: '0 = معطّل · 1 = أسهم الشاشة (▲▼) · 2 = مدخل أنالوج 0–10V (AI1)' },
  P1080: { name: 'أقل تردد (Min Hz)', hint: 'الحد الأدنى لسرعة الموتور بالهرتز' },
  P1082: { name: 'أقصى تردد (Max Hz)', hint: 'الحد الأقصى لسرعة الموتور بالهرتز (الافتراضي 50)' },
  P1120: { name: 'زمن التسارع (ث)', hint: 'الوقت للوصول من 0 لأقصى تردد' },
  P1121: { name: 'زمن التباطؤ (ث)', hint: 'الوقت للوقوف التدريجي من أقصى تردد إلى 0' },
  P0970: { name: 'إعادة ضبط افتراضي', hint: 'خليه 1 ودوس OK لإرجاع البارامترات للإعداد الافتراضي' },
};

export function getDefaultWorkshopV20Params(): InverterParams {
  return {
    ...WORKSHOP_V20_DEFAULT_RESET,
    P0700: 2,
    P1000: 2,
  };
}

const PLC_DI_BITS: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5', 'I1.6', 'I1.7',
];

const PLC_DQ_BITS: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1', 'Q1.2',
];

export function getDefaultWorkshopPlcConfig(): WorkshopPlcConfig {
  return {
    cpuMode: 'RUN',
    doorsOpen: true,
    mcInserted: true,
    sbInserted: true,
    aqMode: 'manual',
    aqVolts: 6.0,
    forceI: {},
    forceQ: {},
    forceAqVolts: null,
    rules: [],
    ladderGrid: createDefaultLadderGrid(),
  };
}

export const NET_COLORS: Record<string, string> = {
  L1: '#ef4444',
  L2: '#facc15',
  L3: '#3b82f6',
  N: '#38bdf8',
  P: '#fb7185',
  M: '#60a5fa',
  V10: '#a78bfa',
  INV_U: '#ef4444',
  INV_V: '#facc15',
  INV_W: '#3b82f6',
  LAN: '#22c55e',
};

const NODE_VOLTS: Record<string, string> = {
  L1: '230V~ L1',
  L2: '230V~ L2',
  L3: '230V~ L3',
  N: '0V N',
  P: '+24V DC',
  M: '0V M',
  V10: '+10V',
  INV_U: 'VFD U',
  INV_V: 'VFD V',
  INV_W: 'VFD W',
  LAN: 'PROFINET',
};

const SHORT_NET_LABELS: Record<string, string> = {
  L1: 'فازة L1',
  L2: 'فازة L2',
  L3: 'فازة L3',
  N: 'نيوترال N',
  P: '+24V DC',
  M: '0V DC',
  V10: '+10V',
  INV_U: 'خرج الإنفرتر U',
  INV_V: 'خرج الإنفرتر V',
  INV_W: 'خرج الإنفرتر W',
};

export const STORAGE_AUTO = 'mp.auto';
export const STORAGE_PROJECTS = 'mp.projects';

export const DIN_RAIL_YS = [150, 410, 690];

export function createInitialWorkshopState(): WorkshopState {
  return {
    col: '#94a3b8',
    wireGauge: 'auto',
    toolMode: 'interact',
    meterMode: 'v',
    meterA: null,
    meterB: null,
    showBackplate: false,
    wireHoldDrag: true,
    hist: [],
    redo: [],
    selc: null,
    c: [],
    w: [],
    sel: null,
    pick: null,
    run: false,
    a: 0,
    id: 1,
    out: {},
    msg: '',
    pan: false,
    drag: null,
    tgt: null,
    carry: null,
    showProbes: false,
    nodeVolt: {},
  };
}

export function findDevice(cList: WorkshopDevice[], id: number): WorkshopDevice | undefined {
  return cList.find((c) => c.i === id);
}

export function getDeviceScale(c: WorkshopDevice): number {
  const sc = c.s.scale;
  return typeof sc === 'number' && Number.isFinite(sc) ? Math.max(0.4, Math.min(2.2, sc)) : 1;
}

/** Checks if `rightDev` (SM 1221) is flush-docked to the right backplane edge of `leftDev` (PLC or SM 1221). */
function isFlushRightNeighbor(leftDev: WorkshopDevice, rightDev: WorkshopDevice): boolean {
  if (rightDev.k !== 'p_sm1221') return false;
  if (leftDev.k !== 'p_plc' && leftDev.k !== 'p_sm1221') return false;
  if (leftDev.i === rightDev.i) return false;
  const lSc = getDeviceScale(leftDev);
  const rSc = getDeviceScale(rightDev);
  if (Math.abs(lSc - rSc) > 0.08) return false;
  const targetX = leftDev.x + WORKSHOP_CATALOG[leftDev.k].w * lSc;
  return Math.abs(rightDev.x - targetX) <= 16 && Math.abs(rightDev.y - leftDev.y) <= 16;
}

/** Walks leftwards along a Siemens S7-1200 DIN-rail rack to find the host CPU (`p_plc`) for an SM 1221 module. */
export function findDockedRackPlc(
  cList: WorkshopDevice[],
  sm: WorkshopDevice,
): WorkshopDevice | undefined {
  if (sm.k !== 'p_sm1221') return undefined;
  let cur: WorkshopDevice = sm;
  const visited = new Set<number>([sm.i]);
  for (let hop = 0; hop < 8; hop++) {
    const leftHost = cList.find((d) => !visited.has(d.i) && isFlushRightNeighbor(d, cur));
    if (!leftHost) return undefined;
    if (leftHost.k === 'p_plc') return leftHost;
    visited.add(leftHost.i);
    cur = leftHost;
  }
  return undefined;
}

/** Returns all SM 1221 modules docked to the right of `anchorId` in left-to-right rack order. */
export function getDockedSmChain(cList: WorkshopDevice[], anchorId: number): WorkshopDevice[] {
  const anchor = findDevice(cList, anchorId);
  if (!anchor || (anchor.k !== 'p_plc' && anchor.k !== 'p_sm1221')) return [];
  const chain: WorkshopDevice[] = [];
  const visited = new Set<number>([anchor.i]);
  let cur: WorkshopDevice = anchor;
  for (let hop = 0; hop < 8; hop++) {
    const nextSm = cList.find((d) => !visited.has(d.i) && isFlushRightNeighbor(cur, d));
    if (!nextSm) break;
    chain.push(nextSm);
    visited.add(nextSm.i);
    cur = nextSm;
  }
  return chain;
}

export interface DockSnapCandidate {
  snapped: boolean;
  snapX: number;
  snapY: number;
  scale: number;
  hostId: number;
  hostLabel: string;
  seamX: number;
  seamY: number;
  seamH: number;
  previewBox: { x: number; y: number; w: number; h: number };
}

/** Computes magnetic S7-1200 Backplane Bus snap target while dragging `p_sm1221` or `p_plc`. */
export function findDockSnapCandidate(
  cList: WorkshopDevice[],
  draggedId: number,
  rawX: number,
  rawY: number,
  wasDocked: boolean,
): DockSnapCandidate | null {
  const dragged = findDevice(cList, draggedId);
  if (!dragged) return null;

  if (dragged.k === 'p_sm1221') {
    const excluded = new Set<number>([draggedId, ...getDockedSmChain(cList, draggedId).map((d) => d.i)]);
    let best: { dist: number; cand: DockSnapCandidate } | null = null;

    for (const host of cList) {
      if (excluded.has(host.i)) continue;
      if (host.k !== 'p_plc' && host.k !== 'p_sm1221') continue;
      // Only allow chaining onto an SM 1221 that is itself already docked to a PLC
      if (host.k === 'p_sm1221' && !findDockedRackPlc(cList, host)) continue;
      // Skip if another SM 1221 is already occupying this host's right slot
      const occupied = cList.some((other) => !excluded.has(other.i) && isFlushRightNeighbor(host, other));
      if (occupied) continue;

      const sc = getDeviceScale(host);
      const slotX = Math.round(host.x + WORKSHOP_CATALOG[host.k].w * sc);
      const slotY = Math.round(host.y);
      const dx = Math.abs(rawX - slotX);
      const dy = Math.abs(rawY - slotY);

      if (dx <= 185 * sc && dy <= 155 * sc) {
        const lockX = (wasDocked ? 44 : 74) * sc;
        const lockY = (wasDocked ? 48 : 88) * sc;
        const snapped = dx <= lockX && dy <= lockY;
        const dist = Math.hypot(dx, dy);
        if (!best || dist < best.dist) {
          best = {
            dist,
            cand: {
              snapped,
              snapX: slotX,
              snapY: slotY,
              scale: sc,
              hostId: host.i,
              hostLabel: host.s.label || (host.k === 'p_plc' ? 'PLC' : 'SM 1221'),
              seamX: slotX,
              seamY: slotY,
              seamH: WORKSHOP_CATALOG.p_sm1221.h * sc,
              previewBox: {
                x: slotX,
                y: slotY,
                w: WORKSHOP_CATALOG.p_sm1221.w * sc,
                h: WORKSHOP_CATALOG.p_sm1221.h * sc,
              },
            },
          };
        }
      }
    }
    return best ? best.cand : null;
  }

  if (dragged.k === 'p_plc') {
    // Only snap a PLC toward a detached SM 1221 if the PLC doesn't already carry docked SMs
    if (getDockedSmChain(cList, draggedId).length > 0) return null;
    let best: { dist: number; cand: DockSnapCandidate } | null = null;
    for (const sm of cList) {
      if (sm.k !== 'p_sm1221') continue;
      if (findDockedRackPlc(cList, sm)) continue;
      const sc = getDeviceScale(sm);
      const slotX = Math.round(sm.x - WORKSHOP_CATALOG.p_plc.w * sc);
      const slotY = Math.round(sm.y);
      const dx = Math.abs(rawX - slotX);
      const dy = Math.abs(rawY - slotY);
      if (dx <= 185 * sc && dy <= 155 * sc) {
        const lockX = (wasDocked ? 44 : 74) * sc;
        const lockY = (wasDocked ? 48 : 88) * sc;
        const snapped = dx <= lockX && dy <= lockY;
        const dist = Math.hypot(dx, dy);
        if (!best || dist < best.dist) {
          best = {
            dist,
            cand: {
              snapped,
              snapX: slotX,
              snapY: slotY,
              scale: sc,
              hostId: sm.i,
              hostLabel: sm.s.label || 'SM 1221',
              seamX: sm.x,
              seamY: sm.y,
              seamH: WORKSHOP_CATALOG.p_plc.h * sc,
              previewBox: {
                x: slotX,
                y: slotY,
                w: WORKSHOP_CATALOG.p_plc.w * sc,
                h: WORKSHOP_CATALOG.p_plc.h * sc,
              },
            },
          };
        }
      }
    }
    return best ? best.cand : null;
  }

  return null;
}

export function isEthPinRef(cList: WorkshopDevice[], ref: string | null | undefined): boolean {
  if (!ref) return false;
  const [idStr, pin] = ref.split(':');
  const dev = findDevice(cList, Number(idStr));
  if (!dev || !pin) return false;
  if (dev.k === 'p_sw') return /^P[1-5]$/.test(pin);
  if (dev.k === 'p_plc') return pin === 'P1R' || pin === 'P2R';
  if (dev.k === 'p_hmi') return pin === 'LAN';
  return false;
}

export function terminalPos(
  cList: WorkshopDevice[],
  ref: string,
): [number, number, number] {
  const [iStr, t] = ref.split(':');
  const c = findDevice(cList, Number(iStr));
  if (!c) return [0, 0, 1];
  const spec = WORKSHOP_CATALOG[c.k];
  const q = spec.t.find((a) => a[0] === t);
  if (!q) return [c.x, c.y, 1];
  const sc = getDeviceScale(c);
  const dir = q[5] ?? (q[2] === 0 ? -1 : 1);
  return [c.x + q[1] * sc, c.y + q[2] * sc, dir];
}

export function nearTerminal(
  cList: WorkshopDevice[],
  pt: { x: number; y: number },
  maxDist = 22,
): string | null {
  let best: string | null = null;
  let dist = maxDist;
  cList.forEach((c) => {
    const sc = getDeviceScale(c);
    WORKSHOP_CATALOG[c.k].t.forEach((q) => {
      const r = `${c.i}:${q[0]}`;
      const e = Math.hypot(c.x + q[1] * sc - pt.x, c.y + q[2] * sc - pt.y);
      if (e < dist) {
        dist = e;
        best = r;
      }
    });
  });
  return best;
}

function normMotorPhase(x?: string): 'L1' | 'L2' | 'L3' | undefined {
  if (!x) return undefined;
  if (x === 'INV_U') return 'L1';
  if (x === 'INV_V') return 'L2';
  if (x === 'INV_W') return 'L3';
  return x === 'L1' || x === 'L2' || x === 'L3' ? x : undefined;
}

function phaseRotationDir(phases: Array<string | undefined>): MotorDir {
  const valid = phases.map(normMotorPhase).filter((x): x is 'L1' | 'L2' | 'L3' => Boolean(x));
  if (valid.length === 0) return 'stop';
  const unique = new Set(valid);
  if (valid.length < 3 || unique.size < 3) {
    return unique.size >= 2 ? 'phase_loss' : 'stop';
  }
  const seq = valid.join('-');
  if (seq === 'L1-L2-L3' || seq === 'L2-L3-L1' || seq === 'L3-L1-L2') return 'cw';
  return 'ccw';
}

function evaluateSixTerminalMotor(
  devId: number,
  a: (pin: string) => string | undefined,
  findRoot: (ref: string) => string,
): {
  motDir: MotorDir;
  motConn: 'star' | 'delta' | 'open' | 'fault';
  run: boolean;
  amps: number;
} {
  const u1 = normMotorPhase(a('U1'));
  const v1 = normMotorPhase(a('V1'));
  const w1 = normMotorPhase(a('W1'));
  const u2 = normMotorPhase(a('U2'));
  const v2 = normMotorPhase(a('V2'));
  const w2 = normMotorPhase(a('W2'));

  const rU1 = findRoot(`${devId}:U1`);
  const rV1 = findRoot(`${devId}:V1`);
  const rW1 = findRoot(`${devId}:W1`);
  const rU2 = findRoot(`${devId}:U2`);
  const rV2 = findRoot(`${devId}:V2`);
  const rW2 = findRoot(`${devId}:W2`);

  const endsStarBridged = rW2 === rU2 && rU2 === rV2 && !w2 && !u2 && !v2;
  const startsStarBridged = rU1 === rV1 && rV1 === rW1 && !u1 && !v1 && !w1;

  // 1. Wrong coil bridge: same phase applied to both start & end of the same winding (e.g. U1=L1 & U2=L1)
  if ((u1 && u2 && u1 === u2) || (v1 && v2 && v1 === v2) || (w1 && w2 && w1 === w2)) {
    return { motDir: 'stop', motConn: 'fault', run: false, amps: 0 };
  }

  // 2. Standard Star (Y): W2-U2-V2 bridged together, 3-phase supply on U1-V1-W1
  if (endsStarBridged) {
    const dir = phaseRotationDir([u1, v1, w1]);
    const run = dir === 'cw' || dir === 'ccw';
    return {
      motDir: dir,
      motConn: 'star',
      run,
      amps: run ? 1.8 : dir === 'phase_loss' ? 3.8 : 0,
    };
  }

  // 3. Reversed Star (Y): U1-V1-W1 bridged together, 3-phase supply on U2-V2-W2
  if (startsStarBridged) {
    const dir = phaseRotationDir([u2, v2, w2]);
    const run = dir === 'cw' || dir === 'ccw';
    return {
      motDir: dir,
      motConn: 'star',
      run,
      amps: run ? 1.8 : dir === 'phase_loss' ? 3.8 : 0,
    };
  }

  // 4. Delta (Δ): all 6 terminals energized with 3 distinct phases on starts and 3 distinct phases on ends,
  //    with every stator winding (U1-U2, V1-V2, W1-W2) spanning two different phases (380V L-L).
  const starts = [u1, v1, w1].filter((x): x is 'L1' | 'L2' | 'L3' => Boolean(x));
  const ends = [u2, v2, w2].filter((x): x is 'L1' | 'L2' | 'L3' => Boolean(x));
  if (starts.length === 3 && ends.length === 3) {
    const uniqueStarts = new Set(starts);
    const uniqueEnds = new Set(ends);
    if (uniqueStarts.size === 3 && uniqueEnds.size === 3) {
      const dir = phaseRotationDir([u1, v1, w1]);
      const run = dir === 'cw' || dir === 'ccw';
      return {
        motDir: dir,
        motConn: 'delta',
        run,
        amps: run ? 5.4 : 0,
      };
    }
    return { motDir: 'phase_loss', motConn: 'delta', run: false, amps: 7.8 };
  }

  // 5. Partial Delta / Phase loss when both starts & ends have some phases
  const allPhases = new Set([...starts, ...ends]);
  if (starts.length > 0 && ends.length > 0 && allPhases.size >= 2) {
    return { motDir: 'phase_loss', motConn: 'delta', run: false, amps: 7.8 };
  }

  // 6. Partial Star bridge (only 2 ends bridged while phases present) -> phase loss / open winding
  const partialEndsBridge =
    (rW2 === rU2 || rU2 === rV2 || rW2 === rV2) && !endsStarBridged && starts.length >= 2;
  const partialStartsBridge =
    (rU1 === rV1 || rV1 === rW1 || rU1 === rW1) && !startsStarBridged && ends.length >= 2;
  if (partialEndsBridge || partialStartsBridge) {
    return { motDir: 'phase_loss', motConn: 'open', run: false, amps: 3.1 };
  }

  // 7. Open windings (supply on one side or unenergized)
  return { motDir: 'stop', motConn: 'open', run: false, amps: 0 };
}

export function runWorkshopSim(state: WorkshopState, dtSec = 0): WorkshopState {
  const devices: WorkshopDevice[] = state.c.map((c) => ({ ...c, s: { ...c.s } }));
  const out: Record<number, WorkshopOutputState> = {};
  const dockedPlcBySm: Record<number, WorkshopDevice | undefined> = {};
  const plcSmCount: Record<number, number> = {};
  devices.forEach((c) => {
    if (c.k === 'p_sm1221') {
      const hostPlc = findDockedRackPlc(devices, c);
      dockedPlcBySm[c.i] = hostPlc;
      if (hostPlc) {
        plcSmCount[hostPlc.i] = (plcSmCount[hostPlc.i] ?? 0) + 1;
      }
    }
  });
  devices.forEach((c) => {
    if (c.k === 'p_sm1221') {
      const hostPlc = dockedPlcBySm[c.i];
      out[c.i] = {
        smDocked: Boolean(hostPlc),
        smDockedPlcId: hostPlc?.i,
      };
    } else if (c.k === 'p_plc') {
      out[c.i] = {
        smCount: plcSmCount[c.i] ?? 0,
      };
    } else {
      out[c.i] = {};
    }
  });

  if (!state.run) {
    devices.forEach((c) => {
      c.s.k = false;
      c.s.q0 = false;
      c.s.q1 = false;
      c.s.elapsed = 0;
      c.s.timed = false;
      c.s.invHz = 0;
      c.s.invBop = false;
      c.s.plcTimers = {};
      c.s.plcLatches = {};
      c.s.plcQBits = {};
      c.s.plcAqVolts = 0;
      c.s.plcLadderState = undefined;
    });
    return {
      ...state,
      c: devices,
      out,
      short: false,
      shortTripMsg: '',
      shortDetail: '',
      shortWires: [],
      voltageAlarms: [],
      buzz: false,
      live: {},
      nodeVolt: {},
    };
  }

  // Snapshot pre-tick PLC Ladder, hardware timer & VFD Hz states so multi-pass electrical convergence never wipes or double-counts a tick
  const initialPlcState: Record<number, WorkshopDevice['s']['plcLadderState']> = {};
  const initialTmrElapsed: Record<number, number> = {};
  const initialInvHz: Record<number, number> = {};
  devices.forEach((c) => {
    if (c.k === 'p_plc') initialPlcState[c.i] = c.s.plcLadderState;
    if (c.k === 'tmr') initialTmrElapsed[c.i] = c.s.elapsed ?? 0;
    if (c.k === 'p_inv') initialInvHz[c.i] = c.s.invHz ?? 0;
  });

  let nets: Record<string, Set<string>> = {};
  let short = false;
  let shortTripMsg = state.shortTripMsg || '';
  let shortDetail = '';
  let shortWires: number[] = [];
  let stable = false;
  let live: Record<string, string | undefined> = {};
  let nodeVolt: Record<string, string> = {};
  let finalAt: (r: string) => string | undefined = () => undefined;

  // Allow up to 2 protection-trip passes so an upstream breaker/fuse trips realistically on short circuit
  for (let protectPass = 0; protectPass < 2; protectPass++) {
    short = false;
    stable = false;

    for (let n = 0; n < 14 && !stable; n++) {
      const par: Record<string, string> = {};
      const f = (x: string): string => {
        let cur = x;
        while (par[cur] && par[cur] !== cur) cur = par[cur];
        return cur;
      };
      const j = (a: string, b: string) => {
        const ra = f(a);
        const rb = f(b);
        if (ra !== rb) par[ra] = rb;
      };

      state.w.forEach((w) => j(w[0], w[1]));
      devices.forEach((c) => {
        const contacts = WORKSHOP_CATALOG[c.k].c?.(c.s) || [];
        contacts.forEach((p) => j(`${c.i}:${p[0]}`, `${c.i}:${p[1]}`));
      });

      nets = {};
      const directFed: Record<string, string> = {};
      const feed = (r: string, l: string) => {
        directFed[r] = l;
        const root = f(r);
        if (!nets[root]) nets[root] = new Set();
        nets[root].add(l);
      };

      devices.forEach((c) => {
        const o = out[c.i];
        if (c.k === 'src') {
          ['L1', 'L2', 'L3', 'N'].forEach((t) => feed(`${c.i}:${t}`, t));
        }
        if (c.k === 'p_psu' && o.on) {
          feed(`${c.i}:+V`, 'P');
          feed(`${c.i}:+V#2`, 'P');
          feed(`${c.i}:-V`, 'M');
          feed(`${c.i}:-V#2`, 'M');
        }
        if (c.k === 'p_plc' && o.on) {
          feed(`${c.i}:L+o`, 'P');
          feed(`${c.i}:Mo`, 'M');
        }
        if (c.k === 'p_inv') {
          if (o.on) {
            feed(`${c.i}:1`, 'V10');
            feed(`${c.i}:13`, 'P');
            feed(`${c.i}:14`, 'M');
            feed(`${c.i}:5`, 'M');
          }
          if (o.on && !o.fault && (o.hz ?? 0) > 0.1) {
            if (o.invRev) {
              feed(`${c.i}:U`, 'INV_U');
              feed(`${c.i}:V`, 'INV_W');
              feed(`${c.i}:W`, 'INV_V');
            } else {
              (['U', 'V', 'W'] as const).forEach((t) => feed(`${c.i}:${t}`, `INV_${t}`));
            }
          }
        }
        if (c.k === 'prox' && o.on && c.s.p) {
          feed(`${c.i}:OUT`, 'P');
        }
      });

      const shortedEntries = Object.entries(nets).filter(([, v]) => v.size > 1);
      const shortedRoots = shortedEntries.map(([root]) => root);
      short = shortedRoots.length > 0;

      if (short) {
        const pairSummary = shortedEntries
          .map(([, v]) =>
            [...v].map((tag) => SHORT_NET_LABELS[tag] || tag).join(' + '),
          )
          .slice(0, 2)
          .join(' | ');
        const allOnShort = state.w
          .map((w, idx) => (shortedRoots.includes(f(w[0])) || shortedRoots.includes(f(w[1])) ? idx : -1))
          .filter((idx) => idx >= 0);

        // Pinpoint exact culprit wire(s): any wire whose removal breaks the short circuit
        const fedEntries = Object.entries(directFed);
        const testWithoutWire = (skipIdx: number): boolean => {
          const p2: Record<string, string> = {};
          const f2 = (x: string): string => {
            let cur = x;
            while (p2[cur] && p2[cur] !== cur) cur = p2[cur];
            return cur;
          };
          const j2 = (a: string, b: string) => {
            const ra = f2(a);
            const rb = f2(b);
            if (ra !== rb) p2[ra] = rb;
          };
          state.w.forEach((w, idx) => {
            if (idx !== skipIdx) j2(w[0], w[1]);
          });
          devices.forEach((c) => {
            const contacts = WORKSHOP_CATALOG[c.k].c?.(c.s) || [];
            contacts.forEach((p) => j2(`${c.i}:${p[0]}`, `${c.i}:${p[1]}`));
          });
          const n2: Record<string, Set<string>> = {};
          for (const [ref, tag] of fedEntries) {
            const r2 = f2(ref);
            if (!n2[r2]) n2[r2] = new Set();
            n2[r2].add(tag);
            if (n2[r2].size > 1) return true; // still shorted
          }
          return false; // short cleared!
        };

        const directCulprits = allOnShort.filter((idx) => {
          const [a, b] = state.w[idx];
          return Boolean(directFed[a] && directFed[b] && directFed[a] !== directFed[b]);
        });
        const cutCulprits =
          directCulprits.length > 0
            ? directCulprits
            : allOnShort.filter((idx) => !testWithoutWire(idx));
        shortWires = cutCulprits.length > 0 ? cutCulprits : allOnShort;

        if (protectPass === 0) {
          // Try to trip any closed upstream breaker or intact fuse on the shorted network
          const trippedLabels: string[] = [];
          devices.forEach((dev) => {
            if (dev.k === 'q1' || dev.k === 'q3' || dev.k === 'gv2') {
              if (dev.s.on) {
                const terms = WORKSHOP_CATALOG[dev.k].t.map((t) => `${dev.i}:${t[0]}`);
                const onShort = terms.some((ref) => shortedRoots.includes(f(ref)));
                if (onShort) {
                  dev.s.on = false;
                  dev.s.trip = true;
                  trippedLabels.push(dev.s.label || WORKSHOP_CATALOG[dev.k].n.split(' ·')[0]);
                }
              }
            } else if (dev.k === 'p_f' && !dev.s.trip) {
              const onShort =
                shortedRoots.includes(f(`${dev.i}:1`)) || shortedRoots.includes(f(`${dev.i}:2`));
              if (onShort) {
                dev.s.trip = true;
                trippedLabels.push(dev.s.label || 'F1');
              }
            }
          });
          if (trippedLabels.length > 0) {
            shortTripMsg = `⚡ قفلة بين (${pairSummary}) وفصلت الحماية (${trippedLabels.join('، ')})! راجع الأسلاك الغلط قبل ما ترفع تاني.`;
            shortWires = [];
            break; // Re-run solver on protectPass = 1 with tripped protection
          }
        }
        const fmtRef = (ref: string) => {
          const [idStr, term] = ref.split(':');
          const d = devices.find((x) => x.i === Number(idStr));
          const lbl = d?.s.label || (d ? WORKSHOP_CATALOG[d.k].n.split(' ·')[0] : idStr);
          return `${lbl}.${term}`;
        };
        const sampleWires = shortWires
          .slice(0, 2)
          .map((idx) => `${fmtRef(state.w[idx][0])} ↔ ${fmtRef(state.w[idx][1])}`)
          .join(' ، ');
        shortDetail = `⚡ قصر بين (${pairSummary})!${sampleWires ? ` السلك الغلط: ${sampleWires}` : ' راجع التوصيلات.'}`;
        break;
      }

      const at = (r: string): string | undefined => {
        const s = nets[f(r)];
        return s ? [...s][0] : undefined;
      };
      finalAt = at;
      const mains = (a?: string, b?: string) =>
        Boolean((a && /^L/.test(a) && b === 'N') || (b && /^L/.test(b) && a === 'N'));
      const dc = (a?: string, b?: string) => (a === 'P' && b === 'M') || (a === 'M' && b === 'P');
      const anyPower = (a?: string, b?: string) => dc(a, b) || mains(a, b);

      const before = JSON.stringify([
        out,
        devices.map((c) => [c.s.k, c.s.q0, c.s.q1, c.s.timed, c.s.plcQBits, c.s.plcAqVolts]),
      ]);

      // Build PROFINET / Ethernet Link Graph across PLC (P1R/P2R), Switch (P1..P5), and HMI (LAN)
      const isEthPin = (ref: string): boolean => {
        const [idStr, pin] = ref.split(':');
        const dev = devices.find((d) => d.i === Number(idStr));
        if (!dev) return false;
        if (dev.k === 'p_plc') return pin === 'P1R' || pin === 'P2R';
        if (dev.k === 'p_hmi') return pin === 'LAN';
        if (dev.k === 'p_sw') return /^P[1-5]$/.test(pin);
        return false;
      };
      const ethPar: Record<string, string> = {};
      const ethF = (x: string): string => {
        let cur = x;
        while (ethPar[cur] && ethPar[cur] !== cur) cur = ethPar[cur];
        return cur;
      };
      const ethJ = (x: string, y: string) => {
        const rx = ethF(x);
        const ry = ethF(y);
        if (rx !== ry) ethPar[rx] = ry;
      };
      const ethDirectPeers: Record<string, string[]> = {};
      state.w.forEach(([wa, wb]) => {
        if (isEthPin(wa) && isEthPin(wb)) {
          ethJ(wa, wb);
          if (!ethDirectPeers[wa]) ethDirectPeers[wa] = [];
          if (!ethDirectPeers[wb]) ethDirectPeers[wb] = [];
          ethDirectPeers[wa].push(wb);
          ethDirectPeers[wb].push(wa);
        }
      });
      // Powered Ethernet Switch internally bridges P1..P5; powered CPU 1215C internally bridges P1R<->P2R
      devices.forEach((dev) => {
        if (dev.k === 'p_sw' && out[dev.i]?.on) {
          ['P2', 'P3', 'P4', 'P5'].forEach((p) => ethJ(`${dev.i}:P1`, `${dev.i}:${p}`));
        }
        if (dev.k === 'p_plc' && out[dev.i]?.on) {
          ethJ(`${dev.i}:P1R`, `${dev.i}:P2R`);
        }
      });
      const isPoweredEthPeer = (pinRef: string): boolean => {
        const peers = ethDirectPeers[pinRef] || [];
        return peers.some((peer) => {
          const pid = Number(peer.split(':')[0]);
          return Boolean(out[pid]?.on);
        });
      };

      devices.forEach((c) => {
        const o = out[c.i];
        const a = (t: string) => at(`${c.i}:${t}`);
        const spec = WORKSHOP_CATALOG[c.k];

        if (c.k === 'p_psu') {
          o.on = mains(a('L'), a('N'));
        }
        if (c.k === 'p_sk') {
          o.on = mains(a('L'), a('N'));
        }
        if (c.k === 'p_sw') {
          o.on = dc(a('+24'), a('024')) || dc(a('L+'), a('M'));
          o.swPorts = ['P1', 'P2', 'P3', 'P4', 'P5'].map((p) =>
            Boolean(o.on && isPoweredEthPeer(`${c.i}:${p}`)),
          );
        }
        if (c.k === 'p_hmi') {
          o.on = dc(a('L+'), a('M'));
        }
        if (c.k === 'prox') o.on = dc(a('+'), a('−'));

        if (c.k === 'pot') {
          const has10 =
            (a('10V') === 'V10' && a('0V') === 'M') || (a('10V') === 'P' && a('0V') === 'M');
          const pct = c.s.potPct ?? 60;
          o.on = has10;
          o.potVolts = has10 ? +(((a('10V') === 'P' ? 10 : 10) * pct) / 100).toFixed(1) : null;
        }

        if (spec.coil) {
          if (spec.coilType === 'ac220') {
            c.s.k = mains(a(spec.coil[0]), a(spec.coil[1]));
          } else if (spec.coilType === 'any') {
            c.s.k = anyPower(a(spec.coil[0]), a(spec.coil[1]));
          } else {
            c.s.k = dc(a(spec.coil[0]), a(spec.coil[1]));
          }
        }

        if (c.k === 'tmr') {
          const delay = c.s.delay ?? 3;
          if (c.s.k) {
            const baseEl = initialTmrElapsed[c.i] ?? 0;
            c.s.elapsed = dtSec > 0 ? Math.min(delay, baseEl + dtSec) : baseEl;
            c.s.timed = (c.s.elapsed ?? 0) >= delay;
            o.timing = !c.s.timed;
            o.rem = Math.max(0, delay - (c.s.elapsed ?? 0));
          } else {
            c.s.elapsed = 0;
            c.s.timed = false;
            o.timing = false;
            o.rem = delay;
          }
        }

        if (c.k === 'hg' || c.k === 'hr') o.on = anyPower(a('X1'), a('X2'));
        if (c.k === 'bk') o.on = anyPower(a('+'), a('−'));

        if (c.k === 'mot') {
          const v = ['U', 'V', 'W'].map(a);
          const dir = phaseRotationDir(v);
          o.motDir = dir;
          o.run = dir === 'cw' || dir === 'ccw';
          o.amps = o.run ? 3.2 : dir === 'phase_loss' ? 6.8 : 0;
        }
        if (c.k === 'mot6') {
          const res = evaluateSixTerminalMotor(c.i, a, f);
          o.motDir = res.motDir;
          o.motConn = res.motConn;
          o.run = res.run;
          o.amps = res.amps;
        }

        if (c.k === 'p_plc') {
          o.on = dc(a('L+'), a('M'));
          const cfg = c.s.plc || getDefaultWorkshopPlcConfig();
          const mWired = state.w.some(
            (w) => w[0] === `${c.i}:1M` || w[1] === `${c.i}:1M`,
          );
          const di1MOk = !mWired || a('1M') === 'M';
          const diBits: Partial<Record<PlcInputBit, boolean>> = {};
          const allDiBits: Record<string, boolean> = {};
          PLC_DI_BITS.forEach((bit) => {
            const forced = cfg.forceI?.[bit];
            const val = Boolean(
              o.on && (forced !== undefined ? forced : di1MOk && a(bit) === 'P'),
            );
            diBits[bit] = val;
            allDiBits[bit] = val;
          });

          // Read live expansion inputs I2.0..I3.7 + I4.0..I4.7 ONLY from SM 1221 DC modules physically docked via the S7-1200 backplane bus
          const smBanks: Array<[string, string[]]> = [
            ['1M', ['I2.0', 'I2.1', 'I2.2', 'I2.3', 'I4.0', 'I4.1']],
            ['2M', ['I2.4', 'I2.5', 'I2.6', 'I2.7', 'I4.2', 'I4.3']],
            ['3M', ['I3.0', 'I3.1', 'I3.2', 'I3.3', 'I4.4', 'I4.5']],
            ['4M', ['I3.4', 'I3.5', 'I3.6', 'I3.7', 'I4.6', 'I4.7']],
          ];
          devices.forEach((smDev) => {
            if (smDev.k !== 'p_sm1221') return;
            if (dockedPlcBySm[smDev.i]?.i !== c.i) return;
            const smAt = (t: string) => at(`${smDev.i}:${t}`);
            smBanks.forEach(([mPin, pins]) => {
              const smMWired = state.w.some(
                (w) => w[0] === `${smDev.i}:${mPin}` || w[1] === `${smDev.i}:${mPin}`,
              );
              const mOk = !smMWired || smAt(mPin) === 'M';
              pins.forEach((pin) => {
                if (o.on && mOk && smAt(pin) === 'P') {
                  allDiBits[pin] = true;
                }
              });
            });
          });
          o.smCount = plcSmCount[c.i] ?? 0;

          o.diBits = diBits;
          o.i0 = Boolean(diBits['I0.0']);
          o.i1 = Boolean(diBits['I0.1']);
          o.plcFault = Boolean(o.on && cfg.mcInserted === false);
          const plcRun = Boolean(o.on && cfg.cpuMode === 'RUN' && cfg.mcInserted !== false);
          const program = configToLadderGrid(cfg);

          // Read live 0-10V analog inputs on CPU X11 (AI0 / AI1 referenced to 3M)
          const ai3mWired = state.w.some(
            (w) => w[0] === `${c.i}:3M` || w[1] === `${c.i}:3M`,
          );
          const ai3mOk = !ai3mWired || a('3M') === 'M';
          const readAnalogPin = (pin: 'AI0' | 'AI1'): number => {
            if (!o.on || !ai3mOk) return 0;
            const pinRoot = f(`${c.i}:${pin}`);
            const potSrc = devices.find(
              (pt) => pt.k === 'pot' && f(`${pt.i}:WIPE`) === pinRoot && out[pt.i]?.potVolts !== null && out[pt.i]?.potVolts !== undefined,
            );
            if (potSrc) return out[potSrc.i]?.potVolts ?? 0;
            if (at(`${c.i}:${pin}`) === 'V10') return 10;
            return 0;
          };

          // Evaluate PROFINET Ethernet links (P1R / P2R) and any connected powered HMI screen (p_hmi)
          const p1Link = Boolean(o.on && isPoweredEthPeer(`${c.i}:P1R`));
          const p2Link = Boolean(o.on && isPoweredEthPeer(`${c.i}:P2R`));
          const plcEthRoots = new Set([ethF(`${c.i}:P1R`), ethF(`${c.i}:P2R`)]);
          const linkedHmi = o.on
            ? devices.find(
                (hd) =>
                  hd.k === 'p_hmi' &&
                  Boolean(out[hd.i]?.on) &&
                  plcEthRoots.has(ethF(`${hd.i}:LAN`)),
              )
            : undefined;
          const hmiOk = Boolean(linkedHmi);
          o.p1Link = p1Link;
          o.p2Link = p2Link;
          o.netActive = Boolean(o.on && (p1Link || p2Link || hmiOk));

          allDiBits['PN_P1'] = p1Link;
          allDiBits['PN_P2'] = p2Link;
          allDiBits['HMI_OK'] = hmiOk;
          const hmiBtns = linkedHmi?.s.hmiBtns || [false, false, false, false];
          const hmiWriteBits = hmiOk ? linkedHmi?.s.hmiWriteBits : undefined;
          const hmiWriteWords = hmiOk ? linkedHmi?.s.hmiWriteWords : undefined;
          const hmiWriteSeq = hmiOk ? linkedHmi?.s.hmiWriteSeq : undefined;
          allDiBits['HMI_1'] = Boolean(hmiOk && (hmiWriteBits?.['HMI_1'] ?? hmiBtns[0]));
          allDiBits['HMI_2'] = Boolean(hmiOk && (hmiWriteBits?.['HMI_2'] ?? hmiBtns[1]));
          allDiBits['HMI_3'] = Boolean(hmiOk && (hmiWriteBits?.['HMI_3'] ?? hmiBtns[2]));
          allDiBits['HMI_4'] = Boolean(hmiOk && (hmiWriteBits?.['HMI_4'] ?? hmiBtns[3]));
          allDiBits['HMI_5'] = Boolean(hmiOk && hmiWriteBits?.['HMI_5']);
          allDiBits['HMI_6'] = Boolean(hmiOk && hmiWriteBits?.['HMI_6']);
          allDiBits['HMI_7'] = Boolean(hmiOk && hmiWriteBits?.['HMI_7']);
          allDiBits['HMI_8'] = Boolean(hmiOk && hmiWriteBits?.['HMI_8']);

          const hmiSpVal =
            hmiOk && typeof hmiWriteWords?.['HMI_SP'] === 'number'
              ? hmiWriteWords['HMI_SP']
              : hmiOk
                ? (linkedHmi?.s.hmiSp ?? 50)
                : 0;

          const scan = runLadderGridScan({
            program,
            powered: Boolean(o.on),
            plcRun,
            sbInstalled: cfg.sbInserted !== false,
            defaultAqVolts: cfg.aqVolts ?? 0,
            forceAqVolts: cfg.forceAqVolts,
            forceQ: cfg.forceQ,
            diBits: allDiBits,
            aiVolts: {
              AI0: readAnalogPin('AI0'),
              AI1: readAnalogPin('AI1'),
              HMI_SP: hmiSpVal,
            },
            hmiWriteBits,
            hmiWriteWords,
            hmiWriteSeq,
            prevState: initialPlcState[c.i],
            dtSec,
          });

          c.s.plcLadderState = scan.nextState;
          c.s.plcQBits = scan.dqBits;
          c.s.plcAqVolts = scan.aqVolts;
          c.s.q0 = Boolean(scan.dqBits['Q0.0']);
          c.s.q1 = Boolean(scan.dqBits['Q0.1']);
          o.dqBits = scan.dqBits;
          o.aqVolts = scan.aqVolts;
          o.ladderTrace = scan.trace;
        }

        if (c.k === 'p_sm1221') {
          const dockedPlc = dockedPlcBySm[c.i];
          const busPowered = Boolean(dockedPlc && out[dockedPlc.i]?.on);
          const bankCommons: Array<[string, string[], [string, string]]> = [
            ['1M', ['I2.0', 'I2.1', 'I2.2', 'I2.3'], ['I4.0', 'I4.1']],
            ['2M', ['I2.4', 'I2.5', 'I2.6', 'I2.7'], ['I4.2', 'I4.3']],
            ['3M', ['I3.0', 'I3.1', 'I3.2', 'I3.3'], ['I4.4', 'I4.5']],
            ['4M', ['I3.4', 'I3.5', 'I3.6', 'I3.7'], ['I4.6', 'I4.7']],
          ];
          const smDiBits: boolean[] = [];
          const extraBits: boolean[] = [];
          bankCommons.forEach(([mPin, pins, extraPins]) => {
            const mWired = state.w.some(
              (w) => w[0] === `${c.i}:${mPin}` || w[1] === `${c.i}:${mPin}`,
            );
            const mOk = !mWired || a(mPin) === 'M';
            pins.forEach((pin) => {
              smDiBits.push(Boolean(busPowered && mOk && a(pin) === 'P'));
            });
            extraPins.forEach((pin) => {
              extraBits.push(Boolean(busPowered && mOk && a(pin) === 'P'));
            });
          });
          o.smDocked = Boolean(dockedPlc);
          o.smDockedPlcId = dockedPlc?.i;
          o.on = busPowered;
          o.smDiBits = [...smDiBits, ...extraBits];
        }

        if (c.k === 'p_inv') {
          const x = a('L1');
          const y = a('L2');
          const isL = (v?: string) => Boolean(v && /^L\d/.test(v));
          o.fault = null;
          o.on = mains(x, y);
          if (isL(x) && isL(y) && x !== y) {
            o.on = true;
            o.fault = 'F2';
          }
          const ctrlTerms = [
            '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
            '11', '12', '13', '14', '15', '16', '17', '18', '19',
            'U', 'V', 'W', 'DC-', 'DC+',
          ];
          if (
            !o.fault &&
            ctrlTerms.some((t) => [...(nets[f(`${c.i}:${t}`)] || [])].some((v) => /^L\d$|^N$/.test(v)))
          ) {
            o.on = true;
            o.fault = 'F1';
          }

          // Analog 0-10V Speed Bus: either from PLC SB 1232 AQ0 OR from a wired Potentiometer (1-2-5)
          let ainVolts: number | null = null;
          const ai2Root = f(`${c.i}:2`);
          const ai5Root = f(`${c.i}:5`);
          const srcPlc = devices.find((pd) => {
            if (pd.k !== 'p_plc') return false;
            const sbWired =
              (f(`${pd.i}:AQ0`) === ai2Root || f(`${pd.i}:AQ1`) === ai2Root) &&
              (f(`${pd.i}:2M`) === ai5Root || at(`${pd.i}:2M`) === 'M');
            const x11Wired =
              (f(`${pd.i}:X11_AQ0`) === ai2Root || f(`${pd.i}:X11_AQ1`) === ai2Root) &&
              (f(`${pd.i}:X11_2M`) === ai5Root || at(`${pd.i}:X11_2M`) === 'M');
            return sbWired || x11Wired;
          });
          if (srcPlc) {
            ainVolts = out[srcPlc.i]?.aqVolts ?? 0;
          } else {
            const srcPot = devices.find(
              (pt) =>
                pt.k === 'pot' &&
                f(`${pt.i}:WIPE`) === ai2Root &&
                f(`${pt.i}:10V`) === f(`${c.i}:1`) &&
                f(`${pt.i}:0V`) === ai5Root,
            );
            if (srcPot && o.on) {
              ainVolts = +(((srcPot.s.potPct ?? 60) / 100) * 10).toFixed(1);
            }
          }
          o.invAinVolts = ainVolts;

          const params: InverterParams = {
            ...getDefaultWorkshopV20Params(),
            ...(c.s.invParams || {}),
          };
          const isHand = Boolean(c.s.invHand);
          const isBopCmd = isHand || params.P0700 === 1;
          const isTermCmd = !isHand && params.P0700 === 2;
          const isMopSpd = isHand || params.P1000 === 1;
          const isAiSpd = !isHand && params.P1000 === 2;

          const jumperOk = f(`${c.i}:12`) === f(`${c.i}:14`) || a('12') === 'M';
          const di1On = at(`${c.i}:8`) === 'P';
          const di2On = at(`${c.i}:9`) === 'P';
          o.noJumper = Boolean(o.on && !o.fault && isTermCmd && (di1On || di2On) && !jumperOk);

          const cmdRun = isBopCmd
            ? Boolean(c.s.invBop)
            : isTermCmd
              ? Boolean((di1On || di2On) && jumperOk)
              : false;
          o.invRev = Boolean(o.on && !o.fault && isTermCmd && di2On && jumperOk);
          o.run = Boolean(o.on && !o.fault && cmdRun);

          const maxHz = Math.max(1, params.P1082 || 50);
          const minHz = Math.max(0, Math.min(maxHz, params.P1080 || 0));
          const rawTargetHz = !o.run
            ? 0
            : isMopSpd
              ? (c.s.invMop ?? 30)
              : isAiSpd
                ? Math.round(((ainVolts ?? 0) / 10) * maxHz * 10) / 10
                : 0;
          const targetHz = !o.run ? 0 : Math.max(minHz, Math.min(maxHz, rawTargetHz));
          o.invTargetHz = targetHz;

          if (!o.on || o.fault) {
            c.s.invHz = 0;
          } else if (dtSec > 0) {
            const prevHz = initialInvHz[c.i] ?? 0;
            const diff = targetHz - prevHz;
            const rampSec = diff > 0 ? params.P1120 : params.P1121;
            const step = !rampSec || rampSec <= 0 ? Math.abs(diff) : Math.max(0.2, (maxHz / rampSec) * dtSec);
            c.s.invHz = Math.abs(diff) <= step ? targetHz : +(prevHz + Math.sign(diff) * step).toFixed(1);
          } else {
            c.s.invHz = initialInvHz[c.i] ?? 0;
          }

          o.hz = c.s.invHz ?? 0;
          o.noload = Boolean(
            o.run && o.hz > 0.1 && !['U', 'V', 'W'].some((t) => state.w.some((w) => w.includes(`${c.i}:${t}`))),
          );
        }
      });

      // Sync live PLC Q outputs, I/M/C/T/MW tags & AQ0 back to any PROFINET-linked HMI screens
      devices.forEach((h) => {
        if (h.k !== 'p_hmi') return;
        const ho = out[h.i];
        if (!ho.on) {
          ho.hmiOnline = false;
          ho.hmiPlcQs = {};
          ho.hmiPlcAq = 0;
          ho.hmiPlc = undefined;
          return;
        }
        const hRoot = ethF(`${h.i}:LAN`);
        const linkedPlc = devices.find(
          (pd) =>
            pd.k === 'p_plc' &&
            Boolean(out[pd.i]?.on) &&
            (ethF(`${pd.i}:P1R`) === hRoot || ethF(`${pd.i}:P2R`) === hRoot),
        );
        ho.hmiOnline = Boolean(linkedPlc);
        if (!linkedPlc) {
          ho.hmiPlcQs = {};
          ho.hmiPlcAq = 0;
          ho.hmiPlc = undefined;
          return;
        }
        const po = out[linkedPlc.i];
        const plcCfg = linkedPlc.s.plc;
        const plcState = linkedPlc.s.plcLadderState;
        const traceBits = po?.ladderTrace?.bitState || {};
        const diBits: Record<string, boolean> = {};
        const dqBits: Record<string, boolean> = {};
        const memBits: Record<string, boolean> = {};
        Object.entries(traceBits).forEach(([k, v]) => {
          if (k.startsWith('I') || k.startsWith('PN_') || k.startsWith('HMI_')) diBits[k] = Boolean(v);
          else if (k.startsWith('Q')) dqBits[k] = Boolean(v);
          else if (k.startsWith('M') || k.endsWith('.Q')) memBits[k] = Boolean(v);
        });
        ho.hmiPlcQs = po?.dqBits || {};
        ho.hmiPlcAq = po?.aqVolts ?? 0;
        ho.hmiPlc = {
          cpuRun: Boolean(po?.on && (plcCfg?.cpuMode ?? 'RUN') === 'RUN' && plcCfg?.mcInserted !== false),
          diBits,
          dqBits,
          memBits,
          words: { ...(plcState?.words || {}) },
          counters: { ...(plcState?.counterCv || {}) },
          timers: { ...(plcState?.timerEt || {}) },
          aqVolts: po?.aqVolts ?? 0,
        };
      });

      live = {};
      state.w.forEach((w) => {
        if (isEthPin(w[0]) && isEthPin(w[1])) {
          const id0 = Number(w[0].split(':')[0]);
          const id1 = Number(w[1].split(':')[0]);
          if (out[id0]?.on && out[id1]?.on) {
            live[w[0] + w[1]] = 'LAN';
          }
          return;
        }
        live[w[0] + w[1]] = at(w[0]);
      });

      nodeVolt = {};
      devices.forEach((c) => {
        WORKSHOP_CATALOG[c.k].t.forEach((q) => {
          const ref = `${c.i}:${q[0]}`;
          const val = at(ref);
          if (val && NODE_VOLTS[val]) nodeVolt[ref] = NODE_VOLTS[val];
        });
        if (c.k === 'p_plc' && out[c.i]?.aqVolts !== undefined) {
          const aqTxt = `${out[c.i].aqVolts!.toFixed(1)}V AQ`;
          nodeVolt[`${c.i}:AQ0`] = aqTxt;
          nodeVolt[`${c.i}:AQ1`] = aqTxt;
          nodeVolt[`${c.i}:X11_AQ0`] = aqTxt;
          nodeVolt[`${c.i}:X11_AQ1`] = aqTxt;
        }
        if (c.k === 'pot' && out[c.i]?.potVolts !== null && out[c.i]?.potVolts !== undefined) {
          nodeVolt[`${c.i}:WIPE`] = `${out[c.i].potVolts!.toFixed(1)}V`;
        }
        if (c.k === 'p_inv' && out[c.i]?.invAinVolts !== null && out[c.i]?.invAinVolts !== undefined) {
          nodeVolt[`${c.i}:2`] = `${out[c.i].invAinVolts!.toFixed(1)}V AI1`;
        }
      });

      const after = JSON.stringify([
        out,
        devices.map((c) => [c.s.k, c.s.q0, c.s.q1, c.s.timed, c.s.plcQBits, c.s.plcAqVolts]),
      ]);
      stable = before === after;
    }

    if (!short) break;
  }

  if (short) {
    devices.forEach((c) => {
      c.s.k = false;
      c.s.q0 = false;
      c.s.q1 = false;
      c.s.timed = false;
      c.s.invHz = 0;
      c.s.plcTimers = {};
      c.s.plcLatches = {};
      c.s.plcQBits = {};
      c.s.plcAqVolts = 0;
      c.s.plcLadderState = undefined;
      out[c.i] = {};
    });
  }

  const voltageAlarms: WorkshopVoltageAlarm[] = [];
  if (!short) {
    const isPhase = (v?: string) => Boolean(v && (/^L[123]$/.test(v) || /^INV_[UVW]$/.test(v)));
    const isTwoPhase = (u?: string, v?: string) => isPhase(u) && isPhase(v) && u !== v;
    const isDcPair = (u?: string, v?: string) => (u === 'P' && v === 'M') || (u === 'M' && v === 'P');
    const describeAc = (vals: Array<string | undefined>): string => {
      const phases = new Set(vals.filter((v) => isPhase(v)));
      if (phases.size >= 2) return '380V AC (فازتين)';
      if (phases.size === 1 && vals.includes('N')) return '220V AC';
      if (phases.size === 1) return '220V AC (فازة حيّة)';
      return '220V AC';
    };
    const wiresOnPins = (devId: number, pins: string[]): number[] => {
      const refs = new Set(pins.map((p) => `${devId}:${p}`));
      const idxs: number[] = [];
      state.w.forEach((w, idx) => {
        if (refs.has(w[0]) || refs.has(w[1])) idxs.push(idx);
      });
      return idxs;
    };
    const addAlarm = (
      dev: WorkshopDevice,
      severity: 'danger' | 'warn',
      code: 'overvoltage' | 'undervoltage',
      shortTag: string,
      message: string,
      pins: string[],
    ) => {
      const devLabel = dev.s.label || WORKSHOP_CATALOG[dev.k].n.split(' ·')[0];
      voltageAlarms.push({
        devId: dev.i,
        devLabel,
        severity,
        code,
        shortTag,
        message,
        wires: wiresOnPins(dev.i, pins),
      });
      const prev = out[dev.i]?.voltFault;
      if (!prev || (prev.severity === 'warn' && severity === 'danger')) {
        out[dev.i] = {
          ...out[dev.i],
          voltFault: { severity, tag: shortTag, message },
        };
      }
    };

    const PLC_LOW_VOLT_PINS = [
      'L+o', 'Mo', '1M',
      'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
      'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5', 'I1.6', 'I1.7',
      '2M', 'AQ0', 'AQ1', 'X11_2M', 'X11_AQ0', 'X11_AQ1', '3M', 'AI0', 'AI1',
    ];

    devices.forEach((c) => {
      const a = (t: string) => finalAt(`${c.i}:${t}`);
      const lbl = c.s.label || WORKSHOP_CATALOG[c.k].n.split(' ·')[0];

      if (c.k === 'p_plc') {
        const vL = a('L+');
        const vM = a('M');
        if (isPhase(vL) || isPhase(vM)) {
          const applied = describeAc([vL, vM]);
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! الـ PLC (${lbl}) بيشتغل 24V DC بس وداخل على تغذيته ${applied} — في الحقيقة البوردة هتتحرق فوراً! افصل الكهرباء وعدّل التوصيل.`,
            ['L+', 'M'],
          );
        } else {
          const hitPins = PLC_LOW_VOLT_PINS.filter((p) => isPhase(a(p)));
          if (hitPins.length > 0) {
            const applied = describeAc(hitPins.map(a));
            addAlarm(
              c,
              'danger',
              'overvoltage',
              `🔥 ${applied} على مداخل 24V!`,
              `🔥 إنذار خطر احتراق! أطراف الـ PLC (${lbl}) (${hitPins.slice(0, 3).join('، ')}) بتتحمل 24V/10V DC بس وداخل عليها ${applied} — في الحقيقة الكارت هيتحرق فوراً!`,
              hitPins,
            );
          }
        }
      } else if (c.k === 'p_hmi') {
        const vL = a('L+');
        const vM = a('M');
        if (isPhase(vL) || isPhase(vM)) {
          const applied = describeAc([vL, vM]);
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! شاشة الـ HMI (${lbl}) بتشتغل 24V DC بس وداخل عليها ${applied} — في الحقيقة الشاشة هتتحرق فوراً! افصل الكهرباء وعدّل التوصيل.`,
            ['L+', 'M'],
          );
        }
      } else if (c.k === 'p_sw') {
        const v1 = a('+24');
        const v2 = a('024');
        if (isPhase(v1) || isPhase(v2)) {
          const applied = describeAc([v1, v2]);
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! سويتش الشبكة (${lbl}) بيشتغل 24V DC بس وداخل عليه ${applied} — في الحقيقة هيتحرق فوراً!`,
            ['+24', '024'],
          );
        }
      } else if (c.k === 'p_sm1221') {
        const smPins = WORKSHOP_CATALOG.p_sm1221.t.map((t) => t[0]);
        const hitPins = smPins.filter((p) => isPhase(a(p)));
        if (hitPins.length > 0) {
          const applied = describeAc(hitPins.map(a));
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! وحدة التوسعة (${lbl}) مداخلها 24V DC بس وداخل عليها ${applied} — في الحقيقة الكارت هيتحرق فوراً!`,
            hitPins,
          );
        }
      } else if (c.k === 'prox') {
        const pPins = ['+', '−', 'OUT'];
        const hitPins = pPins.filter((p) => isPhase(a(p)));
        if (hitPins.length > 0) {
          const applied = describeAc(pPins.map(a));
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! الحساس التقاربي (${lbl}) بيشتغل 24V DC بس وداخل عليه ${applied} — في الحقيقة هيتحرق فوراً!`,
            hitPins,
          );
        }
      } else if (c.k === 'pot') {
        const potPins = ['10V', 'WIPE', '0V'];
        const hitPins = potPins.filter((p) => isPhase(a(p)));
        if (hitPins.length > 0) {
          const applied = describeAc(potPins.map(a));
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 خطر احتراق! ${applied} على 10V`,
            `🔥 إنذار خطر احتراق! مقاومة السرعة (${lbl}) مصممة لـ 0–10V DC بس وداخل عليها ${applied} — في الحقيقة هتتحرق فوراً!`,
            hitPins,
          );
        }
      } else if (c.k === 'p_k1' || c.k === 'p_r') {
        const v1 = a('A1');
        const v2 = a('A2');
        if (isPhase(v1) || isPhase(v2)) {
          const applied = describeAc([v1, v2]);
          const kindAr = c.k === 'p_r' ? 'الريلاي' : 'الكونتاكتور';
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 احتراق بوبينة! ${applied} على 24V`,
            `🔥 إنذار خطر احتراق! بوبينة ${kindAr} (${lbl}) 24V DC بس وداخل عليها ${applied} — في الحقيقة البوبينة هتتحرق فوراً!`,
            ['A1', 'A2'],
          );
        }
      } else if (c.k === 'km220' || c.k === 'p_k220') {
        const v1 = a('A1');
        const v2 = a('A2');
        if (isTwoPhase(v1, v2)) {
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 احتراق بوبينة! 380V على 220V',
            `🔥 إنذار خطر احتراق! بوبينة الكونتاكتور (${lbl}) 220V AC بس وداخل عليها 380V (فازتين) — في الحقيقة البوبينة هتتحرق فوراً!`,
            ['A1', 'A2'],
          );
        } else if (isDcPair(v1, v2)) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 220V',
            `⚠️ تنبيه جهد غلط: بوبينة الكونتاكتور (${lbl}) بتشتغل 220V AC (فازة + نيوترال) — اللي واصل عليها 24V DC فمش هتلقط.`,
            ['A1', 'A2'],
          );
        }
      } else if (c.k === 'p_psu') {
        const vL = a('L');
        const vN = a('N');
        const vPE = a('PE');
        const outPins = ['+V', '+V#2', '-V', '-V#2'];
        const hitOut = outPins.filter((p) => isPhase(a(p)));
        const lWired = state.w.some((w) => w[0] === `${c.i}:L` || w[1] === `${c.i}:L`);
        const nWired = state.w.some((w) => w[0] === `${c.i}:N` || w[1] === `${c.i}:N`);
        if (isTwoPhase(vL, vN)) {
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 خطر احتراق! 380V على 220V',
            `🔥 إنذار خطر احتراق! الباور سبلاي (${lbl}) دخله 220V AC بس (وصّل L بفازة L1 و N بالنيوترال N مش فازتين 380V!) — في الحقيقة هيتحرق فوراً!`,
            ['L', 'N'],
          );
        } else if (hitOut.length > 0) {
          const applied = describeAc(hitOut.map(a));
          addAlarm(
            c,
            'danger',
            'overvoltage',
            `🔥 ${applied} على خرج 24V!`,
            `🔥 إنذار خطر احتراق! خرج الـ 24V DC للباور سبلاي (${lbl}) واصل عليه ${applied} — في الحقيقة الباور سبلاي هيتحرق فوراً!`,
            hitOut,
          );
        } else if (isDcPair(vL, vN)) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 220V',
            `⚠️ تنبيه جهد غلط: الباور سبلاي (${lbl}) محتاج دخل 220V AC (فازة على L + نيوترال على N) — اللي واصل عليه 24V DC فمش هيشتغل.`,
            ['L', 'N'],
          );
        } else if (!out[c.i]?.on && (isPhase(vPE) || vPE === 'N')) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ سلك على PE بدل N/L',
            `⚠️ الباور سبلاي (${lbl}) متوصل على مسمار PE (الأرضي)! انقل السلك لمسمار L و N (220V AC) علشان ينور DC OK ويخرج 24V DC.`,
            ['PE', 'L', 'N'],
          );
        } else if (!out[c.i]?.on && ((isPhase(vL) && !nWired) || (vN === 'N' && !lWired) || (isPhase(vN) && !lWired) || (vL === 'N' && !nWired))) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ ناقص سلك 220V (L و N)',
            `⚠️ الباور سبلاي (${lbl}) واصل له طرف واحد بس من الـ 220V — وصّل الفازة (L1) على L والنيوترال (N) على N علشان يخرج 24V DC.`,
            ['L', 'N'],
          );
        }
      } else if (c.k === 'p_inv') {
        const v1 = a('L1');
        const v2 = a('L2');
        if (out[c.i]?.fault === 'F2') {
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 عطل F2: 380V على 220V!',
            `🔥 إنذار خطر احتراق! الإنفرتر (${lbl}) دخله 220V AC سنجل فاز بس وداخل عليه 380V (فازتين) — في الحقيقة الإنفرتر هيتحرق فوراً!`,
            ['L1', 'L2'],
          );
        } else if (out[c.i]?.fault === 'F1') {
          const ctrlHit = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'].filter((p) => isPhase(a(p)));
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 عطل F1: 220V على التحكم!',
            `🔥 إنذار خطر احتراق! أطراف تحكم الإنفرتر (${lbl}) 24V/10V DC بس وداخل عليها 220V AC — في الحقيقة بوردة التحكم هتتحرق فوراً!`,
            ctrlHit.length ? ctrlHit : ['8', '9', '13', '14'],
          );
        } else if (isDcPair(v1, v2)) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 220V',
            `⚠️ تنبيه جهد غلط: الإنفرتر (${lbl}) محتاج 220V AC (فازة + نيوترال) — اللي واصل عليه 24V DC فمش هيشتغل.`,
            ['L1', 'L2'],
          );
        }
      } else if (c.k === 'p_sk') {
        const vL = a('L');
        const vN = a('N');
        if (isTwoPhase(vL, vN)) {
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 خطر احتراق! 380V على 220V',
            `🔥 إنذار خطر احتراق! البريزة (${lbl}) مصممة لـ 220V AC وداخل عليها 380V (فازتين)!`,
            ['L', 'N'],
          );
        } else if (isDcPair(vL, vN)) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 220V',
            `⚠️ تنبيه جهد غلط: البريزة (${lbl}) مصممة لـ 220V AC — اللي واصل عليها 24V DC.`,
            ['L', 'N'],
          );
        }
      } else if (c.k === 'hg' || c.k === 'hr' || c.k === 'bk' || c.k === 'tmr') {
        const pair: [string, string] =
          c.k === 'bk' ? ['+', '−'] : c.k === 'tmr' ? ['A1', 'A2'] : ['X1', 'X2'];
        if (isTwoPhase(a(pair[0]), a(pair[1]))) {
          addAlarm(
            c,
            'danger',
            'overvoltage',
            '🔥 خطر احتراق! 380V على 220V',
            `🔥 إنذار خطر احتراق! القطعة (${lbl}) أقصى جهد ليها 220V–240V وداخل عليها 380V (فازتين) — في الحقيقة هتتحرق فوراً!`,
            pair,
          );
        }
      } else if (c.k === 'mot') {
        const mPins = ['U', 'V', 'W'];
        if (mPins.some((p) => a(p) === 'P' || a(p) === 'M')) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 380V',
            `⚠️ تنبيه جهد غلط: الموتور (${lbl}) يعمل على 3 فاز 380V AC (أو خرج الإنفرتر) — الجهد الواصل 24V DC.`,
            mPins,
          );
        } else if (mPins.some((p) => a(p) === 'N') && mPins.some((p) => isPhase(a(p)))) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ نيوترال على موتور 3 فاز',
            `⚠️ تنبيه توصيل: الموتور (${lbl}) 3 فاز (U-V-W تستقبل L1-L2-L3 أو خرج الإنفرتر) ولا يُوصّل بالنيوترال N.`,
            mPins,
          );
        }
      } else if (c.k === 'mot6') {
        const m6Pins = ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'];
        if (m6Pins.some((p) => a(p) === 'P' || a(p) === 'M')) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ جهد غلط: 24V على 380V',
            `⚠️ تنبيه جهد غلط: موتور البدايات والنهايات (${lbl}) يعمل على 3 فاز 380V AC — الجهد الواصل 24V DC.`,
            m6Pins,
          );
        } else if (out[c.i]?.motConn === 'fault') {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ خطأ ربط ملفات الدلتا',
            `⚠️ خطأ توصيل (${lbl}): بداية ونهاية نفس الملف (مثل U1-U2) على نفس الفازة. الدلتا القياسية: U1-W2 / V1-U2 / W1-V2.`,
            m6Pins,
          );
        } else if (
          out[c.i]?.motConn !== 'star' &&
          m6Pins.some((p) => a(p) === 'N') &&
          m6Pins.some((p) => isPhase(a(p)))
        ) {
          addAlarm(
            c,
            'warn',
            'undervoltage',
            '⚠️ نيوترال على ملفات 3 فاز',
            `⚠️ تنبيه توصيل (${lbl}): أطراف الملفات تستقبل L1-L2-L3؛ في التوصيل ستار تُقفل النهايات (W2-U2-V2) معاً وفي الدلتا (U1-W2 / V1-U2 / W1-V2).`,
            m6Pins,
          );
        }
      }
    });

    voltageAlarms.sort((x, y) => (x.severity === y.severity ? 0 : x.severity === 'danger' ? -1 : 1));
  }

  return {
    ...state,
    c: devices,
    out,
    short,
    shortTripMsg,
    shortDetail: short ? shortDetail : '',
    shortWires: short ? shortWires : [],
    voltageAlarms: short ? [] : voltageAlarms,
    buzz: !short && !stable,
    live: short ? {} : live,
    nodeVolt: short ? {} : nodeVolt,
  };
}

/** Real 2-probe digital multimeter (V~ / V⎓ / Ω Continuity Buzzer) */
export function measureWorkshopProbes(
  state: WorkshopState,
  refA: string | null | undefined,
  refB: string | null | undefined,
  mode: 'v' | 'ohm',
): MultimeterReading {
  if (!refA && !refB) {
    return {
      value: mode === 'ohm' ? 'OL' : '0.0',
      unit: mode === 'ohm' ? 'Ω' : 'V',
      subtitle: 'دوس على مسمار للطرف الأحمر، وبعده مسمار للطرف الأسود',
      tone: 'neutral',
    };
  }
  if (refA && !refB) {
    return {
      value: mode === 'ohm' ? '---' : '0.0',
      unit: mode === 'ohm' ? 'Ω' : 'V',
      subtitle: 'الطرف الأحمر محطوط — دوس على المسمار التاني للطرف الأسود',
      tone: 'neutral',
    };
  }
  if (!refA || !refB) {
    return { value: '0.0', unit: 'V', subtitle: '', tone: 'neutral' };
  }

  // Build physical connectivity graph (wires + closed contacts)
  const par: Record<string, string> = {};
  const f = (x: string): string => {
    let cur = x;
    while (par[cur] && par[cur] !== cur) cur = par[cur];
    return cur;
  };
  const j = (a: string, b: string) => {
    const ra = f(a);
    const rb = f(b);
    if (ra !== rb) par[ra] = rb;
  };
  state.w.forEach((w) => j(w[0], w[1]));
  state.c.forEach((c) => {
    const contacts = WORKSHOP_CATALOG[c.k].c?.(c.s) || [];
    contacts.forEach((p) => j(`${c.i}:${p[0]}`, `${c.i}:${p[1]}`));
  });

  if (mode === 'ohm') {
    if (state.run) {
      return {
        value: 'ERR',
        unit: 'LIVE',
        subtitle: '⚠ افصل التشغيل قبل قياس الأوم/البزر عشان ما تحرقش الأفوميتر!',
        tone: 'warn',
      };
    }
    const connected = f(refA) === f(refB);
    return connected
      ? {
          value: '0.2',
          unit: 'Ω 🔊',
          subtitle: 'مسار متصل (استمرارية مغلقة)',
          tone: 'beep',
          beep: true,
        }
      : {
          value: 'OL',
          unit: 'MΩ',
          subtitle: 'دائرة مفتوحة (مفيش اتصال بين الطرفين)',
          tone: 'neutral',
        };
  }

  // Voltage mode
  if (!state.run) {
    return {
      value: '0.0',
      unit: 'V',
      subtitle: 'الورشة في وضع التصميم — شغّل الكهرباء لقياس الجهد',
      tone: 'neutral',
    };
  }

  if (f(refA) === f(refB)) {
    return {
      value: '0.0',
      unit: 'V',
      subtitle: 'نفس النقطة (فرق الجهد صفر)',
      tone: 'neutral',
    };
  }

  // Resolve net tag or analog voltage for each probe
  const resolveNode = (ref: string): { net?: string; analogV?: number } => {
    const root = f(ref);
    for (const c of state.c) {
      const o = state.out[c.i];
      if (c.k === 'src') {
        for (const t of ['L1', 'L2', 'L3', 'N']) {
          if (f(`${c.i}:${t}`) === root) return { net: t };
        }
      }
      if (c.k === 'p_psu' && o?.on) {
        if (f(`${c.i}:+V`) === root || f(`${c.i}:+V#2`) === root) return { net: 'P' };
        if (f(`${c.i}:-V`) === root || f(`${c.i}:-V#2`) === root) return { net: 'M' };
      }
      if (c.k === 'p_inv' && o?.on) {
        if (f(`${c.i}:1`) === root) return { net: 'V10', analogV: 10 };
        if (f(`${c.i}:13`) === root) return { net: 'P' };
        if (f(`${c.i}:14`) === root || f(`${c.i}:5`) === root) return { net: 'M' };
        if (o.run) {
          const vfdHz = o.hz ?? 0;
          if (f(`${c.i}:U`) === root) return { net: 'INV_U', analogV: vfdHz };
          if (f(`${c.i}:V`) === root) return { net: 'INV_V', analogV: vfdHz };
          if (f(`${c.i}:W`) === root) return { net: 'INV_W', analogV: vfdHz };
        }
      }
      if (
        c.k === 'p_plc' &&
        o?.on &&
        (f(`${c.i}:AQ0`) === root ||
          f(`${c.i}:AQ1`) === root ||
          f(`${c.i}:X11_AQ0`) === root ||
          f(`${c.i}:X11_AQ1`) === root)
      ) {
        return { analogV: o.aqVolts ?? 0 };
      }
      if (
        c.k === 'p_plc' &&
        o?.on &&
        (f(`${c.i}:2M`) === root || f(`${c.i}:X11_2M`) === root || f(`${c.i}:3M`) === root)
      ) {
        return { net: 'M' };
      }
      if (c.k === 'pot' && o?.potVolts !== null && o?.potVolts !== undefined && f(`${c.i}:WIPE`) === root) {
        return { analogV: o.potVolts };
      }
    }
    return {};
  };

  const na = resolveNode(refA);
  const nb = resolveNode(refB);
  const isPhase = (x?: string) => Boolean(x && /^L[123]$/.test(x));
  const isVfdPhase = (x?: string) => Boolean(x && /^INV_[UVW]$/.test(x));

  if (isVfdPhase(na.net) && isVfdPhase(nb.net) && na.net !== nb.net) {
    const hz = Math.max(na.analogV ?? 0, nb.analogV ?? 0);
    const vOut = Math.round((hz / 50) * 230);
    return { value: vOut.toFixed(1), unit: 'V~ VFD', subtitle: `خرج الإنفرتر 3 فاز عند ${hz.toFixed(1)}Hz`, tone: 'ac' };
  }
  if (isPhase(na.net) && isPhase(nb.net) && na.net !== nb.net) {
    return { value: '400.0', unit: 'V~ AC', subtitle: `جهد خط بين فازتين (${na.net} – ${nb.net})`, tone: 'ac' };
  }
  if ((isPhase(na.net) && nb.net === 'N') || (isPhase(nb.net) && na.net === 'N')) {
    return { value: '230.0', unit: 'V~ AC', subtitle: 'جهد فاز ونيوترال (220/230V AC)', tone: 'ac' };
  }
  if (na.net === 'P' && nb.net === 'M') {
    return { value: '+24.0', unit: 'V⎓ DC', subtitle: 'جهد كنترول 24V DC (قطبية سليمة)', tone: 'dc' };
  }
  if (na.net === 'M' && nb.net === 'P') {
    return { value: '-24.0', unit: 'V⎓ DC', subtitle: 'جهد كنترول 24V DC (الأطراف معكوسة)', tone: 'dc' };
  }
  if (na.analogV !== undefined && nb.net === 'M') {
    return { value: `+${na.analogV.toFixed(1)}`, unit: 'V⎓ DC', subtitle: 'إشارة سرعة تناظرية (0–10V DC)', tone: 'dc' };
  }
  if (nb.analogV !== undefined && na.net === 'M') {
    return { value: `-${nb.analogV.toFixed(1)}`, unit: 'V⎓ DC', subtitle: 'إشارة سرعة تناظرية (معكوسة)', tone: 'dc' };
  }
  return {
    value: '0.0',
    unit: 'V',
    subtitle: 'مفيش فرق جهد مقاس بين الطرفين (أو أحد الطرفين عائم)',
    tone: 'neutral',
  };
}

export function snapWorkshop(s: WorkshopState): string {
  return JSON.stringify({
    c: s.c.map((c) => ({
      i: c.i,
      k: c.k,
      x: c.x,
      y: c.y,
      s: {
        label: c.s.label,
        scale: c.s.scale,
        on: c.s.on,
        p: c.s.p,
        pos3: c.s.pos3,
        potPct: c.s.potPct,
        trip: c.s.trip,
        delay: c.s.delay,
        invHand: c.s.invHand,
        invMop: c.s.invMop,
        invParams: c.s.invParams,
        plc: c.s.plc,
        hmiBtns: c.s.hmiBtns,
        hmiSp: c.s.hmiSp,
        hmiProject: c.s.hmiProject,
        hmiActiveScreenId: c.s.hmiActiveScreenId,
        hmiWriteBits: c.s.hmiWriteBits,
        hmiWriteWords: c.s.hmiWriteWords,
      },
    })),
    w: s.w,
    id: s.id,
    pan: Boolean(s.pan),
  });
}

const LEGACY_DEVICE_MAP: Record<string, DeviceType> = {
  psu: 'p_psu',
  plc: 'p_plc',
  km: 'p_k1',
  rl: 'p_r',
  inv: 'p_inv',
};

export function restoreWorkshop(raw: string, prev: WorkshopState): WorkshopState {
  const d = JSON.parse(raw) as {
    c?: Array<{
      i: number;
      k: string;
      x: number;
      y: number;
      s?: {
        label?: string;
        scale?: number;
        on?: boolean;
        p?: boolean;
        pos3?: 0 | 1 | 2;
        potPct?: number;
        trip?: boolean;
        delay?: number;
        invHand?: boolean;
        invMop?: number;
        invParams?: InverterParams;
        plc?: WorkshopPlcConfig;
        hmiBtns?: boolean[];
        hmiSp?: number;
        hmiProject?: WorkshopDevice['s']['hmiProject'];
        hmiActiveScreenId?: string;
        hmiWriteBits?: Record<string, boolean>;
        hmiWriteWords?: Record<string, number>;
      };
    }>;
    w?: unknown[];
    pan?: boolean;
  };
  if (!Array.isArray(d.c) || !Array.isArray(d.w)) {
    throw new Error('Invalid workshop snapshot');
  }
  const migratedInvIds = new Set<number>();
  const c: WorkshopDevice[] = d.c.map((item) => {
    const mapped = (LEGACY_DEVICE_MAP[item.k] ?? item.k) as DeviceType;
    if (!WORKSHOP_CATALOG[mapped]) {
      throw new Error('Invalid workshop device');
    }
    if (item.k === 'inv') migratedInvIds.add(Number(item.i));
    return {
      i: Number(item.i),
      k: mapped,
      x: Number(item.x),
      y: Number(item.y),
      s: {
        label: item.s?.label ? String(item.s.label).slice(0, 30) : undefined,
        scale:
          typeof item.s?.scale === 'number' && Number.isFinite(item.s.scale)
            ? Math.max(0.4, Math.min(2.2, Math.round(item.s.scale * 100) / 100))
            : undefined,
        on: Boolean(item.s?.on),
        p: Boolean(item.s?.p) && !WORKSHOP_CATALOG[mapped].hold,
        pos3: item.s?.pos3,
        potPct: item.s?.potPct,
        trip: Boolean(item.s?.trip),
        delay: item.s?.delay,
        invHand: Boolean(item.s?.invHand),
        invMop: item.s?.invMop,
        invParams: item.s?.invParams ? { ...getDefaultWorkshopV20Params(), ...item.s.invParams } : undefined,
        plc:
          item.s?.plc &&
          (Boolean(item.s.plc.ladderGrid) ||
            Array.isArray(item.s.plc.ladder) ||
            Array.isArray(item.s.plc.rules))
            ? item.s.plc
            : undefined,
        hmiBtns: Array.isArray(item.s?.hmiBtns)
          ? ([
              Boolean(item.s.hmiBtns[0]),
              Boolean(item.s.hmiBtns[1]),
              Boolean(item.s.hmiBtns[2]),
              Boolean(item.s.hmiBtns[3]),
            ] as [boolean, boolean, boolean, boolean])
          : undefined,
        hmiSp: typeof item.s?.hmiSp === 'number' ? Math.max(0, Math.min(100, item.s.hmiSp)) : undefined,
        hmiProject:
          item.s?.hmiProject && Array.isArray(item.s.hmiProject.screens)
            ? item.s.hmiProject
            : undefined,
        hmiActiveScreenId:
          typeof item.s?.hmiActiveScreenId === 'string' ? item.s.hmiActiveScreenId : undefined,
        hmiWriteBits:
          item.s?.hmiWriteBits && typeof item.s.hmiWriteBits === 'object'
            ? item.s.hmiWriteBits
            : undefined,
        hmiWriteWords:
          item.s?.hmiWriteWords && typeof item.s.hmiWriteWords === 'object'
            ? item.s.hmiWriteWords
            : undefined,
      },
    };
  });
  const remapRef = (r: unknown): string => {
    const str = String(r);
    const [i, t] = str.split(':');
    if (migratedInvIds.has(Number(i))) {
      if (t === 'L') return `${i}:L1`;
      if (t === 'N') return `${i}:L2`;
    }
    return str;
  };
  const ok = (r: string): boolean => {
    const [i, t] = r.split(':');
    const dev = c.find((a) => a.i === Number(i));
    return Boolean(dev && WORKSHOP_CATALOG[dev.k].t.some((a) => a[0] === t));
  };
  const w: WorkshopWire[] = d.w
    .filter((item): item is unknown[] => Array.isArray(item) && item.length >= 2)
    .map((item): WorkshopWire => {
      const rawBend = item[5];
      const bend: [number, number] | undefined =
        Array.isArray(rawBend) &&
        rawBend.length === 2 &&
        Number.isFinite(Number(rawBend[0])) &&
        Number.isFinite(Number(rawBend[1]))
          ? [Number(rawBend[0]), Number(rawBend[1])]
          : undefined;
      const rawWaypoints = item[6];
      const waypoints: Array<[number, number]> | undefined = Array.isArray(rawWaypoints)
        ? rawWaypoints
            .filter(
              (pt): pt is [number, number] =>
                Array.isArray(pt) &&
                pt.length === 2 &&
                Number.isFinite(Number(pt[0])) &&
                Number.isFinite(Number(pt[1])),
            )
            .slice(0, 40)
            .map((pt) => [Number(pt[0]), Number(pt[1])])
        : undefined;
      return [
        remapRef(item[0]),
        remapRef(item[1]),
        typeof item[2] === 'string' && /^#[0-9a-f]{6}$/i.test(item[2]) ? item[2] : undefined,
        typeof item[3] === 'string' ? item[3].slice(0, 12) : undefined,
        item[4] === 'power' || item[4] === 'ctrl' ? item[4] : undefined,
        bend,
        waypoints && waypoints.length > 0 ? waypoints : undefined,
      ];
    })
    .filter((item) => ok(item[0]) && ok(item[1]));
  const maxId = Math.max(0, ...c.map((a) => a.i));
  return {
    ...prev,
    c,
    w,
    pan: Boolean(d.pan),
    id: maxId + 1,
    sel: null,
    pick: null,
    selc: null,
    run: false,
    shortTripMsg: '',
    msg: '',
  };
}

/** Strictly 90° orthogonal path through user-placed waypoints (ZERO diagonals or triangles ever) */
export function routeWaypointWire(
  x1: number,
  y1: number,
  d1: number,
  x2: number,
  y2: number,
  d2: number,
  waypoints: Array<[number, number]>,
  stubLen = 22,
): string {
  if (!waypoints.length) {
    return routeCustomWire(x1, y1, d1, x2, y2, d2, (x1 + x2) / 2, (y1 + y2) / 2, stubLen);
  }
  if (waypoints.length === 1) {
    return routeCustomWire(x1, y1, d1, x2, y2, d2, waypoints[0][0], waypoints[0][1], stubLen);
  }

  const pts: Array<[number, number]> = [[x1, y1]];
  // Ensure clean vertical exit out of starting terminal along d1 before turning 90°
  const firstWp = waypoints[0];
  const s1 = y1 + d1 * stubLen;
  const firstOnExit = (firstWp[1] - y1) * d1 >= stubLen - 4;
  if (Math.abs(firstWp[0] - x1) < 1 && firstOnExit) {
    pts.push(firstWp);
  } else {
    const startY = firstOnExit ? firstWp[1] : s1;
    pts.push([x1, startY]);
    if (Math.abs(firstWp[0] - x1) >= 1) pts.push([firstWp[0], startY]);
    if (Math.abs(firstWp[1] - startY) >= 1) pts.push([firstWp[0], firstWp[1]]);
  }

  // Strictly orthogonal connections between every consecutive user waypoint
  for (let i = 1; i < waypoints.length; i++) {
    const prev = pts[pts.length - 1];
    const next = waypoints[i];
    if (Math.abs(prev[0] - next[0]) < 0.8 && Math.abs(prev[1] - next[1]) < 0.8) continue;
    if (Math.abs(prev[0] - next[0]) >= 0.8 && Math.abs(prev[1] - next[1]) >= 0.8) {
      const prevPrev = pts.length >= 2 ? pts[pts.length - 2] : null;
      const lastWasVert = prevPrev ? Math.abs(prevPrev[0] - prev[0]) < 0.8 : true;
      // Alternate axis cleanly (H after V, V after H) so corners stay crisp & minimal
      const elbow: [number, number] = lastWasVert ? [next[0], prev[1]] : [prev[0], next[1]];
      pts.push(elbow);
    }
    pts.push(next);
  }

  // Ensure clean vertical arrival into ending terminal along d2 (never diagonal into the screw/RJ45)
  const last = pts[pts.length - 1];
  const s2 = y2 + d2 * stubLen;
  const lastOnExit = (last[1] - y2) * d2 >= stubLen - 4;
  if (Math.abs(last[0] - x2) < 1 && lastOnExit) {
    pts.push([x2, y2]);
  } else if (lastOnExit) {
    pts.push([x2, last[1]]);
    pts.push([x2, y2]);
  } else {
    pts.push([last[0], s2]);
    pts.push([x2, s2]);
    pts.push([x2, y2]);
  }

  const clean = cleanOrthPts(pts);
  return clean.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt[0]} ${pt[1]}`).join('');
}

/** Clean 90° orthogonal path passing through a user-dragged control waypoint (bx, by) */
export function routeCustomWire(
  x1: number,
  y1: number,
  d1: number,
  x2: number,
  y2: number,
  d2: number,
  bx: number,
  by: number,
  stubLen = 22,
): string {
  const s1 = y1 + d1 * stubLen;
  const s2 = y2 + d2 * stubLen;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const onExit1 = (by - y1) * d1 >= stubLen - 4;
  const onExit2 = (by - y2) * d2 >= stubLen - 4;

  let pts: Array<[number, number]>;
  if (onExit1 && onExit2 && Math.abs(x1 - x2) >= 24 && bx >= minX - 14 && bx <= maxX + 14) {
    // Clean horizontal trunk at y = by (same-side U-bridge or clean Z-step)
    pts = [
      [x1, y1],
      [x1, by],
      [x2, by],
      [x2, y2],
    ];
  } else if (Math.abs(x1 - x2) < 28 || bx < minX + 6 || bx > maxX - 6) {
    // Side-channel vertical run at x = bx (pulling a wire around devices)
    const a = onExit1 && Math.abs(s1 - s2) < 18 ? by : s1;
    const b = onExit2 && Math.abs(s1 - s2) < 18 ? by : s2;
    pts = [
      [x1, y1],
      [x1, a],
      [bx, a],
      [bx, b],
      [x2, b],
      [x2, y2],
    ];
  } else if (onExit2) {
    // 2-axis elbow directly through (bx, by): vertical leg at bx, horizontal leg at by
    pts = [
      [x1, y1],
      [x1, s1],
      [bx, s1],
      [bx, by],
      [x2, by],
      [x2, y2],
    ];
  } else if (onExit1) {
    pts = [
      [x1, y1],
      [x1, by],
      [bx, by],
      [bx, s2],
      [x2, s2],
      [x2, y2],
    ];
  } else {
    pts = [
      [x1, y1],
      [x1, s1],
      [bx, s1],
      [bx, s2],
      [x2, s2],
      [x2, y2],
    ];
  }

  // Deduplicate adjacent identical points & merge collinear runs
  const clean: Array<[number, number]> = [];
  for (const pt of pts) {
    const prev = clean[clean.length - 1];
    if (prev && Math.abs(prev[0] - pt[0]) < 0.5 && Math.abs(prev[1] - pt[1]) < 0.5) continue;
    clean.push(pt);
  }
  const merged: Array<[number, number]> = [];
  for (const pt of clean) {
    if (merged.length >= 2) {
      const a = merged[merged.length - 2];
      const b = merged[merged.length - 1];
      const sameX = Math.abs(a[0] - b[0]) < 0.5 && Math.abs(b[0] - pt[0]) < 0.5;
      const sameY = Math.abs(a[1] - b[1]) < 0.5 && Math.abs(b[1] - pt[1]) < 0.5;
      if (sameX || sameY) {
        merged[merged.length - 1] = pt;
        continue;
      }
    }
    merged.push(pt);
  }

  return merged.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt[0]} ${pt[1]}`).join('');
}

export interface SmartRoutedWire {
  path: string;
  handle: [number, number];
}

function cleanOrthPts(pts: Array<[number, number]>): Array<[number, number]> {
  const dedup: Array<[number, number]> = [];
  for (const pt of pts) {
    const prev = dedup[dedup.length - 1];
    if (prev && Math.abs(prev[0] - pt[0]) < 0.8 && Math.abs(prev[1] - pt[1]) < 0.8) continue;
    dedup.push([Math.round(pt[0] * 10) / 10, Math.round(pt[1] * 10) / 10]);
  }
  const merged: Array<[number, number]> = [];
  for (const pt of dedup) {
    if (merged.length >= 2) {
      const a = merged[merged.length - 2];
      const b = merged[merged.length - 1];
      const sameX = Math.abs(a[0] - b[0]) < 0.8 && Math.abs(b[0] - pt[0]) < 0.8;
      const sameY = Math.abs(a[1] - b[1]) < 0.8 && Math.abs(b[1] - pt[1]) < 0.8;
      if (sameX || sameY) {
        merged[merged.length - 1] = pt;
        continue;
      }
    }
    merged.push(pt);
  }
  return merged;
}

function longestSegMidpoint(pts: Array<[number, number]>): [number, number] {
  if (pts.length < 2) return pts[0] || [0, 0];
  let bestLen = -1;
  let bestMid: [number, number] = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len > bestLen) {
      bestLen = len;
      bestMid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    }
  }
  return bestMid;
}

/**
 * Smart Obstacle-Avoiding Orthogonal CAD Wire Auto-Router:
 * - Routes wires cleanly around all device bodies instead of slicing across faceplates
 * - Spreads parallel wires onto distinct 10px track lanes so wires never pile on top of each other
 * - Minimizes bends & total length and emits clean M..L paths ready for smooth corner rounding
 */
export function routeSmartWires(
  cList: WorkshopDevice[],
  wires: WorkshopWire[],
  isPan: boolean,
): SmartRoutedWire[] {
  const pad = 16;
  const boxes = cList.map((c) => {
    const sp = WORKSHOP_CATALOG[c.k];
    const sc = getDeviceScale(c);
    return {
      id: c.i,
      x0: c.x - pad,
      y0: c.y - pad,
      x1: c.x + sp.w * sc + pad,
      y1: c.y + sp.h * sc + pad,
    };
  });

  const minX = boxes.length ? Math.min(...boxes.map((b) => b.x0)) - 22 : 0;
  const maxX = boxes.length ? Math.max(...boxes.map((b) => b.x1)) + 22 : 1200;
  const minY = boxes.length ? Math.min(...boxes.map((b) => b.y0)) - 22 : 0;
  const maxY = boxes.length ? Math.max(...boxes.map((b) => b.y1)) + 22 : 800;

  // Track occupied orthogonal segments to fan parallel wires neatly into separate lanes
  const usedH: Array<{ y: number; x0: number; x1: number }> = [];
  const usedV: Array<{ x: number; y0: number; y1: number }> = [];

  const countHits = (pts: Array<[number, number]>, idA: number, idB: number): number => {
    let hits = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const sx0 = Math.min(a[0], b[0]);
      const sx1 = Math.max(a[0], b[0]);
      const sy0 = Math.min(a[1], b[1]);
      const sy1 = Math.max(a[1], b[1]);
      const isFirst = i === 0;
      const isLast = i === pts.length - 2;
      for (const bx of boxes) {
        if (isFirst && bx.id === idA) continue;
        if (isLast && bx.id === idB) continue;
        // Slightly stricter inner box so boundary corridor tracks pass cleanly
        if (sx1 > bx.x0 + 6 && sx0 < bx.x1 - 6 && sy1 > bx.y0 + 6 && sy0 < bx.y1 - 6) {
          hits += 1;
        }
      }
    }
    return hits;
  };

  const countOverlaps = (pts: Array<[number, number]>): number => {
    let ov = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.abs(a[1] - b[1]) < 0.8) {
        const y = a[1];
        const x0 = Math.min(a[0], b[0]);
        const x1 = Math.max(a[0], b[0]);
        if (x1 - x0 < 6) continue;
        for (const h of usedH) {
          if (Math.abs(h.y - y) < 8 && x1 > h.x0 - 4 && x0 < h.x1 + 4) ov += 1;
        }
      } else if (Math.abs(a[0] - b[0]) < 0.8) {
        const x = a[0];
        const y0 = Math.min(a[1], b[1]);
        const y1 = Math.max(a[1], b[1]);
        if (y1 - y0 < 6) continue;
        for (const v of usedV) {
          if (Math.abs(v.x - x) < 8 && y1 > v.y0 - 4 && y0 < v.y1 + 4) ov += 1;
        }
      }
    }
    return ov;
  };

  const registerUsed = (pts: Array<[number, number]>) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (Math.abs(a[1] - b[1]) < 0.8) {
        const x0 = Math.min(a[0], b[0]);
        const x1 = Math.max(a[0], b[0]);
        if (x1 - x0 >= 6) usedH.push({ y: a[1], x0, x1 });
      } else if (Math.abs(a[0] - b[0]) < 0.8) {
        const y0 = Math.min(a[1], b[1]);
        const y1 = Math.max(a[1], b[1]);
        if (y1 - y0 >= 6) usedV.push({ x: a[0], y0, y1 });
      }
    }
  };

  const scorePath = (pts: Array<[number, number]>, idA: number, idB: number): number => {
    const clean = cleanOrthPts(pts);
    const hits = countHits(clean, idA, idB);
    const overlaps = countOverlaps(clean);
    let len = 0;
    for (let i = 0; i < clean.length - 1; i++) {
      len += Math.hypot(clean[i + 1][0] - clean[i][0], clean[i + 1][1] - clean[i][1]);
    }
    const bends = Math.max(0, clean.length - 2);
    return hits * 14000 + overlaps * 120 + bends * 24 + len * 0.3;
  };

  // Precompute clean vertical & horizontal corridor channels around all devices
  const xCorridorsBase = new Set<number>([minX, maxX]);
  const yCorridorsBase = new Set<number>([minY, maxY]);
  boxes.forEach((b) => {
    xCorridorsBase.add(Math.round(b.x0 - 4));
    xCorridorsBase.add(Math.round(b.x1 + 4));
    yCorridorsBase.add(Math.round(b.y0 - 4));
    yCorridorsBase.add(Math.round(b.y1 + 4));
  });
  const xCorridors = [...xCorridorsBase];
  const yCorridors = [...yCorridorsBase];

  return wires.map((w, n) => {
    const [x1, y1, d1] = terminalPos(cList, w[0]);
    const [x2, y2, d2] = terminalPos(cList, w[1]);
    const waypoints = w[6];
    const bend = w[5];

    if (waypoints && waypoints.length > 0) {
      const isEth = isEthPinRef(cList, w[0]) || isEthPinRef(cList, w[1]);
      const path = routeWaypointWire(x1, y1, d1, x2, y2, d2, waypoints, isEth ? 26 : 22);
      const pts = path
        .slice(1)
        .split('L')
        .map((s) => s.split(' ').map(Number) as [number, number]);
      registerUsed(pts);
      return { path, handle: longestSegMidpoint(pts) };
    }
    if (bend) {
      const isEth = isEthPinRef(cList, w[0]) || isEthPinRef(cList, w[1]);
      const path = routeCustomWire(x1, y1, d1, x2, y2, d2, bend[0], bend[1], isEth ? 26 : 22);
      const pts = path
        .slice(1)
        .split('L')
        .map((s) => s.split(' ').map(Number) as [number, number]);
      registerUsed(pts);
      return { path, handle: bend };
    }
    if (isPan) {
      const path = routePanelWire(cList, n, w);
      const pts = path
        .slice(1)
        .split('L')
        .map((s) => s.split(' ').map(Number) as [number, number]);
      registerUsed(pts);
      return { path, handle: longestSegMidpoint(pts) };
    }

    const idA = Number(w[0].split(':')[0]);
    const idB = Number(w[1].split(':')[0]);
    const boxA = boxes.find((b) => b.id === idA);
    const boxB = boxes.find((b) => b.id === idB);

    // Clear stubs outside each terminal's own device edge (with lane stagger & clean RJ45 boot clearance)
    const laneStep = 10;
    const isEthA = isEthPinRef(cList, w[0]);
    const isEthB = isEthPinRef(cList, w[1]);
    const stubOffset = (
      baseY: number,
      dir: number,
      minExt: number,
      box?: { y0: number; y1: number },
    ) => {
      const minClear = box
        ? dir < 0
          ? Math.min(baseY - minExt, box.y0 - 2)
          : Math.max(baseY + minExt, box.y1 + 2)
        : baseY + dir * (minExt + 4);
      return minClear;
    };

    const s1Base = stubOffset(y1, d1, isEthA ? 26 : 20, boxA);
    const s2Base = stubOffset(y2, d2, isEthB ? 26 : 20, boxB);
    const candidates: Array<Array<[number, number]>> = [];

    // Try staggered lanes (0, 1, 2, 3) so parallel wires spread cleanly instead of stacking
    for (let lane = 0; lane < 4; lane++) {
      const off = lane * laneStep;
      const a = s1Base + d1 * off;
      const b = s2Base + d2 * off;

      // 1. Clean 3-segment U/Z direct bridge when terminals face each other or same side
      if (d1 === d2) {
        const yShared = d1 > 0 ? Math.max(a, b) : Math.min(a, b);
        candidates.push([
          [x1, y1],
          [x1, yShared],
          [x2, yShared],
          [x2, y2],
        ]);
      } else {
        const midY = (a + b) / 2 + (lane % 2 === 0 ? off : -off);
        if ((d1 === 1 && y1 < y2) || (d1 === -1 && y1 > y2)) {
          candidates.push([
            [x1, y1],
            [x1, midY],
            [x2, midY],
            [x2, y2],
          ]);
          candidates.push([
            [x1, y1],
            [x1, a],
            [x2, a],
            [x2, y2],
          ]);
          candidates.push([
            [x1, y1],
            [x1, b],
            [x2, b],
            [x2, y2],
          ]);
        }
      }

      // 2. Vertical corridor midpoints between devices (clean channel routing around obstacles)
      const midX = (x1 + x2) / 2 + (lane - 1.5) * laneStep;
      candidates.push([
        [x1, y1],
        [x1, a],
        [midX, a],
        [midX, b],
        [x2, b],
        [x2, y2],
      ]);

      // 3. Corridor candidates along nearby device edges + outer channels
      const xTries = [
        ...(boxA ? [boxA.x0 - 4 - off, boxA.x1 + 4 + off] : []),
        ...(boxB ? [boxB.x0 - 4 - off, boxB.x1 + 4 + off] : []),
        minX - off,
        maxX + off,
      ];
      for (const cx of xTries) {
        candidates.push([
          [x1, y1],
          [x1, a],
          [cx, a],
          [cx, b],
          [x2, b],
          [x2, y2],
        ]);
      }

      // 4. Also check open corridors between any intervening devices
      if (lane < 2) {
        const loX = Math.min(x1, x2) - 40;
        const hiX = Math.max(x1, x2) + 40;
        for (const cx of xCorridors) {
          if (cx >= loX && cx <= hiX) {
            const shiftedX = cx + (lane === 1 ? 10 : 0);
            candidates.push([
              [x1, y1],
              [x1, a],
              [shiftedX, a],
              [shiftedX, b],
              [x2, b],
              [x2, y2],
            ]);
          }
        }
        for (const cy of yCorridors) {
          if ((cy - y1) * d1 >= 10 && (cy - y2) * d2 >= 10) {
            const shiftedY = cy + (lane === 1 ? d1 * 10 : 0);
            candidates.push([
              [x1, y1],
              [x1, shiftedY],
              [x2, shiftedY],
              [x2, y2],
            ]);
          }
        }
      }
    }

    let bestPts = cleanOrthPts(candidates[0]);
    let bestScore = Infinity;
    for (const cand of candidates) {
      const sc = scorePath(cand, idA, idB);
      if (sc < bestScore) {
        bestScore = sc;
        bestPts = cleanOrthPts(cand);
      }
    }

    registerUsed(bestPts);
    const path = bestPts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt[0]} ${pt[1]}`).join('');
    return { path, handle: longestSegMidpoint(bestPts) };
  });
}

export function routePanelWire(
  cList: WorkshopDevice[],
  n: number,
  w: WorkshopWire,
): string {
  const [x1, y1, d1] = terminalPos(cList, w[0]);
  const [x2, y2, d2] = terminalPos(cList, w[1]);
  const ia = Number(w[0].split(':')[0]);
  const ib = Number(w[1].split(':')[0]);
  const Rs = cList.map((c) => {
    const sc = getDeviceScale(c);
    return [c.x, c.y, c.x + WORKSHOP_CATALOG[c.k].w * sc, c.y + WORKSHOP_CATALOG[c.k].h * sc, c.i] as const;
  });
  const hit = (P: Array<[number, number]>) => {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i];
      const b = P[i + 1];
      const x0 = Math.min(a[0], b[0]);
      const x9 = Math.max(a[0], b[0]);
      const y0 = Math.min(a[1], b[1]);
      const y9 = Math.max(a[1], b[1]);
      if (
        Rs.some(
          (r) =>
            !(i === 0 && r[4] === ia) &&
            !(i === P.length - 2 && r[4] === ib) &&
            x9 > r[0] - 2 &&
            x0 < r[2] + 2 &&
            y9 > r[1] - 2 &&
            y0 < r[3] + 2,
        )
      ) {
        return true;
      }
    }
    return false;
  };
  const mx = Math.min(...cList.map((c) => c.x));
  const Mx = Math.max(...cList.map((c) => c.x + WORKSHOP_CATALOG[c.k].w * getDeviceScale(c)));
  const k = 25 + (n % 60) * 6;
  const tA = y1 + d1 * k;
  const tB = y2 + d2 * k;
  const Cs: Array<Array<[number, number]>> = [];
  if (d1 === 1 && d2 === -1 && y1 < y2) Cs.push([[x1, y1], [x1, tA], [x2, tA], [x2, y2]]);
  else if (d1 === -1 && d2 === 1 && y2 < y1) Cs.push([[x1, y1], [x1, tB], [x2, tB], [x2, y2]]);
  else if (d1 === d2) {
    const t = d1 === 1 ? Math.max(y1, y2) + k : Math.min(y1, y2) - k;
    Cs.push([[x1, y1], [x1, t], [x2, t], [x2, y2]]);
  }
  [mx - 40 - n * 5, Mx + 40 + n * 5].forEach((L) =>
    Cs.push([[x1, y1], [x1, tA], [L, tA], [L, tB], [x2, tB], [x2, y2]]),
  );
  const P = Cs.find((p) => !hit(p)) || Cs[Cs.length - 2];
  return 'M' + P.map((a) => `${a[0]} ${a[1]}`).join('L');
}

export function roundWirePath(p: string, r = 7): string {
  const P = p
    .slice(1)
    .split('L')
    .map((a) => a.split(' ').map(Number));
  if (P.length < 3) return p;
  let o = `M${P[0].join(' ')}`;
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1];
    const b = P[i];
    const c = P[i + 1];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const q = Math.min(r, l1 / 2, l2 / 2);
    if (!q) {
      o += `L${b.join(' ')}`;
      continue;
    }
    const p1 = [b[0] + ((a[0] - b[0]) / l1) * q, b[1] + ((a[1] - b[1]) / l1) * q];
    const p2 = [b[0] + ((c[0] - b[0]) / l2) * q, b[1] + ((c[1] - b[1]) / l2) * q];
    o += `L${p1.map((x) => x.toFixed(1)).join(' ')}Q${b.join(' ')} ${p2.map((x) => x.toFixed(1)).join(' ')}`;
  }
  return `${o}L${P[P.length - 1].join(' ')}`;
}

export function buildPreset(key: WorkshopPresetKey): {
  c: WorkshopDevice[];
  w: WorkshopWire[];
  pan: boolean;
} {
  if (key === 'plc') {
    // General-purpose PLC S7-1200 + standalone SM 1221 DC expansion sandbox
    const c: WorkshopDevice[] = [
      { i: 1, k: 'src', x: 40, y: 20, s: { label: 'المصدر 230V' } },
      { i: 2, k: 'q1', x: 60, y: 160, s: { label: 'Q1', on: true } },
      { i: 3, k: 'p_psu', x: 240, y: 120, s: { label: 'PSU 24V' } },
      { i: 4, k: 'go', x: 520, y: 160, s: { label: 'START (I0.0)' } },
      { i: 5, k: 'stp', x: 650, y: 160, s: { label: 'STOP (I0.1)' } },
      { i: 6, k: 'sw', x: 800, y: 160, s: { label: 'اختبار I2.0' } },
      { i: 7, k: 'p_plc', x: 40, y: 420, s: { label: 'PLC-1', plc: getDefaultWorkshopPlcConfig() } },
      { i: 8, k: 'p_sm1221', x: 1042, y: 420, s: { label: 'SM 1221' } },
      { i: 9, k: 'hg', x: 640, y: 1130, s: { label: 'خرج Q0.0' } },
    ];
    const w: WorkshopWire[] = [
      ['1:L1', '2:1', '#ef4444', 'L1', 'power'],
      ['1:N', '2:3', '#38bdf8', 'N', 'power'],
      ['2:2', '3:L', '#ef4444', 'L', 'power'],
      ['2:4', '3:N', '#38bdf8', 'N', 'power'],
      // 24V DC to PLC CPU & 1M
      ['3:+V', '7:L+', '#fb923c', '+24V', 'ctrl'],
      ['3:-V', '7:M', '#60a5fa', '0V', 'ctrl'],
      ['3:-V', '7:1M', '#60a5fa', '0V', 'ctrl'],
      // Start / Stop to I0.0 / I0.1
      ['3:+V', '4:3', '#fb923c', '+24V', 'ctrl'],
      ['4:4', '7:I0.0', '#facc15', 'I0.0', 'ctrl'],
      ['3:+V', '5:1', '#fb923c', '+24V', 'ctrl'],
      ['5:2', '7:I0.1', '#facc15', 'I0.1', 'ctrl'],
      // Q0.0 relay output -> green lamp
      ['3:+V', '7:1L', '#fb923c', '+24V', 'ctrl'],
      ['7:Q0.0', '9:X1', '#22c55e', 'Q0.0', 'ctrl'],
      ['9:X2', '3:-V', '#60a5fa', '0V', 'ctrl'],
      // Docked SM 1221 DC expansion wired to 0V common + test switch on I2.0
      ['3:-V', '8:1M', '#60a5fa', '0V', 'ctrl'],
      ['3:+V', '6:3', '#fb923c', '+24V', 'ctrl'],
      ['6:4', '8:I2.0', '#a78bfa', 'I2.0', 'ctrl'],
    ];
    return { c, w, pan: false };
  }

  if (key === 'pan') {
    const P: Array<[DeviceType, number, number, string]> = [
      ['p_x1', 0, 0, 'X1'],
      ['p_inv', 0, 520, 'INV-1'],
      ['p_f', 340, 520, 'F1'],
      ['p_f', 430, 520, 'F2'],
      ['p_k1', 540, 520, 'K1'],
      ['p_r', 780, 520, 'R1'],
      ['p_r', 860, 520, 'R2'],
      ['p_r', 940, 520, 'R3'],
      ['p_r', 1020, 520, 'R4'],
      ['p_plc', 1130, 520, 'PLC-1'],
      ['p_sm1221', 2132, 520, 'SM 1221'],
      ['p_psu', 2480, 520, 'G-1'],
      ['p_sk', 0, 1290, 'SK-1'],
    ];
    const keys = ['x1', 'inv', 'f1', 'f2', 'k1', 'r1', 'r2', 'r3', 'r4', 'plc', 'sm', 'psu', 'sk'];
    const c: WorkshopDevice[] = P.map((a, idx) => ({
      i: idx + 1,
      k: a[0],
      x: a[1],
      y: a[2],
      s: { label: a[3] },
    }));
    const ref = (t: string) => {
      const j = t.indexOf('.');
      const devKey = t.slice(0, j);
      const pin = t.slice(j + 1);
      if (devKey === 'plc' && (/^SM_/.test(pin) || /^I[23]\./.test(pin))) {
        const smIdx = keys.indexOf('sm');
        return `${smIdx + 1}:${pin.replace(/^SM_/, '')}`;
      }
      const devIdx = keys.indexOf(devKey);
      return `${devIdx + 1}:${pin}`;
    };
    const w: WorkshopWire[] = PANN
      .filter((a) => {
        const ka = a[0].split('.')[0];
        const kb = a[1].split('.')[0];
        return keys.includes(ka) && keys.includes(kb);
      })
      .map((a) => [ref(a[0]), ref(a[1]), a[3], a[2]]);
    return { c, w, pan: true };
  }

  if (key === 'dol') {
    // Classic 3-phase DOL Starter + Self-Latch + Overload Protection + Pilot Lamps
    const c: WorkshopDevice[] = [
      { i: 1, k: 'src', x: 60, y: 20, s: { label: 'المصدر 3~' } },
      { i: 2, k: 'q3', x: 60, y: 150, s: { label: 'Q1 (3P)', on: true } },
      { i: 3, k: 'q1', x: 250, y: 150, s: { label: 'Q2 (Ctrl)', on: true } },
      { i: 4, k: 'km220', x: 60, y: 390, s: { label: 'KM1' } },
      { i: 5, k: 'ol', x: 60, y: 650, s: { label: 'OL1' } },
      { i: 6, k: 'mot', x: 60, y: 860, s: { label: 'M1' } },
      { i: 7, k: 'stp', x: 390, y: 180, s: { label: 'STOP' } },
      { i: 8, k: 'go', x: 520, y: 180, s: { label: 'START' } },
      { i: 9, k: 'hg', x: 390, y: 420, s: { label: 'RUN' } },
      { i: 10, k: 'hr', x: 520, y: 420, s: { label: 'TRIP' } },
    ];
    const w: WorkshopWire[] = [
      // 3-phase power path: SRC -> Q3 -> KM1 -> OL1 -> MOT
      ['1:L1', '2:1', '#ef4444', 'L1', 'power'],
      ['1:L2', '2:3', '#facc15', 'L2', 'power'],
      ['1:L3', '2:5', '#3b82f6', 'L3', 'power'],
      ['2:2', '4:L1', '#ef4444', 'L1', 'power'],
      ['2:4', '4:L2', '#facc15', 'L2', 'power'],
      ['2:6', '4:L3', '#3b82f6', 'L3', 'power'],
      ['4:T1', '5:L1', '#ef4444', 'U', 'power'],
      ['4:T2', '5:L2', '#facc15', 'V', 'power'],
      ['4:T3', '5:L3', '#3b82f6', 'W', 'power'],
      ['5:T1', '6:U', '#ef4444', 'U', 'power'],
      ['5:T2', '6:V', '#facc15', 'V', 'power'],
      ['5:T3', '6:W', '#3b82f6', 'W', 'power'],
      // Control 220V: SRC -> Q2 -> OL 95-96 -> STOP -> START // KM1 13-14 -> KM1 A1 -> A2 -> N
      ['1:L1', '3:1', '#ef4444', undefined, 'ctrl'],
      ['1:N', '3:3', '#38bdf8', undefined, 'ctrl'],
      ['3:2', '5:95', '#f97316', undefined, 'ctrl'],
      ['5:96', '7:1', '#f97316', undefined, 'ctrl'],
      ['7:2', '8:3', '#f97316', undefined, 'ctrl'],
      ['7:2', '4:13', '#f97316', undefined, 'ctrl'],
      ['8:4', '4:A1', '#f97316', undefined, 'ctrl'],
      ['4:14', '4:A1', '#f97316', undefined, 'ctrl'],
      ['4:A2', '3:4', '#38bdf8', undefined, 'ctrl'],
      // Pilot lamps: Green on KM1 coil, Red on OL 97-98
      ['4:A1', '9:X1', '#22c55e', undefined, 'ctrl'],
      ['9:X2', '3:4', '#38bdf8', undefined, 'ctrl'],
      ['3:2', '5:97', '#f97316', undefined, 'ctrl'],
      ['5:98', '10:X1', '#ef4444', undefined, 'ctrl'],
      ['10:X2', '3:4', '#38bdf8', undefined, 'ctrl'],
    ];
    return { c, w, pan: false };
  }

  if (key === 'rev') {
    // Forward / Reverse 3-Phase Motor Starter with Electrical NC Interlocking (KM1 21-22 / KM2 21-22)
    const c: WorkshopDevice[] = [
      { i: 1, k: 'src', x: 140, y: 20, s: { label: 'المصدر 3~' } },
      { i: 2, k: 'q3', x: 60, y: 150, s: { label: 'Q1 (3P)', on: true } },
      { i: 3, k: 'q1', x: 250, y: 150, s: { label: 'Q2 (220V)', on: true } },
      { i: 4, k: 'km220', x: 40, y: 400, s: { label: 'KM1 يمين' } },
      { i: 5, k: 'km220', x: 260, y: 400, s: { label: 'KM2 شمال' } },
      { i: 6, k: 'mot', x: 145, y: 710, s: { label: 'M1 عكس حركة' } },
      { i: 7, k: 'stp', x: 470, y: 170, s: { label: 'STOP' } },
      { i: 8, k: 'go', x: 580, y: 170, s: { label: 'يمين FWD' } },
      { i: 9, k: 'go', x: 690, y: 170, s: { label: 'شمال REV' } },
      { i: 10, k: 'hg', x: 520, y: 430, s: { label: 'يمين' } },
      { i: 11, k: 'hr', x: 640, y: 430, s: { label: 'شمال' } },
    ];
    const w: WorkshopWire[] = [
      // Power to KM1 (L1-L2-L3) & KM2 (L1-L2-L3 in, L3-L2-L1 out -> phase swap!)
      ['1:L1', '2:1', '#ef4444', 'L1', 'power'],
      ['1:L2', '2:3', '#facc15', 'L2', 'power'],
      ['1:L3', '2:5', '#3b82f6', 'L3', 'power'],
      ['2:2', '4:L1', '#ef4444', 'L1', 'power'],
      ['2:4', '4:L2', '#facc15', 'L2', 'power'],
      ['2:6', '4:L3', '#3b82f6', 'L3', 'power'],
      ['2:2', '5:L1', '#ef4444', 'L1', 'power'],
      ['2:4', '5:L2', '#facc15', 'L2', 'power'],
      ['2:6', '5:L3', '#3b82f6', 'L3', 'power'],
      // KM1 straight to M1 (L1->U, L2->V, L3->W = CW)
      ['4:T1', '6:U', '#ef4444', 'U', 'power'],
      ['4:T2', '6:V', '#facc15', 'V', 'power'],
      ['4:T3', '6:W', '#3b82f6', 'W', 'power'],
      // KM2 swapped L1 & L3 to M1 (L3->U, L2->V, L1->W = CCW!)
      ['5:T3', '6:U', '#3b82f6', 'U', 'power'],
      ['5:T2', '6:V', '#facc15', 'V', 'power'],
      ['5:T1', '6:W', '#ef4444', 'W', 'power'],
      // Control 220V with crossed NC interlock (KM2 21-22 protects KM1, KM1 21-22 protects KM2)
      ['1:L1', '3:1', '#ef4444', undefined, 'ctrl'],
      ['1:N', '3:3', '#38bdf8', undefined, 'ctrl'],
      ['3:2', '7:1', '#f97316', undefined, 'ctrl'],
      // FWD branch
      ['7:2', '8:3', '#f97316', undefined, 'ctrl'],
      ['7:2', '4:13', '#f97316', undefined, 'ctrl'],
      ['8:4', '5:21', '#22c55e', undefined, 'ctrl'],
      ['4:14', '5:21', '#22c55e', undefined, 'ctrl'],
      ['5:22', '4:A1', '#22c55e', undefined, 'ctrl'],
      ['4:A2', '3:4', '#38bdf8', undefined, 'ctrl'],
      // REV branch
      ['7:2', '9:3', '#f97316', undefined, 'ctrl'],
      ['7:2', '5:13', '#f97316', undefined, 'ctrl'],
      ['9:4', '4:21', '#fb7185', undefined, 'ctrl'],
      ['5:14', '4:21', '#fb7185', undefined, 'ctrl'],
      ['4:22', '5:A1', '#fb7185', undefined, 'ctrl'],
      ['5:A2', '3:4', '#38bdf8', undefined, 'ctrl'],
      // Lamps
      ['4:A1', '10:X1', '#22c55e', undefined, 'ctrl'],
      ['10:X2', '3:4', '#38bdf8', undefined, 'ctrl'],
      ['5:A1', '11:X1', '#ef4444', undefined, 'ctrl'],
      ['11:X2', '3:4', '#38bdf8', undefined, 'ctrl'],
    ];
    return { c, w, pan: false };
  }

  if (key === 'inv') {
    // V20 Inverter + 10kΩ Speed Potentiometer + Run Switch + 3-Phase Motor
    const c: WorkshopDevice[] = [
      { i: 1, k: 'src', x: 60, y: 20, s: { label: 'المصدر 230V' } },
      { i: 2, k: 'q1', x: 80, y: 150, s: { label: 'Q1', on: true } },
      { i: 3, k: 'sw', x: 250, y: 170, s: { label: 'RUN', p: true } },
      { i: 4, k: 'pot', x: 380, y: 160, s: { label: 'السرعة', potPct: 60 } },
      { i: 5, k: 'p_inv', x: 40, y: 360, s: { label: 'INV-1 V20' } },
      { i: 6, k: 'mot', x: 380, y: 740, s: { label: 'M1' } },
    ];
    const w: WorkshopWire[] = [
      ['1:L1', '2:1', '#ef4444', 'L1', 'power'],
      ['1:N', '2:3', '#38bdf8', 'N', 'power'],
      ['2:2', '5:L1', '#ef4444', 'L1', 'power'],
      ['2:4', '5:L2', '#38bdf8', 'N', 'power'],
      ['5:13', '3:3', '#fb7185', '24V', 'ctrl'],
      ['3:4', '5:8', '#f97316', 'DI1', 'ctrl'],
      ['5:14', '5:12', '#60a5fa', 'DIC', 'ctrl'],
      ['5:1', '4:10V', '#a78bfa', '10V', 'ctrl'],
      ['4:WIPE', '5:2', '#facc15', 'AI1', 'ctrl'],
      ['4:0V', '5:5', '#60a5fa', '0V', 'ctrl'],
      ['5:U', '6:U', '#ef4444', 'U', 'power'],
      ['5:V', '6:V', '#facc15', 'V', 'power'],
      ['5:W', '6:W', '#3b82f6', 'W', 'power'],
    ];
    return { c, w, pan: false };
  }

  // 'car' — 24V Control Circuit (PSU + E-Stop + Contactor + Relay + V20 + Motor + Lamps)
  const list: Array<[DeviceType, number, number, string]> = [
    ['src', 20, 0, 'المصدر'],
    ['q1', 20, 140, 'Q1'],
    ['p_psu', 210, 30, 'PSU 24V'],
    ['es', 360, 140, 'ES'],
    ['stp', 490, 140, 'STOP'],
    ['go', 620, 140, 'START'],
    ['p_k1', 360, 380, 'KM1'],
    ['p_r', 610, 380, 'CR1'],
    ['sw', 750, 140, 'مفتاح DI1'],
    ['p_inv', 20, 380, 'INV-1'],
    ['mot', 85, 1080, 'M1'],
    ['hg', 380, 720, 'KM1 ON'],
    ['bk', 520, 720, 'تنبيه'],
  ];
  const wiresStr =
    '1.L1>2.1 1.N>2.3 2.2>3.L 2.4>3.N 3.+V>4.1 4.2>5.1 5.2>6.3 6.4>7.A1 5.2>7.13 7.14>7.A1 7.A2>3.-V 2.2>7.L1 7.T1>10.L1 2.4>10.L2 7.14>9.3 9.4>8.A1 8.A2>3.-V 8.11>10.13 8.14>10.8 10.14>10.12 10.U>11.U 10.V>11.V 10.W>11.W 7.14>12.X1 12.X2>3.-V 9.4>13.+ 13.−>3.-V';

  const c: WorkshopDevice[] = list.map((a, idx) => ({
    i: idx + 1,
    k: a[0],
    x: a[1],
    y: a[2],
    s: {
      label: a[3],
      ...(a[0] === 'q1' ? { on: true } : {}),
      ...(a[0] === 'p_inv'
        ? {
            invParams: { ...getDefaultWorkshopV20Params(), P0700: 2, P1000: 1 },
            invMop: 35,
          }
        : {}),
    },
  }));
  const w: WorkshopWire[] = wiresStr.split(' ').map((pair) => {
    const parts = pair.split('>').map((r) => {
      const dot = r.indexOf('.');
      return `${r.slice(0, dot)}:${r.slice(dot + 1)}`;
    });
    return [parts[0], parts[1]];
  });

  return { c, w, pan: false };
}
