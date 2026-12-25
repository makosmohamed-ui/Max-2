import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  buildHmiTagTable,
  HMI_PROGRAM_SCREENS,
  type HmiProgramScreenId,
} from '../data/kooshaProgramData';
import { taskTimeFromSpeed } from '../engine/carouselLogic';
import type { DerivedState, SimState } from '../types/sim';

interface KooshaHmiProgramModalProps {
  open: boolean;
  sim: SimState;
  derived: DerivedState;
  onClose: () => void;
}

type HmiViewFilter = 'all' | 'arch' | 'screens' | 'tags';

interface ScreenFieldBinding {
  field: string;
  plcAddr: string;
  direction: 'HMI → PLC' | 'PLC → HMI' | 'قراءة وكتابة' | 'داخلي بالشاشة';
  retain?: boolean;
  liveValue: string;
  noteAr: string;
}

export const KooshaHmiProgramModal: React.FC<KooshaHmiProgramModalProps> = ({
  open,
  sim,
  derived,
  onClose,
}) => {
  const [filter, setFilter] = useState<HmiViewFilter>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const hmiTags = useMemo(() => buildHmiTagTable(sim, derived), [sim, derived]);

  if (!open) return null;

  const hmiPow = derived.v && !sim.cut[1032] && !sim.cut[1033];
  const linked = hmiPow && derived.hmiLink && derived.plcLink && derived.plcPow;
  const plcStopped = linked && !derived.plcRun;
  const diff = sim.count - sim.tgt;
  const taskMin = taskTimeFromSpeed(sim.spd).toFixed(2);

  const activeScreenId: HmiProgramScreenId =
    sim.hs === 'tgt'
      ? 'tgt'
      : sim.hs === 'spd' || (sim.hs === 'set' && sim.adm)
        ? 'settings'
        : sim.hs === 'set'
          ? 'login'
          : 'home';

  const screenBindings: Record<HmiProgramScreenId, ScreenFieldBinding[]> = {
    home: [
      {
        field: 'زر التارجت (أزرق)',
        plcAddr: 'انتقال إلى 02_Target',
        direction: 'داخلي بالشاشة',
        liveValue: activeScreenId === 'tgt' ? 'مفتوحة' : 'جاهز',
        noteAr: 'يفتح شاشة متابعة الإنتاج وتعديل التارجت مباشرة بدون أدمن.',
      },
      {
        field: 'مفتاح F2 / F1',
        plcAddr: 'F2 → 04_TaskTime · F1 → 01_Home',
        direction: 'داخلي بالشاشة',
        liveValue: activeScreenId === 'settings' ? 'شاشة السرعة' : 'جاهز',
        noteAr: 'زر F2 يفتح شاشة السرعة (Task time) مباشرة بدون أدمن، وزر F1 يرجّع للشاشة الرئيسية.',
      },
      {
        field: 'زر Settings (سماوي)',
        plcAddr: 'انتقال إلى 03_Admin_Login',
        direction: 'داخلي بالشاشة',
        liveValue: sim.adm ? 'دخول صيانة' : 'محمي بكلمة سر',
        noteAr: 'يفتح شاشة دخول الصيانة والهندسية (1234) لتعديل الإعدادات الداخلية على الشاشة.',
      },
      {
        field: 'مؤشر اتصال PROFINET',
        plcAddr: 'CPU 1215C ↔ SW-1 ↔ KTP400',
        direction: 'PLC → HMI',
        liveValue: linked ? 'متصل ONLINE' : 'NO PLC',
        noteAr: 'يتحقق من اتصال الشبكة مع الـ PLC؛ عند الانقطاع تظهر القيم ####.',
      },
    ],
    tgt: [
      {
        field: 'Target',
        plcAddr: 'DB1.DBW2 (Int)',
        direction: 'قراءة وكتابة',
        retain: true,
        liveValue: linked ? `${sim.tgt}` : '####',
        noteAr: 'قيمة التارجت المطلوب — تُكتب من الشاشة إلى DB1 في الـ PLC وتُحفظ بـ Retain.',
      },
      {
        field: 'Actul',
        plcAddr: 'DB1.DBW0 (C1.CV)',
        direction: 'PLC → HMI',
        retain: true,
        liveValue: linked ? `${sim.count}` : '####',
        noteAr: 'العدد الفعلي القادم من عدّاد الـ PLC الصاعد C1 (يُحفظ بـ Retain عند فصل الكهرباء).',
      },
      {
        field: 'Diffrence',
        plcAddr: 'DB1.DBW4 (SUB)',
        direction: 'PLC → HMI',
        liveValue: linked ? (diff > 0 ? `+${diff}` : `${diff}`) : '####',
        noteAr: 'ناتج طرح (Actual − Target) المحسوب في Network 09 داخل الـ PLC.',
      },
    ],
    login: [
      {
        field: 'User / Password',
        plcAddr: 'Local Admin Tag',
        direction: 'داخلي بالشاشة',
        liveValue: sim.adm ? 'Admin (مفتوح)' : 'مقفل (1234)',
        noteAr: 'تحقق محلي داخل شاشة KTP400 لصلاحيات الصيانة والهندسية وتعديل إعدادات الشاشة الداخلية (لا يُشترط لفتح التارجت أو السرعة F2).',
      },
    ],
    settings: [
      {
        field: 'Task time',
        plcAddr: 'DB1.DBD6 (Real) → %QW80',
        direction: 'قراءة وكتابة',
        retain: true,
        liveValue: linked ? `${taskMin} MIN (${derived.aqVolts.toFixed(2)}V)` : '####',
        noteAr: 'زمن اللفة (0.50–5.00 دقيقة) يُكتب في DB1، والـ PLC يحوّله عبر NORM_X / SCALE_X إلى 10V–1V على %QW80.',
      },
      {
        field: 'Target',
        plcAddr: 'DB1.DBW2 (Int)',
        direction: 'قراءة وكتابة',
        retain: true,
        liveValue: linked ? `${sim.tgt}` : '####',
        noteAr: 'نفس تاج التارجت في DB1 متاح للتعديل من شاشة الإعدادات أيضاً.',
      },
      {
        field: 'Reset Target',
        plcAddr: '%M3.0 → C1_PROD.R',
        direction: 'HMI → PLC',
        liveValue: !linked ? 'غير متصل' : derived.plcRun ? 'نبضة تصفير جاهزة' : 'يتطلب PLC RUN',
        noteAr: 'يرسل نبضة إلى %M3.0 في الـ PLC لتصفير عدّاد الإنتاج المحتفظ C1 (DB1.Actual = 0).',
      },
    ],
  };

  const statusText = !hmiPow
    ? '24V OFF · الشاشة طافية'
    : !linked
      ? 'NO PLC · الشبكة مفصولة'
      : plcStopped
        ? 'PROFINET · متصل (PLC STOP)'
        : 'PROFINET · متصل بالـ PLC';

  const statusTone = !hmiPow
    ? 'text-slate-500'
    : !linked
      ? 'text-rose-700'
      : plcStopped
        ? 'text-amber-700'
        : 'text-emerald-700';

  const dotTone = !hmiPow
    ? 'bg-slate-400'
    : !linked
      ? 'bg-rose-600'
      : plcStopped
        ? 'bg-amber-500'
        : 'bg-emerald-600';

  const showArch = filter === 'all' || filter === 'arch';
  const showScreens = filter === 'all' || filter === 'screens';
  const showTags = filter === 'all' || filter === 'tags';

  const lineCol = linked ? '#15803d' : '#94a3b8';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-100 text-slate-900"
      role="dialog"
      aria-modal="true"
      aria-label="صفحة برنامج شاشة اللمس KTP400"
      dir="rtl"
    >
      {/* Crisp White Presentation Header */}
      <header className="shrink-0 border-b border-slate-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:px-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="m-0 text-base font-extrabold tracking-tight text-slate-950 sm:text-lg">
                برنامج شاشة اللمس — <bdi dir="ltr" className="font-mono-tech">KTP400 Basic</bdi>
              </h1>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-bold text-slate-600">
                برنامج افتراضي — الماكس
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${statusTone}`}>
                <span className={`h-2 w-2 rounded-full ${dotTone}`} />
                <bdi dir="ltr">{statusText}</bdi>
              </span>
            </div>
            <p className="mt-0.5 mb-0 text-[11.5px] font-medium text-slate-500">
              ربط شاشة <bdi dir="ltr" className="font-mono-tech">SIMATIC KTP400 Basic</bdi> مع المعالج المركزي <bdi dir="ltr" className="font-mono-tech">S7-1200 CPU 1215C</bdi> عبر شبكة <bdi dir="ltr" className="font-mono-tech">PROFINET (SW-1)</bdi>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق صفحة برنامج الشاشة"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 hover:text-slate-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean Section Filter Tabs */}
        <nav
          aria-label="أقسام برنامج الشاشة"
          className="mx-auto mt-2 flex max-w-6xl items-center gap-1 overflow-x-auto border-t border-slate-100 pt-2"
        >
          {(
            [
              ['all', 'الكل'],
              ['arch', 'مخطط الربط مع الـ PLC'],
              ['screens', 'شاشات العرض (4)'],
              ['tags', 'جدول التاجات (HMI Tags)'],
            ] as Array<[HmiViewFilter, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 border-b-2 px-3 py-1.5 text-xs font-bold transition ${
                filter === id
                  ? 'border-emerald-700 text-slate-950'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Scrollable White Engineering Sheet */}
      <main className="flex-1 overflow-auto px-3 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto max-w-5xl space-y-5">
          {/* Section 1: Live PROFINET Architecture Diagram */}
          {showArch && (
            <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/75 px-4 py-2.5">
                <div className="flex items-baseline gap-2.5">
                  <span dir="ltr" className="font-mono-tech text-xs font-extrabold text-slate-900">
                    PROFINET I/O
                  </span>
                  <span className="text-slate-300">|</span>
                  <h2 className="m-0 text-sm font-bold text-slate-900 sm:text-[15px]">
                    مخطط تبادل البيانات بين شاشة KTP400 والـ PLC (العقل المركزي)
                  </h2>
                </div>
                <span className={`text-xs font-bold ${statusTone}`}>
                  {!linked ? 'مفصول' : plcStopped ? 'متصل · PLC STOP' : 'اتصال نشط'}
                </span>
              </header>

              <div className="bg-white p-3 sm:p-4" dir="ltr">
                <svg
                  viewBox="0 0 880 230"
                  className="block h-auto w-full select-none"
                  role="img"
                  aria-label="مخطط اتصال PROFINET بين KTP400 و S7-1200"
                >
                  <defs>
                    <pattern id="hmi-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                      <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#f1f5f9" strokeWidth="0.8" />
                    </pattern>
                  </defs>
                  <rect x="0" y="0" width="880" height="230" fill="url(#hmi-grid)" />

                  {/* KTP400 Box */}
                  <rect
                    x="26"
                    y="30"
                    width="230"
                    height="170"
                    rx="8"
                    fill="#ffffff"
                    stroke={hmiPow ? '#0f172a' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  <rect x="26" y="30" width="230" height="30" rx="8" fill="#f1f5f9" />
                  <line x1="26" y1="60" x2="256" y2="60" stroke="#cbd5e1" strokeWidth="1" />
                  <text x="141" y="49" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="ui-monospace, monospace">
                    HMI · KTP400 Basic
                  </text>
                  <text x="141" y="84" textAnchor="middle" fill="#334155" fontSize="11" fontWeight="700">
                    Target = {linked ? sim.tgt : '####'}
                  </text>
                  <text x="141" y="106" textAnchor="middle" fill="#15803d" fontSize="11" fontWeight="700">
                    Actul = {linked ? sim.count : '####'}
                  </text>
                  <text x="141" y="128" textAnchor="middle" fill={diff >= 0 ? '#15803d' : '#b91c1c'} fontSize="11" fontWeight="700">
                    Diffrence = {linked ? (diff > 0 ? `+${diff}` : diff) : '####'}
                  </text>
                  <text x="141" y="150" textAnchor="middle" fill="#0369a1" fontSize="11" fontWeight="700">
                    Task time = {linked ? `${taskMin} MIN` : '####'}
                  </text>
                  <text x="141" y="178" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="ui-monospace, monospace">
                    [ Reset Target → %M3.0 ]
                  </text>

                  {/* Ethernet Switch SW-1 */}
                  <rect
                    x="355"
                    y="75"
                    width="150"
                    height="80"
                    rx="8"
                    fill="#ffffff"
                    stroke={derived.swPow ? '#0369a1' : '#94a3b8'}
                    strokeWidth="1.8"
                  />
                  <text x="430" y="106" textAnchor="middle" fill="#0f172a" fontSize="11.5" fontWeight="800" fontFamily="ui-monospace, monospace">
                    SW-1 Switch
                  </text>
                  <text x="430" y="126" textAnchor="middle" fill="#475569" fontSize="10" fontFamily="ui-monospace, monospace">
                    PROFINET · 100Mbps
                  </text>
                  <text x="430" y="143" textAnchor="middle" fill={linked ? '#15803d' : '#b91c1c'} fontSize="10" fontWeight="700">
                    {linked ? 'LINK OK' : 'NO LINK'}
                  </text>

                  {/* S7-1200 CPU 1215C Box */}
                  <rect
                    x="604"
                    y="24"
                    width="250"
                    height="182"
                    rx="8"
                    fill="#ffffff"
                    stroke={derived.plcRun ? '#15803d' : plcStopped ? '#b45309' : '#94a3b8'}
                    strokeWidth="2"
                  />
                  <rect x="604" y="24" width="250" height="30" rx="8" fill={derived.plcRun ? '#dcfce7' : plcStopped ? '#fef3c7' : '#f1f5f9'} />
                  <line x1="604" y1="54" x2="854" y2="54" stroke={derived.plcRun ? '#15803d' : plcStopped ? '#b45309' : '#cbd5e1'} strokeWidth="1" />
                  <text x="729" y="43" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="800" fontFamily="ui-monospace, monospace">
                    {plcStopped ? 'PLC · S7-1200 (STOP)' : 'PLC · S7-1200 1215C'}
                  </text>
                  <text x="729" y="75" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                    DB1.DBW0 · Actual (Retain)
                  </text>
                  <text x="729" y="96" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                    DB1.DBW2 · Target (Retain)
                  </text>
                  <text x="729" y="117" textAnchor="middle" fill="#0f172a" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                    DB1.DBW4 · Difference (SUB)
                  </text>
                  <text x="729" y="138" textAnchor="middle" fill="#0369a1" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                    DB1.DBD6 · Task_Time → %QW80
                  </text>
                  <text x="729" y="159" textAnchor="middle" fill="#475569" fontSize="10.5" fontWeight="700" fontFamily="ui-monospace, monospace">
                    %M3.0 · Reset C1_PROD
                  </text>
                  <text x="729" y="186" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="800" fontFamily="ui-monospace, monospace">
                    SB 1232 AQ: {derived.aqVolts.toFixed(2)}V ({derived.aqRaw})
                  </text>

                  {/* Connections KTP400 <-> SW-1 <-> PLC */}
                  <line
                    x1="256"
                    y1="98"
                    x2="355"
                    y2="98"
                    stroke={lineCol}
                    strokeWidth={linked ? 2.5 : 1.8}
                    strokeDasharray={linked ? undefined : '5 4'}
                  />
                  <line
                    x1="256"
                    y1="132"
                    x2="355"
                    y2="132"
                    stroke={lineCol}
                    strokeWidth={linked ? 2.5 : 1.8}
                    strokeDasharray={linked ? undefined : '5 4'}
                  />
                  <text x="305" y="91" textAnchor="middle" fill="#334155" fontSize="9.2" fontWeight="700">
                    HMI → PLC
                  </text>
                  <text x="305" y="148" textAnchor="middle" fill="#334155" fontSize="9.2" fontWeight="700">
                    PLC → HMI
                  </text>

                  <line
                    x1="505"
                    y1="98"
                    x2="604"
                    y2="98"
                    stroke={lineCol}
                    strokeWidth={linked ? 2.5 : 1.8}
                    strokeDasharray={linked ? undefined : '5 4'}
                  />
                  <line
                    x1="505"
                    y1="132"
                    x2="604"
                    y2="132"
                    stroke={lineCol}
                    strokeWidth={linked ? 2.5 : 1.8}
                    strokeDasharray={linked ? undefined : '5 4'}
                  />
                  <text x="554" y="91" textAnchor="middle" fill="#334155" fontSize="9.2" fontWeight="700">
                    Write DB1/M3.0
                  </text>
                  <text x="554" y="148" textAnchor="middle" fill="#334155" fontSize="9.2" fontWeight="700">
                    Read DB1
                  </text>
                </svg>
              </div>

              <footer className="border-t border-slate-200 bg-slate-50/90 px-4 py-3 text-right">
                <p className="m-0 text-[13.5px] leading-relaxed font-medium text-slate-800">
                  <span className="font-extrabold text-slate-950">مبدأ العمل: </span>
                  الـ PLC هو العقل المركزي الذي ينفذ البرنامج ويعدّ الإنتاج ويحفظ القيم بخاصية <bdi dir="ltr" className="font-mono-tech font-bold">Retain</bdi> عند انقطاع الكهرباء ويخرج سرعة الإنفرتر <bdi dir="ltr" className="font-mono-tech font-bold">%QW80</bdi>. شاشة <bdi dir="ltr" className="font-mono-tech">KTP400</bdi> لا تخزّن منطق تشغيل مستقل، بل تقرأ وتكتب مباشرة على عناوين الذاكرة (<bdi dir="ltr" className="font-mono-tech">DB1</bdi> و<bdi dir="ltr" className="font-mono-tech">%M3.0</bdi>) داخل الـ PLC عبر كابل الإيثرنت <bdi dir="ltr" className="font-mono-tech">PROFINET</bdi>.
                </p>
              </footer>
            </article>
          )}

          {/* Section 2: 4 HMI Screens */}
          {showScreens && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="m-0 text-sm font-extrabold text-slate-900 sm:text-base">
                  شاشات برنامج KTP400 وما تقرأه وتكتبه في الـ PLC
                </h2>
                <span className="text-xs font-medium text-slate-500">4 شاشات</span>
              </div>

              {HMI_PROGRAM_SCREENS.map((scr, idx) => {
                const isActive = activeScreenId === scr.id;
                const bindings = screenBindings[scr.id];
                return (
                  <article
                    key={scr.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
                  >
                    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/75 px-4 py-2.5">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span dir="ltr" className="font-mono-tech text-xs font-extrabold text-slate-900">
                          Screen {String(idx + 1).padStart(2, '0')} · {scr.code}
                        </span>
                        <span className="text-slate-300">|</span>
                        <h3 className="m-0 text-sm font-bold text-slate-900">{scr.titleAr}</h3>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          isActive ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {isActive ? 'معروضة حالياً' : 'في الخلفية'}
                      </span>
                    </header>

                    <div className="divide-y divide-slate-100 px-4 py-1">
                      {bindings.map((b) => (
                        <div
                          key={`${scr.id}-${b.field}`}
                          className="grid grid-cols-1 gap-1.5 py-2.5 sm:grid-cols-12 sm:items-center sm:gap-3"
                        >
                          <div className="sm:col-span-3">
                            <div className="text-xs font-extrabold text-slate-900">{b.field}</div>
                            <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                              {b.direction}
                              {b.retain ? ' · Retain' : ''}
                            </div>
                          </div>
                          <div className="sm:col-span-3">
                            <span
                              dir="ltr"
                              className="inline-block font-mono-tech text-xs font-bold text-sky-800"
                            >
                              {b.plcAddr}
                            </span>
                          </div>
                          <div className="sm:col-span-2">
                            <span
                              dir="ltr"
                              className="font-mono-tech text-xs font-extrabold text-emerald-700 tabular-nums"
                            >
                              {b.liveValue}
                            </span>
                          </div>
                          <div className="text-xs leading-5 text-slate-700 sm:col-span-4">
                            {b.noteAr}
                          </div>
                        </div>
                      ))}
                    </div>

                    <footer className="border-t border-slate-200 bg-slate-50/90 px-4 py-2.5 text-xs text-slate-600">
                      <span className="font-bold text-slate-800">طريقة الفتح: </span>
                      {scr.triggerAr}
                    </footer>
                  </article>
                );
              })}
            </section>
          )}

          {/* Section 3: Complete HMI Tag Table */}
          {showTags && (
            <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/75 px-4 py-2.5">
                <div className="flex items-baseline gap-2.5">
                  <span dir="ltr" className="font-mono-tech text-xs font-extrabold text-slate-900">
                    HMI Tag Table
                  </span>
                  <span className="text-slate-300">|</span>
                  <h2 className="m-0 text-sm font-bold text-slate-900">
                    جدول متغيرات الربط الكامل بين الشاشة والـ PLC
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">{hmiTags.length} متغيرات</span>
              </header>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-600">
                      <th className="px-3 py-2.5">اسم التاج بالشاشة</th>
                      <th className="px-3 py-2.5">عنوانه في الـ PLC</th>
                      <th className="px-3 py-2.5">النوع</th>
                      <th className="px-3 py-2.5">الاتجاه</th>
                      <th className="px-3 py-2.5">القيمة الحالية</th>
                      <th className="px-3 py-2.5">الشرح</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hmiTags.map((tag) => (
                      <tr key={tag.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 font-mono-tech font-extrabold text-slate-900" dir="ltr">
                          {tag.hmiName}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tech font-bold text-sky-800" dir="ltr">
                          {tag.plcAddress}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tech text-slate-600" dir="ltr">
                          {tag.dataType}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-700">
                          {tag.direction}
                        </td>
                        <td
                          className={`px-3 py-2.5 font-mono-tech font-extrabold tabular-nums ${
                            tag.linked ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                          dir="ltr"
                        >
                          {tag.liveValue}
                        </td>
                        <td className="px-3 py-2.5 leading-5 text-slate-700">
                          {tag.descriptionAr}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          )}
        </div>
      </main>
    </div>
  );
};
