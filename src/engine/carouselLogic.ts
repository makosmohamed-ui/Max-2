import { plcFaceSvg } from '../data/plcFaceSvg';
import {
  CUTL,
  isCuttableWire,
  PKIND,
  PLCD,
  PNM,
  PWL_CACHE,
} from '../data/panelData';
import type {
  DerivedState,
  DiagTuple,
  InfoMeta,
  InverterParams,
  InverterState,
  PanelWire,
  SimState,
  SimViewId,
} from '../types/sim';

export const ADMIN_PASSWORD = '1234';

/** Inverse Task Time (MIN) <-> Speed (%) mapping: 0.50 MIN = 100% (10V/50Hz), 5.00 MIN = 10% (1V/5Hz) */
export const TASK_TIME_MIN = 0.5;
export const TASK_TIME_MAX = 5.0;

export function taskTimeFromSpeed(spd: number): number {
  const clamped = Math.min(100, Math.max(10, spd));
  return Number(((110 - clamped) * 0.05).toFixed(2));
}

export function speedFromTaskTime(taskMin: number): number {
  const clamped = Math.min(TASK_TIME_MAX, Math.max(TASK_TIME_MIN, taskMin));
  return Math.min(100, Math.max(10, Math.round(110 - clamped / 0.05)));
}

export const IVF: InverterParams = {
  P0700: 1,
  P1000: 1,
  P1080: 0,
  P1082: 50,
  P1120: 10,
  P1121: 10,
  P0970: 0,
};

export const IVL: Array<[keyof InverterParams, number, number]> = [
  ['P0700', 0, 5],
  ['P1000', 0, 77],
  ['P1080', 0, 550],
  ['P1082', 0, 550],
  ['P1120', 0, 650],
  ['P1121', 0, 650],
  ['P0970', 0, 1],
];

export const IV_PARAM_INFO: Record<keyof InverterParams, { name: string; hint: string }> = {
  P0700: { name: 'مصدر أمر التشغيل', hint: '1 = أزرار الإنفرتر (I/O) · 2 = أطراف التحكم (R2)' },
  P1000: { name: 'مصدر السرعة', hint: '1 = أسهم الإنفرتر (▲▼) · 2 = إشارة PLC (AI1)' },
  P1080: { name: 'أقل تردد (Min Hz)', hint: 'الحد الأدنى لسرعة الموتور بالهرتز' },
  P1082: { name: 'أقصى تردد (Max Hz)', hint: 'الحد الأقصى لسرعة الموتور بالهرتز (الافتراضي 50)' },
  P1120: { name: 'زمن التسارع (ث)', hint: 'الوقت للوصول من 0 لأقصى تردد' },
  P1121: { name: 'زمن التباطؤ (ث)', hint: 'الوقت للوقوف من أقصى تردد لـ 0' },
  P0970: { name: 'ضبط المصنع', hint: 'خليه 1 ودوس OK لإرجاع إعدادات المصنع' },
};

export function createInitialInverterState(): InverterState {
  return {
    P: { ...IVF, P0700: 2, P1000: 2 },
    hz: 0,
    hand: false,
    bop: false,
    mop: 5,
    menu: 'disp',
    di: 0,
    pi: 0,
    edit: false,
    eb: 0,
    ot: 0,
  };
}

export function createInitialSimState(initialView: SimViewId = 'line'): SimState {
  return {
    view: initialView,
    main: false,
    f1: true,
    f2: true,
    es: false,
    k: false,
    req: false,
    start: 0,
    stopb: 0,
    lim: false,
    liml: false,
    limr: false,
    hot: false,
    sts: Array.from({ length: 16 }, () => ({ p: 1, es: false })),
    n: 1,
    open: false,
    spd: 50,
    pos: 0,
    mot: 0,
    t: 0,
    count: 0,
    bell: 0,
    f: '',
    hidden: false,
    down: '',
    selectedWire: null,
    hmi: 0,
    tgt: 89,
    hs: 'home',
    kp: null,
    adm: false,
    pwBad: false,
    hlp: 0,
    stt: Array(16).fill(0),
    paused: false,
    cut: {},
    iv: createInitialInverterState(),
    panel: {
      f1Open: false,
      f2Open: false,
      rPulled: { r1: false, r2: false, r3: false, r4: false },
      rForce: { r1: 'auto', r2: 'auto', r3: 'auto', r4: 'auto' },
      kForce: false,
      kCoverOpen: false,
      psuOff: false,
      psuAdjOpen: false,
      psuVolts: 24.0,
      invCoverOpen: false,
      plcStop: false,
      plcDoorsOpen: true,
      plcMcRemoved: false,
      plcSbRemoved: false,
      plcForceDi: {},
      plcForceDq: {},
      plcForceAqMv: null,
      plugOut: false,
      swOff: false,
      swPortsOpen: false,
      swPowerOut: false,
      pcOff: false,
      pcPortsOpen: false,
      adpDcOut: false,
      c13Out: false,
      dpOut: false,
      eth1Out: false,
      eth2Out: false,
      eth3Out: false,
    },
    showProbes: false,
    showDuctCovers: false,
    showCables: true,
    showDoorBack: true,
  };
}

export const LP = 2 * 760 + 2 * Math.PI * 105;

export function limHit(pos: number): boolean {
  for (let i = 0; i < 12; i++) {
    const a = ((((pos + i / 12) % 1) + 1) % 1) * LP;
    if (a < 760 && Math.abs(a - 370) <= 71) return true;
  }
  return false;
}

export function ct(s: SimState, l: string): boolean {
  if (!s.cut) return false;
  return PWL_CACHE.some((w) => Boolean(s.cut[w.id]) && w.label === l);
}

export function loadOpen(s: SimState): boolean {
  return ct(s, 'U') || ct(s, 'V') || ct(s, 'W');
}

const isCutBetween = (s: SimState, epA: string, epB: string): boolean =>
  Boolean(
    s.cut &&
      PWL_CACHE.some(
        (w) => Boolean(s.cut[w.id]) && ((w.a === epA && w.b === epB) || (w.a === epB && w.b === epA)),
      ),
  );

export function cmn(s: SimState, t: string): boolean {
  if (t === '1L') return !isCutBetween(s, 'x1.+24#4', 'plc.1L');
  if (t === '2L') return !isCutBetween(s, 'x1.+24#4', 'plc.1L') && !isCutBetween(s, 'plc.1L', 'plc.2L');
  return !(
    s.cut &&
    PWL_CACHE.some((w) => Boolean(s.cut[w.id]) && (w.a === `plc.${t}` || w.b === `plc.${t}`))
  );
}

/** Whether station box i (0..15) receives +24V on wire 6 along its side's daisy chain. */
export function stHas24(s: SimState, i: number): boolean {
  if (s.f !== 'st24') return true;
  const idx = s.stFault ?? 2;
  const sameSide = (i < 8) === (idx < 8);
  return !(sameSide && i >= idx);
}

/** Signal that actually leaves a station box's NO contacts / yellow PCB to the PLC and display. */
export function stPlcSig(
  s: SimState,
  i: number,
): { es: boolean; help: boolean; stop: boolean; any: boolean } {
  const q = s.sts[i];
  if (!q) return { es: false, help: false, stop: false, any: false };
  const idx = s.stFault ?? 2;
  const no24 = !stHas24(s, i);
  const cutStop = s.f === 'ststop' && i === idx;
  const es = Boolean(q.es && !no24);
  const help = Boolean(q.p === 0 && !no24);
  const stop = Boolean(q.p === 2 && !no24 && !cutStop);
  return { es, help, stop, any: es || help || stop };
}

