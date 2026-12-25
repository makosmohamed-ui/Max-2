import React, { useEffect, useState } from 'react';
import {
  Cpu,
  HardDrive,
  Layers,
  Network,
  Play,
  RotateCcw,
  Sliders,
  Square,
  X,
} from 'lucide-react';
import { configToLadderGrid } from '../engine/ladderEngine';
import type {
  LadderTrace,
  PlcInputBit,
  PlcOutputBit,
  WorkshopPlcConfig,
} from '../types/workshop';
import { LadderEditor } from './LadderEditor';

const PANEL_DI_LABELS: Record<number, string> = {
  0: 'I0.0 · تأكيد K1',
  1: 'I0.1 · حرارة/احتياطي',
  2: 'I0.2 · حساس العد',
  3: 'I0.3 · HELP شمال',
  4: 'I0.4 · STOP شمال',
  5: 'I0.5 · طوارئ شمال',
  6: 'I0.6 · HELP يمين',
  7: 'I0.7 · STOP يمين',
  8: 'I1.0 · طوارئ يمين',
};

const PANEL_DQ_LABELS: Record<number, string> = {
  0: 'Q0.0 · ريليه R1 (كمبيوتر)',
  1: 'Q0.1 · ريليه R2 (تشغيل V20)',
  2: 'Q0.2 · لمبة حمراء',
  3: 'Q0.3 · لمبة خضراء',
  4: 'Q0.4 · لمبة صفراء',
  5: 'Q0.5 · ريليه R3 (يمين)',
  6: 'Q0.6 · ريليه R4 (شمال)',
  7: 'Q0.7 · جرس الإنذار',
};

export interface S71200PanelProps {
  mode: 'panel';
  open: boolean;
  onClose: () => void;
  powered: boolean;
  plcRun: boolean;
  plcStop: boolean;
  doorsOpen: boolean;
  mcRemoved: boolean;
  sbRemoved?: boolean;
  plcLink: boolean;
  ins: boolean[];
  qs: boolean[];
  aqVolts: number;
  aqRaw: number;
  forceDi: Partial<Record<number, boolean>>;
  forceDq: Partial<Record<number, boolean>>;
  forceAqMv: number | null;
  onToggleStop: () => void;
  onToggleDoors: () => void;
  onToggleSb?: () => void;
  onToggleMc: () => void;
  onSetForceDi: (idx: number, val: boolean | undefined) => void;
  onSetForceDq: (idx: number, val: boolean | undefined) => void;
  onSetForceAqMv: (mv: number | null) => void;
  onClearForces: () => void;
}

export interface S71200WorkshopProps {
  mode: 'workshop';
  open: boolean;
  onClose: () => void;
  powered: boolean;
  simRunning: boolean;
  diBits: Partial<Record<PlcInputBit, boolean>>;
  dqBits: Partial<Record<PlcOutputBit, boolean>>;
  aqVolts: number;
  smCount?: number;
  p1Link?: boolean;
  p2Link?: boolean;
  hmiOnline?: boolean;
  ladderTrace?: LadderTrace;
  config: WorkshopPlcConfig;
  onChangeConfig: (next: WorkshopPlcConfig) => void;
}

export type S71200ModalProps = S71200PanelProps | S71200WorkshopProps;

