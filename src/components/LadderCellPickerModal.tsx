import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  COUNTER_IDS,
  CPU_DI_ADDRESSES,
  CPU_DQ_ADDRESSES,
  MEM_BIT_ADDRESSES,
  NET_BIT_ADDRESSES,
  NUMERIC_DEST_ADDRESSES,
  NUMERIC_SOURCE_ADDRESSES,
  SM_DI_ADDRESSES,
  TIMER_IDS,
  WORD_ADDRESSES,
  WRITABLE_BIT_ADDRESSES,
} from '../engine/ladderEngine';
import type { LadderGridCell } from '../types/workshop';

type CellKind = LadderGridCell['kind'];

interface LadderCellPickerModalProps {
  rowIdx: number;
  colIdx: number;
  initialCell: LadderGridCell | null;
  initialComment: string;
  tags: Record<string, string>;
  onConfirm: (nextCell: LadderGridCell | null, nextComment: string, tagEdit?: [string, string]) => void;
  onCancel: () => void;
}

const CONTACT_BTNS: Array<{ kind: CellKind; label: string; sym?: string }> = [
  { kind: 'no', label: 'NO', sym: '┤ ├' },
  { kind: 'nc', label: 'NC', sym: '┤/├' },
  { kind: 'pos', label: 'P edge', sym: '┤P├' },
  { kind: 'neg', label: 'N edge', sym: '┤N├' },
  { kind: 'wire', label: 'Wire', sym: '───' },
];

const COIL_BTNS: Array<{ kind: CellKind; label: string; sym?: string }> = [
  { kind: 'coil', label: 'Coil', sym: '( )' },
  { kind: 'set', label: 'Set', sym: '(S)' },
  { kind: 'reset', label: 'Reset', sym: '(R)' },
  { kind: 'aq_move', label: 'AQ0', sym: '0-10V' },
];

const TIMER_BTNS: Array<{ kind: CellKind; label: string }> = [
  { kind: 'ton', label: 'TON' },
  { kind: 'tof', label: 'TOF' },
  { kind: 'tp', label: 'TP' },
  { kind: 'rto', label: 'RTO' },
];

const COUNTER_BTNS: Array<{ kind: CellKind; label: string }> = [
  { kind: 'ctu', label: 'CTU' },
  { kind: 'ctd', label: 'CTD' },
];

const COMPARE_BTNS: Array<{ kind: CellKind; label: string }> = [
  { kind: 'equ', label: 'EQU' },
  { kind: 'neq', label: 'NEQ' },
  { kind: 'grt', label: 'GRT' },
  { kind: 'geq', label: 'GEQ' },
  { kind: 'les', label: 'LES' },
  { kind: 'leq', label: 'LEQ' },
];

const MATH_BTNS: Array<{ kind: CellKind; label: string }> = [
  { kind: 'add', label: 'ADD' },
  { kind: 'sub', label: 'SUB' },
  { kind: 'mul', label: 'MUL' },
  { kind: 'div', label: 'DIV' },
  { kind: 'mov', label: 'MOV' },
  { kind: 'scale', label: 'SCALE' },
  { kind: 'hyst', label: 'HYST' },
];

function getInitialAddr(cell: LadderGridCell | null, isOutputCol: boolean): string {
  if (!cell) return isOutputCol ? 'Q0.0' : 'I0.0';
  if ('addr' in cell) return cell.addr;
  if ('timerId' in cell) return cell.timerId;
  if ('counterId' in cell) return cell.counterId;
  if ('dest' in cell) return cell.dest;
  return isOutputCol ? 'Q0.0' : 'I0.0';
}

