export type DeviceType =
  | 'src'
  | 'q1'
  | 'q3'
  | 'go'
  | 'stp'
  | 'es'
  | 'sw'
  | 'ol'
  | 'tmr'
  | 'mot'
  | 'hg'
  | 'hr'
  | 'bk'
  | 'p_f'
  | 'p_k1'
  | 'p_r'
  | 'p_inv'
  | 'p_psu'
  | 'p_sk'
  | 'p_sw'
  | 'p_plc'
  | 'p_x1'
  | 'p_x2';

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
  | 'I1.5';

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
  | 'Q1.1';

export type PlcRuleMode = 'follow' | 'not' | 'and' | 'or' | 'latch' | 'ton';

export interface WorkshopPlcRule {
  out: PlcOutputBit;
  mode: PlcRuleMode;
  inA: PlcInputBit;
  inB?: PlcInputBit;
  delaySec?: number;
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
}

export interface WorkshopDeviceState {
  label?: string;
  on?: boolean;
  p?: boolean;
  k?: boolean;
  q0?: boolean;
  q1?: boolean;
  trip?: boolean;
  delay?: number;
  elapsed?: number;
  timed?: boolean;
  plc?: WorkshopPlcConfig;
  plcTimers?: Partial<Record<PlcOutputBit, number>>;
  plcLatches?: Partial<Record<PlcOutputBit, boolean>>;
  plcQBits?: Partial<Record<PlcOutputBit, boolean>>;
  plcAqVolts?: number;
}

export interface WorkshopDevice {
  i: number;
  k: DeviceType;
  x: number;
  y: number;
  s: WorkshopDeviceState;
}

export type WorkshopWire = [fromRef: string, toRef: string, color?: string, label?: string];

export interface WorkshopOutputState {
  on?: boolean;
  run?: boolean;
  i0?: boolean;
  i1?: boolean;
  fault?: string | null;
  hz?: number;
  noload?: boolean;
  trip?: boolean;
  timing?: boolean;
  rem?: number;
  diBits?: Partial<Record<PlcInputBit, boolean>>;
  dqBits?: Partial<Record<PlcOutputBit, boolean>>;
  aqVolts?: number;
  invAinVolts?: number | null;
  plcFault?: boolean;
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
  drag?: { x: number; y: number } | null;
  tgt?: string | null;
  carry?: [string | undefined, string | undefined] | null;
  short?: boolean;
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
  t: TerminalDef[];
  tap?: 'on' | 'p' | 'trip';
  hold?: 'p';
  coil?: [string, string];
  c?: (s: WorkshopDeviceState) => Array<[string, string]>;
  d: (s: WorkshopDeviceState, o: WorkshopOutputState, rotAngle?: number, lod?: string) => string;
}
