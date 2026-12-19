import React, { useEffect, useState } from 'react';
import {
  Cpu,
  HardDrive,
  Layers,
  Network,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Square,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  PlcInputBit,
  PlcOutputBit,
  PlcRuleMode,
  WorkshopPlcConfig,
  WorkshopPlcRule,
} from '../types/workshop';

const DI_LIST: PlcInputBit[] = [
  'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7',
  'I1.0', 'I1.1', 'I1.2', 'I1.3', 'I1.4', 'I1.5',
];

const DQ_LIST: PlcOutputBit[] = [
  'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1',
];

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

const RULE_MODE_LABELS: Record<PlcRuleMode, string> = {
  follow: 'مباشر (= A)',
  not: 'عكس (NOT A)',
  and: 'و (A AND B)',
  or: 'أو (A OR B)',
  latch: 'لاتش (Set A / Stop B)',
  ton: 'تايمر تأخير (TON A)',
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
  config: WorkshopPlcConfig;
  onChangeConfig: (next: WorkshopPlcConfig) => void;
}

export type S71200ModalProps = S71200PanelProps | S71200WorkshopProps;

const WORKSHOP_PRESETS: Array<{ id: string; title: string; desc: string; build: () => WorkshopPlcConfig }> = [
  {
    id: 'latch',
    title: 'Start / Stop موتور (Latch)',
    desc: 'I0.0 تشغيل و I0.1 إيقاف (NC) لخرج Q0.0، و Q0.1 لمبة توقف',
    build: () => ({
      cpuMode: 'RUN',
      doorsOpen: true,
      mcInserted: true,
      aqMode: 'manual',
      aqVolts: 5.0,
      forceI: {},
      forceQ: {},
      forceAqVolts: null,
      rules: [
        { out: 'Q0.0', mode: 'latch', inA: 'I0.0', inB: 'I0.1' },
        { out: 'Q0.1', mode: 'not', inA: 'I0.0' },
      ],
    }),
  },
  {
    id: 'ton',
    title: 'تتابع بتايمر 3 ثواني (TON)',
    desc: 'I0.0 يشغّل Q0.0 فوراً، وبعد 3 ثواني يشغّل Q0.1 تلقائياً',
    build: () => ({
      cpuMode: 'RUN',
      doorsOpen: true,
      mcInserted: true,
      aqMode: 'manual',
      aqVolts: 7.5,
      forceI: {},
      forceQ: {},
      forceAqVolts: null,
      rules: [
        { out: 'Q0.0', mode: 'follow', inA: 'I0.0' },
        { out: 'Q0.1', mode: 'ton', inA: 'I0.0', delaySec: 3 },
      ],
    }),
  },
  {
    id: 'and_or',
    title: 'توصيل شرطي (AND / OR)',
    desc: 'Q0.0 يشتغل لما I0.0 و I0.1 يكونوا ON مع بعض · Q0.2 أو',
    build: () => ({
      cpuMode: 'RUN',
      doorsOpen: true,
      mcInserted: true,
      aqMode: 'manual',
      aqVolts: 6.0,
      forceI: {},
      forceQ: {},
      forceAqVolts: null,
      rules: [
        { out: 'Q0.0', mode: 'and', inA: 'I0.0', inB: 'I0.1' },
        { out: 'Q0.2', mode: 'or', inA: 'I0.2', inB: 'I0.3' },
      ],
    }),
  },
  {
    id: 'v20_steps',
    title: 'سرعات الإنفرتر 0–10V (SB 1232)',
    desc: 'Q0.0 لتشغيل V20 (طرف 8) + كارت SB 1232 AQ يطلع 3V / 6V / 10V حسب I0.2–I0.4',
    build: () => ({
      cpuMode: 'RUN',
      doorsOpen: true,
      mcInserted: true,
      aqMode: 'step',
      aqVolts: 5.0,
      aqSteps: [
        { input: 'I0.2', volts: 3.0 },
        { input: 'I0.3', volts: 6.0 },
        { input: 'I0.4', volts: 10.0 },
      ],
      forceI: {},
      forceQ: {},
      forceAqVolts: null,
      rules: [
        { out: 'Q0.0', mode: 'latch', inA: 'I0.0', inB: 'I0.1' },
        { out: 'Q0.1', mode: 'follow', inA: 'I0.2' },
      ],
    }),
  },
];

