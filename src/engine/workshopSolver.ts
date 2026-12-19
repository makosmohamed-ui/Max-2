import { PANN } from '../data/panelData';
import { WORKSHOP_CATALOG } from '../data/workshopCatalog';
import type {
  DeviceType,
  PlcInputBit,
  PlcOutputBit,
  WorkshopDevice,
  WorkshopOutputState,
  WorkshopPlcConfig,
  WorkshopState,
  WorkshopWire,
} from '../types/workshop';

const PLC_DI_BITS: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5',
];

const PLC_DQ_BITS: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1',
];

export function getDefaultWorkshopPlcConfig(): WorkshopPlcConfig {
  return {
    cpuMode: 'RUN',
    doorsOpen: true,
    mcInserted: true,
    aqMode: 'manual',
    aqVolts: 10.0,
    forceI: {},
    forceQ: {},
    forceAqVolts: null,
    rules: [
      { out: 'Q0.0', mode: 'latch', inA: 'I0.0', inB: 'I0.1' },
      { out: 'Q0.1', mode: 'not', inA: 'I0.0' },
    ],
  };
}

export const NET_COLORS: Record<string, string> = {
  L1: '#ef4444',
  L2: '#facc15',
  L3: '#3b82f6',
  N: '#7dd3fc',
  P: '#fb7185',
  M: '#60a5fa',
};

const NODE_VOLTS: Record<string, string> = {
  L1: '230V~ L1',
  L2: '230V~ L2',
  L3: '230V~ L3',
  N: '0V N',
  P: '+24V DC',
  M: '0V M',
};

export const STORAGE_AUTO = 'mp.auto';
export const STORAGE_PROJECTS = 'mp.projects';

