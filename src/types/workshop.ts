import type { InverterParams } from './sim';

export type DeviceType =
  | 'src'
  | 'q1'
  | 'q3'
  | 'gv2'
  | 'km220'
  | 'go'
  | 'stp'
  | 'es'
  | 'sw'
  | 'sel3'
  | 'pot'
  | 'prox'
  | 'ol'
  | 'tmr'
  | 'tb'
  | 'mot'
  | 'mot6'
  | 'hg'
  | 'hr'
  | 'bk'
  | 'p_f'
  | 'p_k1'
  | 'p_k220'
  | 'p_r'
  | 'p_inv'
  | 'p_psu'
  | 'p_sk'
  | 'p_sw'
  | 'p_plc'
  | 'p_sm1221'
  | 'p_hmi'
  | 'p_x1'
  | 'p_x2';

export type WorkshopPresetKey = 'inv' | 'dol' | 'rev' | 'car' | 'plc' | 'pan';
export type WorkshopToolMode = 'interact' | 'wire' | 'meter';
export type WireGauge = 'auto' | 'power' | 'ctrl';

export type TerminalDef = [
  name: string,
  x: number,
  y: number,
  color?: string | null,
  displayLabel?: string,
  dirOverride?: number,
  offX?: number,
  jy?: number,
];

export type PlcInputBit =
  | 'I0.0'
  | 'I0.1'
  | 'I0.2'
  | 'I0.3'
  | 'I0.4'
  | 'I0.5'
  | 'I0.6'
  | 'I0.7'
  | 'I1.0'
  | 'I1.1'
  | 'I1.2'
  | 'I1.3'
  | 'I1.4'
  | 'I1.5'
  | 'I1.6'
  | 'I1.7';

export type PlcOutputBit =
  | 'Q0.0'
  | 'Q0.1'
  | 'Q0.2'
  | 'Q0.3'
  | 'Q0.4'
  | 'Q0.5'
  | 'Q0.6'
  | 'Q0.7'
  | 'Q1.0'
  | 'Q1.1'
  | 'Q1.2';

export type PlcRuleMode = 'follow' | 'not' | 'and' | 'or' | 'latch' | 'ton';

export interface WorkshopPlcRule {
  out: PlcOutputBit;
  mode: PlcRuleMode;
  inA: PlcInputBit;
  inB?: PlcInputBit;
  delaySec?: number;
}

export type LadderContactKind = 'no' | 'nc' | 'pos' | 'neg';
export type LadderCoilKind = 'coil' | 'set' | 'reset';
export type LadderTimerKind = 'ton' | 'tof' | 'tp' | 'rto';
export type LadderCounterKind = 'ctu' | 'ctd';
export type LadderCompareKind = 'equ' | 'neq' | 'grt' | 'geq' | 'les' | 'leq';
export type LadderMathKind = 'add' | 'sub' | 'mul' | 'div' | 'mov';

export type LadderNode =
  | { id: string; kind: LadderContactKind; addr: string }
  | { id: string; kind: LadderCoilKind; addr: string }
  | { id: string; kind: 'ton' | 'tof'; timerId: string; ptSec: number }
  | { id: string; kind: 'ctu'; counterId: string; pv: number; resetAddr?: string }
  | { id: string; kind: 'aq_move'; volts: number };

export interface LadderBranchGroup {
  id: string;
  kind: 'branch';
  branches: LadderNode[][];
}

export type LadderSeriesItem = LadderNode | LadderBranchGroup;

export interface LadderRung {
  id: string;
  title?: string;
  series: LadderSeriesItem[];
}