export const S71200Modal: React.FC<S71200ModalProps> = (props) => {
  const { open, onClose, mode } = props;
  const [tab, setTab] = useState<'online' | 'logic' | 'pins'>(
    mode === 'workshop' ? 'logic' : 'online',
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setTab(mode === 'workshop' ? 'logic' : 'online');
    }
  }, [open, mode]);

  if (!open) return null;

  const isPanel = props.mode === 'panel';
  const powered = props.powered;
  const mcMissing = isPanel ? props.mcRemoved : props.config.mcInserted === false;
  const sbMissing = isPanel ? Boolean(props.sbRemoved) : props.config.sbInserted === false;
  const isStop = isPanel ? props.plcStop : props.config.cpuMode === 'STOP';
  const aqVolts = sbMissing ? 0 : props.aqVolts;
  const aqRaw = sbMissing ? 0 : isPanel ? props.aqRaw : Math.round((aqVolts / 10) * 27648);

  const hasPanelForce = isPanel
    ? Object.keys(props.forceDi).length > 0 ||
      Object.keys(props.forceDq).length > 0 ||
      props.forceAqMv !== null
    : false;
  const hasWsForce = !isPanel
    ? Object.keys(props.config.forceI).length > 0 ||
      Object.keys(props.config.forceQ).length > 0 ||
      (props.config.forceAqVolts !== null && props.config.forceAqVolts !== undefined)
    : false;
  const anyForce = hasPanelForce || hasWsForce;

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
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-700 bg-[#11192b] text-slate-100 shadow-2xl sm:rounded-2xl"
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

        {/* Live Telemetry & Hardware Actions Strip */}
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
              <span className={isPanel ? (props.plcLink ? 'text-emerald-300' : 'text-slate-400') : 'text-slate-300'}>
                {isPanel ? (props.plcLink ? 'LINK UP' : 'NO LINK') : '100Mbps Ready'}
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
            onClick={() => {
              if (isPanel) props.onToggleStop();
              else
                props.onChangeConfig({
                  ...props.config,
                  cpuMode: props.config.cpuMode === 'RUN' ? 'STOP' : 'RUN',
                });
            }}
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
            onClick={() => {
              if (isPanel) props.onToggleSb?.();
              else
                props.onChangeConfig({
                  ...props.config,
                  sbInserted: props.config.sbInserted === false,
                });
            }}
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
            onClick={() => {
              if (isPanel) props.onToggleMc();
              else
                props.onChangeConfig({
                  ...props.config,
                  mcInserted: props.config.mcInserted === false,
                });
            }}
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
              onClick={() => {
                if (isPanel) props.onClearForces();
                else
                  props.onChangeConfig({
                    ...props.config,
                    forceI: {},
                    forceQ: {},
                    forceAqVolts: null,
                  });
              }}
              className="flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-400/70 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إلغاء كل الـ Force</span>
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-[#0d1525] px-4">
          {!isPanel && (
            <button
              type="button"
              onClick={() => setTab('logic')}
              className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-bold transition ${
                tab === 'logic'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>برمجة المنطق و 0-10V</span>
            </button>
          )}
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
          {/* TAB: WORKSHOP LOGIC BUILDER */}
          {tab === 'logic' && !isPanel && (
            <>
              {!props.simRunning && (
                <div className="rounded-lg border border-sky-500/40 bg-sky-950/30 px-3 py-2 text-sky-200">
                  التعديلات بتتحفظ فوراً في المشروع. اضغط «تشغيل» في شريط الورشة لتشغيل المحاكاة ومراقبة المداخل والمخارج.
                </div>
              )}

              {/* Presets */}
              <div>
                <div className="mb-2 font-bold text-slate-200">برامج جاهزة سريعة:</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {WORKSHOP_PRESETS.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => props.onChangeConfig(pr.build())}
                      className="rounded-xl border border-slate-700 bg-[#0d1526] p-2.5 text-right transition hover:border-sky-400"
                    >
                      <div className="font-bold text-sky-300">{pr.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{pr.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Logic Rules */}
              <div className="rounded-xl border border-slate-700/80 bg-[#0d1526] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-white">قواعد المخارج الرقمية (DQ · X12 RELAY OUTPUTS)</div>
                    <div className="text-[11px] text-slate-400">
                      حدّد منطق كل مخرج (Q0.0–Q1.1). المشترك 1L يغذي Q0.0–Q0.4، والمشترك 2L يغذي Q0.5–Q1.1.
                    </div>
                  </div>
                  {props.config.rules.length < DQ_LIST.length && (
                    <button
                      type="button"
                      onClick={() => {
                        const used = new Set(props.config.rules.map((r) => r.out));
                        const nextQ = DQ_LIST.find((q) => !used.has(q));
                        if (!nextQ) return;
                        const nextRule: WorkshopPlcRule = { out: nextQ, mode: 'follow', inA: 'I0.0' };
                        props.onChangeConfig({
                          ...props.config,
                          rules: [...props.config.rules, nextRule],
                        });
                      }}
                      className="flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-sky-500/60 bg-sky-500/15 px-2.5 font-bold text-sky-200 hover:bg-sky-500/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إضافة مخرج</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {props.config.rules.map((rule, idx) => {
                    const needsB = rule.mode === 'and' || rule.mode === 'or' || rule.mode === 'latch';
                    const isTon = rule.mode === 'ton';
                    const isOn = Boolean(props.dqBits[rule.out]);
                    return (
                      <div
                        key={`${rule.out}-${idx}`}
                        className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-700 bg-[#141f35] p-2"
                      >
                        <span
                          className={`inline-block h-2.5 w-2.5 rounded-full ${
                            isOn ? 'bg-emerald-400' : 'bg-slate-600'
                          }`}
                        />
                        <select
                          aria-label="المخرج"
                          value={rule.out}
                          onChange={(e) => {
                            const nextRules = props.config.rules.map((r, i) =>
                              i === idx ? { ...r, out: e.target.value as PlcOutputBit } : r,
                            );
                            props.onChangeConfig({ ...props.config, rules: nextRules });
                          }}
                          className="h-8 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech font-bold text-emerald-300"
                          dir="ltr"
                        >
                          {DQ_LIST.map((q) => (
                            <option key={q} value={q}>
                              {q}
                            </option>
                          ))}
                        </select>

                        <span className="text-slate-400">=</span>

                        <select
                          aria-label="نوع المنطق"
                          value={rule.mode}
                          onChange={(e) => {
                            const nextMode = e.target.value as PlcRuleMode;
                            const nextRules = props.config.rules.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    mode: nextMode,
                                    inB: r.inB ?? 'I0.1',
                                    delaySec: r.delaySec ?? 3,
                                  }
                                : r,
                            );
                            props.onChangeConfig({ ...props.config, rules: nextRules });
                          }}
                          className="h-8 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-semibold text-slate-100"
                        >
                          {(Object.keys(RULE_MODE_LABELS) as PlcRuleMode[]).map((m) => (
                            <option key={m} value={m}>
                              {RULE_MODE_LABELS[m]}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="المدخل الأول"
                          value={rule.inA}
                          onChange={(e) => {
                            const nextRules = props.config.rules.map((r, i) =>
                              i === idx ? { ...r, inA: e.target.value as PlcInputBit } : r,
                            );
                            props.onChangeConfig({ ...props.config, rules: nextRules });
                          }}
                          className="h-8 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech text-sky-300"
                          dir="ltr"
                        >
                          {DI_LIST.map((di) => (
                            <option key={di} value={di}>
                              {di}
                            </option>
                          ))}
                        </select>

                        {needsB && (
                          <select
                            aria-label="المدخل الثاني"
                            value={rule.inB || 'I0.1'}
                            onChange={(e) => {
                              const nextRules = props.config.rules.map((r, i) =>
                                i === idx ? { ...r, inB: e.target.value as PlcInputBit } : r,
                              );
                              props.onChangeConfig({ ...props.config, rules: nextRules });
                            }}
                            className="h-8 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech text-amber-300"
                            dir="ltr"
                          >
                            {DI_LIST.map((di) => (
                              <option key={di} value={di}>
                                {rule.mode === 'latch' ? `Stop: ${di}` : di}
                              </option>
                            ))}
                          </select>
                        )}

                        {isTon && (
                          <label className="flex items-center gap-1 text-slate-300">
                            <span>زمن:</span>
                            <input
                              type="number"
                              min={0.5}
                              max={30}
                              step={0.5}
                              value={rule.delaySec ?? 3}
                              onChange={(e) => {
                                const val = Math.max(0.5, Math.min(30, Number(e.target.value) || 3));
                                const nextRules = props.config.rules.map((r, i) =>
                                  i === idx ? { ...r, delaySec: val } : r,
                                );
                                props.onChangeConfig({ ...props.config, rules: nextRules });
                              }}
                              className="h-8 w-16 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech text-amber-300 tabular-nums"
                              dir="ltr"
                            />
                            <span>ث</span>
                          </label>
                        )}

                        <button
                          type="button"
                          aria-label="حذف القاعدة"
                          onClick={() => {
                            const nextRules = props.config.rules.filter((_, i) => i !== idx);
                            props.onChangeConfig({ ...props.config, rules: nextRules });
                          }}
                          className="mr-auto flex h-8 w-8 items-center justify-center rounded-md border border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SB 1232 AQ Analog Output Config */}
              <div className="rounded-xl border border-cyan-500/40 bg-[#0d1526] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-cyan-300">كارت الأنالوج SB 1232 AQ (أطراف X19: 0M و AQ0)</div>
                    <div className="text-[11px] text-slate-400">
                      وصّل <bdi dir="ltr">AQ0 → V20(2)</bdi> و <bdi dir="ltr">0M → V20(5)</bdi> للتحكم في تردد الإنفرتر <bdi dir="ltr">(0–10V = 0–50Hz)</bdi>.
                    </div>
                  </div>
                  <div className="flex rounded-lg border border-slate-700 bg-[#0a101d] p-0.5">
                    <button
                      type="button"
                      onClick={() => props.onChangeConfig({ ...props.config, aqMode: 'manual' })}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                        props.config.aqMode === 'manual' ? 'bg-cyan-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      قيمة ثابتة
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        props.onChangeConfig({
                          ...props.config,
                          aqMode: 'step',
                          aqSteps: props.config.aqSteps?.length
                            ? props.config.aqSteps
                            : [
                                { input: 'I0.2', volts: 3.0 },
                                { input: 'I0.3', volts: 6.0 },
                                { input: 'I0.4', volts: 10.0 },
                              ],
                        })
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                        props.config.aqMode === 'step' ? 'bg-cyan-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      سرعات من DI
                    </button>
                  </div>
                </div>

                {props.config.aqMode === 'manual' ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-700 bg-[#141f35] p-2.5">
                    <span className="font-mono-tech font-bold text-cyan-200 tabular-nums" dir="ltr">
                      {props.config.aqVolts.toFixed(1)} V ({((props.config.aqVolts / 10) * 50).toFixed(1)} Hz)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={props.config.aqVolts}
                      onChange={(e) =>
                        props.onChangeConfig({
                          ...props.config,
                          aqVolts: parseFloat(e.target.value),
                        })
                      }
                      className="min-w-[160px] flex-1 accent-cyan-400"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(props.config.aqSteps || []).map((st, sIdx) => (
                      <div
                        key={sIdx}
                        className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-700 bg-[#141f35] p-2"
                      >
                        <span className="text-slate-400">عند تفعيل</span>
                        <select
                          value={st.input}
                          onChange={(e) => {
                            const nextSteps = (props.config.aqSteps || []).map((x, i) =>
                              i === sIdx ? { ...x, input: e.target.value as PlcInputBit } : x,
                            );
                            props.onChangeConfig({ ...props.config, aqSteps: nextSteps });
                          }}
                          className="h-8 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech text-sky-300"
                          dir="ltr"
                        >
                          {DI_LIST.map((di) => (
                            <option key={di} value={di}>
                              {di}
                            </option>
                          ))}
                        </select>
                        <span className="text-slate-400">اخرج</span>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.5}
                          value={st.volts}
                          onChange={(e) => {
                            const v = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                            const nextSteps = (props.config.aqSteps || []).map((x, i) =>
                              i === sIdx ? { ...x, volts: v } : x,
                            );
                            props.onChangeConfig({ ...props.config, aqSteps: nextSteps });
                          }}
                          className="h-8 w-20 rounded-md border border-slate-600 bg-[#0b1220] px-2 font-mono-tech text-cyan-300 tabular-nums"
                          dir="ltr"
                        />
                        <span className="font-mono-tech text-slate-300 tabular-nums" dir="ltr">
                          V ({((st.volts / 10) * 50).toFixed(0)} Hz)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB: TIA ONLINE & FORCE TABLE */}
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isPanel) {
                          props.onSetForceAqMv(props.forceAqMv === null ? Math.round(aqVolts * 1000) : null);
                        } else {
                          props.onChangeConfig({
                            ...props.config,
                            forceAqVolts:
                              props.config.forceAqVolts !== null && props.config.forceAqVolts !== undefined
                                ? null
                                : aqVolts,
                          });
                        }
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                        (isPanel ? props.forceAqMv !== null : props.config.forceAqVolts !== null && props.config.forceAqVolts !== undefined)
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-slate-600 bg-slate-800 text-slate-300'
                      }`}
                    >
                      {(isPanel ? props.forceAqMv !== null : props.config.forceAqVolts !== null && props.config.forceAqVolts !== undefined)
                        ? '▲ Force نشط (رجوع Auto)'
                        : 'Force فولت AQ0'}
                    </button>
                  </div>
                </div>
                {(isPanel ? props.forceAqMv !== null : props.config.forceAqVolts !== null && props.config.forceAqVolts !== undefined) && (
                  <div className="mt-2 flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/50 bg-amber-950/30 p-2">
                    <span className="font-mono-tech font-bold text-amber-200 tabular-nums" dir="ltr">
                      {(isPanel ? (props.forceAqMv ?? 0) / 1000 : props.config.forceAqVolts ?? 0).toFixed(1)} V
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={isPanel ? (props.forceAqMv ?? 0) / 1000 : props.config.forceAqVolts ?? 0}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        if (isPanel) props.onSetForceAqMv(Math.round(v * 1000));
                        else props.onChangeConfig({ ...props.config, forceAqVolts: v });
                      }}
                      className="min-w-[160px] flex-1 accent-amber-400"
                    />
                  </div>
                )}
              </div>

              {/* DI & DQ Force Grids */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {/* Digital Inputs */}
                <div className="rounded-xl border border-slate-700/80 bg-[#0d1526] p-3">
                  <div className="mb-2 font-bold text-sky-300">المداخل الرقمية DI a/b (X10)</div>
                  <div className="space-y-1.5">
                    {(isPanel ? Array.from({ length: 9 }, (_, i) => i) : DI_LIST).map((item) => {
                      const idx = typeof item === 'number' ? item : -1;
                      const diKey = typeof item === 'string' ? item : (`I0.${idx}` as PlcInputBit);
                      const isOn = isPanel ? Boolean(props.ins[idx]) : Boolean(props.diBits[diKey]);
                      const forcedVal = isPanel ? props.forceDi[idx] : props.config.forceI[diKey];
                      const label = isPanel ? PANEL_DI_LABELS[idx] : diKey;

                      const setForce = (next: boolean | undefined) => {
                        if (isPanel) {
                          props.onSetForceDi(idx, next);
                        } else {
                          const nextForceI = { ...props.config.forceI };
                          if (next === undefined) delete nextForceI[diKey];
                          else nextForceI[diKey] = next;
                          props.onChangeConfig({ ...props.config, forceI: nextForceI });
                        }
                      };

                      return (
                        <div
                          key={String(item)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#141f35] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block h-2.5 w-2.5 rounded-full ${
                                isOn ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="font-mono-tech text-[11px] font-bold text-slate-200" dir="ltr">
                              {label}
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
                                    setForce(modeBtn === 'auto' ? undefined : modeBtn === '1')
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

                {/* Digital Outputs */}
                <div className="rounded-xl border border-slate-700/80 bg-[#0d1526] p-3">
                  <div className="mb-2 font-bold text-emerald-300">المخارج الرقمية DQ a/b (X12)</div>
                  <div className="space-y-1.5">
                    {(isPanel ? Array.from({ length: 8 }, (_, i) => i) : DQ_LIST).map((item) => {
                      const idx = typeof item === 'number' ? item : -1;
                      const dqKey = typeof item === 'string' ? item : (`Q0.${idx}` as PlcOutputBit);
                      const isOn = isPanel ? Boolean(props.qs[idx]) : Boolean(props.dqBits[dqKey]);
                      const forcedVal = isPanel ? props.forceDq[idx] : props.config.forceQ[dqKey];
                      const label = isPanel ? PANEL_DQ_LABELS[idx] : dqKey;

                      const setForce = (next: boolean | undefined) => {
                        if (isPanel) {
                          props.onSetForceDq(idx, next);
                        } else {
                          const nextForceQ = { ...props.config.forceQ };
                          if (next === undefined) delete nextForceQ[dqKey];
                          else nextForceQ[dqKey] = next;
                          props.onChangeConfig({ ...props.config, forceQ: nextForceQ });
                        }
                      };

                      return (
                        <div
                          key={String(item)}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#141f35] px-2.5 py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-block h-2.5 w-2.5 rounded-full ${
                                isOn ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="font-mono-tech text-[11px] font-bold text-slate-200" dir="ltr">
                              {label}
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
                                    setForce(modeBtn === 'auto' ? undefined : modeBtn === '1')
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

          {/* TAB: PINOUT & HARDWARE TERMINALS */}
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