export function derive(s: SimState): DerivedState {
  const p = s.panel;
  const f = s.f;
  const main = s.main;
  const f1 = s.f1 && !p.f1Open && f !== 'f1';
  const f2 = s.f2 && !p.f2Open && f !== 'f2';
  const psu = main && !p.psuOff && f !== 'psu';
  const v = psu && f2;

  // PLC 24V power & 0V reference commons (real wire continuity)
  const plcPlusOk = !isCutBetween(s, 'x1.+24#3', 'plc.L+');
  const plcMinusOk = !isCutBetween(s, 'x1.024#2', 'plc.M');
  const plcPow = v && plcPlusOk && plcMinusOk;
  const plcFault = plcPow && p.plcMcRemoved;
  const plcRun = plcPow && !p.plcStop && !p.plcMcRemoved;
  const di1MOk = plcMinusOk && !isCutBetween(s, 'plc.M', 'plc.1M');
  const sm1MOk = !isCutBetween(s, 'x1.024#2', 'plc.SM_1M');
  const sm2MOk = sm1MOk && !isCutBetween(s, 'plc.SM_1M', 'plc.SM_2M');
  const sm3MOk = !isCutBetween(s, 'x1.024#3', 'plc.SM_3M');
  const sm4MOk = sm3MOk && !isCutBetween(s, 'plc.SM_3M', 'plc.SM_4M');

  const L = s.sts.slice(0, 8);
  const Rr = s.sts.slice(8);
  const esl = L.some((x) => x.es);
  const esr = Rr.some((x) => x.es);
  const eslPlc = L.some((_, i) => stPlcSig(s, i).es);
  const esrPlc = Rr.some((_, i) => stPlcSig(s, i + 8).es);
  const lim = s.liml || s.limr || f === 'lim';

  // Hardwired 24V safety chain & K1 contactor latch
  const wire11Cut = isCutBetween(s, 'x1.11', 'door') || isCutBetween(s, 'x1.11', 'rope2');
  const wire12Cut = isCutBetween(s, 'x1.12', 'rope1') || isCutBetween(s, 'x1.12', 'rope2');
  const wire13SafetyCut = isCutBetween(s, 'x1.13', 'rope1') || isCutBetween(s, 'x1.13#2', 'esL');
  const wire14SafetyCut = isCutBetween(s, 'x1.14', 'esL') || isCutBetween(s, 'x1.14#2', 'esR');
  const esR24Cut = isCutBetween(s, 'x1.+24#2', 'esR');
  const wire10Cut = isCutBetween(s, 'k1.13', 'door');
  const startWireCut = isCutBetween(s, 'k1.A1', 'door');
  const k1A2Ok = !isCutBetween(s, 'x1.024#3', 'k1.A2');
  const latchJumperCut = isCutBetween(s, 'k1.14', 'k1.A1') || f === 'k1latch';
  const chainOk =
    v &&
    !esr &&
    !esl &&
    !lim &&
    !s.es &&
    !wire11Cut &&
    !wire12Cut &&
    !wire13SafetyCut &&
    !wire14SafetyCut &&
    !esR24Cut &&
    !wire10Cut &&
    k1A2Ok;
  const kCoil = chainOk && !startWireCut && (s.start > 0 || (s.k && !latchJumperCut));
  const k = kCoil || p.kForce;
  const inv = main && f1 && k && !ct(s, 'L1.1') && !ct(s, 'L1.2');
  const invok = inv && f !== 'inv';

  // Field signals arriving at X1 before PLC input wires
  const stL24Ok = !isCutBetween(s, 'x1.+24#6', 'stL');
  const hl = stL24Ok && L.some((_, i) => stPlcSig(s, i).help);
  const hr = Rr.some((_, i) => stPlcSig(s, i + 8).help);
  const sl = stL24Ok && L.some((_, i) => stPlcSig(s, i).stop);
  const sr = Rr.some((_, i) => stPlcSig(s, i + 8).stop);
  const motorHot = s.hot || f === 'hot';

  const diPath = (plcTerm: string, x1Target?: string) =>
    !isCutBetween(s, `plc.${plcTerm}`, `x1.${plcTerm}`) &&
    (!x1Target || !isCutBetween(s, `x1.${plcTerm}`, x1Target));

  // CPU 1215C Digital Inputs %I0.0 .. %I1.0 (require PLC power, 1M common, and intact wiring)
  const rawIns = [
    plcPow && di1MOk && k && !isCutBetween(s, 'x1.+24#2', 'k1.L2') && !isCutBetween(s, 'k1.T2', 'plc.I0.0'),
    plcPow && di1MOk && motorHot && !isCutBetween(s, 'x1.+24', 'therm') && diPath('I0.1', 'therm'),
    plcPow && di1MOk && f !== 'cnt' && limHit(s.pos) && !isCutBetween(s, 'x1.+24', 'cnt') && diPath('I0.2', 'cnt'),
    plcPow && di1MOk && hl && diPath('I0.3', 'stL'),
    plcPow && di1MOk && sl && diPath('I0.4', 'stL'),
    plcPow && di1MOk && stL24Ok && eslPlc && diPath('I0.5', 'stL'),
    plcPow && di1MOk && hr && diPath('I0.6', 'stR'),
    plcPow && di1MOk && sr && diPath('I0.7', 'stR'),
    plcPow && di1MOk && esrPlc && diPath('I1.0', 'stR'),
  ];
  const ins = rawIns.map((val, idx) =>
    plcPow && p.plcForceDi[idx] !== undefined ? Boolean(p.plcForceDi[idx]) : val,
  );

  // SM 1221 Expansion Digital Inputs %I2.0..%I2.7 (ST1-8) and %I3.0..%I3.7 (ST9-16)
  const smIns = s.sts.map((_, i) => {
    const term = i < 8 ? `I2.${i}` : `I3.${i - 8}`;
    const grpOk = i < 4 ? sm1MOk : i < 8 ? sm2MOk : i < 12 ? sm3MOk : sm4MOk;
    const sideOk = i < 8 ? stL24Ok : true;
    const target = i < 8 ? 'stL' : 'stR';
    return Boolean(plcPow && grpOk && sideOk && stPlcSig(s, i).any && diPath(term, target));
  });

  const relayContact = (coil: boolean, rk: 'r1' | 'r2' | 'r3' | 'r4') => {
    if (p.rPulled[rk]) return false;
    if (p.rForce[rk] === 'on') return true;
    if (p.rForce[rk] === 'off') return false;
    return coil;
  };

  const fDq = (idx: number, autoVal: boolean) =>
    plcPow && p.plcForceDq[idx] !== undefined ? Boolean(p.plcForceDq[idx]) : autoVal;

  // ==================== PLC OB1 LADDER EXECUTION (Exact match to Main [OB1]) ====================
  const pulse = Math.floor(s.t / 500) % 2 === 0; // %M0.5 (1Hz Clock)

  // Network 1: Always ON -> %Q0.0 (R1 PC Power)
  const q0 = fDq(0, plcRun && cmn(s, '1L'));

  // Network 2: (%I0.3 OR %I0.6) -> TON T1_HELP (PT = 5s)
  const helpIn = ins[3] || ins[6];
  const hs = plcRun && helpIn && (s.hlp || 0) >= 5000;

  // Network 3: %I0.0 & NOT %I0.1 & NOT %I0.4 & NOT %I0.7 & NOT T1_HELP.Q -> %Q0.1 (R2 Inverter Run)
  const q1 = fDq(1, plcRun && cmn(s, '1L') && ins[0] && !ins[1] && !ins[4] && !ins[7] && !hs);

  // Network 4: LIMIT(0.5..5.0) -> NORM_X -> SCALE_X(27648..2765) -> %QW80 (AQ0 1..10V)
  const aqVolts =
    !plcPow || p.plcSbRemoved
      ? 0
      : p.plcForceAqMv !== null
        ? Math.max(0, Math.min(10, p.plcForceAqMv / 1000))
        : plcRun
          ? Math.max(0, Math.min(10, +(s.spd / 10).toFixed(2)))
          : 0;
  const aqRaw = Math.round((aqVolts / 10) * 27648);

  // Network 6: (NOT %I0.0 OR %I0.1 OR %I0.5 OR %I1.0) & %M0.5 -> %Q0.2 (Red Tower Light)
  const redFault = !ins[0] || ins[1] || ins[5] || ins[8];
  const q2 = fDq(2, plcRun && cmn(s, '1L') && redFault && pulse);

  // Network 7: %Q0.1 & NOT %I0.3 & NOT %I0.6 -> %Q0.3 (Green Tower Light)
  const q3 = fDq(3, plcRun && cmn(s, '1L') && q1 && !ins[3] && !ins[6]);

  // Network 8: (%I0.3|%I0.6|%I0.4|%I0.7) & %I0.0 & NOT %I0.1 & NOT %I0.5 & NOT %I1.0 & %M0.5 -> %Q0.4 (Yellow Tower Light)
  const anyWarnIn = ins[3] || ins[6] || ins[4] || ins[7];
  const q4 = fDq(4, plcRun && cmn(s, '1L') && anyWarnIn && !redFault && pulse);

  // Network 9: (%I0.6|%I0.7|%I1.0) & %M0.5 -> %Q0.5 (R3 Right) | (%I0.3|%I0.4|%I0.5) & %M0.5 -> %Q0.6 (R4 Left)
  const q5 = fDq(5, plcRun && cmn(s, '2L') && (ins[6] || ins[7] || ins[8]) && pulse);
  const q6 = fDq(6, plcRun && cmn(s, '2L') && (ins[3] || ins[4] || ins[5]) && pulse);

  // Network 10: (%Q0.1 P-edge OR N-edge) -> TP T2_BELL (3s) -> %Q0.7 (Buzzer)
  const q7 = fDq(7, plcRun && cmn(s, '2L') && s.bell > 0);
  // ==============================================================================================

  // Physical Relay Coils R1..R4 (require PLC output wire + 024V A2 daisy-chain continuity)
  const r1A2Ok = !isCutBetween(s, 'x1.024#4', 'r1.A2');
  const r2A2Ok = r1A2Ok && !isCutBetween(s, 'r1.A2', 'r2.A2');
  const r3A2Ok = r2A2Ok && !isCutBetween(s, 'r2.A2', 'r3.A2');
  const r4A2Ok = r3A2Ok && !isCutBetween(s, 'r3.A2', 'r4.A2');

  const rCoils = {
    r1: q0 && !isCutBetween(s, 'plc.Q0.0', 'r1.A1') && r1A2Ok,
    r2: q1 && f !== 'rel' && !isCutBetween(s, 'plc.Q0.1', 'r2.A1') && r2A2Ok,
    r3: q5 && f !== 'r3' && !isCutBetween(s, 'plc.Q0.5', 'r3.A1') && r3A2Ok,
    r4: q6 && !isCutBetween(s, 'plc.Q0.6', 'r4.A1') && r4A2Ok,
  };

  const r1 = relayContact(rCoils.r1, 'r1');
  const r2 = relayContact(rCoils.r2, 'r2');
  const r3 = relayContact(rCoils.r3, 'r3');
  const r4 = relayContact(rCoils.r4, 'r4');

  const run =
    invok &&
    (s.iv.hand || s.iv.P.P0700 === 1
      ? s.iv.bop
      : r2 && !isCutBetween(s, 'r2.11', 'inv.8') && !isCutBetween(s, 'r2.14', 'inv.13'));
  const move = s.iv.hz > 0.3 && !loadOpen(s);
  const help = plcRun && helpIn;

  // Physical Signal Tower & Side Lamps (require intact output & 024V common wires)
  const tower024Ok = !isCutBetween(s, 'x1.024#5', 'tower');
  const red = q2 && tower024Ok && !isCutBetween(s, 'plc.Q0.2', 'x1.Q0.2') && !isCutBetween(s, 'x1.Q0.2', 'tower');
  const grn = q3 && tower024Ok && !isCutBetween(s, 'plc.Q0.3', 'x1.Q0.3') && !isCutBetween(s, 'x1.Q0.3', 'tower');
  const yel = q4 && tower024Ok && !isCutBetween(s, 'plc.Q0.4', 'x1.Q0.4') && !isCutBetween(s, 'x1.Q0.4', 'tower');
  const bell = q7 && tower024Ok && !isCutBetween(s, 'plc.Q0.7', 'x1.Q0.7') && !isCutBetween(s, 'x1.Q0.7', 'tower');

  const r3ComOk = !isCutBetween(s, 'x1.024#5', 'r3.11');
  const r4ComOk = r3ComOk && !isCutBetween(s, 'r3.11', 'r4.11');
  const right = r3 && r3ComOk && !isCutBetween(s, 'r3.14', 'x1.23');
  const left = r4 && r4ComOk && !isCutBetween(s, 'r4.14', 'x1.24');

  const swPow = v && !p.swOff && !p.swPowerOut;
  const adpPow =
    main &&
    r1 &&
    !isCutBetween(s, 'x1.L1#2', 'r1.11') &&
    !isCutBetween(s, 'r1.14', 'sk.L') &&
    !isCutBetween(s, 'x1.N1#3', 'sk.N') &&
    !p.plugOut &&
    !p.c13Out;
  const pcPow = adpPow && !p.adpDcOut && !p.pcOff;
  const hmiPow = v && !isCutBetween(s, 'x1.+24#4', 'door') && !isCutBetween(s, 'x1.024#2', 'door');
  const pcLink = swPow && pcPow && !p.eth1Out;
  const plcLink = swPow && plcPow && !p.eth2Out;
  const hmiLink = swPow && hmiPow && !p.eth3Out;

  return {
    hs,
    cd: Math.max(0, Math.ceil((5000 - (s.hlp || 0)) / 1000)),
    main,
    f1,
    f2,
    psu,
    v,
    plcPow,
    plcRun,
    plcFault,
    esl,
    esr,
    lim,
    chainOk,
    k,
    inv,
    invok,
    hl,
    hr,
    sl,
    sr,
    q1,
    r1,
    r2,
    r3,
    r4,
    rCoils,
    swPow,
    adpPow,
    pcPow,
    pcLink,
    plcLink,
    hmiLink,
    run,
    move,
    help,
    red,
    grn,
    yel,
    left,
    right,
    bell,
    hm: ins[3],
    ins,
    smIns,
    qs: [q0, q1, q2, q3, q4, q5, q6, q7],
    aqVolts,
    aqRaw,
  };
}

export function ivTarget(s: SimState, d: DerivedState): number {
  const v = s.iv;
  if (!d.run) return 0;
  let t =
    v.hand || v.P.P1000 === 1
      ? v.mop
      : ct(s, '2') || ct(s, '5')
        ? 0
        : (d.aqVolts / 10) * v.P.P1082;
  t = Math.min(t, v.P.P1082);
  if (t < v.P.P1080) t = v.P.P1080;
  return t;
}

export function ivStep(s: SimState, t: number, d: DerivedState): void {
  const v = s.iv;
  if (!d.inv || s.f === 'inv') {
    v.hz = 0;
    if (!d.inv) v.bop = false;
    return;
  }
  const mx = v.P.P1082 || 50;
  const tg = ivTarget(s, d);
  const up = tg > v.hz;
  const rt = up ? v.P.P1120 : v.P.P1121;
  if (!rt) {
    v.hz = tg;
    return;
  }
  const dz = ((mx / rt) * t) / 1000;
  v.hz = up ? Math.min(tg, v.hz + dz) : Math.max(tg, v.hz - dz);
}

export function ivKey(s: SimState, k: string): void {
  const v = s.iv;
  const d = derive(s);
  const now = Date.now();
  if (!d.inv || s.f === 'inv') return;
  const manual = v.hand || v.P.P0700 === 1;
  if (k === 'ihand') {
    v.hand = !v.hand;
    v.bop = false;
    return;
  }
  if (k === 'ii') {
    if (manual) v.bop = true;
    return;
  }
  if (k === 'io') {
    if (manual) {
      v.bop = false;
      if (now - v.ot < 2000) v.hz = 0;
    }
    v.ot = now;
    return;
  }
  if (k === 'im') {
    if (v.edit) {
      v.P[IVL[v.pi][0]] = v.eb;
      v.edit = false;
      return;
    }
    v.menu = v.menu === 'disp' ? 'par' : 'disp';
    return;
  }
  if (k === 'iok') {
    if (v.menu === 'disp') {
      v.di = (v.di + 1) % 5;
    } else if (v.menu === 'par') {
      const p = IVL[v.pi][0];
      if (v.edit && p === 'P0970' && v.P.P0970 === 1) {
        Object.assign(v.P, IVF);
        v.P.P0970 = 0;
      }
      if (!v.edit) v.eb = v.P[p];
      v.edit = !v.edit;
    }
    return;
  }
  const dir = k === 'up' ? 1 : -1;
  if (v.menu === 'disp') {
    if (v.hand || v.P.P1000 === 1) {
      v.mop = Math.max(0, Math.min(v.P.P1082, +(v.mop + dir * 0.5).toFixed(2)));
    }
    return;
  }
  if (!v.edit) {
    v.pi = (v.pi + dir + IVL.length) % IVL.length;
  } else {
    const [p, lo, hi] = IVL[v.pi];
    v.P[p] = Math.max(lo, Math.min(hi, v.P[p] + dir));
  }
}

export function ivLcd(s: SimState, d: DerivedState): string {
  const v = s.iv;
  if (!d.inv) return '';
  const bl = Math.floor(Date.now() / 500) % 2;
  const f = s.f === 'inv';
  let t = '';
  let u = '';
  if (f) {
    t = bl ? 'F1' : '';
  } else if (d.run && loadOpen(s)) {
    t = bl ? 'A922' : '';
  } else if (v.menu === 'par') {
    const p = IVL[v.pi][0];
    t = v.edit ? String(v.P[p]) : p;
  } else {
    const hz = v.hz;
    const a = hz > 0 ? 1.1 + hz * 0.045 : 0;
    const vals = [
      hz.toFixed(2),
      String(Math.round((hz / 50) * 230)),
      a.toFixed(2),
      '325',
      ivTarget(s, d).toFixed(2),
    ];
    const units = ['Hz', 'V', 'A', 'V', 'Hz'];
    t = vals[v.di];
    u = units[v.di];
    if (v.di === 4 && !bl) t = '';
  }
  const ic = (x: number, c: string, on: boolean) =>
    `<text x="${x}" y="181" style="font:700 9px sans-serif;fill:#1d241b;opacity:${on ? 1 : 0.12}">${c}</text>`;
  const parCode = v.menu === 'par' ? IVL[v.pi][0] : '';
  const ledColor = f ? (Math.floor(Date.now() / 250) % 2 ? '#ef4444' : '#3b0a0a') : '#22c55e';
  return (
    `<rect x="240" y="173" width="7" height="7" fill="${ledColor}"/>` +
    `<rect x="66" y="170.5" width="148.7" height="60.4" fill="#b9c7a4"/>` +
    ic(72, '⊗', f) +
    ic(88, '▲', false) +
    ic(104, '◐', d.run || v.hz > 0) +
    ic(120, '↺', false) +
    ic(136, '✋', v.hand) +
    (v.menu === 'par'
      ? `<text x="150" y="181" style="font:800 8px monospace;fill:#1d241b;direction:ltr">${v.edit ? `${parCode} EDIT` : 'PARAM'}</text>`
      : v.hand
        ? `<text x="150" y="181" style="font:800 8px monospace;fill:#1d241b;direction:ltr">HAND</text>`
        : '') +
    `<text x="205" y="214" style="text-anchor:end;direction:ltr;font:700 33px monospace;fill:#1d241b">${t}</text>` +
    `<text x="205" y="226" style="text-anchor:end;font:700 9px sans-serif;fill:#1d241b">${v.menu === 'par' ? (v.edit ? '▲▼ · OK' : 'OK EDIT') : u}</text>`
  );
}