export type LadderGridCell =
  | { kind: 'wire' }
  | { kind: LadderContactKind; addr: string }
  | { kind: LadderCoilKind; addr: string }
  | { kind: LadderTimerKind; timerId: string; ptSec: number; resetAddr?: string }
  | { kind: LadderCounterKind; counterId: string; pv: number; resetAddr?: string; retentive?: boolean }
  | { kind: LadderCompareKind; srcA: string; srcB: string }
  | { kind: LadderMathKind; srcA: string; srcB?: string; dest: string }
  | {
      kind: 'scale';
      src: string;
      inMin: number;
      inMax: number;
      outMin: number;
      outMax: number;
      dest: string;
    }
  | { kind: 'hyst'; src: string; low: number; high: number }
  | { kind: 'aq_move'; volts: number; src?: string };

export interface LadderGridRow {
  id: string;
  comment?: string;
  /** Length 6: indices 0..4 = Contact 1..5, index 5 = Output / Coil */
  cells: Array<LadderGridCell | null>;
  /** Length 5: vWires[k] connects vertical junction (k+1) between this row and the next row */
  vWires: boolean[];
}

export interface LadderGridProgram {
  rows: LadderGridRow[];
  tags: Record<string, string>;
}

export interface LadderRuntimeState {
  mem: Record<string, boolean>;
  qBits: Partial<Record<PlcOutputBit, boolean>>;
  timerEt: Record<string, number>;
  timerQ: Record<string, boolean>;
  timerRun?: Record<string, boolean>;
  counterCv: Record<string, number>;
  counterQ: Record<string, boolean>;
  counterInit?: Record<string, boolean>;
  words?: Record<string, number>;
  hystState?: Record<string, boolean>;
  prevBits: Record<string, boolean>;
  prevNodeIn: Record<string, boolean>;
  aqVolts: number;
  appliedHmiWriteSeq?: Record<string, number>;
  lastHmiWriteBits?: Record<string, boolean>;
  lastHmiWriteWords?: Record<string, number>;
}

export interface LadderTrace {
  railPowered: boolean;
  nodeIn: Record<string, boolean>;
  nodeOut: Record<string, boolean>;
  /** Grid junction power state: key = `${rowIdx}:${colNode}` (colNode 0..5) */
  gridNodes?: Record<string, boolean>;
  /** Grid cell pass-through energized state: key = `${rowIdx}:${colIdx}` */
  gridCellOut?: Record<string, boolean>;
  /** Grid vertical wire energized state: key = `${rowIdx}:${vIdx}` */
  gridVWires?: Record<string, boolean>;
  bitState: Record<string, boolean>;
  timerEt: Record<string, number>;
  counterCv: Record<string, number>;
  words?: Record<string, number>;
  aiVolts?: { AI0: number; AI1: number; HMI_SP: number };
  aqVolts: number;
}

export interface WorkshopPlcConfig {
  cpuMode: 'RUN' | 'STOP';
  doorsOpen?: boolean;
  mcInserted?: boolean;
  sbInserted?: boolean;
  aqMode: 'manual' | 'step';
  aqVolts: number;
  aqSteps?: Array<{ input: PlcInputBit; volts: number }>;
  forceI: Partial<Record<PlcInputBit, boolean>>;
  forceQ: Partial<Record<PlcOutputBit, boolean>>;
  forceAqVolts?: number | null;
  rules: WorkshopPlcRule[];
  ladder?: LadderRung[];
  ladderGrid?: LadderGridProgram;
}

export type WorkshopHmiIconId =
  | 'none'
  | 'home'
  | 'settings'
  | 'power'
  | 'target_bars'
  | 'motor'
  | 'conveyor'
  | 'play'
  | 'stop'
  | 'reset'
  | 'estop'
  | 'alarm'
  | 'wrench'
  | 'lock'
  | 'up'
  | 'down'
  | 'pump'
  | 'lamp'
  | 'bolt';

export type WorkshopHmiWidgetKind =
  | 'button'
  | 'lamp'
  | 'io_field'
  | 'bar'
  | 'alarm_banner'
  | 'graphic'
  | 'text'
  | 'switch';

export type WorkshopHmiColor =
  | 'siemens_blue'
  | 'teal'
  | 'emerald'
  | 'red'
  | 'amber'
  | 'slate'
  | 'white';

