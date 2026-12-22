export type SimViewId = 'line' | 'station' | 'door' | 'panel';

export type FaultCode = '' | 'psu' | 'f1' | 'f2' | 'rel' | 'inv' | 'lim' | 'k1latch' | 'hot' | 'cnt' | 'r3' | 'ststop' | 'st24';

export type HmiScreen = 'home' | 'spd' | 'set' | 'tgt';

export interface HmiKeypad {
  t: 'spd' | 'tgt' | 'pw';
  v: string;
}

export interface StationState {
  p: number; // 0 = HELP, 1 = RUN, 2 = STOP
  es: boolean;
}

export interface InverterParams {
  P0700: number;
  P1000: number;
  P1080: number;
  P1082: number;
  P1120: number;
  P1121: number;
  P0970: number;
}

export interface InverterState {
  P: InverterParams;
  hz: number;
  hand: boolean;
  bop: boolean;
  mop: number;
  menu: 'disp' | 'par';
  di: number;
  pi: number;
  edit: boolean;
  eb: number;
  ot: number;
}

export type RelayKey = 'r1' | 'r2' | 'r3' | 'r4';
export type RelayForceMode = 'auto' | 'on' | 'off';

export interface PanelInteractiveState {
  f1Open: boolean;
  f2Open: boolean;
  rPulled: Record<RelayKey, boolean>;
  rForce: Record<RelayKey, RelayForceMode>;
  kForce: boolean;
  kCoverOpen: boolean;
  psuOff: boolean;
  psuAdjOpen: boolean;
  psuVolts: number;
  invCoverOpen: boolean;
  plcStop: boolean;
  plcDoorsOpen: boolean;
  plcMcRemoved: boolean;
  plcSbRemoved: boolean;
  plcForceDi: Partial<Record<number, boolean>>;
  plcForceDq: Partial<Record<number, boolean>>;
  plcForceAqMv: number | null;
  plugOut: boolean;
  swOff: boolean;
  swPortsOpen: boolean;
  swPowerOut: boolean;
  pcOff: boolean;
  pcPortsOpen: boolean;
  adpDcOut: boolean;
  c13Out: boolean;
  dpOut: boolean;
  eth1Out: boolean;
  eth2Out: boolean;
  eth3Out: boolean;
}

export interface SimState {
  view: SimViewId;
  main: boolean;
  f1: boolean;
  f2: boolean;
  es: boolean;
  k: boolean;
  req: boolean;
  start: number;
  stopb: number;
  lim: boolean;
  liml: boolean;
  limr: boolean;
  hot: boolean;
  sts: StationState[];
  n: number;
  open: boolean;
  spd: number;
  pos: number;
  mot: number;
  t: number;
  count: number;
  bell: number;
  f: FaultCode;
  stFault?: number;
  hidden: boolean;
  down: string;
  selectedWire: string | null;
  hmi: number;
  tgt: number;
  hs: HmiScreen;
  kp: HmiKeypad | null;
  adm: boolean;
  pwBad: boolean;
  hlp: number;
  stt: number[];
  pr?: boolean;
  paused: boolean;
  cut: Record<number, boolean>;
  iv: InverterState;
  panel: PanelInteractiveState;
  // Enhanced realistic cabinet state
  showProbes: boolean;
  showDuctCovers: boolean;
  showCables: boolean;
  showDoorBack: boolean;
}

export interface DerivedState {
  hs: boolean;
  cd: number;
  main: boolean;
  f1: boolean;
  f2: boolean;
  psu: boolean;
  v: boolean;
  plcPow: boolean;
  plcRun: boolean;
  plcFault: boolean;
  esl: boolean;
  esr: boolean;
  lim: boolean;
  chainOk: boolean;
  k: boolean;
  inv: boolean;
  invok: boolean;
  hl: boolean;
  hr: boolean;
  sl: boolean;
  sr: boolean;
  q1: boolean;
  r1: boolean;
  r2: boolean;
  r3: boolean;
  r4: boolean;
  rCoils: { r1: boolean; r2: boolean; r3: boolean; r4: boolean };
  swPow: boolean;
  adpPow: boolean;
  pcPow: boolean;
  pcLink: boolean;
  plcLink: boolean;
  hmiLink: boolean;
  run: boolean;
  move: boolean;
  help: boolean;
  red: boolean;
  grn: boolean;
  yel: boolean;
  left: boolean;
  right: boolean;
  bell: boolean;
  hm: boolean;
  ins: boolean[];
  smIns: boolean[];
  qs: boolean[];
  aqVolts: number;
  aqRaw: number;
}

export interface PanelWire {
  id: number;
  a: string;
  b: string;
  label: string;
  col: string;
  top?: number;
  st?: (d: DerivedState, s: SimState) => boolean;
  job?: string;
}

export interface InfoMeta {
  title: string;
  type: string;
  job: string;
  from: string;
  to: string;
  state: string;
}

export type DiagTuple = ['' | 'bad' | 'warn', string, '' | SimViewId, string];
