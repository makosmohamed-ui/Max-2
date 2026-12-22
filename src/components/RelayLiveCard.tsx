import React from 'react';
import { BookOpen, Plug, Unplug, X } from 'lucide-react';
import type { DerivedState, RelayKey, SimState } from '../types/sim';

interface RelayLiveCardProps {
  open: boolean;
  relayKey: RelayKey;
  sim: SimState;
  derived: DerivedState;
  onSelectRelay: (rk: RelayKey) => void;
  onTogglePull: (rk: RelayKey) => void;
  onOpenReference: () => void;
  onClose: () => void;
}

interface RelaySpec {
  key: RelayKey;
  tag: string;
  role: string;
  a1Source: string;
  a2Source: string;
  comLabel: string;
  noLabel: string;
  ncLabel: string;
  loadColor: string;
  isCoilOn: (d: DerivedState, s: SimState) => boolean;
  isContactClosed: (d: DerivedState) => boolean;
  isComLive: (d: DerivedState) => boolean;
  a1Live: (d: DerivedState) => boolean;
  a2Live: (d: DerivedState) => boolean;
}

const RELAY_SPECS: RelaySpec[] = [
  {
    key: 'r1',
    tag: 'R1',
    role: 'تشغيل بريزة الكمبيوتر SK-1 (عزل 24V ← 220V)',
    a1Source: 'PLC Q0.0 (+24V)',
    a2Source: 'X1.024#4 (024V)',
    comLabel: 'X1.L1#2 (220V L1)',
    noLabel: 'بريزة SK-1 (L1.3)',
    ncLabel: 'غير مستخدم',
    loadColor: '#ef4444',
    isCoilOn: (d) => d.rCoils.r1,
    isContactClosed: (d) => d.r1,
    isComLive: (d) => d.main,
    a1Live: (d) => d.rCoils.r1,
    a2Live: (d) => d.v,
  },
  {
    key: 'r2',
    tag: 'R2',
    role: 'أمر تشغيل الإنفرتر RUN (SINAMICS V20)',
    a1Source: 'PLC Q0.1 (+24V)',
    a2Source: 'كوبري من R1.A2 (024V)',
    comLabel: 'INV طرف 8 (DI1)',
    noLabel: 'INV طرف 13 (+24V)',
    ncLabel: 'غير مستخدم',
    loadColor: '#f59e0b',
    isCoilOn: (d) => d.rCoils.r2,
    isContactClosed: (d) => d.r2,
    isComLive: (d) => d.invok,
    a1Live: (d) => d.rCoils.r2,
    a2Live: (d) => d.v,
  },
  {
    key: 'r3',
    tag: 'R3',
    role: 'لمبات وإشارات الجانب اليمين (نبضة متقطعة)',
    a1Source: 'PLC Q0.5 (+24V)',
    a2Source: 'كوبري من R2.A2 (024V)',
    comLabel: 'X1.024#5 (024V)',
    noLabel: 'سلك 23 (X1.23)',
    ncLabel: 'غير مستخدم',
    loadColor: '#38bdf8',
    isCoilOn: (d) => d.rCoils.r3,
    isContactClosed: (d) => d.r3,
    isComLive: (d) => d.v,
    a1Live: (d) => d.rCoils.r3,
    a2Live: (d) => d.v,
  },
  {
    key: 'r4',
    tag: 'R4',
    role: 'لمبات وإشارات الجانب الشمال (نبضة متقطعة)',
    a1Source: 'PLC Q0.6 (+24V)',
    a2Source: 'كوبري من R3.A2 (024V)',
    comLabel: 'كوبري من R3.11 (024V)',
    noLabel: 'سلك 24 (X1.24)',
    ncLabel: 'غير مستخدم',
    loadColor: '#38bdf8',
    isCoilOn: (d) => d.rCoils.r4,
    isContactClosed: (d) => d.r4,
    isComLive: (d) => d.v,
    a1Live: (d) => d.rCoils.r4,
    a2Live: (d) => d.v,
  },
];