export type WorkshopHmiButtonAction = 'momentary' | 'toggle' | 'set' | 'reset' | 'screen';

export type WorkshopHmiFKeyKey = 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F7' | 'F8';

export interface WorkshopHmiWidget {
  id: string;
  kind: WorkshopHmiWidgetKind;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  icon?: WorkshopHmiIconId;
  color?: WorkshopHmiColor;
  tag?: string;
  action?: WorkshopHmiButtonAction;
  targetScreenId?: string;
  ioMode?: 'input_output' | 'output';
  min?: number;
  max?: number;
  decimals?: number;
  unit?: string;
  blink?: boolean;
  /** WinCC Basic Animation: Visibility bound to a PLC bit tag */
  visibilityTag?: string;
  visibilityWhen?: 'on' | 'off';
  /** WinCC Basic Animation: Appearance flashing when a PLC bit tag is 1 */
  flashTag?: string;
  /** WinCC Basic Security: Numeric passcode required in Runtime before triggering/editing */
  passcode?: string;
}

export interface WorkshopHmiFKeyConfig {
  key: WorkshopHmiFKeyKey;
  label: string;
  action: 'none' | 'screen' | 'momentary' | 'toggle' | 'set' | 'reset';
  targetScreenId?: string;
  tag?: string;
  passcode?: string;
}

export interface WorkshopHmiScreen {
  id: string;
  name: string;
  title: string;
  bgStyle?: 'wincc_ice' | 'wincc_sky' | 'wincc_slate' | 'wincc_dark';
  /** Optional internal LCD soft-key labels directly above physical F1-F8 keys (off by default) */
  showSoftKeyBar?: boolean;
  /** Real WinCC Basic per-screen Local Function Key overrides (overrides Global Template F-key) */
  localFKeys?: Partial<Record<WorkshopHmiFKeyKey, Omit<WorkshopHmiFKeyConfig, 'key'>>>;
  widgets: WorkshopHmiWidget[];
}

export interface WorkshopHmiProject {
  name: string;
  screens: WorkshopHmiScreen[];
  /** Global template assignments for all 8 physical function keys F1..F8 */
  fKeys: WorkshopHmiFKeyConfig[];
}

export interface WorkshopHmiPlcSnapshot {
  cpuRun: boolean;
  diBits: Record<string, boolean>;
  dqBits: Record<string, boolean>;
  memBits: Record<string, boolean>;
  words: Record<string, number>;
  counters: Record<string, number>;
  timers: Record<string, number>;
  aqVolts: number;
}

export interface WorkshopDeviceState {
  label?: string;
  scale?: number;
  on?: boolean;
  p?: boolean;
  pos3?: 0 | 1 | 2;
  potPct?: number;
  k?: boolean;
  q0?: boolean;
  q1?: boolean;
  trip?: boolean;
  delay?: number;
  elapsed?: number;
  timed?: boolean;
  invHand?: boolean;
  invBop?: boolean;
  invMop?: number;
  invHz?: number;
  invMenu?: 'disp' | 'par';
  invDi?: number;
  invPi?: number;
  invEdit?: boolean;
  invEditBackup?: number;
  invParams?: InverterParams;
  plc?: WorkshopPlcConfig;
  plcTimers?: Partial<Record<PlcOutputBit, number>>;
  plcLatches?: Partial<Record<PlcOutputBit, boolean>>;
  plcQBits?: Partial<Record<PlcOutputBit, boolean>>;
  plcAqVolts?: number;
  plcLadderState?: LadderRuntimeState;
  hmiBtns?: [boolean, boolean, boolean, boolean];
  hmiSp?: number;
  hmiProject?: WorkshopHmiProject;
  hmiActiveScreenId?: string;
  hmiWriteBits?: Record<string, boolean>;
  hmiWriteWords?: Record<string, number>;
  hmiWriteSeq?: Record<string, number>;
}