export const S71200Modal: React.FC<S71200ModalProps> = (props) => {
  const { open, onClose } = props;
  const [tab, setTab] = useState<'online' | 'pins'>('online');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setTab('online');
  }, [open]);

  if (!open) return null;

  // Workshop mode: open directly into the full-screen white Siemens TIA Portal · STEP 7 Basic studio
  if (props.mode === 'workshop') {
    const mcMissingWs = props.config.mcInserted === false;
    const isStopWs = props.config.cpuMode === 'STOP';
    return (
      <LadderEditor
        directFullScreen
        onClose={onClose}
        program={configToLadderGrid(props.config)}
        trace={props.ladderTrace}
        powered={props.powered}
        simRunning={props.simRunning}
        cpuRun={!isStopWs && !mcMissingWs}
        cpuMode={props.config.cpuMode}
        config={props.config}
        onChangeConfig={props.onChangeConfig}
        smCount={props.smCount ?? 0}
        p1Link={Boolean(props.p1Link)}
        p2Link={Boolean(props.p2Link)}
        hmiOnline={Boolean(props.hmiOnline)}
        onToggleCpuMode={() =>
          props.onChangeConfig({
            ...props.config,
            cpuMode: props.config.cpuMode === 'RUN' ? 'STOP' : 'RUN',
          })
        }
        onDownload={(nextProgram) => {
          props.onChangeConfig({
            ...props.config,
            rules: [],
            ladder: undefined,
            ladderGrid: nextProgram,
          });
        }}
      />
    );
  }

  // Carousel Panel mode: hardware diagnostics, Force table & pinout reference
  const powered = props.powered;
  const mcMissing = props.mcRemoved;
  const sbMissing = Boolean(props.sbRemoved);
  const isStop = props.plcStop;
  const aqVolts = sbMissing ? 0 : props.aqVolts;
  const aqRaw = sbMissing ? 0 : props.aqRaw;

  const anyForce =
    Object.keys(props.forceDi).length > 0 ||
    Object.keys(props.forceDq).length > 0 ||
    props.forceAqMv !== null;

  const statusText = !powered
    ? 'طافي (مفيش 24V على X10)'
    : mcMissing
      ? 'ERROR / MAINT · كارت MC منزوع'
      : isStop
        ? 'STOP · متوقف'
        : 'RUN · شغّال';

  const statusTone = !powered
    ? 'border-slate-600 text-slate-300 bg-slate-900/70'
    : mcMissing
      ? 'border-rose-500/70 text-rose-200 bg-rose-950/50'
      : isStop
        ? 'border-amber-500/70 text-amber-200 bg-amber-950/40'
        : 'border-emerald-500/70 text-emerald-200 bg-emerald-950/40';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-700 bg-[#11192b] text-slate-100 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#0c1322] px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Cpu className="h-5 w-5 shrink-0 text-teal-400" />
              <h2 className="m-0 text-base font-bold text-white" dir="ltr">
                SIMATIC S7-1200 · CPU 1215C + SM 1221 DC
              </h2>
            </div>
            <p className="m-0 mt-1 text-xs text-slate-400" dir="ltr">
              6ES7 215-1HG40-0XB0 · SM 1221 DC (DI 16 × 24VDC) · SB 1232 AQ (6ES7 232-4HA30-0XB0) · MAC 8C-F3-19-DB-6F-AB
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-800 bg-[#141f35] px-4 py-2.5 sm:grid-cols-4">
          <div className={`rounded-lg border px-2.5 py-1.5 text-xs ${statusTone}`}>
            <div className="text-[10px] opacity-80">حالة الـ CPU</div>
            <div className="mt-0.5 font-bold">{statusText}</div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-[#0d1526] px-2.5 py-1.5 text-xs">
            <div className="text-[10px] text-slate-400">خرج كارت SB 1232 AQ (X19)</div>
            <div className="mt-0.5 font-mono-tech font-bold text-cyan-300 tabular-nums" dir="ltr">
              {sbMissing ? 'غير مركّب' : `${aqVolts.toFixed(2)} V · ${aqRaw}`}
            </div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-[#0d1526] px-2.5 py-1.5 text-xs">
            <div className="text-[10px] text-slate-400">PROFINET X1 P1R</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-bold">
              <Network className="h-3.5 w-3.5 text-sky-400" />
              <span className={props.plcLink ? 'text-emerald-300' : 'text-slate-400'}>
                {props.plcLink ? 'LINK UP' : 'NO LINK'}
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-[#0d1526] px-2.5 py-1.5 text-xs">
            <div className="text-[10px] text-slate-400">حالة Force / MC X50</div>
            <div className="mt-0.5 font-bold">
              {anyForce ? (
                <span className="text-amber-300">▲ FORCE نشط</span>
              ) : mcMissing ? (
                <span className="text-rose-300">▲ كارت MC منزوع</span>
              ) : (
                <span className="text-slate-300">طبيعي · MC راكب</span>
              )}
            </div>
          </div>
        </div>

        {/* Hardware Quick Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-[#10182a] px-4 py-2">
          <button
            type="button"
            onClick={props.onToggleStop}
            className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              isStop
                ? 'border-emerald-500/60 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/30'
                : 'border-amber-500/60 bg-amber-600/20 text-amber-200 hover:bg-amber-600/30'
            }`}
          >
            {isStop ? <Play className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
            <span>{isStop ? 'تشغيل RUN' : 'إيقاف STOP'}</span>
          </button>

          <button
            type="button"
            onClick={() => props.onToggleSb?.()}
            className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              sbMissing
                ? 'border-amber-500/70 bg-amber-600/20 text-amber-200'
                : 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{sbMissing ? 'ركّب كارت SB 1232 AQ' : 'كارت SB 1232 AQ مركّب'}</span>
          </button>

          <button
            type="button"
            onClick={props.onToggleMc}
            className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${
              mcMissing
                ? 'border-rose-500 bg-rose-600/25 text-rose-200'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5" />
            <span>{mcMissing ? 'ركّب كارت MC (X50)' : 'اخلع كارت MC (اختبار)'}</span>
          </button>

          {anyForce && (
            <button
              type="button"
              onClick={props.onClearForces}
              className="flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-400/70 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إلغاء كل الـ Force</span>
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-[#0d1525] px-4">
          <button
            type="button"
            onClick={() => setTab('online')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition ${
              tab === 'online'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>TIA Online و Force</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('pins')}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition ${
              tab === 'pins'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>الأطراف (X10 / X11 / X19 / X12)</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {tab === 'online' && (
            <>
              {/* SB 1232 AQ Live & Force */}
              <div className="rounded-xl border border-cyan-500/40 bg-[#0d1526] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-cyan-300">كارت الإشارة SB 1232 AQ (X19: 0M / 0)</div>
                    <div className="font-mono-tech text-[11px] text-slate-400 tabular-nums" dir="ltr">
                      QW64 = {aqRaw} (0..27648) → {aqVolts.toFixed(2)} VDC → V20 {((aqVolts / 10) * 50).toFixed(1)} Hz
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      props.onSetForceAqMv(props.forceAqMv === null ? Math.round(aqVolts * 1000) : null)
                    }
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      props.forceAqMv !== null
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {props.forceAqMv !== null ? '▲ Force نشط (رجوع Auto)' : 'Force فولت AQ0'}
                  </button>
                </div>
                {props.forceAqMv !== null && (
                  <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/50 bg-amber-950/30 p-2">
                    <span className="font-mono-tech font-bold text-amber-200 tabular-nums" dir="ltr">
                      {(props.forceAqMv / 1000).toFixed(1)} V
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={props.forceAqMv / 1000}
                      onChange={(e) => props.onSetForceAqMv(Math.round(parseFloat(e.target.value) * 1000))}
                      className="min-w-[160px] flex-1 accent-amber-400"
                    />
                  </div>
                )}
              </div>

              {/* DI & DQ Force Grids */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-slate-700/80 bg-[#0d1526] p-3">
                  <div className="mb-2 font-bold text-sky-300">المداخل الرقمية DI a/b (X10)</div>
                  <div className="space-y-1.5">
                    {Array.from({ length: 9 }, (_, idx) => {
                      const isOn = Boolean(props.ins[idx]);
                      const forcedVal = props.forceDi[idx];
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#141f35] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block h-2.5 w-2.5 rounded-full ${
                                isOn ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="font-mono-tech text-[11px] font-bold text-slate-200" dir="ltr">
                              {PANEL_DI_LABELS[idx]}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {(['auto', '1', '0'] as const).map((modeBtn) => {
                              const active =
                                modeBtn === 'auto'
                                  ? forcedVal === undefined
                                  : modeBtn === '1'
                                    ? forcedVal === true
                                    : forcedVal === false;
                              return (
                                <button
                                  key={modeBtn}
                                  type="button"
                                  onClick={() =>
                                    props.onSetForceDi(idx, modeBtn === 'auto' ? undefined : modeBtn === '1')
                                  }
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                    active
                                      ? modeBtn === 'auto'
                                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                        : 'border-amber-400 bg-amber-500/25 text-amber-200'
                                      : 'border-slate-700 bg-slate-900 text-slate-400'
                                  }`}
                                >
                                  {modeBtn === 'auto' ? 'Auto' : `F:${modeBtn}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-700/80 bg-[#0d1526] p-3">
                  <div className="mb-2 font-bold text-emerald-300">المخارج الرقمية DQ a/b (X12)</div>
                  <div className="space-y-1.5">
                    {Array.from({ length: 8 }, (_, idx) => {
                      const isOn = Boolean(props.qs[idx]);
                      const forcedVal = props.forceDq[idx];
                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#141f35] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block h-2.5 w-2.5 rounded-full ${
                                isOn ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="font-mono-tech text-[11px] font-bold text-slate-200" dir="ltr">
                              {PANEL_DQ_LABELS[idx]}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {(['auto', '1', '0'] as const).map((modeBtn) => {
                              const active =
                                modeBtn === 'auto'
                                  ? forcedVal === undefined
                                  : modeBtn === '1'
                                    ? forcedVal === true
                                    : forcedVal === false;
                              return (
                                <button
                                  key={modeBtn}
                                  type="button"
                                  onClick={() =>
                                    props.onSetForceDq(idx, modeBtn === 'auto' ? undefined : modeBtn === '1')
                                  }
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                    active
                                      ? modeBtn === 'auto'
                                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                        : 'border-amber-400 bg-amber-500/25 text-amber-200'
                                      : 'border-slate-700 bg-slate-900 text-slate-400'
                                  }`}
                                >
                                  {modeBtn === 'auto' ? 'Auto' : `F:${modeBtn}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'pins' && (
            <div className="space-y-3">
              {[
                {
                  code: 'X10 · 24VDC INPUTS',
                  desc: 'الشريط العلوي (20 مسمار): تغذية الـ CPU (L+ / M / ⏚)، مخرج تغذية الحساسات (L+ / M)، مشترك المداخل 1M، ثم 14 مدخل رقمي DI a (I0.0–I0.7) و DI b (I1.0–I1.5).',
                },
                {
                  code: 'X11 · ANALOG ONBOARD (AQ / AI)',
                  desc: 'الروزتة العلوية على اليمين: 2M / 0 / 1 لخرج/أرضي الأنالوج المدمج، و 3M / 0 / 1 لمدخلين أنالوج 0–10V (AI 0 / AI 1).',
                },
                {
                  code: 'SB 1232 AQ · X19 (6ES7 232-4HA30-0XB0)',
                  desc: 'كارت الإشارة المركّب في منتصف الـ CPU: يخرج إشارة سرعة ±10VDC أو 0–20mA بدقة 12-bit من الروزتة السفلية X19 (سلك 5 على 0M وسلك 2 على 0/AQ0 إلى طرف 5 و 2 في الإنفرتر SINAMICS V20).',
                },
                {
                  code: 'X12 · RELAY OUTPUTS (DQ a / DQ b)',
                  desc: 'مخارج ريليه معزولة بقدرة 2A لكل نقطة: المشترك 1L يغذي Q0.0–Q0.4، والمشترك 2L يغذي Q0.5–Q0.7 و Q1.0–Q1.1.',
                },
                {
                  code: 'X1 P1R / P2R · PROFINET (LAN) & X50 MC',
                  desc: 'منفذا إيثرنت للربط مع السويتش SW-1 وشاشة KTP400 والكمبيوتر PC1 (MAC 8C-F3-19-DB-6F-AB)، وفتحة X50 على اليمين لكارت الميموري SIMATIC Memory Card.',
                },
              ].map((item) => (
                <div key={item.code} className="rounded-xl border border-slate-700 bg-[#0d1526] p-3">
                  <div className="font-mono-tech font-bold text-sky-300" dir="ltr">
                    {item.code}
                  </div>
                  <p className="m-0 mt-1 leading-6 text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