export function createInitialWorkshopState(): WorkshopState {
  return {
    col: '#94a3b8',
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
  const dir = q[5] ?? (q[2] === 0 ? -1 : 1);
  return [c.x + q[1], c.y + q[2], dir];
}

export function nearTerminal(
  cList: WorkshopDevice[],
  pt: { x: number; y: number },
  maxDist = 18,
): string | null {
  let best: string | null = null;
  let dist = maxDist;
  cList.forEach((c) => {
    WORKSHOP_CATALOG[c.k].t.forEach((q) => {
      const r = `${c.i}:${q[0]}`;
      const e = Math.hypot(c.x + q[1] - pt.x, c.y + q[2] - pt.y);
      if (e < dist) {
        dist = e;
        best = r;
      }
    });
  });
  return best;
}

export function runWorkshopSim(state: WorkshopState, dtSec = 0): WorkshopState {
  const devices: WorkshopDevice[] = state.c.map((c) => ({ ...c, s: { ...c.s } }));
  const out: Record<number, WorkshopOutputState> = {};
  devices.forEach((c) => {
    out[c.i] = {};
  });

  if (!state.run) {
    devices.forEach((c) => {
      c.s.k = false;
      c.s.q0 = false;
      c.s.q1 = false;
      c.s.elapsed = 0;
      c.s.timed = false;
      c.s.plcTimers = {};
      c.s.plcLatches = {};
      c.s.plcQBits = {};
      c.s.plcAqVolts = 0;
      out[c.i] = {};
    });
    return {
      ...state,
      c: devices,
      out,
      short: false,
      buzz: false,
      live: {},
      nodeVolt: {},
    };
  }

  let nets: Record<string, Set<string>> = {};
  let short = false;
  let stable = false;
  let live: Record<string, string | undefined> = {};
  let nodeVolt: Record<string, string> = {};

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
    const feed = (r: string, l: string) => {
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
        feed(`${c.i}:-V`, 'M');
      }
      if (c.k === 'p_inv') {
        if (o.on) {
          feed(`${c.i}:13`, 'P');
          feed(`${c.i}:14`, 'M');
          feed(`${c.i}:5`, 'M');
        }
        if (o.run) {
          ['U', 'V', 'W'].forEach((t, x) => feed(`${c.i}:${t}`, `L${x + 1}`));
        }
      }
    });

    short = Object.values(nets).some((v) => v.size > 1);
    if (short) break;

    const at = (r: string): string | undefined => {
      const s = nets[f(r)];
      return s ? [...s][0] : undefined;
    };
    const mains = (a?: string, b?: string) =>
      Boolean((a && /^L/.test(a) && b === 'N') || (b && /^L/.test(b) && a === 'N'));
    const dc = (a?: string, b?: string) => (a === 'P' && b === 'M') || (a === 'M' && b === 'P');

    const before = JSON.stringify([
      out,
      devices.map((c) => [c.s.k, c.s.q0, c.s.q1, c.s.timed, c.s.plcQBits, c.s.plcAqVolts]),
    ]);

    devices.forEach((c) => {
      const o = out[c.i];
      const a = (t: string) => at(`${c.i}:${t}`);
      const spec = WORKSHOP_CATALOG[c.k];

      if (c.k === 'p_psu') o.on = mains(a('L'), a('N'));
      if (spec.coil) c.s.k = dc(a('A1'), a('A2'));

      if (c.k === 'tmr') {
        const delay = c.s.delay ?? 3;
        if (c.s.k) {
          if (n === 0 && dtSec > 0) {
            c.s.elapsed = Math.min(delay, (c.s.elapsed ?? 0) + dtSec);
          }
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

      if (c.k === 'hg' || c.k === 'hr') o.on = dc(a('X1'), a('X2'));
      if (c.k === 'bk') o.on = dc(a('+'), a('−'));
      if (c.k === 'mot') {
        const v = ['U', 'V', 'W'].map(a);
        o.run = v.every((x) => Boolean(x && /^L/.test(x))) && new Set(v).size === 3;
      }

      if (c.k === 'p_plc') {
        o.on = dc(a('L+'), a('M'));
        const cfg = c.s.plc;
        const diBits: Partial<Record<PlcInputBit, boolean>> = {};
        PLC_DI_BITS.forEach((bit) => {
          const forced = cfg?.forceI?.[bit];
          diBits[bit] = Boolean(o.on && (forced !== undefined ? forced : a(bit) === 'P'));
        });
        o.diBits = diBits;
        o.i0 = Boolean(diBits['I0.0']);
        o.i1 = Boolean(diBits['I0.1']);

        if (!cfg) {
          c.s.q0 = Boolean(o.on && (o.i0 || c.s.q0) && o.i1);
          c.s.q1 = Boolean(o.on && !c.s.q0);
          const dqBits: Partial<Record<PlcOutputBit, boolean>> = {
            'Q0.0': c.s.q0,
            'Q0.1': c.s.q1,
          };
          c.s.plcQBits = dqBits;
          o.dqBits = dqBits;
          o.aqVolts = o.on ? 10 : 0;
          c.s.plcAqVolts = o.aqVolts;
          o.plcFault = false;
        } else {
          o.plcFault = Boolean(o.on && cfg.mcInserted === false);
          const plcRun = Boolean(o.on && cfg.cpuMode === 'RUN' && cfg.mcInserted !== false);
          const timers: Partial<Record<PlcOutputBit, number>> = { ...(c.s.plcTimers || {}) };
          const latches: Partial<Record<PlcOutputBit, boolean>> = { ...(c.s.plcLatches || {}) };
          const dqBits: Partial<Record<PlcOutputBit, boolean>> = {};

          cfg.rules.forEach((rule) => {
            const aOn = Boolean(diBits[rule.inA]);
            const bBit = rule.inB || 'I0.1';
            const bOn = Boolean(diBits[bBit]);
            let val = false;
            if (!plcRun) {
              timers[rule.out] = 0;
              latches[rule.out] = false;
            } else if (rule.mode === 'follow') {
              val = aOn;
            } else if (rule.mode === 'not') {
              val = !aOn;
            } else if (rule.mode === 'and') {
              val = aOn && bOn;
            } else if (rule.mode === 'or') {
              val = aOn || bOn;
            } else if (rule.mode === 'latch') {
              const bWired =
                cfg.forceI?.[bBit] !== undefined ||
                state.w.some((w) => w[0] === `${c.i}:${bBit}` || w[1] === `${c.i}:${bBit}`);
              const nextL = bWired ? (aOn || Boolean(latches[rule.out])) && bOn : aOn || Boolean(latches[rule.out]);
              latches[rule.out] = nextL;
              val = nextL;
            } else if (rule.mode === 'ton') {
              const delay = rule.delaySec ?? 3;
              if (aOn) {
                if (n === 0 && dtSec > 0) {
                  timers[rule.out] = Math.min(delay, (timers[rule.out] ?? 0) + dtSec);
                }
                val = (timers[rule.out] ?? 0) >= delay;
              } else {
                timers[rule.out] = 0;
                val = false;
              }
            }
            dqBits[rule.out] = val;
          });

          PLC_DQ_BITS.forEach((qBit) => {
            if (o.on && cfg.forceQ?.[qBit] !== undefined) {
              dqBits[qBit] = Boolean(cfg.forceQ[qBit]);
            }
          });

          let aqV = 0;
          if (o.on && cfg.sbInserted !== false) {
            if (cfg.forceAqVolts !== null && cfg.forceAqVolts !== undefined) {
              aqV = Math.max(0, Math.min(10, cfg.forceAqVolts));
            } else if (plcRun) {
              if (cfg.aqMode === 'step' && cfg.aqSteps?.length) {
                let chosen = 0;
                cfg.aqSteps.forEach((st) => {
                  if (diBits[st.input]) chosen = st.volts;
                });
                aqV = Math.max(0, Math.min(10, chosen));
              } else {
                aqV = Math.max(0, Math.min(10, cfg.aqVolts));
              }
            }
          }

          c.s.plcTimers = timers;
          c.s.plcLatches = latches;
          c.s.plcQBits = dqBits;
          c.s.plcAqVolts = aqV;
          c.s.q0 = Boolean(dqBits['Q0.0']);
          c.s.q1 = Boolean(dqBits['Q0.1']);
          o.dqBits = dqBits;
          o.aqVolts = aqV;
        }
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

        // SB 1232 AQ 0-10V Analog Speed Bus (p_plc:AQ0 & 2M -> p_inv:2 & 5)
        let ainVolts: number | null = null;
        const ai2Root = f(`${c.i}:2`);
        const ai5Root = f(`${c.i}:5`);
        const srcPlc = devices.find(
          (pd) =>
            pd.k === 'p_plc' &&
            f(`${pd.i}:AQ0`) === ai2Root &&
            (f(`${pd.i}:2M`) === ai5Root || at(`${pd.i}:2M`) === 'M'),
        );
        if (srcPlc) {
          ainVolts = out[srcPlc.i]?.aqVolts ?? 0;
        }
        o.invAinVolts = ainVolts;

        o.run = Boolean(o.on && !o.fault && at(`${c.i}:8`) === 'P');
        const targetHz = ainVolts !== null ? Math.round((ainVolts / 10) * 50 * 10) / 10 : 50;
        o.hz = o.run ? targetHz : 0;
        o.noload = Boolean(
          o.run && !['U', 'V', 'W'].some((t) => state.w.some((w) => w.includes(`${c.i}:${t}`))),
        );
      }
    });

    live = {};
    state.w.forEach((w) => {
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
        nodeVolt[`${c.i}:AQ0`] = `${out[c.i].aqVolts!.toFixed(1)}V AQ`;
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

  if (short) {
    devices.forEach((c) => {
      c.s.k = false;
      c.s.q0 = false;
      c.s.q1 = false;
      c.s.timed = false;
      c.s.plcTimers = {};
      c.s.plcLatches = {};
      c.s.plcQBits = {};
      c.s.plcAqVolts = 0;
      out[c.i] = {};
    });
  }

  return {
    ...state,
    c: devices,
    out,
    short,
    buzz: !short && !stable,
    live: short ? {} : live,
    nodeVolt: short ? {} : nodeVolt,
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
        on: c.s.on,
        p: c.s.p,
        trip: c.s.trip,
        delay: c.s.delay,
        plc: c.s.plc,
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
      s?: { label?: string; on?: boolean; p?: boolean; trip?: boolean; delay?: number; plc?: WorkshopPlcConfig };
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
        on: Boolean(item.s?.on),
        p: Boolean(item.s?.p) && !WORKSHOP_CATALOG[mapped].hold,
        trip: Boolean(item.s?.trip),
        delay: item.s?.delay,
        plc: item.s?.plc && Array.isArray(item.s.plc.rules) ? item.s.plc : undefined,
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
    .map((item): WorkshopWire => [
      remapRef(item[0]),
      remapRef(item[1]),
      typeof item[2] === 'string' && /^#[0-9a-f]{6}$/i.test(item[2]) ? item[2] : undefined,
      typeof item[3] === 'string' ? item[3].slice(0, 12) : undefined,
    ])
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
    msg: '',
  };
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
  const Rs = cList.map((c) => [c.x, c.y, c.x + WORKSHOP_CATALOG[c.k].w, c.y + WORKSHOP_CATALOG[c.k].h, c.i] as const);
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
  const Mx = Math.max(...cList.map((c) => c.x + WORKSHOP_CATALOG[c.k].w));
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

export function buildPreset(key: 'inv' | 'car' | 'pan'): {
  c: WorkshopDevice[];
  w: WorkshopWire[];
  pan: boolean;
} {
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
      ['p_psu', 2230, 520, 'G-1'],
      ['p_sk', 0, 1290, 'SK-1'],
    ];
    const keys = ['x1', 'inv', 'f1', 'f2', 'k1', 'r1', 'r2', 'r3', 'r4', 'plc', 'psu', 'sk'];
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
      const devIdx = keys.indexOf(devKey);
      return `${devIdx + 1}:${t.slice(j + 1)}`;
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

  const list: Array<[DeviceType, number, number]> =
    key === 'inv'
      ? [
          ['src', 40, 20],
          ['q1', 80, 150],
          ['sw', 250, 170],
          ['p_inv', 40, 350],
          ['mot', 360, 1040],
        ]
      : [
          ['src', 20, 0],
          ['q1', 20, 130],
          ['p_psu', 210, 30],
          ['es', 360, 130],
          ['stp', 490, 130],
          ['go', 620, 130],
          ['p_k1', 360, 370],
          ['p_r', 610, 370],
          ['sw', 750, 130],
          ['p_inv', 20, 370],
          ['mot', 85, 1080],
          ['hg', 380, 720],
          ['bk', 520, 720],
        ];

  const wiresStr =
    key === 'inv'
      ? '1.L1>2.1 1.N>2.3 2.2>4.L1 2.4>4.L2 4.13>3.3 3.4>4.8 4.14>4.12 4.U>5.U 4.V>5.V 4.W>5.W'
      : '1.L1>2.1 1.N>2.3 2.2>3.L 2.4>3.N 3.+V>4.1 4.2>5.1 5.2>6.3 6.4>7.A1 5.2>7.13 7.14>7.A1 7.A2>3.-V 2.2>7.L1 7.T1>10.L1 2.4>10.L2 7.14>9.3 9.4>8.A1 8.A2>3.-V 8.11>10.13 8.14>10.8 10.U>11.U 10.V>11.V 10.W>11.W 7.14>12.X1 12.X2>3.-V 9.4>13.+ 13.−>3.-V';

  const c: WorkshopDevice[] = list.map((a, idx) => ({
    i: idx + 1,
    k: a[0],
    x: a[1],
    y: a[2],
    s: {},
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