export const RelayLiveCard: React.FC<RelayLiveCardProps> = ({
  open,
  relayKey,
  sim,
  derived,
  onSelectRelay,
  onTogglePull,
  onOpenReference,
  onClose,
}) => {
  if (!open) return null;

  const spec = RELAY_SPECS.find((r) => r.key === relayKey) ?? RELAY_SPECS[0];
  const pulled = Boolean(sim.panel.rPulled[spec.key]);
  const coilOn = spec.isCoilOn(derived, sim);
  const closed = spec.isContactClosed(derived);
  const comLive = spec.isComLive(derived);
  const a1Live = spec.a1Live(derived);
  const a2Live = spec.a2Live(derived);
  const noLive = closed && comLive;
  const ncLive = !closed && !pulled && comLive;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#0f172a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#131d31] px-4 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-100 sm:text-base">
              تشريح ريليه <span dir="ltr">{spec.tag}</span> الحي · Schneider RSL1PVBU
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">{spec.role}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Relay selector tabs */}
        <div className="grid grid-cols-4 gap-1.5 border-b border-slate-800 bg-[#0c1424] px-4 py-2">
          {RELAY_SPECS.map((r) => {
            const active = r.key === spec.key;
            const rClosed = r.isContactClosed(derived);
            const rPulled = sim.panel.rPulled[r.key];
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => onSelectRelay(r.key)}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    rPulled
                      ? 'bg-rose-500'
                      : rClosed
                        ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                        : 'bg-slate-600'
                  }`}
                />
                <span dir="ltr">{r.tag}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Live Schematic */}
        <div className="px-4 pt-3 pb-2">
          <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#090f1d] p-2">
            <svg viewBox="0 0 420 180" className="h-auto w-full" aria-label={`مخطط حي لريليه ${spec.tag}`}>
              {/* Subtle relay enclosure box */}
              <rect
                x="118"
                y="16"
                width="184"
                height="148"
                rx="10"
                fill="#101829"
                stroke={pulled ? '#ef4444' : closed ? '#22c55e' : '#334155'}
                strokeWidth="1.6"
                strokeDasharray={pulled ? '6 4' : undefined}
              />

              {/* Status badge inside top */}
              <text
                x="210"
                y="34"
                textAnchor="middle"
                style={{ font: '700 10.5px sans-serif', fill: pulled ? '#f87171' : closed ? '#4ade80' : '#94a3b8' }}
              >
                {pulled
                  ? 'الريليه مخلوع من القاعدة'
                  : closed
                    ? 'ساحب · 11 ↔ 14 (NO)'
                    : 'سايب · 11 ↔ 12 (NC)'}
              </text>

              {/* LEFT SIDE: COIL (A1 / A2) */}
              {/* A1 wire */}
              <line
                x1="28"
                y1="68"
                x2="146"
                y2="68"
                stroke={a1Live ? '#f59e0b' : '#475569'}
                strokeWidth={a1Live ? '3' : '2'}
              />
              <circle cx="118" cy="68" r="5" fill={a1Live ? '#f59e0b' : '#334155'} stroke="#e2e8f0" strokeWidth="1" />
              <text x="108" y="60" textAnchor="end" style={{ font: '800 11px sans-serif', fill: '#fbbf24', direction: 'ltr' }}>
                A1 (+)
              </text>
              <text x="28" y="83" textAnchor="start" style={{ font: '600 9.5px sans-serif', fill: '#cbd5e1', direction: 'ltr' }}>
                {spec.a1Source}
              </text>

              {/* A2 wire */}
              <line
                x1="28"
                y1="130"
                x2="146"
                y2="130"
                stroke={a2Live ? '#3b82f6' : '#475569'}
                strokeWidth={a2Live ? '3' : '2'}
              />
              <circle cx="118" cy="130" r="5" fill={a2Live ? '#3b82f6' : '#334155'} stroke="#e2e8f0" strokeWidth="1" />
              <text x="108" y="122" textAnchor="end" style={{ font: '800 11px sans-serif', fill: '#60a5fa', direction: 'ltr' }}>
                A2 (-)
              </text>
              <text x="28" y="145" textAnchor="start" style={{ font: '600 9.5px sans-serif', fill: '#cbd5e1', direction: 'ltr' }}>
                {spec.a2Source}
              </text>

              {/* Coil box symbol */}
              <line x1="146" y1="68" x2="146" y2="80" stroke={coilOn ? '#4ade80' : '#64748b'} strokeWidth="2.2" />
              <line x1="146" y1="118" x2="146" y2="130" stroke={coilOn ? '#4ade80' : '#64748b'} strokeWidth="2.2" />
              <rect
                x="132"
                y="80"
                width="28"
                height="38"
                rx="3"
                fill={coilOn ? '#14532d' : '#1e293b'}
                stroke={coilOn ? '#4ade80' : '#64748b'}
                strokeWidth="2"
              />
              <line x1="132" y1="118" x2="160" y2="80" stroke={coilOn ? '#4ade80' : '#64748b'} strokeWidth="1.6" />
              <text x="146" y="146" textAnchor="middle" style={{ font: '700 9px sans-serif', fill: '#94a3b8' }}>
                الكويل
              </text>

              {/* Mechanical magnetic coupling dashed line */}
              <line
                x1="164"
                y1="99"
                x2={closed ? '234' : '226'}
                y2="99"
                stroke={coilOn ? '#4ade80' : '#475569'}
                strokeWidth="1.6"
                strokeDasharray="4 4"
                opacity={pulled ? 0.25 : 0.9}
              />

              {/* RIGHT SIDE: CHANGEOVER CONTACT (11 COM / 12 NC / 14 NO) */}
              {/* 12 NC top fixed contact */}
              <line
                x1="258"
                y1="66"
                x2="394"
                y2="66"
                stroke={ncLive ? '#f87171' : '#475569'}
                strokeWidth={ncLive ? '3' : '2'}
              />
              <circle cx="258" cy="66" r="4.2" fill={ncLive ? '#f87171' : '#0f172a'} stroke="#cbd5e1" strokeWidth="1.4" />
              <circle cx="302" cy="66" r="5" fill={ncLive ? '#f87171' : '#334155'} stroke="#e2e8f0" strokeWidth="1" />
              <text x="312" y="60" textAnchor="start" style={{ font: '800 10.5px sans-serif', fill: '#fca5a5', direction: 'ltr' }}>
                12 NC
              </text>
              <text x="394" y="80" textAnchor="end" style={{ font: '600 9.5px sans-serif', fill: '#94a3b8' }}>
                {spec.ncLabel}
              </text>

              {/* 14 NO bottom fixed contact */}
              <line
                x1="258"
                y1="132"
                x2="394"
                y2="132"
                stroke={noLive ? spec.loadColor : '#475569'}
                strokeWidth={noLive ? '3' : '2'}
              />
              <circle cx="258" cy="132" r="4.2" fill={noLive ? spec.loadColor : '#0f172a'} stroke="#cbd5e1" strokeWidth="1.4" />
              <circle cx="302" cy="132" r="5" fill={noLive ? spec.loadColor : '#334155'} stroke="#e2e8f0" strokeWidth="1" />
              <text x="312" y="126" textAnchor="start" style={{ font: '800 10.5px sans-serif', fill: '#86efac', direction: 'ltr' }}>
                14 NO
              </text>
              <text x="394" y="146" textAnchor="end" style={{ font: '600 9.5px sans-serif', fill: '#cbd5e1', direction: 'ltr' }}>
                {spec.noLabel}
              </text>

              {/* 11 COM pivot wire */}
              <line
                x1="210"
                y1="99"
                x2="210"
                y2="156"
                stroke={comLive ? '#38bdf8' : '#475569'}
                strokeWidth={comLive ? '2.6' : '2'}
              />
              <line
                x1="210"
                y1="156"
                x2="255"
                y2="156"
                stroke={comLive ? '#38bdf8' : '#475569'}
                strokeWidth="2"
              />
              <circle cx="210" cy="99" r="4.5" fill={comLive ? '#38bdf8' : '#1e293b'} stroke="#e2e8f0" strokeWidth="1.4" />
              <text x="200" y="92" textAnchor="end" style={{ font: '800 10.5px sans-serif', fill: '#38bdf8', direction: 'ltr' }}>
                11 COM
              </text>

              {/* Moving contact blade (swings cleanly between 12 NC and 14 NO) */}
              {!pulled && (
                <line
                  x1="210"
                  y1="99"
                  x2={closed ? '257' : '257'}
                  y2={closed ? '130' : '68'}
                  stroke={closed ? '#4ade80' : '#fca5a5'}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  style={{ transition: 'y2 180ms ease, stroke 180ms ease' }}
                />
              )}
              {pulled && (
                <line
                  x1="210"
                  y1="99"
                  x2="236"
                  y2="99"
                  stroke="#ef4444"
                  strokeWidth="2.4"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              دخل الكومن <bdi dir="ltr" className="font-bold text-slate-200">11</bdi>: {spec.comLabel}
            </span>
            <span className={closed ? 'font-bold text-emerald-400' : 'text-slate-400'}>
              {pulled ? 'دائرة مفتوحة' : closed ? '11 موصل بـ 14' : '11 موصل بـ 12'}
            </span>
          </div>
        </div>

        {/* Compact Terminal Breakdown */}
        <div className="grid grid-cols-2 gap-1.5 px-4 pb-3 text-[11px] sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="font-bold text-amber-300" dir="ltr">A1 (موجب الكويل)</div>
            <div className="mt-0.5 text-slate-300">{spec.a1Source}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="font-bold text-sky-300" dir="ltr">A2 (سالب الكويل)</div>
            <div className="mt-0.5 text-slate-300">{spec.a2Source}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="font-bold text-cyan-300" dir="ltr">11 COM (المشترك)</div>
            <div className="mt-0.5 text-slate-300">{spec.comLabel}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5">
            <div className="font-bold text-emerald-300" dir="ltr">14 NO (مفتوح طبيعي)</div>
            <div className="mt-0.5 text-slate-300">{spec.noLabel}</div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 sm:col-span-2">
            <div className="font-bold text-rose-300" dir="ltr">12 NC (مقفول طبيعي)</div>
            <div className="mt-0.5 text-slate-300">
              {spec.ncLabel} {pulled ? '— مفتوح لأن الريليه مخلوع' : closed ? '— مفتوح حالياً (الريليه ساحب)' : '— واصل داخلياً مع 11 حالياً'}
            </div>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 bg-[#131d31] px-4 py-2.5">
          <button
            type="button"
            onClick={() => onTogglePull(spec.key)}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition ${
              pulled
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            {pulled ? <Plug className="h-3.5 w-3.5" /> : <Unplug className="h-3.5 w-3.5" />}
            <span>{pulled ? 'تركيب الريليه في القاعدة' : 'خلع الريليه من القاعدة'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenReference}
            className="mr-auto flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>المرجع الكامل</span>
          </button>
        </div>
      </div>
    </div>
  );
};