export const stNums = (s: SimState, fn: (st: { p: number; es: boolean }) => boolean): string =>
  s.sts
    .map((x, i) => (fn(x) ? i + 1 : 0))
    .filter(Boolean)
    .join(' و ');

export function diag(s: SimState, d: DerivedState): DiagTuple {
  const f = s.f;
  if (!s.main) return ['warn', 'اللوحة مفصولة. لف مفتاح الفصل الأحمر على باب اللوحة.', 'door', 'main'];
  if (s.panel.psuOff) return ['bad', 'الباور سبلاي G-1 مطفي من وضع الاختبار. اضغط عليه ضغطة لتشغيله.', 'panel', 'psu'];
  if (f === 'psu') return ['bad', 'مفيش 24 فولت: لمبة DC OK على الباور سبلاي طافية.', 'panel', 'psu'];
  if (s.panel.f2Open) return ['bad', 'حامل فيوز F2 مفتوح. اقفله بضغطتين عشان توصل 24V.', 'panel', 'f2'];
  if (!d.f2) return ['bad', 'مفيش 24 فولت بعد الباور سبلاي: فيوز F2 فاصل.', 'panel', 'f2'];
  if (!d.plcPow) return ['bad', 'الـ PLC فاصل كهرباء: افحص سلك تغذية +24 (L+) أو 024 (M) عند الـ PLC.', 'panel', 'plc'];
  if (s.panel.plcMcRemoved) return ['bad', 'كارت الميموري MC منزوع من الـ PLC (X50) — ركّبه من شاشة الـ PLC لتشغيل البرنامج.', 'panel', 'plc'];
  if (s.panel.plcStop) return ['warn', 'الـ PLC في وضع STOP. اضغط على الـ PLC لتحويله إلى RUN.', 'panel', 'plc'];
  const e = stNums(s, (x) => x.es);
  if (e) {
    return ['bad', `طوارئ مضغوطة في ستيشن ${e}. فكّها.`, 'line', `st${s.sts.findIndex((x) => x.es) + 1}`];
  }
  if (s.es) return ['bad', 'طوارئ باب اللوحة مضغوطة. فكّها.', 'door', 'es'];
  if (s.liml) {
    return ['bad', 'حبل الشمال مشدود (طوارئ). رجّع الحبل وفكّ السويتش بالزرار اللي فوقه.', 'line', 'liml'];
  }
  if (s.limr) {
    return ['bad', 'حبل اليمين مشدود (طوارئ). رجّع الحبل وفكّ السويتش بالزرار اللي فوقه.', 'line', 'limr'];
  }
  if (f === 'lim') {
    return ['bad', 'سلسلة الأمان مقطوعة عند سويتش الحبل، مع إن الحبل مش مشدود.', 'line', 'liml'];
  }
  if (!d.k && f === 'k1latch') {
    return ['bad', 'لاتش الكونتاكتور K1 فاصل: لما تدوس ستارت يلقط وأول ما تشيل إيدك يفصل (افحص 13-14 وكوبري 14→A1).', 'panel', 'k1'];
  }
  if (!d.k) return ['warn', 'جاهز: دوس الزرار الأخضر على الباب.', 'door', 'start'];
  if (!d.ins[0]) {
    return ['bad', 'الكونتاكتور K1 ساحب لكن مدخل I0.0 طافي على الـ PLC (افحص سلك I0.0 أو مشترك المداخل 1M).', 'panel', 'plc'];
  }
  if (s.panel.f1Open) return ['bad', 'حامل فيوز F1 مفتوح. اقفله بضغطتين عشان توصل كهربا للإنفرتر.', 'panel', 'f1'];
  if (!d.f1) return ['bad', 'الإنفرتر من غير كهربا: فيوز F1 فاصل.', 'panel', 'f1'];
  if (f === 'inv') return ['bad', 'الإنفرتر عليه عطل. اقرا الكود من شاشته.', 'panel', 'inv'];
  const helpNums = s.sts.map((_, i) => (stPlcSig(s, i).help ? i + 1 : 0)).filter(Boolean);
  const stopNums = s.sts.map((_, i) => (stPlcSig(s, i).stop ? i + 1 : 0)).filter(Boolean);
  if (d.hs) {
    return [
      'warn',
      `الكاروسيل وقف: HELP مفتوح أكتر من 5 ثواني في ستيشن ${helpNums.join(' و ')}. رجّع السلكتور RUN وهيشتغل لوحده.`,
      'line',
      `st${helpNums[0] || 1}`,
    ];
  }
  if (d.help) {
    return [
      'warn',
      `HELP في ستيشن ${helpNums.join(' و ')}: اللمبة بتومض والكاروسيل هيقف بعد ${d.cd} ثانية.`,
      'line',
      `st${helpNums[0] || 1}`,
    ];
  }
  if (d.ins[4] || d.ins[7]) {
    return [
      'warn',
      `الكاروسيل واقف: سلكتور STOP في ستيشن ${stopNums.join(' و ') || 'مفعّل على PLC'}.`,
      'line',
      `st${stopNums[0] || 1}`,
    ];
  }
  if (d.ins[1] && !d.q1) {
    return ['bad', 'حساس حرارة الموتور (I0.1) قافل كأن الموتور سخن فالـ PLC مانع Q0.1.', 'line', 'mot'];
  }
  if (s.panel.rPulled.r2 && d.q1) return ['bad', 'ريليه R2 مخلوع من القاعدة! ركّبه بضغطتين.', 'panel', 'r2'];
  if (d.q1 && !d.r2) return ['bad', 'Q0.1 منوّر على الـ PLC بس ريليه R2 ما سحبش (افحص سلك Q0.1 أو 024 عند A2).', 'panel', 'r2'];
  if (d.qs[5] && !d.r3 && !s.panel.rPulled.r3) {
    return ['bad', 'Q0.5 منوّر على الـ PLC بس ريليه R3 ما سحبش ولمبة اليمين طافية.', 'panel', 'r3'];
  }
  if (f === 'cnt' && d.move) {
    return ['bad', 'الكاروسيل بيلف لكن سنسور العدّاد (I0.2) مش باعت إشارة والعدّاد ثابت.', 'line', 'cnt'];
  }
  if (f === 'ststop' && d.run) {
    const fn = (s.stFault ?? 2) + 1;
    return [
      'bad',
      `سلك STOP البرتقالي مفصول جوه علبة ستيشن ${fn}: افتح العلبة وافحص السلك الواصل من سلكتور STOP للبوردة.`,
      'line',
      `st${fn}`,
    ];
  }
  if (f === 'st24' && d.run) {
    const idx = s.stFault ?? 2;
    const fn = idx + 1;
    const last = idx < 8 ? 8 : 16;
    const span = fn < last ? `ستيشن ${fn} لحد ${last}` : `ستيشن ${fn}`;
    return [
      'bad',
      `سلك تغذية +24V (سلك 6) مفصول جوه علبة ستيشن ${fn}: كل العلب من ${span} فاقدة +24V (بس أمان NC لسه بيفصل K1).`,
      'line',
      `st${fn}`,
    ];
  }
  if (d.run && loadOpen(s)) {
    return ['bad', 'الإنفرتر مطلّع أمر تشغيل بس في طرف مقطوع من U/V/W: افحص كابل الموتور وروزيتا X1.', 'panel', 'x1'];
  }
  if (s.iv.hand || s.iv.P.P0700 === 1) {
    return [
      'warn',
      d.run
        ? `الإنفرتر شغّال يدوي (HAND) على ${s.iv.hz.toFixed(1)} Hz — متجاهل إشارة الـ PLC (R2).`
        : 'الإنفرتر في الوضع اليدوي (HAND) — متجاهل إشارة الـ PLC (R2). شغّل من زر I على الإنفرتر أو ارجع AUTO بـ M+OK.',
      'panel',
      'inv',
    ];
  }
  const h = stNums(s, (x) => x.p === 0);
  return [
    '',
    h ? `الكاروسيل شغّال · طلب مساعدة من ستيشن ${h}` : `الكاروسيل شغّال · سرعة ${s.spd}%`,
    '',
    '',
  ];
}

const plcLive = (s: SimState, t: string, d: DerivedState): boolean => {
  const sm1M = d.psu && !isCutBetween(s, 'x1.024#2', 'plc.SM_1M');
  const sm2M = sm1M && !isCutBetween(s, 'plc.SM_1M', 'plc.SM_2M');
  const sm3M = d.psu && !isCutBetween(s, 'x1.024#3', 'plc.SM_3M');
  const sm4M = sm3M && !isCutBetween(s, 'plc.SM_3M', 'plc.SM_4M');
  const map: Record<string, boolean> = {
    'L+': d.v && !isCutBetween(s, 'x1.+24#3', 'plc.L+'),
    M: d.psu && !isCutBetween(s, 'x1.024#2', 'plc.M'),
    '1M': d.psu && !isCutBetween(s, 'x1.024#2', 'plc.M') && !isCutBetween(s, 'plc.M', 'plc.1M'),
    'I0.0': d.ins[0],
    'I0.1': d.ins[1],
    'I0.2': d.ins[2],
    'I0.3': d.ins[3],
    'I0.4': d.ins[4],
    'I0.5': d.ins[5],
    'I0.6': d.ins[6],
    'I0.7': d.ins[7],
    'I1.0': d.ins[8],
    'Q0.0': d.qs[0],
    '1L': d.v && cmn(s, '1L'),
    '2L': d.v && cmn(s, '2L'),
    'Q0.1': d.qs[1],
    'Q0.2': d.qs[2],
    'Q0.3': d.qs[3],
    'Q0.4': d.qs[4],
    'Q0.5': d.qs[5],
    'Q0.6': d.qs[6],
    'Q0.7': d.qs[7],
    AQ0: d.aqVolts > 0.05 && !ct(s, '2') && !ct(s, '5'),
    '2M': d.aqVolts > 0.05 && !ct(s, '2') && !ct(s, '5'),
    SM_1M: sm1M,
    SM_2M: sm2M,
    SM_3M: sm3M,
    SM_4M: sm4M,
  };
  for (let i = 0; i < 8; i++) {
    map[`I2.${i}`] = Boolean(d.smIns[i]);
    map[`I3.${i}`] = Boolean(d.smIns[8 + i]);
  }
  return Boolean(map[t]);
};

export function wlive(s: SimState, w: PanelWire, d: DerivedState): boolean {
  if (s.cut && s.cut[w.id]) return false;
  if (w.st) return w.st(d, s);
  const l = w.label;
  const e = `${w.a} ${w.b}`;
  const m = e.match(/plc\.(\S+)/);
  if (m) return plcLive(s, m[1], d);
  if (l === 'L1.2') return d.inv;
  if (l === 'L1.1') return d.main && d.f1;
  if (l === 'L1.3') return d.main && d.r1;
  if (l === '9') return d.k;
  if (l === '10') return d.v && !d.esr && !d.esl && !d.lim && !s.es && !s.limr && !s.liml;
  if (l === '23') return d.right;
  if (l === '24') return d.left;
  if (l === '8' || l === '13') return d.r2;
  if (l === '14-12') return d.inv;
  if (/^[UVW]$/.test(l)) return d.run;
  if (l === 'L1' || l === 'N1') return d.main;
  if (l === '+24') return /psu\./.test(e) ? d.psu : d.v;
  if (l === '024') return d.psu;
  return false;
}