export const LadderCellPickerModal: React.FC<LadderCellPickerModalProps> = ({
  rowIdx,
  colIdx,
  initialCell,
  initialComment,
  tags,
  onConfirm,
  onCancel,
}) => {
  const isOutputCol = colIdx === 5;
  const [kind, setKind] = useState<CellKind>(
    initialCell ? initialCell.kind : isOutputCol ? 'coil' : 'no',
  );
  const [addr, setAddr] = useState<string>(() => getInitialAddr(initialCell, isOutputCol));
  const [ptSec, setPtSec] = useState<number>(() =>
    initialCell && 'ptSec' in initialCell ? initialCell.ptSec : 3,
  );
  const [pv, setPv] = useState<number>(() =>
    initialCell && 'pv' in initialCell ? initialCell.pv : 3,
  );
  const [resetAddr, setResetAddr] = useState<string>(() =>
    initialCell && 'resetAddr' in initialCell ? initialCell.resetAddr || '' : '',
  );
  const [retentive, setRetentive] = useState<boolean>(() =>
    initialCell && (initialCell.kind === 'ctu' || initialCell.kind === 'ctd')
      ? Boolean(initialCell.retentive)
      : false,
  );
  const [srcA, setSrcA] = useState<string>(() =>
    initialCell && 'srcA' in initialCell ? initialCell.srcA : 'C1.CV',
  );
  const [srcB, setSrcB] = useState<string>(() =>
    initialCell && 'srcB' in initialCell ? initialCell.srcB || '3' : '3',
  );
  const [dest, setDest] = useState<string>(() =>
    initialCell && 'dest' in initialCell ? initialCell.dest : 'MW0',
  );
  const [scaleSrc, setScaleSrc] = useState<string>(() =>
    initialCell && initialCell.kind === 'scale' ? initialCell.src : 'MW0',
  );
  const [inMin, setInMin] = useState<number>(() =>
    initialCell && initialCell.kind === 'scale' ? initialCell.inMin : 0,
  );
  const [inMax, setInMax] = useState<number>(() =>
    initialCell && initialCell.kind === 'scale' ? initialCell.inMax : 100,
  );
  const [outMin, setOutMin] = useState<number>(() =>
    initialCell && initialCell.kind === 'scale' ? initialCell.outMin : 0,
  );
  const [outMax, setOutMax] = useState<number>(() =>
    initialCell && initialCell.kind === 'scale' ? initialCell.outMax : 10,
  );
  const [hystSrc, setHystSrc] = useState<string>(() =>
    initialCell && initialCell.kind === 'hyst' ? initialCell.src : 'MW0',
  );
  const [hystLow, setHystLow] = useState<number>(() =>
    initialCell && initialCell.kind === 'hyst' ? initialCell.low : 2,
  );
  const [hystHigh, setHystHigh] = useState<number>(() =>
    initialCell && initialCell.kind === 'hyst' ? initialCell.high : 6,
  );
  const [aqVolts, setAqVolts] = useState<number>(() =>
    initialCell && initialCell.kind === 'aq_move' ? initialCell.volts : 5.0,
  );
  const [aqSrc, setAqSrc] = useState<string>(() =>
    initialCell && initialCell.kind === 'aq_move' ? initialCell.src || '' : '',
  );
  const [comment, setComment] = useState<string>(initialComment);
  const [tagDraft, setTagDraft] = useState<string>(() => tags[getInitialAddr(initialCell, isOutputCol)] || '');

  const switchKind = (nextKind: CellKind) => {
    setKind(nextKind);
    if (nextKind === 'ton' || nextKind === 'tof' || nextKind === 'tp' || nextKind === 'rto') {
      if (!TIMER_IDS.includes(addr as (typeof TIMER_IDS)[number])) setAddr('T1');
    } else if (nextKind === 'ctu' || nextKind === 'ctd') {
      if (!COUNTER_IDS.includes(addr as (typeof COUNTER_IDS)[number])) setAddr('C1');
    } else if (nextKind === 'coil' || nextKind === 'set' || nextKind === 'reset') {
      if (!WRITABLE_BIT_ADDRESSES.includes(addr)) {
        setAddr('Q0.0');
        setTagDraft(tags['Q0.0'] || '');
      }
    } else if (nextKind === 'no' || nextKind === 'nc' || nextKind === 'pos' || nextKind === 'neg') {
      if (addr.startsWith('T') && !addr.endsWith('.Q')) {
        setAddr(`${addr}.Q`);
      } else if (addr.startsWith('C') && !addr.endsWith('.Q')) {
        setAddr(`${addr}.Q`);
      } else if (addr.startsWith('MW') || addr === 'AQ0') {
        setAddr('I0.0');
        setTagDraft(tags['I0.0'] || '');
      }
    }
  };

  const selectAddress = (a: string) => {
    setAddr(a);
    setTagDraft(tags[a] || '');
  };

  const addressGroups = useMemo(() => {
    if (kind === 'wire' || kind === 'aq_move') return [];
    if (kind === 'ton' || kind === 'tof' || kind === 'tp' || kind === 'rto') {
      return [{ label: 'Timers (T1–T8)', list: [...TIMER_IDS] }];
    }
    if (kind === 'ctu' || kind === 'ctd') {
      return [{ label: 'Counters (C1–C4)', list: [...COUNTER_IDS] }];
    }
    if (kind === 'coil' || kind === 'set' || kind === 'reset') {
      return [
        { label: 'CPU Outputs (DQ)', list: [...CPU_DQ_ADDRESSES] },
        { label: 'Memory Bits (M)', list: [...MEM_BIT_ADDRESSES] },
      ];
    }
    if (kind === 'no' || kind === 'nc' || kind === 'pos' || kind === 'neg') {
      return [
        { label: 'CPU Inputs (DI)', list: [...CPU_DI_ADDRESSES] },
        { label: 'PROFINET / HMI', list: [...NET_BIT_ADDRESSES] },
        { label: 'SM 1221 Expansion', list: [...SM_DI_ADDRESSES] },
        { label: 'Outputs (DQ)', list: [...CPU_DQ_ADDRESSES] },
        { label: 'Memory Bits (M)', list: [...MEM_BIT_ADDRESSES] },
        { label: 'Timer / Counter Q', list: [...TIMER_IDS.map((t) => `${t}.Q`), ...COUNTER_IDS.map((c) => `${c}.Q`)] },
      ];
    }
    return [];
  }, [kind]);

  const buildCell = (): LadderGridCell => {
    switch (kind) {
      case 'wire':
        return { kind: 'wire' };
      case 'no':
      case 'nc':
      case 'pos':
      case 'neg':
        return { kind, addr: addr || 'I0.0' };
      case 'coil':
      case 'set':
      case 'reset':
        return { kind, addr: WRITABLE_BIT_ADDRESSES.includes(addr) ? addr : 'Q0.0' };
      case 'ton':
      case 'tof':
      case 'tp':
      case 'rto':
        return {
          kind,
          timerId: TIMER_IDS.includes(addr as (typeof TIMER_IDS)[number]) ? addr : 'T1',
          ptSec: Math.max(0.1, Math.min(120, Number(ptSec) || 1)),
          ...(kind === 'rto' && resetAddr ? { resetAddr } : {}),
        };
      case 'ctu':
      case 'ctd':
        return {
          kind,
          counterId: COUNTER_IDS.includes(addr as (typeof COUNTER_IDS)[number]) ? addr : 'C1',
          pv: Math.max(1, Math.min(999, Math.round(Number(pv) || 1))),
          ...(resetAddr ? { resetAddr } : {}),
          ...(retentive ? { retentive: true } : {}),
        };
      case 'equ':
      case 'neq':
      case 'grt':
      case 'geq':
      case 'les':
      case 'leq':
        return { kind, srcA: srcA || 'C1.CV', srcB: srcB || '3' };
      case 'mov':
        return { kind: 'mov', srcA: srcA || '5', dest: dest || 'MW0' };
      case 'add':
      case 'sub':
      case 'mul':
      case 'div':
        return { kind, srcA: srcA || 'MW0', srcB: srcB || '1', dest: dest || 'MW0' };
      case 'scale':
        return {
          kind: 'scale',
          src: scaleSrc || 'MW0',
          inMin: Number(inMin) || 0,
          inMax: Number(inMax) || 100,
          outMin: Number(outMin) || 0,
          outMax: Number(outMax) || 10,
          dest: dest || 'AQ0',
        };
      case 'hyst':
        return {
          kind: 'hyst',
          src: hystSrc || 'MW0',
          low: Number(hystLow) || 0,
          high: Number(hystHigh) || 5,
        };
      case 'aq_move':
        return {
          kind: 'aq_move',
          volts: Math.max(0, Math.min(10, Number(aqVolts) || 0)),
          ...(aqSrc ? { src: aqSrc } : {}),
        };
    }
  };

  const hasAddressTag =
    kind === 'no' ||
    kind === 'nc' ||
    kind === 'pos' ||
    kind === 'neg' ||
    kind === 'coil' ||
    kind === 'set' ||
    kind === 'reset';

  const renderBtn = (b: { kind: CellKind; label: string; sym?: string }) => {
    const active = kind === b.kind;
    return (
      <button
        key={b.kind}
        type="button"
        onClick={() => switchKind(b.kind)}
        className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono-tech text-xs font-semibold transition ${
          active
            ? 'border-blue-600 bg-blue-50 text-blue-800'
            : 'border-slate-200 bg-slate-100/90 text-slate-700 hover:border-slate-300 hover:bg-slate-200/70'
        }`}
      >
        {b.sym && <span className="text-[11px] opacity-80">{b.sym}</span>}
        <span>{b.label}</span>
        {active && <Check className="h-3.5 w-3.5 text-blue-700" />}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/55 p-2 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        dir="ltr"
      >
        {/* Clean White Sheet Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 pt-4 pb-3">
          <h3 className="m-0 font-mono-tech text-base font-bold text-slate-900">
            {isOutputCol ? 'Output / Coil' : `Contact ${colIdx + 1}`} · row {rowIdx + 1}
          </h3>
          <span className="text-xs font-medium text-slate-500" dir="rtl">
            {isOutputCol ? 'عمود الخرج' : 'عمود المنطق'}
          </span>
        </div>

        {/* Scrollable Instruction & Address Picker */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Primary Instructions */}
          <div>
            <div className="mb-2 flex flex-wrap gap-2">
              {(isOutputCol ? COIL_BTNS : CONTACT_BTNS).map(renderBtn)}
            </div>
          </div>

          {/* TIMERS (Contacts cols) */}
          {!isOutputCol && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
                TIMERS
              </div>
              <div className="flex flex-wrap gap-2">{TIMER_BTNS.map(renderBtn)}</div>
            </div>
          )}

          {/* COUNTERS (Contacts cols) */}
          {!isOutputCol && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
                COUNTERS
              </div>
              <div className="flex flex-wrap gap-2">{COUNTER_BTNS.map(renderBtn)}</div>
            </div>
          )}

          {/* COMPARE (Contacts cols) */}
          {!isOutputCol && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
                COMPARE
              </div>
              <div className="flex flex-wrap gap-2">{COMPARE_BTNS.map(renderBtn)}</div>
            </div>
          )}

          {/* MATH & ANALOG */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">
              MATH / ANALOG
            </div>
            <div className="flex flex-wrap gap-2">
              {(isOutputCol ? MATH_BTNS.filter((b) => b.kind !== 'hyst') : MATH_BTNS).map(
                renderBtn,
              )}
            </div>
          </div>

          {/* Instruction-Specific Parameters */}
          {(kind === 'ton' || kind === 'tof' || kind === 'tp' || kind === 'rto') && (
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Preset Time (PT sec)</span>
                <input
                  type="number"
                  min={0.1}
                  max={120}
                  step={0.5}
                  value={ptSec}
                  onChange={(e) => setPtSec(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-mono-tech text-sm font-bold text-slate-900 tabular-nums"
                />
              </label>
              {kind === 'rto' && (
                <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                  <span>Reset Bit (R)</span>
                  <select
                    value={resetAddr}
                    onChange={(e) => setResetAddr(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                  >
                    <option value="">None</option>
                    {[...CPU_DI_ADDRESSES, ...NET_BIT_ADDRESSES, ...SM_DI_ADDRESSES, ...MEM_BIT_ADDRESSES].map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {(kind === 'ctu' || kind === 'ctd') && (
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Preset Value (PV)</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  step={1}
                  value={pv}
                  onChange={(e) => setPv(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-mono-tech text-sm font-bold text-slate-900 tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>{kind === 'ctu' ? 'Reset Bit (R)' : 'Load Bit (LD)'}</span>
                <select
                  value={resetAddr}
                  onChange={(e) => setResetAddr(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                >
                  <option value="">None</option>
                  {[...CPU_DI_ADDRESSES, ...NET_BIT_ADDRESSES, ...SM_DI_ADDRESSES, ...MEM_BIT_ADDRESSES].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className="col-span-2 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800">
                <span className="font-mono-tech font-extrabold text-slate-800">Retain</span>
                <input
                  type="checkbox"
                  checked={retentive}
                  onChange={(e) => setRetentive(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
              </label>
            </div>
          )}

          {(kind === 'equ' ||
            kind === 'neq' ||
            kind === 'grt' ||
            kind === 'geq' ||
            kind === 'les' ||
            kind === 'leq') && (
            <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Source A (Register / Value)</span>
                <input
                  list="ladder-num-srcs"
                  value={srcA}
                  onChange={(e) => setSrcA(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-mono-tech text-xs font-bold text-slate-900"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                <span>Source B (Register / Value)</span>
                <input
                  list="ladder-num-srcs"
                  value={srcB}
                  onChange={(e) => setSrcB(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 font-mono-tech text-xs font-bold text-slate-900"
                />
              </label>
            </div>
          )}

          {(kind === 'mov' || kind === 'add' || kind === 'sub' || kind === 'mul' || kind === 'div') && (
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>{kind === 'mov' ? 'Source' : 'In A'}</span>
                <input
                  list="ladder-num-srcs"
                  value={srcA}
                  onChange={(e) => setSrcA(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                />
              </label>
              {kind !== 'mov' && (
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                  <span>In B</span>
                  <input
                    list="ladder-num-srcs"
                    value={srcB}
                    onChange={(e) => setSrcB(e.target.value)}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                  />
                </label>
              )}
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Dest</span>
                <select
                  value={dest}
                  onChange={(e) => setDest(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                >
                  {NUMERIC_DEST_ADDRESSES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {kind === 'scale' && (
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Input</span>
                <input
                  list="ladder-num-srcs"
                  value={scaleSrc}
                  onChange={(e) => setScaleSrc(e.target.value)}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Dest</span>
                <select
                  value={dest}
                  onChange={(e) => setDest(e.target.value)}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                >
                  {NUMERIC_DEST_ADDRESSES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>In Min / Max</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={inMin}
                    onChange={(e) => setInMin(Number(e.target.value))}
                    className="h-8 w-1/2 rounded-lg border border-slate-300 bg-white px-1.5 font-mono-tech text-xs font-bold"
                  />
                  <input
                    type="number"
                    value={inMax}
                    onChange={(e) => setInMax(Number(e.target.value))}
                    className="h-8 w-1/2 rounded-lg border border-slate-300 bg-white px-1.5 font-mono-tech text-xs font-bold"
                  />
                </div>
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Out Min / Max</span>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={outMin}
                    onChange={(e) => setOutMin(Number(e.target.value))}
                    className="h-8 w-1/2 rounded-lg border border-slate-300 bg-white px-1.5 font-mono-tech text-xs font-bold"
                  />
                  <input
                    type="number"
                    value={outMax}
                    onChange={(e) => setOutMax(Number(e.target.value))}
                    className="h-8 w-1/2 rounded-lg border border-slate-300 bg-white px-1.5 font-mono-tech text-xs font-bold"
                  />
                </div>
              </label>
            </div>
          )}

          {kind === 'hyst' && (
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Source</span>
                <input
                  list="ladder-num-srcs"
                  value={hystSrc}
                  onChange={(e) => setHystSrc(e.target.value)}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>Low (OFF)</span>
                <input
                  type="number"
                  value={hystLow}
                  onChange={(e) => setHystLow(Number(e.target.value))}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-700">
                <span>High (ON)</span>
                <input
                  type="number"
                  value={hystHigh}
                  onChange={(e) => setHystHigh(Number(e.target.value))}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold"
                />
              </label>
            </div>
          )}

          {kind === 'aq_move' && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Analog Output AQ0 (0–10V)</span>
                <span className="font-mono-tech font-bold text-blue-700 tabular-nums">
                  {aqSrc ? `From ${aqSrc}` : `${aqVolts.toFixed(1)} V`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={aqVolts}
                disabled={Boolean(aqSrc)}
                onChange={(e) => setAqVolts(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                <span>Or read register:</span>
                <select
                  value={aqSrc}
                  onChange={(e) => setAqSrc(e.target.value)}
                  className="h-8 rounded-lg border border-slate-300 bg-white px-2 font-mono-tech text-xs font-bold text-slate-900"
                >
                  <option value="">Fixed Voltage</option>
                  {WORD_ADDRESSES.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <datalist id="ladder-num-srcs">
            {NUMERIC_SOURCE_ADDRESSES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>

          {/* Address Grid (exact one-tap engineering grid) */}
          {addressGroups.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-500">Address</div>
              {addressGroups.map((grp) => (
                <div key={grp.label}>
                  <div className="mb-1.5 text-[10px] font-semibold text-slate-400">
                    {grp.label}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                    {grp.list.map((a) => {
                      const active = addr === a;
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => selectAddress(a)}
                          className={`flex h-9 items-center justify-center rounded-xl border font-mono-tech text-xs font-bold transition ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                              : 'border-slate-200 bg-slate-100 text-slate-800 hover:border-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Optional Tag Name & Rung Comment */}
          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3">
            {hasAddressTag && (
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
                <span>Symbol / Tag Name ({addr})</span>
                <input
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  placeholder="مثال: START / STOP / RUN seal-in"
                  className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </label>
            )}
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
              <span>Rung {String(rowIdx + 1).padStart(3, '0')} Comment</span>
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="تعليق هندسي فوق السطر (اختياري)..."
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Clean Bottom Action Bar: OK | Cancel | Clear cell */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onConfirm(buildCell(), comment, hasAddressTag ? [addr, tagDraft.trim()] : undefined)
              }
              className="h-11 rounded-2xl bg-blue-600 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
            >
              OK
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="h-11 rounded-xl px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
          <button
            type="button"
            onClick={() => onConfirm(null, comment)}
            className="h-11 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            Clear cell
          </button>
        </div>
      </div>
    </div>
  );
};
