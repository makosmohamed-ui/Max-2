import type { FaultCode, SimViewId } from './sim';

export type AdvisorSimAction =
  | 'door_es'
  | 'rope_left'
  | 'rope_right'
  | 'hmi_eth_unplug'
  | 'motor_phase_cut'
  | 'plc_stop'
  | 'psu_off'
  | 'sw_off'
  | 'reset';

export interface AdvisorFocusTarget {
  view: SimViewId;
  part: string;
  label?: string;
}

export type AdvisorSimFault =
  | {
      kind: 'fault';
      code: FaultCode;
      stationIdx?: number;
      label?: string;
    }
  | {
      kind: 'action';
      action: AdvisorSimAction;
      label?: string;
    };

export interface AdvisorCause {
  title: string;
  likelihood: 'high' | 'medium' | 'low';
  checks: string[];
  fix: string;
  focusTarget?: AdvisorFocusTarget;
  simFault?: AdvisorSimFault;
}

export interface AdvisorFollowUp {
  question: string;
  yesReply: string;
  noReply: string;
}

export interface AdvisorReply {
  summary: string;
  causes: AdvisorCause[];
  followUp?: AdvisorFollowUp;
  mode: 'ai' | 'offline';
}

export interface AdvisorHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AdvisorSimSnapshot {
  view: SimViewId;
  main: boolean;
  f1: boolean;
  f2: boolean;
  psuOk: boolean;
  psuVolts: number;
  plcPow: boolean;
  plcRun: boolean;
  plcFault: boolean;
  chainOk: boolean;
  k1On: boolean;
  doorEs: boolean;
  ropeLeft: boolean;
  ropeRight: boolean;
  motorHot: boolean;
  invPowered: boolean;
  invOk: boolean;
  invHz: number;
  invHand: boolean;
  invP0700: number;
  invP1000: number;
  motorMoving: boolean;
  motorPhaseCut: boolean;
  aqVolts: number;
  redLamp: boolean;
  grnLamp: boolean;
  yelLamp: boolean;
  bellOn: boolean;
  r1: boolean;
  r2: boolean;
  r3: boolean;
  r4: boolean;
  hmiLink: boolean;
  plcLink: boolean;
  pcLink: boolean;
  swPow: boolean;
  pcPow: boolean;
  activeFault: FaultCode;
  activeDiag: string;
  ins: boolean[];
  qs: boolean[];
  cutWiresCount: number;
}