export interface WorkshopDevice {
  i: number;
  k: DeviceType;
  x: number;
  y: number;
  s: WorkshopDeviceState;
}

export type WorkshopWire = [
  fromRef: string,
  toRef: string,
  color?: string,
  label?: string,
  gauge?: 'power' | 'ctrl',
  bend?: [number, number],
  waypoints?: Array<[number, number]>,
];

export type MotorDir = 'stop' | 'cw' | 'ccw' | 'phase_loss';

export interface WorkshopOutputState {
  on?: boolean;
  run?: boolean;
  motDir?: MotorDir;
  motConn?: 'star' | 'delta' | 'open' | 'fault';
  amps?: number;
  i0?: boolean;
  i1?: boolean;
  fault?: string | null;
  hz?: number;
  invTargetHz?: number;
  invRev?: boolean;
  noload?: boolean;
  noJumper?: boolean;
  trip?: boolean;
  timing?: boolean;
  rem?: number;
  potVolts?: number | null;
  diBits?: Partial<Record<PlcInputBit, boolean>>;
  dqBits?: Partial<Record<PlcOutputBit, boolean>>;
  smDiBits?: boolean[];
  smDocked?: boolean;
  smDockedPlcId?: number;
  smCount?: number;
  aqVolts?: number;
  invAinVolts?: number | null;
  plcFault?: boolean;
  ladderTrace?: LadderTrace;
  p1Link?: boolean;
  p2Link?: boolean;
  netActive?: boolean;
  swPorts?: boolean[];
  hmiOnline?: boolean;
  hmiPlcQs?: Partial<Record<PlcOutputBit, boolean>>;
  hmiPlcAq?: number;
  hmiPlc?: WorkshopHmiPlcSnapshot;
  voltFault?: {
    severity: 'danger' | 'warn';
    tag: string;
    message: string;
  };
}

export interface WorkshopVoltageAlarm {
  devId: number;
  devLabel: string;
  severity: 'danger' | 'warn';
  code: 'overvoltage' | 'undervoltage';
  shortTag: string;
  message: string;
  wires: number[];
}

export interface MultimeterReading {
  value: string;
  unit: string;
  subtitle: string;
  tone: 'neutral' | 'ac' | 'dc' | 'beep' | 'warn';
  beep?: boolean;
}

export interface WorkshopState {
  hist: string[];
  redo: string[];
  selc: number | null;
  c: WorkshopDevice[];
  w: WorkshopWire[];
  sel: string | null;
  pick: number | null;
  run: boolean;
  a: number;
  id: number;
  out: Record<number, WorkshopOutputState>;
  msg: string;
  pan: boolean;
  col?: string;
  wireGauge?: WireGauge;
  toolMode?: WorkshopToolMode;
  meterMode?: 'v' | 'ohm';
  meterA?: string | null;
  meterB?: string | null;
  showBackplate?: boolean;
  wireHoldDrag?: boolean;
  drag?: { x: number; y: number } | null;
  tgt?: string | null;
  carry?: [string | undefined, string | undefined] | null;
  short?: boolean;
  shortTripMsg?: string;
  shortDetail?: string;
  shortWires?: number[];
  voltageAlarms?: WorkshopVoltageAlarm[];
  buzz?: boolean;
  live?: Record<string, string | undefined>;
  nodeVolt?: Record<string, string>;
  showProbes?: boolean;
}

export interface DeviceSpec {
  n: string;
  w: number;
  h: number;
  job: string;
  category: 'classic' | 'new' | 'panel';
  dinSnap?: boolean;
  t: TerminalDef[];
  tap?: 'on' | 'p' | 'trip' | 'pos3';
  hold?: 'p';
  coil?: [string, string];
  coilType?: 'dc24' | 'ac220' | 'any';
  c?: (s: WorkshopDeviceState) => Array<[string, string]>;
  d: (s: WorkshopDeviceState, o: WorkshopOutputState, rotAngle?: number, lod?: string) => string;
}