export const ptxt = (r: string): string => {
  if (r === 'src') return 'مصدر الكهربا (من بره اللوحة)';
  if (r === 'main') return 'المفتاح الرئيسي 1S0 (على الباب)';
  if (r === 'disp') return 'فيشة شاشة العرض (جلاند #1)';
  if (r === 'motor') return 'كابل الموتور (جلاند #3)';
  if (r === 'rope1') return 'حبل الطوارئ الشمال (جلاند #4)';
  if (r === 'rope2') return 'حبل الطوارئ اليمين (جلاند #5)';
  if (r === 'door') return 'ضهر باب اللوحة (طوارئ 2S1.2 / ستارت 2S1.3)';
  if (r === 'esL') return 'طوارئ ستيشنات الشمال (جلاند #10)';
  if (r === 'esR') return 'طوارئ ستيشنات اليمين (جلاند #11)';
  if (r === 'stL') return 'ستيشنات الشمال 1–8 (جلاند #10)';
  if (r === 'stR') return 'ستيشنات اليمين 9–16 (جلاند #11)';
  if (r === 'cnt') return 'حساس العدّاد +24 / I0.2 (جلاند #7)';
  if (r === 'tower') return 'برج الإشارة والجرس 024 / Q0.2–Q0.7 (جلاند #9)';
  if (r === 'therm') return 'حساس حرارة الموتور (جلاند #6)';
  if (r === 'lampR') return 'لمبة الجنب اليمين (جلاند #8)';
  if (r === 'lampL') return 'لمبة الجنب الشمال (جلاند #8)';
  const j = r.indexOf('.');
  if (j < 0) return PNM[r] || r;
  const k = r.slice(0, j);
  const t = r.slice(j + 1).replace(/#\d+$/, '');
  const label = /^r\d$/.test(k) ? `ريليه ${k.toUpperCase()}` : PNM[k] || k;
  const mapped = ({ '2M': '2M', L2: 'L2/N' } as Record<string, string>)[t] || t;
  return `${label} · طرف ${mapped}`;
};

export function panelMeta(s: SimState, k: string, d: DerivedState): InfoMeta | null {
  const m = /^pw(\d+)$/.exec(k);
  if (!m) return null;
  const w = PWL_CACHE.find((x) => x.id === Number(m[1]));
  if (!w) return null;
  const pl = `${w.a} ${w.b}`.match(/plc\.(\S+)/);
  const t = pl && pl[1];
  const ext = w.b === 'src' || w.b === 'main';
  const same = !ext && w.a.split('.')[0] === w.b.split('.')[0];
  let src = w.a;
  let dst = w.b;
  if (ext) {
    src = w.b;
    dst = w.a;
  } else if (t && /^(Q|AQ0)/.test(t)) {
    src = `plc.${t}`;
    dst = w.a === `plc.${t}` ? w.b : w.a;
  } else if (t) {
    dst = `plc.${t}`;
    src = w.a === `plc.${t}` ? w.b : w.a;
  } else if (/psu\.(\+V|-V)/.test(w.a + w.b)) {
    src = /psu\./.test(w.a) ? w.a : w.b;
    dst = src === w.a ? w.b : w.a;
  }
  const typeText = same
    ? `جامبر (وصلة بين طرفين جنب بعض) · ${PKIND[w.col] || ''}`
    : `سلك أسود بترميلة بيضا · ${/^[UVW]$/.test(w.label) ? 'فاز للموتور (3 فاز)' : PKIND[w.col] || 'تحكم'}`;

  return {
    title: `سلك رقم ${w.label}`,
    type: typeText,
    job: (t && PLCD[t]) || w.job || '',
    from: ptxt(src),
    to: ptxt(dst),
    state: s.cut[w.id]
      ? `مفصول حالياً (${CUTL[w.label] || 'تغذية'})`
      : wlive(s, w, d)
        ? 'فيه كهربا دلوقتي'
        : 'مفيش كهربا دلوقتي',
  };
}

export function wireCutSummary(s: SimState, k: string): { wireId: number; isCut: boolean; desc: string } | null {
  const m = /^pw(\d+)$/.exec(k);
  if (!m) return null;
  const id = Number(m[1]);
  const w = PWL_CACHE.find((x) => x.id === id);
  if (!w || !isCuttableWire(w)) return null;
  const pl = `${w.a} ${w.b}`.match(/plc\.(\S+)/);
  const plcDesc = pl ? PLCD[pl[1]] : undefined;
  const isSafety13 = w.label === '13' && (w.b === 'rope1' || w.b === 'esL');
  return {
    wireId: id,
    isCut: Boolean(s.cut[id]),
    desc: (isSafety13 ? w.job : CUTL[w.label]) || plcDesc || w.job || 'سلك تحكم / تغذية',
  };
}

export interface WireTraceSummary {
  key: string;
  title: string;
  type?: string;
  job?: string;
  from: string;
  to: string;
  color: string;
  live: boolean;
  isCut?: boolean;
  canUnplug?: boolean;
  unplugged?: boolean;
}

function getStationWireInfo(
  s: SimState,
  k: string,
  d: DerivedState,
): (InfoMeta & { color: string; live: boolean }) | null {
  if (!k.startsWith('sw_')) return null;
  const n = s.n;
  const L = n < 9;
  const q = s.sts[n - 1];
  const io = L ? ['I0.3', 'I0.4', 'I0.5'] : ['I0.6', 'I0.7', 'I1.0'];
  const num = L ? `I2.${n - 1}` : `I3.${n - 9}`;
  const relayTag = L ? '24 (ريليه R4)' : '23 (ريليه R3)';
  const relayOn = L ? d.left : d.right;
  const V = d.v;
  const ls = (i: number) => (L ? i < 8 : i >= 8);
  const nb = (fn: (st: { p: number; es: boolean }) => boolean) =>
    s.sts.some((x, i) => i !== n - 1 && ls(i) && fn(x));
  const busHelp = V && (q.p === 0 || nb((x) => x.p === 0));
  const busStop = V && (q.p === 2 || nb((x) => x.p === 2));
  const busEs = V && (q.es || nb((x) => x.es));
  const ownAny = q.es || q.p !== 1;

  const map: Record<string, [string, string, string, string, string, string, boolean]> = {
    sw_nc_in: [
      'سلك أمان NC دخول (طرف 1)',
      'سلك سلسلة الأمان (معدي مباشر على ضهر الإيمرجنسي بدون دخول البوردة)',
      'بيدخل من الفتحة الوسطانية في العلبة مباشرة على طرف 1 في نقطة NC بزرار الطوارئ.',
      'سلسلة الأمان من العلبة اللي قبلها (فتحة النص)',
      'طرف 1 بنقطة NC طوارئ',
      '#4ade80',
      V && !q.es,
    ],
    sw_nc_out: [
      'سلك أمان NC خروج (طرف 2)',
      'سلك سلسلة الأمان المكمل توالي (بدون دخول البوردة)',
      'بيخرج من طرف 2 بنقطة NC ويرجع من الفتحة الوسطانية للعلبة اللي بعدها ثم لحبل الطوارئ و K1.',
      'طرف 2 بنقطة NC طوارئ',
      'العلبة اللي بعدها / سلسلة الأمان (فتحة النص)',
      '#4ade80',
      V && !q.es,
    ],
    sw_24p_in: [
      'سلك +24V دخول (سلك 6)',
      'تغذية +24V المشتركة للمفاتيح',
      s.f === 'st24' && s.n - 1 === (s.stFault ?? 2) && !s.hidden
        ? 'عطل: سلك +24V (سلك 6) مفصول جوه العلبة دي! عشان التوصيل توالي، العلبة دي وكل العلب اللي بعدها في نفس الجنب فاقدين +24V (بس أمان NC لسه بيفصل K1).'
        : !stHas24(s, s.n - 1) && !s.hidden
          ? `مفيش +24V واصلة هنا لأن سلك 6 مقطوع في علبة ستيشن ${(s.stFault ?? 2) + 1} اللي قبلها.`
          : 'بيدخل من الفتحة الوسطانية (سلك 6) على طرف 3 بنقطة NO الإيمرجنسي ومنه للكوبري الأزرق.',
      'مصدر +24V من اللوحة / العلبة السابقة (فتحة النص)',
      'طرف 3 بنقطة NO الإيمرجنسي + الكوبري الأزرق',
      s.f === 'st24' && s.n - 1 === (s.stFault ?? 2) && !s.hidden ? '#ef4444' : '#facc15',
      V && stHas24(s, s.n - 1),
    ],
    sw_24p_jmp: [
      'الكوبري الأزرق (+24V مشترك)',
      'كوبري توزيع +24V بين النقط المساعدة الثلاثة',
      'بيوزع +24V على طرف 3 في نقطة NO الإيمرجنسي وسلكتور HELP وسلكتور STOP.',
      'طرف 3 (NO طوارئ)',
      'طرف 3 (HELP NO) وطرف 3 (STOP NO)',
      '#3b82f6',
      V,
    ],
    sw_24p_out: [
      'سلك +24V خروج (سلك 6)',
      'سلك خروج +24V للعلبة اللي بعدها',
      'بيخرج من طرف 3 بنقطة NO الـ STOP ويرجع من فتحة النص لتغذية باقي علب الصف.',
      'طرف 3 (STOP NO + الكوبري الأزرق)',
      'العلبة اللي بعدها (فتحة النص)',
      '#facc15',
      V,
    ],
    sw_or_help: [
      'السلك البرتقالي · HELP (على البوردة)',
      'سلك خرج نقطة HELP NO + مسار البوردة عبر الدايودين',
      'لما السلكتور يلف على HELP بيوصل +24V في السلك البرتقالي للبوردة، فتعدي من دايود لتحت تغذي خط HELP المشترك، ومن دايود لفوق تشغّل اللمبة وسلك التوسعة.',
      'طرف 4 بنقطة HELP NO (سلكتور CUMIK)',
      `روزيتا HELP (${io[0]}) عبر دايود التوالي + اللمبة وسلك ${num} عبر دايود العزل العلوي`,
      '#fb923c',
      V && q.p === 0,
    ],
    sw_or_stop: [
      'السلك البرتقالي · STOP (على البوردة)',
      'سلك خرج نقطة STOP NO + مسار البوردة عبر الدايودين',
      s.f === 'ststop' && s.n - 1 === (s.stFault ?? 2) && !s.hidden
        ? 'عطل: السلك ده مفصول جوه العلبة! لما السلكتور يلف على STOP مفيش +24V بتوصل للبوردة فالكاروسيل مش بيقف.'
        : 'لما السلكتور يلف على STOP بيوصل +24V في السلك البرتقالي للبوردة، فتعدي من دايود لتحت تغذي خط STOP المشترك، ومن دايود لفوق تشغّل اللمبة وسلك التوسعة.',
      'طرف 4 بنقطة STOP NO (سلكتور CUMIK)',
      `روزيتا STOP (${io[1]}) عبر دايود التوالي + اللمبة وسلك ${num} عبر دايود العزل العلوي`,
      s.f === 'ststop' && s.n - 1 === (s.stFault ?? 2) && !s.hidden ? '#ef4444' : '#fb923c',
      V && q.p === 2 && !(s.f === 'ststop' && s.n - 1 === (s.stFault ?? 2)),
    ],
    sw_or_es: [
      'السلك البرتقالي · E-STOP (على البوردة)',
      'سلك خرج نقطة E-STOP NO + مسار البوردة عبر الدايودين',
      'لما الطوارئ تنضغط بتوصل +24V في السلك البرتقالي للبوردة، فتعدي من دايود لتحت تغذي خط E-STOP المشترك، ومن دايود لفوق تشغّل اللمبة وسلك التوسعة.',
      'طرف 4 بنقطة NO الإيمرجنسي',
      `روزيتا E-STOP (${io[2]}) عبر دايود التوالي + اللمبة وسلك ${num} عبر دايود العزل العلوي`,
      '#fb923c',
      V && q.es,
    ],
    sw_024_in: [
      `سلك زيرو فولت 024 دخول (${relayTag})`,
      'تغذية 024V المشتركة المتقطعة للمبات في الروزيتا العلوية',
      'بيدخل من فتحة النص للروزيتا العلوية بالبوردة، ومسار النحاس يوصله للمبة وخروج 024 للعلبة اللي بعدها (والومضة بتيجي من نبضة الـ PLC على الريليه).',
      `ريليه ${relayTag} عبر كابل الجنب (فتحة النص)`,
      'زيرو اللمبة وخروج 024 للعلبة اللي بعدها',
      '#60a5fa',
      V && relayOn,
    ],
    sw_024_out: [
      'سلك زيرو فولت 024 خروج',
      'تغذية 024V مكملة توالي للعلبة اللي بعدها',
      'بيكمل الزيرو فولت المشترك من الروزيتا العلوية عبر فتحة النص للعلبة التالية.',
      'الروزيتا العلوية بالبوردة (خط 024)',
      'زيرو فولت العلبة اللي بعدها (فتحة النص)',
      '#60a5fa',
      V && relayOn,
    ],
    sw_lamp_p: [
      'سلك موجب اللمبة (+24)',
      'تغذية +24V للمبة العادية من البوردة',
      'بياخد +24V المجمّع بعد الـ 3 دايودات العلوية ويطلّعه للمبة العلبة.',
      'خرج الـ 3 دايودات العلوية بالبوردة',
      'الطرف الموجب للمبة الستيشن فوق العلبة',
      '#fb923c',
      V && ownAny,
    ],
    sw_lamp_n: [
      'سلك زيرو اللمبة (024)',
      'أرضي اللمبة من مسار 024V المتقطع بنبضة الريليه',
      'بياخد 024V المشترك من الروزيتا العلوية بالبوردة ويطلّعه للمبة العلبة (فبتومض مع نبضة الـ PLC على الريليه).',
      'خط 024 بالروزيتا العلوية بالبوردة',
      'الطرف السالب (024) للمبة الستيشن',
      '#60a5fa',
      V && relayOn,
    ],
    sw_plc: [
      `سلك تحديد الستيشن للـ PLC (${num})`,
      'سلك فردي مخصص لكل علبة رايح لوحدة التوسعة SM 1221',
      'أول ما أي زرار في العلبة يشتغل (HELP أو STOP أو E-STOP)، الدايودات العلوية تطلّع +24V على السلك ده عشان الـ PLC يعرف رقم الستيشن من غير ما تأثر على الخط التوالي.',
      'خرج الـ 3 دايودات العلوية بالبوردة',
      `مدخل التوسعة ${num} في اللوحة (عبر فتحة النص)`,
      '#facc15',
      V && ownAny,
    ],
    sw_b3_in: [
      'سلك روزيتا HELP (دخول)',
      `سلك خط المساعدة المشترك (${io[0]})`,
      'واصل على روزيتا HELP (متوصل توالي بين علب الصف)، والدايود اللي فوقه يمنع كهرباء العلب التانية تطلع للمبة دي.',
      'فتحة النص (خط HELP المشترك)',
      `روزيتا HELP ← مدخل ${io[0]}`,
      '#38bdf8',
      busHelp,
    ],
    sw_b3_out: [
      'سلك روزيتا HELP (خروج)',
      `سلك خط المساعدة المشترك (${io[0]})`,
      'طالع من روزيتا HELP ليكمل خط HELP المشترك في باقي العلب أو يرجع للوحة.',
      'روزيتا HELP',
      `باقي علب الصف / مدخل ${io[0]} (فتحة النص)`,
      '#38bdf8',
      busHelp,
    ],
    sw_b4_in: [
      'سلك روزيتا STOP (دخول)',
      `سلك خط التوقف المشترك (${io[1]})`,
      'واصل على روزيتا STOP (متوصل توالي بين علب الصف)، والدايود اللي فوقه يمنع كهرباء العلب التانية تطلع للمبة دي.',
      'فتحة النص (خط STOP المشترك)',
      `روزيتا STOP ← مدخل ${io[1]}`,
      '#38bdf8',
      busStop,
    ],
    sw_b4_out: [
      'سلك روزيتا STOP (خروج)',
      `سلك خط التوقف المشترك (${io[1]})`,
      'طالع من روزيتا STOP ليكمل خط STOP المشترك في باقي العلب أو يرجع للوحة.',
      'روزيتا STOP',
      `باقي علب الصف / مدخل ${io[1]} (فتحة النص)`,
      '#38bdf8',
      busStop,
    ],
    sw_b5_in: [
      'سلك روزيتا E-STOP (دخول)',
      `سلك إشارة طوارئ الجنب المشتركة (${io[2]})`,
      'واصل على روزيتا E-STOP (متوصل توالي بين علب الصف)، والدايود اللي فوقه يمنع كهرباء العلب التانية تطلع للمبة دي.',
      'فتحة النص (خط E-STOP المشترك)',
      `روزيتا E-STOP ← مدخل ${io[2]}`,
      '#38bdf8',
      busEs,
    ],
    sw_b5_out: [
      'سلك روزيتا E-STOP (خروج)',
      `سلك إشارة طوارئ الجنب المشتركة (${io[2]})`,
      'طالع من روزيتا E-STOP ليكمل خط إشارة الطوارئ لباقي العلب أو اللوحة.',
      'روزيتا E-STOP',
      `باقي علب الصف / مدخل ${io[2]} (فتحة النص)`,
      '#38bdf8',
      busEs,
    ],
  };

  const entry = map[k];
  if (!entry) return null;
  const live = entry[6];
  return {
    title: entry[0],
    type: entry[1],
    job: entry[2],
    from: entry[3],
    to: entry[4],
    state: live ? 'واصل / شغّال' : 'مفيش كهربا حالياً',
    color: entry[5],
    live,
  };
}

function getStationBlockInfo(
  s: SimState,
  k: string,
  d: DerivedState,
): (InfoMeta & { color: string; live: boolean }) | null {
  if (!k.startsWith('swb_')) return null;
  const n = s.n;
  const L = n < 9;
  const q = s.sts[n - 1];
  const io = L ? ['I0.3', 'I0.4', 'I0.5'] : ['I0.6', 'I0.7', 'I1.0'];
  const num = L ? `I2.${n - 1}` : `I3.${n - 9}`;
  const V = d.v;

  const blocks: Record<string, [string, string, string, string, string, string, boolean]> = {
    swb_nc: [
      `نقطة أمان الطوارئ · NC (1–2) — ستيشن ${n}`,
      'نقطة تلامس مغلقة طبيعياً (NC 1–2) في ضهر زرار الطوارئ',
      'بتمرر سلسلة الأمان توالي من فتحة النص وتخرج مباشرة للعلبة اللي بعدها بدون دخول البوردة. أول ما الطوارئ تنضغط بتفتح وتفصل K1 فوراً.',
      'سلك أمان NC دخول على طرف 1 (دايركت من فتحة النص)',
      'سلك أمان NC خروج من طرف 2 ← العلبة التالية / سلسلة الأمان',
      '#4ade80',
      V && !q.es,
    ],
    swb_esno: [
      `نقطة إشارة الطوارئ · NO (3–4) — ستيشن ${n}`,
      'نقطة تلامس مفتوحة طبيعياً (NO 3–4) في ضهر زرار الطوارئ',
      'واخدة +24V (سلك 6) على طرف 3 ومنه للكوبري الأزرق، ولما الطوارئ تنضغط بتقفل وتبعت +24V في السلك البرتقالي للبوردة لتشغيل خط E-STOP واللمبة وسلك التوسعة.',
      'سلك +24V دخول (سلك 6) على طرف 3 + بداية الكوبري الأزرق',
      `السلك البرتقالي (طرف 4) إلى البوردة الصفرا ← E-STOP (${io[2]}) + اللمبة + ${num}`,
      '#fb923c',
      V && q.es,
    ],
    swb_stop: [
      `نقطة سلكتور التوقف · STOP NO (3–4) — ستيشن ${n}`,
      'نقطة تلامس مفتوحة طبيعياً (NO 3–4) · سلكتور CUMIK ZB2-BE101',
      'واخدة +24V مشترك على طرف 3 من الكوبري الأزرق وطالع منها خروج +24V للعلبة اللي بعدها. لما تلف السلكتور على STOP بتقفل وتبعت إشارة في السلك البرتقالي للبوردة.',
      'الكوبري الأزرق (+24V مشترك على طرف 3)',
      `السلك البرتقالي (طرف 4) إلى البوردة ← STOP (${io[1]}) + اللمبة + ${num}`,
      '#fb923c',
      V && q.p === 2,
    ],
    swb_help: [
      `نقطة سلكتور المساعدة · HELP NO (3–4) — ستيشن ${n}`,
      'نقطة تلامس مفتوحة طبيعياً (NO 3–4) · سلكتور CUMIK ZB2-BE101',
      'واخدة +24V مشترك على طرف 3 بالكوبري الأزرق وطالع منها سلك +24V خروج للعلبة اللي بعدها. لما تلف السلكتور على HELP بتقفل وتبعت إشارة في السلك البرتقالي للبوردة.',
      'الكوبري الأزرق (+24V مشترك على طرف 3)',
      `السلك البرتقالي (طرف 4) إلى البوردة ← HELP (${io[0]}) + اللمبة + ${num}`,
      '#fb923c',
      V && q.p === 0,
    ],
  };

  const entry = blocks[k];
  if (!entry) return null;
  const closed = k === 'swb_nc' ? !q.es : k === 'swb_esno' ? q.es : k === 'swb_stop' ? q.p === 2 : q.p === 0;
  const live = entry[6];
  return {
    title: entry[0],
    type: entry[1],
    job: entry[2],
    from: entry[3],
    to: entry[4],
    state: closed
      ? live
        ? 'مقفولة وموصلة (+24V معدي)'
        : 'مقفولة ميكانيكياً (مفيش 24V)'
      : 'مفتوحة (فاصلة)',
    color: entry[5],
    live,
  };
}

export function getWireTraceSummary(s: SimState, k: string | null, d: DerivedState): WireTraceSummary | null {
  if (!k) return null;
  const sb = getStationBlockInfo(s, k, d);
  if (sb) {
    return {
      key: k,
      title: sb.title,
      type: sb.type,
      job: sb.job,
      from: sb.from,
      to: sb.to,
      color: sb.color,
      live: sb.live,
    };
  }
  const sw = getStationWireInfo(s, k, d);
  if (sw) {
    return {
      key: k,
      title: sw.title,
      type: sw.type,
      job: sw.job,
      from: sw.from,
      to: sw.to,
      color: sw.color,
      live: sw.live,
    };
  }
  const pm = /^pw(\d+)$/.exec(k);
  if (pm) {
    const w = PWL_CACHE.find((x) => x.id === Number(pm[1]));
    if (!w) return null;
    const info = panelMeta(s, k, d);
    if (!info) return null;
    return {
      key: k,
      title: info.title,
      type: info.type,
      job: info.job,
      from: info.from,
      to: info.to,
      color: w.col,
      live: wlive(s, w, d),
      isCut: Boolean(s.cut[w.id]),
    };
  }
  const cableMap: Record<string, { color: string; live: boolean; unplugged: boolean; canUnplug: boolean }> = {
    cpwr: { color: '#ef4444', live: true, unplugged: false, canUnplug: false },
    cdisp: { color: '#ef4444', live: d.main, unplugged: false, canUnplug: false },
    cmot: { color: '#c084fc', live: d.run, unplugged: false, canUnplug: false },
    crope1: { color: '#4ade80', live: d.v && !d.esr && !d.esl && !s.liml, unplugged: s.liml, canUnplug: false },
    crope2: { color: '#4ade80', live: d.v && !d.esr && !d.esl && !s.liml && !s.limr, unplugged: s.limr, canUnplug: false },
    ctherm: { color: '#facc15', live: d.v, unplugged: false, canUnplug: false },
    ccnt: { color: '#facc15', live: d.v, unplugged: false, canUnplug: false },
    cblR: { color: '#facc15', live: d.right, unplugged: false, canUnplug: false },
    cblL: { color: '#facc15', live: d.left, unplugged: false, canUnplug: false },
    ctower: { color: '#facc15', live: d.qs[2] || d.qs[3] || d.qs[4] || d.qs[7], unplugged: false, canUnplug: false },
    cstL: { color: '#facc15', live: d.v && !d.esr && !d.esl, unplugged: d.esl, canUnplug: false },
    cstR: { color: '#facc15', live: d.v && !d.esr, unplugged: d.esr, canUnplug: false },
    cdoor: { color: '#ef4444', live: d.main, unplugged: !s.main, canUnplug: false },
    ceth1: { color: '#38bdf8', live: d.pcLink, unplugged: s.panel.eth1Out, canUnplug: true },
    ceth2: { color: '#38bdf8', live: d.plcLink, unplugged: s.panel.eth2Out, canUnplug: true },
    ceth3: { color: '#38bdf8', live: d.hmiLink, unplugged: s.panel.eth3Out, canUnplug: true },
    chmi24: { color: '#facc15', live: d.v, unplugged: false, canUnplug: false },
    cdp: { color: '#e2e8f0', live: d.pcPow && !s.panel.dpOut, unplugged: s.panel.dpOut, canUnplug: true },
    cswp: { color: '#facc15', live: d.v && !s.panel.swPowerOut, unplugged: s.panel.swPowerOut, canUnplug: true },
    cpw: { color: '#ef4444', live: d.adpPow, unplugged: s.panel.c13Out || s.panel.plugOut, canUnplug: true },
    adp: { color: '#facc15', live: d.adpPow && !s.panel.adpDcOut, unplugged: s.panel.adpDcOut, canUnplug: true },
  };
  const cfg = cableMap[k];
  if (!cfg) return null;
  const m = meta(s, k);
  if (!m) return null;
  return {
    key: k,
    title: m.title,
    type: m.type,
    job: m.job,
    from: m.from,
    to: m.to,
    color: cfg.color,
    live: cfg.live,
    canUnplug: cfg.canUnplug,
    unplugged: cfg.unplugged,
  };
}

const onoff = (v: boolean, a = 'شغّال', b = 'فاصل') => (v ? a : b);

export function plcArt(d: DerivedState, s?: SimState): string {
  const forceActive =
    Boolean(s && (Object.keys(s.panel.plcForceDi).length || Object.keys(s.panel.plcForceDq).length || s.panel.plcForceAqMv !== null));
  return plcFaceSvg({
    label: 'PLC1',
    powered: d.plcPow,
    run: d.plcRun,
    error: d.plcFault,
    maint: d.plcFault || forceActive,
    di: d.ins,
    dq: d.qs,
    smDi: d.smIns,
    withExpansion: true,
    aqOn: d.aqVolts > 0.05,
    p1Link: d.plcLink,
    p1RxTx: d.plcLink,
    doorsOpen: true,
    mcInserted: !s?.panel.plcMcRemoved,
    sb1232Installed: !s?.panel.plcSbRemoved,
  });
}

export function meta(s: SimState, rawKey: string): InfoMeta | null {
  let k = rawKey;
  if (k === 'ihand') k = 'im';
  const d = derive(s);
  const sb = getStationBlockInfo(s, k, d);
  if (sb) {
    return {
      title: sb.title,
      type: sb.type,
      job: sb.job,
      from: sb.from,
      to: sb.to,
      state: sb.state,
    };
  }
  const sw = getStationWireInfo(s, k, d);
  if (sw) {
    return {
      title: sw.title,
      type: sw.type,
      job: sw.job,
      from: sw.from,
      to: sw.to,
      state: sw.state,
    };
  }
  const pm = panelMeta(s, k, d);
  if (pm) return pm;

  if (/^st\d+$/.test(k) || k === 'sel' || k === 'ses' || k === 'bcn') {
    const n = /^st/.test(k) ? Number(k.slice(2)) : s.n;
    const L = n < 9;
    const io = L ? ['I0.3', 'I0.4', 'I0.5'] : ['I0.6', 'I0.7', 'I1.0'];
    const num = L ? `I2.${n - 1}` : `I3.${n - 9}`;
    const x = s.sts[n - 1];
    if (k === 'sel') {
      return {
        title: `سلكتور الستيشن ${n}`,
        type: 'سلكتور 3 أوضاع CUMIK ZB2-BE101 (نقطتين NO لـ STOP و HELP)',
        job: 'HELP يطلب مساعدة، RUN وضع الشغل العادي، STOP يوقف.',
        from: '+24 فولت (سلك 6) من الكوبري الأزرق المشترك (طرف 3)',
        to: `الأسلاك البرتقالي (طرف 4) إلى البوردة الصفرا ← خط HELP (${io[0]}) أو STOP (${io[1]}) + ${num} + موجب اللمبة`,
        state: ['HELP', 'RUN', 'STOP'][x.p],
      };
    }
    if (k === 'ses') {
      return {
        title: `طوارئ الستيشن ${n}`,
        type: 'زرار مشروم أحمر بقفل: نقطة NC (1–2) للأمان + نقطة NO (3–4) مساعدة',
        job: 'نقطة NC تفتح سلسلة الأمان دايركت بين العلب فتفصل K1، ونقطة NO تبعت إشارة للبوردة لخط E-STOP واللمبة.',
        from: 'سلسلة الأمان NC (1–2 مباشر من فتحة النص)، وموجب +24V (سلك 6) على طرف 3 NO بالكوبري الأزرق',
        to: `خط E-STOP (${io[2]}) + سلك الـ PLC (${num}) + موجب اللمبة`,
        state: onoff(x.es, 'مضغوط', 'مفكوك'),
      };
    }
    if (k === 'bcn') {
      return {
        title: `لمبة الستيشن ${n}`,
        type: 'لمبة تحذير برتقالي عادية 24V (مش فلاشر داخلي — الومضة من نبضة الـ PLC عبر الريليه)',
        job: 'بتنوّر وتومض لما العلبة تبعت +24 من البوردة وريليه الجنب يفتح ويقفل الزيرو فولت المشترك بنبضة الـ PLC.',
        from: 'الطرف الموجب (+24V) من الـ 3 دايودات العلوية في البوردة الصفرا',
        to: L
          ? 'الزيرو فولت المشترك 024 (سلك 24 النابض من ريليه R4 على الروزيتا العلوية)'
          : 'الزيرو فولت المشترك 024 (سلك 23 النابض من ريليه R3 على الروزيتا العلوية)',
        state: onoff(
          d.v && stPlcSig(s, n - 1).any && (L ? d.left : d.right),
          'منوّرة (موجب من العلبة + نبضة 024 من الريليه)',
          d.v && stPlcSig(s, n - 1).any ? 'في طور الفصل من نبضة الريليه / أو منتظر 024' : 'طافية',
        ),
      };
    }
    return {
      title: `ستيشن ${n}`,
      type: 'علبة محطة عليها طوارئ وسلكتور ولمبة وبوردة صفرا',
      job: 'دوسة عادية تفتح صفحة الستيشن، ومن جوه تقدر تضغط «افتح العلبة» لعرض ضهر المفاتيح والبوردة.',
      from: L ? 'كابل ستيشنات الشمال (جلاند #10)' : 'كابل ستيشنات اليمين (جلاند #11)',
      to: `${num} (توسعة) ومداخل الجانب ${io.join(' / ')} + زيرو فولت مشترك ${L ? '24 (R4)' : '23 (R3)'}`,
      state: x.es ? 'طوارئ' : ['HELP', 'RUN', 'STOP'][x.p],
    };
  }

  const relayState = (rk: 'r1' | 'r2' | 'r3' | 'r4', outOn: boolean) => {
    if (s.panel.rPulled[rk]) return 'الريليه مخلوع من القاعدة';
    const mode = s.panel.rForce[rk];
    if (mode === 'on') return 'ساحب (إجبار يدوي ON)';
    if (mode === 'off') return 'فاصل (فصل يدوي OFF)';
    return onoff(outOn, 'ساحب', 'سايب');
  };

  const M: Record<string, [string, string, string, string, string, string]> = {
    sk: [
      'البريزة SK-1',
      'بريزة Venus VNS1D · 250 فولت 16 أمبير على سكة DIN',
      'بتغذي شاحن الكمبيوتر PC1 بـ 220 فولت عن طريق مسماري التوصيل (N شمال و L يمين).',
      'L1.3 من الريليه R1 (المتغذي من X1.L1) و N1 من الشريط X1 (مسمار N)',
      'فيشة الشاحن ← الكمبيوتر PC1',
      s.panel.plugOut
        ? 'الفيشة منزوعة من البريزة'
        : onoff(d.main && d.r1, 'فيها كهربا', 'مفيش كهربا'),
    ],
    pc: [
      'الكمبيوتر PC1',
      'HP Pro Mini (الواجهة الخلفية للخارج) · DisplayPort 1.4 و HDMI 2.1 و 3×USB-A و RJ-45 ومنفذ الباور',
      'بيستلم بيانات التشغيل من الـ PLC ويعرضها على شاشة العرض.',
      'شاحن HP الأصلي (منفذ Power الخلفي)',
      'السويتش SW-1 (RJ-45) وشاشة العرض (DisplayPort 1.4)',
      s.panel.pcOff
        ? 'مطفي يدوياً (Power OFF)'
        : s.panel.adpDcOut
          ? 'فيشة الشاحن 19.5V منزوعة'
          : onoff(d.pcPow, 'شغّال', 'مطفي'),
    ],
    sw: [
      'السويتش SW-1',
      'سويتش إيثرنت صناعي أسود · 5 مداخل حمر · تغذية 24V DC بفيشة إبرة (Barrel) من تحت',
      'بيوصل الكمبيوتر والـ PLC وشاشة سيمنز ببعض.',
      'كابل 24 فولت بفيشة إبرة من روزيتا X1 (+24 و 024)',
      'P1: PLC · P2: PC1 · P3: شاشة سيمنز · P4/P5: فاضي',
      s.panel.swPowerOut
        ? 'فيشة الإبرة 24V منزوعة'
        : s.panel.swOff
          ? 'مطفي يدوياً (اختبار)'
          : onoff(d.swPow, 'شغّال (24V)', 'مطفي'),
    ],
    plg: [
      'فيشة الشاحن (Schuko)',
      'فيشة زاوية 220 فولت راكبة في البريزة SK-1',
      'بتوصل 220 فولت لكابل C13 الداخل لشاحن الكمبيوتر.',
      'بريزة SK-1',
      'كابل C13 ← شاحن HP',
      s.panel.plugOut ? 'مفصولة عن البريزة' : onoff(d.main && d.r1, 'فيها كهربا', 'مفيش'),
    ],
    adp: [
      'شاحن الكمبيوتر HP (G-2)',
      'شاحن HP الأصلي · دخل 220V (C13) وخرج DC 19.5V بفلتر Ferrite وفيشة زاوية',
      'بيحوّل 220 فولت لتيار مستمر لتشغيل الكمبيوتر PC1.',
      'كابل C13 من بريزة SK-1',
      'منفذ Power الخلفي في الكمبيوتر PC1',
      s.panel.c13Out
        ? 'كابل C13 مفصول من الشاحن'
        : s.panel.adpDcOut
          ? 'فيشة الخرج 19.5V منزوعة من الكمبيوتر'
          : onoff(d.adpPow, 'فيه كهربا 19.5V', 'مفيش كهربا'),
    ],
    cpw: [
      'كابل كهرباء الشاحن (C13 ↔ Schuko)',
      'كابل باور 3 أطراف: فيشة شوكو في البريزة وفيشة IEC C13 في الشاحن',
      'بيوصل كهرباء 220 فولت من البريزة SK-1 لشاحن HP.',
      'بريزة SK-1',
      'مدخل AC (IEC C13) في شاحن الكمبيوتر',
      s.panel.c13Out
        ? 'فيشة C13 منزوعة من الشاحن'
        : s.panel.plugOut
          ? 'فيشة الشوكو منزوعة من البريزة'
          : onoff(d.adpPow, 'فيه 220V', 'مفيش كهربا'),
    ],
    cswp: [
      'كابل تغذية السويتش (فيشة إبرة 24V)',
      'كابل أسود بفيشة إبرة (DC Barrel) راكبة في مدخل السويتش من تحت',
      'بيجيب 24 فولت من روزيتا X1 (+24 و 024) لتشغيل السويتش.',
      'روزيتا X1 (+24 و 024)',
      'مدخل الباور السفلي في السويتش SW-1',
      s.panel.swPowerOut ? 'فيشة الإبرة منزوعة من السويتش' : onoff(d.v, 'فيه 24 فولت', 'مفيش'),
    ],
    cusb: [
      'كابل ربط شاشة العرض',
      'كابل أبيض / محول موصل في منفذ الكمبيوتر الخلفي',
      'بيربط شاشة العرض بالكمبيوتر PC1.',
      'المنفذ الخلفي في PC1',
      'شاشة العرض',
      onoff(d.pcPow, 'شغال', 'مطفي'),
    ],
    ceth1: [
      'كابل شبكة الكمبيوتر (Cat6 RJ-45)',
      'كابل شبكة رمادي/أبيض بفيشتين RJ45 شفافتين',
      'بيوصل منفذ RJ-45 الخلفي في PC1 بمدخل 2 في السويتش SW-1.',
      'منفذ RJ-45 في PC1',
      'السويتش SW-1 (مدخل 2)',
      s.panel.eth1Out ? 'منزوع (مفصول)' : onoff(d.pcLink, 'متصل (Link ON)', 'لا يوجد اتصال'),
    ],
    ceth2: [
      'كابل شبكة الـ PLC (PROFINET P1)',
      'كابل شبكة أبيض بوصلة RJ45 · PROFINET',
      'بيوصل منفذ P1 أسفل الـ PLC بمدخل 1 في السويتش SW-1.',
      'الـ PLC · منفذ P1',
      'السويتش SW-1 (مدخل 1)',
      s.panel.eth2Out ? 'منزوع (مفصول)' : onoff(d.plcLink, 'متصل PROFINET', 'لا يوجد اتصال'),
    ],
    ceth3: [
      'كابل شاشة سيمنز (PROFINET)',
      'كابل شبكة أبيض بوصلة RJ45 معدي جوه المجرى والخرطوم الحلزوني لضهر الباب',
      'بيوصل مدخل 3 في السويتش SW-1 بمنفذ PROFINET X1 P1 في ضهر شاشة KTP400 على الباب.',
      'السويتش SW-1 (مدخل 3)',
      'ضهر شاشة سيمنز KTP400 (منفذ X1 P1)',
      s.panel.eth3Out ? 'منزوع (مفصول)' : onoff(d.hmiLink, 'متصل بالـ HMI', 'لا يوجد اتصال'),
    ],
    chmi24: [
      'سلكين باور شاشة سيمنز (24V DC)',
      'سلكين (+24 و 024) معديين جوه الخرطوم الحلزوني إلى فيشة DC24V X80',
      'بيغذّوا شاشة سيمنز KTP400 بجهد 24 فولت مستمر من اللوحة.',
      'توزيع 24V من روزيتا X1 (+24 و 024)',
      'ضهر شاشة KTP400 (فيشة DC24V X80)',
      onoff(d.v, '24V DC شغّال', 'مفيش تغذية 24V'),
    ],
    cdp: [
      'كابل شاشة العرض (DisplayPort)',
      'كابل / محول DisplayPort أبيض موصل مباشرة بمنفذ DP 1.4 الخلفي',
      'بينقل صورة بيانات الإنتاج من الكمبيوتر PC1 لشاشة العرض.',
      'منفذ DisplayPort 1.4 في PC1',
      'شاشة العرض',
      s.panel.dpOut ? 'منزوع من منفذ DP 1.4' : onoff(d.pcPow, 'ينقل صورة للشاشة', 'لا توجد إشارة'),
    ],
    cpwr: [
      'كابل التغذية الرئيسية 220V (جلاند علوي #2)',
      'كابل رمادي 3 أطراف (L أحمر · N أزرق · PE أصفر/أخضر)',
      'بيدخل تغذية 220V للوحة عبر جلاند #2 فوق وبيوصل على أول روزيتات L و N و PE في X1، ومنها نازل لمفتاح الفصل الرئيسي وراجع متوزع على L1 (×4) و N1 (×4).',
      'مصدر الكهربا الرئيسي (بره اللوحة)',
      'روزيتا X1 (أطراف L · N · PE من فوق)',
      'متصل 220V',
    ],
    cdisp: [
      'كابل فيشة شاشة العرض النتاية (جلاند علوي #1)',
      'كابل 2 طرف (L1 و N1) طالع من جلاند #1 لفيشة نتاية أعلى اللوحة (بدون إيرث)',
      'بياخد الفاز L1 والنيوترال N1 من روزيتات التوزيع على X1 ويطلّعهم عبر جلاند #1 لفيشة شاشة العرض.',
      'روزيتا X1 (أعلى L1#2 و N1#2)',
      'فيشة نتاية (شاشة العرض) أعلى اللوحة',
      onoff(d.main, '220V واصل لشاشة العرض', 'مفصول من المفتاح الرئيسي'),
    ],
    cmot: [
      'كابل خرج الإنفرتر للموتور (جلاند علوي #3)',
      'كابل 3 أطراف (U · V · W) من خرج الإنفرتر إلى الموتور (بدون إيرث)',
      'بياخد التلات فازات U و V و W من الإنفرتر تحت لأسفل روزيتا X1، ويطلع من أعلى X1 عبر جلاند #3 لموتور الكاروسيل.',
      'روزيتا X1 (أعلى U · V · W)',
      'موتور الكاروسيل 1M5 (بره اللوحة)',
      onoff(d.run, `شغّال (${s.iv.hz.toFixed(1)} Hz)`, 'واقف'),
    ],
    crope1: [
      'كابل حبل الطوارئ الشمال (جلاند علوي #4)',
      'كابل 2 طرف (13 أحمر · 12 أسود) لنقطة NC في سويتش الحبل الشمال',
      'بيستقبل 24V (سلك 13) من أعلى روزيتا X1.13 بعد طوارئ الستيشنات ويرجّع 12 لروزيتا X1.12 لتغذية الحبل التاني توالي.',
      'أعلى روزيتا X1.13 (بعد طوارئ الشمال)',
      'أعلى روزيتا X1.12 (إلى حبل الطوارئ اليمين)',
      s.liml ? 'مشدود (فاصل الدائرة!)' : onoff(d.v && !d.esr && !d.esl, 'مقفول (24V معدي)', 'مفيش 24V'),
    ],
    crope2: [
      'كابل حبل الطوارئ اليمين (جلاند علوي #5)',
      'كابل 2 طرف (12 أسود · 11 أحمر) لنقطة NC في سويتش الحبل اليمين',
      'بياخد سلك 12 من تجميعة X1.12 (توالي بعد الحبل الشمال) ويرجّع سلك 11 على X1.11 ومنها لزرار طوارئ الباب 2S1.2.',
      'أعلى روزيتا X1.12 (من الحبل الشمال)',
      'أعلى روزيتا X1.11 ← طوارئ الباب 2S1.2',
      s.limr ? 'مشدود (فاصل الدائرة!)' : onoff(d.v && !d.esr && !d.esl && !s.liml, 'مقفول (24V معدي)', 'الدائرة مفتوحة قبله'),
    ],
    ctherm: [
      'كابل حساس حرارة الموتور (جلاند علوي #6)',
      'كابل طرفين (+24 فولت و I0.1) لحساس حرارة الموتور',
      'بياخد +24V من أعلى روزيتا X1.+24 عبر جلاند #6 لحساس حرارة الموتور، ويرجع على أعلى روزيتا X1.I0.1 ومنها لمدخل الـ PLC I0.1.',
      'أعلى روزيتا X1.+24',
      'حساس حرارة الموتور ← X1.I0.1 ← PLC I0.1',
      s.hot ? 'حرارة عالية (I0.1 منور!)' : onoff(d.v, 'طبيعي (24V جاهز)', 'مفيش 24V'),
    ],
    ccnt: [
      'كابل حساس العدّاد (جلاند علوي #7)',
      'كابل طرفين (+24 فولت موجب و I0.2 راجع للـ PLC)',
      'بياخد +24V موجب من أعلى روزيتا X1.+24 عبر جلاند #7 رايح لحساس العدّاد، ويرجع إشارة I0.2 على أعلى روزيتا X1.I0.2 ومنها لمدخل الـ PLC.',
      'أعلى روزيتا X1.+24 (موجب 24V)',
      'حساس العدّاد ← X1.I0.2 ← PLC I0.2',
      s.f === 'cnt' && !s.hidden
        ? 'مفيش إشارة راجعة من السنسور (I0.2 فاصل)'
        : onoff(d.ins[2], 'حساس العدّاد قاري (I0.2 منور!)', d.v ? 'جاهز (24V واصل)' : 'مفيش 24V'),
    ],
    cblR: [
      'كابل لمبة الجنب اليمين (جلاند علوي #8)',
      'كابل طرفين (+24 من X1 و23 زيرو فولت من خارج ريليه R3.14)',
      'بياخد +24V موجب من أعلى X1.+24#5، وياخد الزيرو فولت المشترك 024 (سلك 23) من خارج ريليه R3.14 عبر X1.23 لتشغيل لمبة الجنب اليمين.',
      'أعلى روزيتا X1.+24#5 و X1.23 (خرج R3)',
      'فلاشر لمبة الجنب اليمين (بره اللوحة)',
      onoff(d.right, 'منوّرة (R3 موصّل 024)', 'طافية'),
    ],
    cblL: [
      'كابل لمبة الجنب الشمال (جلاند علوي #8)',
      'كابل طرفين (+24 من X1 و24 زيرو فولت من خارج ريليه R4.14)',
      'بياخد +24V موجب من أعلى X1.+24#5، وياخد الزيرو فولت المشترك 024 (سلك 24) من خارج ريليه R4.14 عبر X1.24 لتشغيل لمبة الجنب الشمال.',
      'أعلى روزيتا X1.+24#5 و X1.24 (خرج R4)',
      'فلاشر لمبة الجنب الشمال (بره اللوحة)',
      onoff(d.left, 'منوّرة (R4 موصّل 024)', 'طافية'),
    ],
    ctower: [
      'كابل برج الإشارة والصوت (جلاند علوي #9)',
      'كابل 5 أطراف: كومن زيرو فولت 024 مشترك + الأحمر Q0.2 + الأخضر Q0.3 + الأصفر Q0.4 + الصوت Q0.7',
      'بياخد الكومن 024V المشترك من أعلى روزيتا X1.024#5، وياخد الأربع إشارات (الأحمر والأخضر والأصفر والبازر) من مخارج الـ PLC المباشرة عبر X1.Q0.2 و Q0.3 و Q0.4 و Q0.7 في جلاند #9.',
      'أعلى روزيتا X1 (024#5 و Q0.2 · Q0.3 · Q0.4 · Q0.7)',
      'برج الإشارة الضوئي والصوت (بره اللوحة)',
      onoff(d.qs[2] || d.qs[3] || d.qs[4] || d.qs[7], 'شغّال (خرج من الـ PLC)', 'طافي'),
    ],
    cstL: [
      'كابل ستيشنات الشمال (جلاند علوي #10)',
      'كابل أبيض متعدد الأطراف: 13/14 طوارئ · +24 · 24 (024 من R4) · I0.3–I0.5 · I2.0–I2.7 · PE',
      'بيوصل سلسلة أمان الشمال (14 لـ 13#) وتغذية +24 للعلب، والزيرو فولت المشترك 24 (من R4) للفلاشرات، وإشارات HELP/STOP/E-Stop (I0.3–I0.5) ومداخل التوسعة (I2.0–I2.7) والأرضي.',
      'أعلى روزيتا X1 (+24#6 و 24#2 و 13/14 و I0.3–I0.5 و I2.0–I2.7 و PE)',
      'ستيشنات الشمال 1–8',
      d.esl ? 'طوارئ الشمال مضغوطة!' : onoff(d.v, 'متصل (24V جاهز)', 'مفيش 24V'),
    ],
    cstR: [
      'كابل ستيشنات اليمين (جلاند علوي #11)',
      'كابل أبيض متعدد الأطراف: +24/14 طوارئ · 23 (024 من R3) · I0.6–I1.0 · I3.0–I3.7 · PE',
      'بيوصل +24 وسلسلة أمان اليمين (14#2)، والزيرو فولت المشترك 23 (من R3) للفلاشرات، وإشارات HELP/STOP/E-Stop (I0.6–I1.0) ومداخل التوسعة (I3.0–I3.7) والأرضي.',
      'أعلى روزيتا X1 (+24#2 و 14#2 و 23#2 و I0.6–I1.0 و I3.0–I3.7 و PE)',
      'ستيشنات اليمين 9–16',
      d.esr ? 'طوارئ اليمين مضغوطة!' : onoff(d.v, 'متصل (24V جاهز)', 'مفيش 24V'),
    ],
    cdoor: [
      'مفتاح الفصل الرئيسي EMAS 20A',
      'مفتاح دوار أحمر متركب في الجنب اليمين بـ 4 أطراف (L, N داخل و N1, L1 خارج)',
      'بيستقبل L و N من أسفل X1 عبر المجرى، وبيرجّع N1 و L1 من المجرى العلوي ليدخلوا من أعلى روزيتا X1.',
      'روزيتا X1 (أسفل L و N)',
      'N1 و L1 إلى أعلى روزيتا X1',
      onoff(s.main, 'ON (موصل N1 و L1)', 'OFF (فاصل)'),
    ],
    main: [
      'المفتاح الرئيسي 1S0 (EMAS 20A)',
      'مفتاح فصل أحمر متركب في الجنب اليمين',
      'بيستقبل L و N من أسفل روزيتا X1 ويرجّع N1 و L1 من المجرى العلوي ليدخلوا من أعلى X1 لتوزيع الكهربا.',
      'أسفل روزيتا X1 (L و N)',
      'أعلى روزيتا X1 (N1 و L1)',
      onoff(s.main, 'ON', 'OFF'),
    ],
    psu: [
      'الباور سبلاي G-1',
      'Mean Well EDR-120-24 · دخل 100-240V AC · خرج 24V DC 5A',
      'بيحوّل 220 فولت لـ 24 فولت.',
      'L1 و N1',
      '+24V و 024V للـ PLC والشاشة ودايرة الأمان',
      s.panel.psuOff ? 'مطفي (اختبار)' : onoff(d.psu, `DC OK (${s.panel.psuVolts.toFixed(1)}V)`, 'مفيش خرج'),
    ],
    cm: ['موديول الاتصال CM 1241', 'Siemens CM 1241 RS485', 'بيضيف للـ PLC منفذ اتصال تسلسلي RS485.', 'من الـ CPU على الشمال', 'أجهزة بتتكلم RS485', 'موديول اتصال اختياري'],
    sm: [
      'وحدة التوسعة SM 1221 DC',
      'Siemens SIMATIC S7-1200 · SM 1221 DC (DI 16 × 24VDC)',
      'موديول توسعة 16 مدخل ديجيتال (24V DC) راكب جنب الـ CPU 1215C لقراءة أرقام الـ 16 ستيشن.',
      'إشارات أرقام الستيشنات 24V من روزيتا X1',
      'DI a (I2.0–I2.7): ستيشن 1 لـ 8 · DI b (I3.0–I3.7): ستيشن 9 لـ 16',
      onoff(d.v, '16 مدخل 24V جاهزة', 'طافي (مفيش 24V)'),
    ],
    plc: [
      'الـ PLC',
      'Siemens SIMATIC S7-1200 · CPU 1215C DC/DC/RLY + التوسعة SM 1221 DC',
      'العقل: بيقرا المداخل I0.0–I1.5 ويشغّل مخارج الريليه Q0.0–Q1.1 ويبعت أمر سرعة 0–10V من كارت SB 1232 AQ للإنفرتر، ومعاه التوسعة SM 1221 لـ 16 مدخل (I2.0–I3.7).',
      'المداخل I0.0 لـ I1.0 من K1 والحساسات والستيشنات · تغذية 24V من X1',
      'Q0.0–Q0.7 للريليهات واللمبات والجرس · SB 1232 AQ للإنفرتر · PROFINET P1 للسويتش',
      !d.v
        ? 'طافي (مفيش 24V)'
        : s.panel.plcMcRemoved
          ? 'ERROR / MAINT (كارت MC X50 منزوع)'
          : s.panel.plcStop
            ? 'STOP (متوقف يدوياً)'
            : `RUN · SB 1232 AQ: ${d.aqVolts.toFixed(2)}V (${d.aqRaw})`,
    ],
    inv: [
      'الإنفرتر INV-1',
      'Siemens SINAMICS V20 · 0.75kW · دخل فاز واحد 230V · خرج 3 فاز 4.2A',
      'بيشغّل موتور الكاروسيل ويتحكم في سرعته (تقدر تضغط على M و OK والأسهم لتغيير البارامترات P0700/P1000 أو الوضع اليدوي).',
      'كهربا من F1 و K1 · أمر تشغيل من R2 (طرف 8 و13) · سرعة 0-10V من الـ PLC (طرف 2 و5)',
      'U · V · W للموتور',
      s.f === 'inv' ? 'عطل F1' : onoff(d.run, `شغّال (${s.iv.hz.toFixed(1)} Hz)`, 'واقف'),
    ],
    k1: [
      'الكونتاكتور K1',
      'كونتاكتور Eaton DILM9-10 ملف 24 فولت DC، 9 أمبير، 3 أقطاب + كونتاكت مساعد 13-14 (في المانوال 2K1)',
      'بيسحب بالستارت ويمسك نفسه طول ما سلسلة الأمان مقفولة.',
      'الملف من سلسلة الأمان والزرار الأخضر',
      'يوصّل الفاز للإنفرتر ويبلّغ I0.0',
      s.panel.kForce ? 'ساحب (اختبار يدوي PLUNGER)' : onoff(d.k, 'ساحب', 'سايب'),
    ],
    f1: [
      'فيوز F1',
      'حامل فيوز Mersen CMC101 (10×38 · 32A 690V)',
      'في المحاكي: فيوز الإنفرتر 1Q5 (خرطوشة 20A).',
      'L1',
      'K1 ثم الإنفرتر',
      s.panel.f1Open ? 'الحامل مفتوح (الخرطوشة مفصولة)' : onoff(d.f1, 'سليم', 'فاصل'),
    ],
    f2: [
      'فيوز F2',
      'حامل فيوز Mersen CMC101 (10×38 · 32A 690V)',
      'في المحاكي: فيوز الـ 24 فولت 1Q2.',
      '+24V من الباور سبلاي',
      'دايرة التحكم',
      s.panel.f2Open ? 'الحامل مفتوح (الخرطوشة مفصولة)' : onoff(d.f2, 'سليم', 'فاصل'),
    ],
    r1: ['ريليه R1', 'ريليه Schneider RSL1PVBU رفيع 24V 6A', 'تشغيل الكمبيوتر.', 'Q0.0', '220 فولت للكمبيوتر PC-1', relayState('r1', d.r1)],
    r2: ['ريليه R2', 'ريليه Schneider RSL1PVBU رفيع 24V 6A', 'أمر تشغيل الإنفرتر.', 'Q0.1', 'أطراف 8 و13 في الإنفرتر', relayState('r2', d.r2)],
    r3: ['ريليه R3', 'ريليه Schneider RSL1PVBU رفيع 24V 6A', 'بياخد نبضة الـ PLC من Q0.5 ويقطع ويوصل الزيرو فولت 024 (طرف 23) للمبة الجنب اليمين ولمبات ستيشنات اليمين.', 'Q0.5 (ملف بنبضة PLC) و 024V على طرف 11', 'لمبة الجنب اليمين + لمبات اليمين (طرف 23)', relayState('r3', d.right)],
    r4: ['ريليه R4', 'ريليه Schneider RSL1PVBU رفيع 24V 6A', 'بياخد نبضة الـ PLC من Q0.6 ويقطع ويوصل الزيرو فولت 024 (طرف 24) للمبة الجنب الشمال ولمبات ستيشنات الشمال.', 'Q0.6 (ملف بنبضة PLC) و 024V على طرف 11', 'لمبة الجنب الشمال + لمبات الشمال (طرف 24)', relayState('r4', d.left)],
    x1: ['ترمنالات X1', 'روزتة ترمنالات مجمعة بالكامل فوق (رمادي إشارات، أزرق نيوترال، أخضر/أصفر أرضي)', 'نقطة التجميع الوحيدة بين الكابلات الخارجة من فوق وأجهزة اللوحة.', 'الكابلات العلوية (#1–#11)', 'الـ PLC والريليهات والتغذية والسويتش', ''],
    sock: ['بريزة القضيب SK-1', 'بريزة DIN 220 فولت بلمبة بيان', 'بتغذي شاحن الكمبيوتر.', '220 فولت عن طريق R1', 'شاحن الكمبيوتر', onoff(d.v, 'فيها كهربا', 'مفيش')],
    hh: ['زرار الرئيسية ⌂', 'شاشة لمس Siemens KTP400', 'يرجّعك للشاشة الرئيسية.', '', '', ''],
    hS: ['زرار الإعدادات ⚙', 'شاشة لمس Siemens KTP400', 'يفتح دخول الصيانة والهندسية (Admin) بكلمة السر (1234) لإعدادات الشاشة الداخلية.', '', '', ''],
    hT: ['زرار التارجت', 'شاشة لمس Siemens KTP400', 'يفتح شاشة التارجت: المطلوب والمتعمل والفرق.', '', '', ''],
    hr: ['زرار Reset Target', 'شاشة لمس Siemens KTP400', 'ريست: بيصفّر العدّاد وأوقات وقوف الستيشنات.', '', '', ''],
    hL: ['زرار Login', 'شاشة لمس Siemens KTP400', 'دخول الصيانة والهندسية (Admin) بالباسورد (1234).', '', '', ''],
    fk1: ['زرار F1', 'شاشة لمس Siemens KTP400', 'يرجّع للرئيسية.', '', '', ''],
    fk2: ['زرار F2', 'شاشة لمس Siemens KTP400', 'يفتح شاشة السرعة (زمن اللفة بالدقيقة).', '', '', ''],
    fk3: ['زرار F3', 'شاشة لمس Siemens KTP400', 'زرار وظائف إضافي.', '', '', ''],
    fk4: ['زرار F4', 'شاشة لمس Siemens KTP400', 'زرار وظائف إضافي.', '', '', ''],
    hmi: ['شاشة اللمس KTP400', 'Siemens SIMATIC KTP400 Basic', 'شاشة الكاروسيل: ضبط زمن اللفة والتارجت ومتابعة الإنتاج.', '24 فولت من الباور سبلاي · كابل Profinet', 'أوامر للـ PLC', onoff(d.v)],
    start: [
      'الزرار الأخضر (ستارت 2S1.3)',
      'زرار ضغط بلمبة 24V وكونتاكت Schneider ZA2EE101 (.3-.4 NO)',
      'بياخد سلك 10 من الإيمرجنسي (بعد دايرة الحبل) ويلقّط الكونتاكتور K1 عبر سلك 9.',
      'نقطة 2 بالإيمرجنسي (سلك 10)',
      'ملف الكونتاكتور K1.A1 (سلك 9)',
      d.k ? 'K1 ساحب (اللمبة منورة)' : 'في الانتظار',
    ],
    es: [
      'طوارئ باب اللوحة (2S1.2)',
      'مشروم أحمر بكونتاكت Schneider ZA2EE102 (.1-.2 NC)',
      'متوصل في سلسلة دايرة الحبل: لو اتضغط يفتح السلسلة ويفصل الكونتاكتور K1 فوراً.',
      'دايرة الحبل من اللوحة (سلك 11)',
      'ستارت 3 NO وملف K1 (سلك 10)',
      onoff(s.es, 'مضغوط (مفتوح NC)', 'مفكوك (موصل NC)'),
    ],
    mot: [
      'موتور الكاروسيل 1M5',
      'موتور 3 فاز بجيربوكس زاوية قائمة مثبت على جسم الكاروسيل',
      'يحوّل الطاقة الكهربائية إلى طاقة ميكانيكية: الترس الصغير بيسحب الترس الكبير بجنزير كاتينة، وعلبة التوصيل فوقه فيها روزيتة نجمة Y ومسمارين حساس حرارة NO على I0.1.',
      'U · V · W من الإنفرتر + 24V لحساس الحرارة',
      'جنزير الكاتينة ثم الترس الكبير (+ إشارة I0.1 عند السخونة)',
      s.hot ? 'سخن! (I0.1 قافلة)' : onoff(d.run, 'بيلف', 'واقف'),
    ],
    chain: ['الجنزير', 'جنزير سحب العربيات', 'بينقل الحركة من ترس الموتور لكل العربيات.', 'ترس الموتور', 'العربيات', ''],
    cart: ['عربية الكاروسيل', 'بورد تجميع عليه فتحات المواسير', 'بتلف على الخط قدام الستيشنات.', 'الجنزير', '', onoff(d.move, 'ماشية', 'واقفة')],
    liml: [
      'حبل الشمال (طوارئ · Pull-Cord)',
      'مفتاح طوارئ بحبل ممتد بطول الجانب الشمال (NC في سلسلة الأمان X1: 11/12/13)',
      'يسمح بإيقاف الكاروسيل من أي نقطة على طول الخط عند شد الحبل أو انقطاعه/ارتخائه (Slack Protection)، ويقفل ميكانيكياً حتى الضغط على زر الريسيت.',
      'سلسلة الأمان (X1.11 / 12 / 13)',
      'حبل اليمين ثم طوارئ الستيشنات والباب ثم ملف K1',
      onoff(s.liml, 'مشدود (فاصل سلسلة الأمان)', 'عادي (موصل NC)'),
    ],
    limr: [
      'حبل اليمين (طوارئ · Pull-Cord)',
      'مفتاح طوارئ بحبل ممتد بطول الجانب اليمين (NC في سلسلة الأمان X1: 11/12/13)',
      'يسمح بإيقاف الكاروسيل من أي نقطة على طول الخط عند شد الحبل أو انقطاعه/ارتخائه (Slack Protection)، ويقفل ميكانيكياً حتى الضغط على زر الريسيت.',
      'سلسلة الأمان (X1.11 / 12 / 13)',
      'طوارئ الستيشنات وطوارئ الباب ثم ملف K1',
      onoff(s.limr, 'مشدود (فاصل سلسلة الأمان)', 'عادي (موصل NC)'),
    ],
    cnt: ['سنسور العد', 'ليميت سويتش أفقي (بالعرض) بذراع وعجلة', 'ذراع السنسور ساكن وما بيتحركش غير لحظة ما العربية تخبط في العجلة وهي معدّية فيعد للـ PLC على I0.2.', '24 فولت من الباور سبلاي', 'مدخل PLC I0.2', s.f === 'cnt' && !s.hidden ? 'عطل (I0.2 فاصل ومش بيعد)' : limHit(s.pos) && d.v ? 'خابط في عربية (I0.2 منور)' : 'ساكن (مفتوح)'],
    tower: ['برج الإشارة', 'أحمر / أصفر / أخضر وجرس (جلاند #9)', 'بيوضّح حالة الخط (الأحمر أو الأصفر بيومضوا بنبضة الـ PLC عند أي إشارة).', 'Q0.2 أحمر · Q0.3 أخضر · Q0.4 أصفر · Q0.7 جرس', 'كومن 024V مشترك (X1.024#5)', ''],
    bl: ['لمبة الشمال', 'لمبة تحذير برتقالي عادية 24V (بدون فلاشر داخلي)', 'بتنوّر وتومض لطلب من ستيشنات الشمال بنبضة الـ PLC عبر ريليه R4.', '+24V من X1.+24#5 (جلاند #8)', 'زيرو فولت 024 (سلك 24 النابض) من ريليه R4', onoff(d.left, 'منوّرة', 'طافية')],
    br: ['لمبة اليمين', 'لمبة تحذير برتقالي عادية 24V (بدون فلاشر داخلي)', 'بتنوّر وتومض لطلب من ستيشنات اليمين بنبضة الـ PLC عبر ريليه R3.', '+24V من X1.+24#5 (جلاند #8)', 'زيرو فولت 024 (سلك 23 النابض) من ريليه R3', onoff(d.right, 'منوّرة', 'طافية')],
    tv: ['شاشة الإنتاج', 'تلفزيون عرض بيانات الإنتاج', 'بتعرض التارجت والمتعمل وحالة الخط وعداد وقوف كل ستيشن.', 'DisplayPort 1.4 من الكمبيوتر · 220 فولت', '', ''],
    cont: ['ضهر المفاتيح (4 نقط)', 'الطوارئ (1 نقطة NC لسلسلة الأمان دايركت + 1 نقطة NO) والسلكتور CUMIK ZB2-BE101 (نقطتين NO لـ STOP و HELP)', 'نقطة NC واخدة دخول وخروج سلسلة الأمان مباشر من فتحة النص. والـ +24V داخل على طرف 3، ومتوزع بكوبري أزرق للـ 3 نقط NO وطالع من آخرهم للعلبة اللي بعدها. والـ 3 أسلاك برتقالي طالعين من طرف 4 للبوردة.', 'دخول/خروج +24V بالكوبري الأزرق + سلسلة الأمان (NC)', '3 أسلاك برتقالي إلى البوردة الصفرا', ''],
    pcb: [
      'بوردة الستيشن (6 دايودات)',
      'روزيتا علوية (لمبة · 024 · سلك الـ PLC) + 6 دايودات (3 فوق ▲ و 3 تحت ▼) + 3 روزيتات توالي تحت (E-STOP · STOP · HELP)',
      'الـ 3 دايودات العلوية (▲) بتجمّع الإشارة للمبة وسلك الـ PLC وتمنع اللمبة تنزّل كهربا لتحت عشان الـ PLC يحدد السبب (HELP ولا STOP ولا E-STOP). والـ 3 دايودات السفلية (▼) بتوصل لخط التوالي وتمنع كهرباء أي علبة تانية تطلع تشغّل لمبة العلبة دي.',
      'الـ 3 أسلاك البرتقالي من ضهر المفاتيح + زيرو فولت 024 المشترك',
      'مداخل الـ PLC (I0.3–I1.0 و I2.0–I3.7) ولمبة الستيشن',
      '',
    ],
    open: ['غطا العلبة', 'غطاء علبة المحطة', 'دوسة تفتح العلبة أو تقفلها.', '', '', ''],
    prev: ['الستيشن اللي قبله', 'تنقل سريع', '', '', '', ''],
    next: ['الستيشن اللي بعده', 'تنقل سريع', '', '', '', ''],
    up: ['زرار السرعة ▲', 'في الإنفرتر V20', '', '', '', `${s.spd}%`],
    dn: ['زرار السرعة ▼', 'في الإنفرتر V20', '', '', '', `${s.spd}%`],
    openDoor: [
      'وش اللوحة (باب لوحة التحكم)',
      'لوحة الكهرباء الرئيسية للكاروسيل',
      'اضغط عليه عشان تفتح واجهة باب اللوحة (مفتاح الفصل، الستارت، الطوارئ، وشاشة اللمس).',
      'تحت شاشة الإنتاج',
      'باب اللوحة ثم جوه اللوحة',
      onoff(d.main, 'الكهربا واصلة', 'مقفولة'),
    ],
    openPanel: [
      'افتح اللوحة',
      'فتح باب لوحة التحكم',
      'اضغط عليه لفتح اللوحة والدخول على الأسلاك والمكونات جوه اللوحة.',
      'على وش اللوحة',
      'جوه اللوحة (PLC والإنفرتر والروزيتات)',
      onoff(d.main, 'الكهربا واصلة', 'مقفولة'),
    ],
  };

  const gm = /^gland(Top|Bot)(\d+)$/.exec(k);
  if (gm) {
    const isTop = gm[1] === 'Top';
    const num = gm[2];
    return {
      title: `جلاند PG ${isTop ? 'علوي' : 'سفلي'} #${num}`,
      type: `جلاند دخول/خروج كابلات رمادي ${isTop ? 'بسقف اللوحة' : 'بقاع اللوحة'}`,
      job: 'منتظر تحديد الكابل وتفاصيل أطرافه في الخطوة الجاية.',
      from: isTop ? 'أعلى اللوحة' : 'أسفل اللوحة',
      to: 'جوه اللوحة',
      state: 'جاهز للتوصيل',
    };
  }

  const entry = M[k];
  if (!entry) return null;
  return {
    title: entry[0],
    type: entry[1],
    job: entry[2],
    from: entry[3],
    to: entry[4],
    state: entry[5],
  };
}
