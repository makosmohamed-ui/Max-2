import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cable,
  Cpu,
  Flame,
  Info,
  Snowflake,
  Wrench,
  X,
} from 'lucide-react';
import type { DerivedState } from '../types/sim';

export type MotorModalTab = 'wiring' | 'reference';

interface MotorTerminalModalProps {
  open: boolean;
  initialTab?: MotorModalTab;
  onClose: () => void;
  hot: boolean;
  onToggleHot: () => void;
  derived: DerivedState;
  hz: number;
}

type TermKey =
  | 'W2'
  | 'U2'
  | 'V2'
  | 'U1'
  | 'V1'
  | 'W1'
  | 'Y'
  | 'PE'
  | 'TH_IN'
  | 'TH_OUT';

const TERM_INFO: Record<
  TermKey,
  { title: string; badge: string; detail: string }
> = {
  U1: {
    title: 'طرف البداية U1 (فاز U من الإنفرتر)',
    badge: 'بداية الملف الأول',
    detail:
      'يدخل عليه الفاز الأول U القادم من مخرج الإنفرتر SINAMICS V20 مع بداية ملف الفاز الأول داخل الموتور.',
  },
  V1: {
    title: 'طرف البداية V1 (فاز V من الإنفرتر)',
    badge: 'بداية الملف الثاني',
    detail:
      'يدخل عليه الفاز الثاني V القادم من الإنفرتر مع بداية ملف الفاز الثاني داخل الموتور.',
  },
  W1: {
    title: 'طرف البداية W1 (فاز W من الإنفرتر)',
    badge: 'بداية الملف الثالث',
    detail:
      'يدخل عليه الفاز الثالث W القادم من الإنفرتر مع بداية ملف الفاز الثالث داخل الموتور.',
  },
  W2: {
    title: 'طرف النهاية W2 (نهاية الملف الثالث)',
    badge: 'نهاية ملف W',
    detail:
      'مربوط أفقياً بكوبري النجمة (Y) مع U2 و V2 لتكوين نقطة التعادل الداخلية للملفات.',
  },
  U2: {
    title: 'طرف النهاية U2 (نهاية الملف الأول)',
    badge: 'نهاية ملف U',
    detail:
      'نهاية الملف الأول المربوطة في منتصف كوبري النجمة (Y) مع W2 و V2.',
  },
  V2: {
    title: 'طرف النهاية V2 (نهاية الملف الثاني)',
    badge: 'نهاية ملف V',
    detail:
      'نهاية الملف الثاني المربوطة في كوبري النجمة (Y) لإغلاق الدائرة المغناطيسية للـ 3 فاز.',
  },
  Y: {
    title: 'كوبري توصيلة النجمة (Star · Y)',
    badge: 'قنطرة قصر النهايات',
    detail:
      'بارة نحاسية/معدنية تقفل الأطراف الثلاثة العلوية (W2–U2–V2) معاً لتشغيل الموتور على توصيلة نجمة 380/400V بتيار بدء أقل.',
  },
  PE: {
    title: 'مسمار الأرضي (PE · جسم الموتور)',
    badge: 'حماية كهربائية',
    detail:
      'مربوط مباشرة في جسم الموتور المعدني لحماية الفني من أي تسريب كهربائي وتفريغه إلى بارة الأرضي باللوحة.',
  },
  TH_IN: {
    title: 'مسمار حساس الحرارة — دخول +24V',
    badge: 'نقطة مفتوحة NO (دخول)',
    detail:
      'يستقبل +24V DC قادماً من روزيتا اللوحة X1.+24 عبر جلاند #6. يقف الجهد عند هذا المسمار طالما حرارة الموتور طبيعية.',
  },
  TH_OUT: {
    title: 'مسمار حساس الحرارة — خروج I0.1 للـ PLC',
    badge: 'نقطة مفتوحة NO (خروج)',
    detail:
      'في الحالة الطبيعية النقطة مفتوحة فلا يخرج جهد. عند ارتفاع حرارة الموتور تقفل النقطة فتخرج +24V عبر جلاند #6 لتنور مدخل PLC I0.1 وتفصل التشغيل فوراً.',
  },
};

export const MotorTerminalModal: React.FC<MotorTerminalModalProps> = ({
  open,
  initialTab = 'wiring',
  onClose,
  hot,
  onToggleHot,
  derived,
  hz,
}) => {
  const [tab, setTab] = useState<MotorModalTab>(initialTab);
  const [selTerm, setSelTerm] = useState<TermKey>('TH_OUT');

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pwrOn = derived.run;
  const v24 = derived.v;
  const thLive = v24 && hot;
  const info = TERM_INFO[selTerm];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-sky-400/50 bg-[#101a2c] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-700/80 bg-[#16233a] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/50 bg-sky-500/15 text-sky-300">
              <Cable className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-100 sm:text-lg">
                علبة توصيل ومرجع موتور الكاروسيل (1M5)
              </h2>
              <p className="m-0 text-[11px] text-slate-400">
                روزيتة 3 فاز نجمة (Y) + مسمارين حساس حرارة (NO → I0.1) + المرجع الهندسي للموتور
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-sky-400 hover:text-sky-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-700/70 bg-[#0d1626] px-4 py-2">
          <button
            type="button"
            onClick={() => setTab('wiring')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              tab === 'wiring'
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Cable className="h-4 w-4" />
            <span>غطاء التوصيل والروزيتة (Y + الحرارة)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('reference')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
              tab === 'reference'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>مرجع الموتور (الوظيفة والبدايات والنهايات)</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm leading-relaxed">
          {tab === 'wiring' && (
            <div className="space-y-3">
              {/* Live status + thermal test button */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#0b1322] px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span
                    className={`rounded-md border px-2 py-1 ${
                      pwrOn
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {pwrOn
                      ? `⚡ تشغيل 3 فاز (${hz.toFixed(1)} Hz)`
                      : '⏸️ الموتور واقف (U·V·W مفصول)'}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-1 ${
                      thLive
                        ? 'border-red-400/60 bg-red-500/20 text-red-200'
                        : hot
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                          : 'border-sky-400/40 bg-sky-500/10 text-sky-200'
                    }`}
                  >
                    {thLive
                      ? '🔥 الحرارة قفلت → +24V راجع إلى I0.1 (فاصل أمان)'
                      : hot
                        ? '🔥 نقطة الحرارة مقفولة (بدون تغذية 24V)'
                        : v24
                          ? '❄️ نقطة الحرارة مفتوحة (NO · I0.1 طافي)'
                          : '⚠️ مفيش تغذية +24V'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onToggleHot}
                  className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                    hot
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                      : 'border-red-400/70 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                  }`}
                >
                  {hot ? (
                    <>
                      <Snowflake className="h-4 w-4" />
                      <span>تبريد الموتور (فتح النقطة)</span>
                    </>
                  ) : (
                    <>
                      <Flame className="h-4 w-4" />
                      <span>تسخين الموتور (قفل نقطة الحرارة → I0.1)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Interactive SVG Junction Box modeled after IMG_3519 + 2 Thermal Screws */}
              <div className="rounded-xl border border-slate-700/80 bg-[#080f1d] p-2">
                <svg
                  viewBox="0 0 460 390"
                  className="mx-auto block h-auto w-full max-w-[440px] select-none"
                >
                  <defs>
                    <linearGradient id="jbBlueRim" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#2563eb" />
                      <stop offset="0.5" stopColor="#1d4ed8" />
                      <stop offset="1" stopColor="#1e3a8a" />
                    </linearGradient>
                    <linearGradient id="jbPlate" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#e2e8f0" />
                      <stop offset="0.5" stopColor="#94a3b8" />
                      <stop offset="1" stopColor="#cbd5e1" />
                    </linearGradient>
                    <linearGradient id="jbBrass" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0" stopColor="#d97706" />
                      <stop offset="0.5" stopColor="#fde047" />
                      <stop offset="1" stopColor="#b45309" />
                    </linearGradient>
                    <linearGradient id="jbTeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#2dd4bf" />
                      <stop offset="0.5" stopColor="#0d9488" />
                      <stop offset="1" stopColor="#0f766e" />
                    </linearGradient>
                  </defs>

                  {/* Outer cast blue junction box housing */}
                  <rect
                    x="36"
                    y="16"
                    width="388"
                    height="332"
                    rx="24"
                    fill="url(#jbBlueRim)"
                    stroke="#60a5fa"
                    strokeWidth="2"
                  />
                  {/* Corner cover screw holes */}
                  {[
                    [54, 34],
                    [406, 34],
                    [54, 330],
                    [406, 330],
                  ].map(([cx, cy], idx) => (
                    <g key={idx}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r="8"
                        fill="#1e293b"
                        stroke="#93c5fd"
                        strokeWidth="1.2"
                      />
                      <circle cx={cx} cy={cy} r="4.5" fill="#0f172a" />
                    </g>
                  ))}

                  {/* Perimeter black rubber gasket */}
                  <rect
                    x="56"
                    y="32"
                    width="348"
                    height="300"
                    rx="20"
                    fill="#111827"
                    stroke="#334155"
                    strokeWidth="2.5"
                  />
                  {/* Inner machined aluminum box floor */}
                  <rect
                    x="70"
                    y="44"
                    width="320"
                    height="276"
                    rx="14"
                    fill="#cbd5e1"
                    stroke="#64748b"
                    strokeWidth="2"
                  />
                  <rect
                    x="84"
                    y="58"
                    width="292"
                    height="248"
                    rx="12"
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="1.5"
                  />
                  {/* 4 internal housing mounting screws */}
                  {[
                    [96, 70],
                    [364, 70],
                    [96, 294],
                    [364, 294],
                  ].map(([sx, sy], idx) => (
                    <g key={idx}>
                      <circle
                        cx={sx}
                        cy={sy}
                        r="8.5"
                        fill="url(#jbPlate)"
                        stroke="#475569"
                        strokeWidth="1.2"
                      />
                      <path
                        d={`M${sx - 4} ${sy}h8M${sx} ${sy - 4}v8`}
                        stroke="#334155"
                        strokeWidth="1.6"
                      />
                    </g>
                  ))}

                  {/* Earth (PE) screw on left wall */}
                  <g
                    onClick={() => setSelTerm('PE')}
                    className="cursor-pointer"
                  >
                    <rect
                      x="64"
                      y="204"
                      width="36"
                      height="32"
                      rx="5"
                      fill="#94a3b8"
                      stroke={selTerm === 'PE' ? '#fde047' : '#334155'}
                      strokeWidth={selTerm === 'PE' ? 2.5 : 1.3}
                    />
                    <circle
                      cx="84"
                      cy="220"
                      r="9"
                      fill="url(#jbPlate)"
                      stroke="#1e293b"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M79 220h10M84 215v10"
                      stroke="#1e293b"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M84 229V296Q84 306 116 306H150V350"
                      fill="none"
                      stroke="#84cc16"
                      strokeWidth="4"
                      strokeDasharray="6 4"
                    />
                    <text
                      x="82"
                      y="198"
                      textAnchor="middle"
                      fill="#fde047"
                      fontSize="10"
                      fontWeight="800"
                    >
                      PE أرضي
                    </text>
                  </g>

                  {/* Bottom M25 Cable Glands */}
                  {/* Left Gland: 3-phase U V W power cable from Inverter */}
                  <g>
                    <rect
                      x="118"
                      y="328"
                      width="56"
                      height="24"
                      rx="4"
                      fill="#1e293b"
                      stroke="#475569"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="126"
                      y="348"
                      width="40"
                      height="16"
                      rx="3"
                      fill="#334155"
                      stroke="#0f172a"
                      strokeWidth="1.2"
                    />
                    <text
                      x="146"
                      y="378"
                      textAnchor="middle"
                      fill="#93c5fd"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      كابل 3 فاز (U·V·W)
                    </text>
                  </g>

                  {/* Right Gland #6: Thermal NO sensor cable (+24V / I0.1) */}
                  <g>
                    <rect
                      x="284"
                      y="328"
                      width="56"
                      height="24"
                      rx="4"
                      fill="#1e293b"
                      stroke="#475569"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="292"
                      y="348"
                      width="40"
                      height="16"
                      rx="3"
                      fill="#334155"
                      stroke="#0f172a"
                      strokeWidth="1.2"
                    />
                    <text
                      x="312"
                      y="378"
                      textAnchor="middle"
                      fill="#fde047"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      جلاند #6 (+24V / I0.1)
                    </text>
                  </g>

                  {/* Internal Motor Stator Winding Wires (top into W2, U2, V2) */}
                  <path
                    d="M142 100Q142 122 142 145"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M196 96Q196 122 196 145"
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M250 100Q250 122 250 145"
                    fill="none"
                    stroke="#475569"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />

                  {/* Incoming 3-Phase Inverter Power Wires (from left gland into U1, V1, W1) */}
                  <path
                    d="M132 348V282Q132 252 142 232"
                    fill="none"
                    stroke={pwrOn ? '#ef4444' : '#991b1b'}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M146 348V286Q146 258 196 232"
                    fill="none"
                    stroke={pwrOn ? '#eab308' : '#713f12'}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M160 348V290Q160 264 250 232"
                    fill="none"
                    stroke={pwrOn ? '#3b82f6' : '#1e3a8a'}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />

                  {/* Turquoise 6-Post Star (Y) Terminal Block */}
                  <rect
                    x="114"
                    y="124"
                    width="164"
                    height="122"
                    rx="10"
                    fill="url(#jbTeal)"
                    stroke="#115e59"
                    strokeWidth="2"
                  />
                  {/* Center mounting screws on teal block */}
                  {[174, 218].map((bx, idx) => (
                    <g key={idx}>
                      <circle
                        cx={bx}
                        cy="185"
                        r="11"
                        fill="#0f766e"
                        stroke="#5eead4"
                        strokeWidth="1"
                      />
                      <circle cx={bx} cy="185" r="5" fill="#cbd5e1" />
                    </g>
                  ))}

                  {/* Star (Y) Horizontal Brass Shorting Bar across top row (W2 - U2 - V2) */}
                  <g
                    onClick={() => setSelTerm('Y')}
                    className="cursor-pointer"
                  >
                    <rect
                      x="128"
                      y="138"
                      width="136"
                      height="16"
                      rx="5"
                      fill="url(#jbBrass)"
                      stroke={selTerm === 'Y' ? '#fff' : '#78350f'}
                      strokeWidth={selTerm === 'Y' ? 2.2 : 1.3}
                    />
                    <text
                      x="196"
                      y="115"
                      textAnchor="middle"
                      fill="#fde047"
                      fontSize="11"
                      fontWeight="800"
                    >
                      كوبري النجمة (Y)
                    </text>
                  </g>

                  {/* Top Row Posts: W2, U2, V2 */}
                  {(
                    [
                      ['W2', 142],
                      ['U2', 196],
                      ['V2', 250],
                    ] as Array<[TermKey, number]>
                  ).map(([tk, tx]) => (
                    <g
                      key={tk}
                      onClick={() => setSelTerm(tk)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={tx}
                        cy="146"
                        r="11.5"
                        fill="url(#jbPlate)"
                        stroke={selTerm === tk ? '#38bdf8' : '#334155'}
                        strokeWidth={selTerm === tk ? 2.8 : 1.4}
                      />
                      <circle cx={tx} cy="146" r="5.5" fill="#475569" />
                      <text
                        x={tx}
                        y="168"
                        textAnchor="middle"
                        fill="#ecfeff"
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {tk}
                      </text>
                    </g>
                  ))}

                  {/* Bottom Row Posts: U1, V1, W1 */}
                  {(
                    [
                      ['U1', 142],
                      ['V1', 196],
                      ['W1', 250],
                    ] as Array<[TermKey, number]>
                  ).map(([tk, tx]) => (
                    <g
                      key={tk}
                      onClick={() => setSelTerm(tk)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={tx}
                        cy="222"
                        r="11.5"
                        fill="url(#jbPlate)"
                        stroke={selTerm === tk ? '#38bdf8' : '#334155'}
                        strokeWidth={selTerm === tk ? 2.8 : 1.4}
                      />
                      <circle cx={tx} cy="222" r="5.5" fill="#475569" />
                      <text
                        x={tx}
                        y="207"
                        textAnchor="middle"
                        fill="#ecfeff"
                        fontSize="10.5"
                        fontWeight="800"
                      >
                        {tk}
                      </text>
                    </g>
                  ))}

                  {/* ADDED: 2 Thermal Switch Screws (مسمارين حساس الحرارة · نقطة مفتوحة NO) */}
                  <rect
                    x="294"
                    y="124"
                    width="64"
                    height="122"
                    rx="9"
                    fill="#334155"
                    stroke={hot ? '#ef4444' : '#f59e0b'}
                    strokeWidth="2"
                  />
                  <text
                    x="326"
                    y="112"
                    textAnchor="middle"
                    fill={hot ? '#fca5a5' : '#fde047'}
                    fontSize="10.5"
                    fontWeight="800"
                  >
                    حساس الحرارة (NO)
                  </text>

                  {/* Incoming +24V Wire from Right Gland #6 to Top Thermal Screw */}
                  <path
                    d="M304 348V270Q304 252 326 226"
                    fill="none"
                    stroke={v24 ? '#facc15' : '#64748b'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {/* Outgoing I0.1 Wire from Bottom Thermal Screw back through Right Gland #6 to PLC */}
                  <path
                    d="M326 148Q346 184 346 250V348"
                    fill="none"
                    stroke={thLive ? '#ef4444' : '#475569'}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={thLive ? undefined : '4 3'}
                  />

                  {/* Thermal NO Contact Bridge between the 2 screws */}
                  <path
                    d={
                      hot
                        ? 'M326 222V148'
                        : 'M326 222L310 162'
                    }
                    fill="none"
                    stroke={
                      thLive ? '#ef4444' : hot ? '#f97316' : '#cbd5e1'
                    }
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <text
                    x="312"
                    y="190"
                    textAnchor="middle"
                    fill={hot ? '#fecaca' : '#cbd5e1'}
                    fontSize="9"
                    fontWeight="800"
                  >
                    {hot ? 'مقفول' : 'NO مفتوح'}
                  </text>

                  {/* Thermal Screw 1 (Bottom: +24V In) */}
                  <g
                    onClick={() => setSelTerm('TH_IN')}
                    className="cursor-pointer"
                  >
                    <circle
                      cx="326"
                      cy="222"
                      r="11"
                      fill="url(#jbPlate)"
                      stroke={selTerm === 'TH_IN' ? '#facc15' : '#475569'}
                      strokeWidth={selTerm === 'TH_IN' ? 2.8 : 1.5}
                    />
                    <circle cx="326" cy="222" r="4.8" fill="#1e293b" />
                    <text
                      x="326"
                      y="241"
                      textAnchor="middle"
                      fill="#fde047"
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      +24V
                    </text>
                  </g>

                  {/* Thermal Screw 2 (Top: I0.1 Out -> PLC) */}
                  <g
                    onClick={() => setSelTerm('TH_OUT')}
                    className="cursor-pointer"
                  >
                    <circle
                      cx="326"
                      cy="148"
                      r="11"
                      fill="url(#jbPlate)"
                      stroke={
                        selTerm === 'TH_OUT'
                          ? '#ef4444'
                          : thLive
                            ? '#ef4444'
                            : '#475569'
                      }
                      strokeWidth={selTerm === 'TH_OUT' ? 2.8 : 1.5}
                    />
                    <circle cx="326" cy="148" r="4.8" fill="#1e293b" />
                    <text
                      x="326"
                      y="133"
                      textAnchor="middle"
                      fill={thLive ? '#fca5a5' : '#cbd5e1'}
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      I0.1
                    </text>
                  </g>
                </svg>
                <p className="mt-1 text-center text-[11px] text-slate-400">
                  اضغط على أي مسمار في الروزيتة أو مسماري الحرارة أو كوبري النجمة (Y) أو الأرضي (PE) لمعرفة وظيفته
                </p>
              </div>

              {/* Selected Terminal Explanation Box */}
              <div className="rounded-xl border border-sky-400/35 bg-sky-950/35 p-3">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-sky-200">
                    <Info className="h-4 w-4 text-sky-300" />
                    <span>{info.title}</span>
                  </div>
                  <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                    {info.badge}
                  </span>
                </div>
                <p className="m-0 text-xs text-slate-200">{info.detail}</p>
              </div>
            </div>
          )}

          {tab === 'reference' && (
            <div className="space-y-3">
              {/* 1. Function & Energy Conversion */}
              <div className="rounded-xl border border-sky-400/30 bg-slate-900/75 p-3.5">
                <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-sky-300">
                  <Cpu className="h-4 w-4" />
                  <span>وظيفة الموتور ومبدأ التحويل</span>
                </h3>
                <p className="m-0 text-xs text-slate-200">
                  الموتور 3 فاز التحريضي (Induction Motor · 1M5) وظيفته الأساسية{' '}
                  <strong className="text-amber-300">
                    تحويل الطاقة الكهربائية
                  </strong>{' '}
                  (3 فاز متغيرة التردد خارجة من الإنفرتر U · V · W) إلى{' '}
                  <strong className="text-emerald-300">
                    طاقة ميكانيكية دورانية
                  </strong>{' '}
                  عبر المجال المغناطيسي الدوار في العضو الثابت (Stator) الذي يسحب العضو الدوار (Rotor).
                  <br />
                  الموتور مربوط بـ{' '}
                  <strong className="text-sky-200">
                    جيربوكس زاوية قائمة (Worm Gearbox)
                  </strong>{' '}
                  بيخفض السرعة ويكبّر العزم، ومنه ترس صغير بيسحب{' '}
                  <strong className="text-sky-200">جنزير الكاتينة</strong>{' '}
                  لتدوير الترس الكبير وجنزير عربيات الكاروسيل بسلاسة.
                </p>
              </div>

              {/* 2. Winding Starts & Ends (البدايات والنهايات) */}
              <div className="rounded-xl border border-teal-400/30 bg-slate-900/75 p-3.5">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-teal-300">
                  <Cable className="h-4 w-4" />
                  <span>البدايات والنهايات (6 أطراف — 3 ملفات)</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-red-400/30 bg-red-950/25 p-2.5 text-xs">
                    <div className="font-extrabold text-red-300">الملف الأول (U)</div>
                    <div className="mt-1 text-slate-200">
                      البداية: <strong className="text-white">U1</strong> · النهاية:{' '}
                      <strong className="text-white">U2</strong>
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-400/30 bg-amber-950/25 p-2.5 text-xs">
                    <div className="font-extrabold text-amber-300">الملف الثاني (V)</div>
                    <div className="mt-1 text-slate-200">
                      البداية: <strong className="text-white">V1</strong> · النهاية:{' '}
                      <strong className="text-white">V2</strong>
                    </div>
                  </div>
                  <div className="rounded-lg border border-blue-400/30 bg-blue-950/25 p-2.5 text-xs">
                    <div className="font-extrabold text-blue-300">الملف الثالث (W)</div>
                    <div className="mt-1 text-slate-200">
                      البداية: <strong className="text-white">W1</strong> · النهاية:{' '}
                      <strong className="text-white">W2</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Star vs Delta & Thermal Protection */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-amber-400/30 bg-slate-900/75 p-3.5">
                  <h3 className="mb-1.5 text-sm font-extrabold text-amber-300">
                    توصيلة النجمة (Y) مقابل الدلتا (Δ)
                  </h3>
                  <ul className="m-0 list-disc space-y-1.5 pr-4 text-xs text-slate-200">
                    <li>
                      <strong>النجمة (Y — الموجودة في الماكينة):</strong> نقفل النهايات <code>W2–U2–V2</code> بكوبري أفقي واحد، والـ 3 فاز على <code>U1–V1–W1</code>. تتحمل جهد 380–400V وبتدي بدء ناعم بأقل تيار سحب.
                    </li>
                    <li>
                      <strong>الدلتا (Δ):</strong> كل بداية تتقفل عمودياً مع نهاية الملف المجاور (<code>U1-W2</code> و <code>V1-U2</code> و <code>W1-V2</code>) وتعطي عزم أعلى لجهد 220/230V 3 فاز.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-red-400/30 bg-slate-900/75 p-3.5">
                  <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-red-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>حماية الحرارة (NO → I0.1)</span>
                  </h3>
                  <p className="m-0 text-xs text-slate-200">
                    جوا ملفات الموتور ثيرموستات حماية مربوط على مسمارين في علبة التوصيل:
                    <br />• في الحرارة الطبيعية: النقطة <strong className="text-sky-300">مفتوحة (NO)</strong> فلا يمر +24V إلى الـ PLC.
                    <br />• عند التحميل الزائد أو تلف التبريد وارتفاع الحرارة: النقطة <strong className="text-red-300">تقفل</strong> وتبعت +24V على مدخل <strong className="text-amber-300">I0.1</strong>، فيوقف الـ PLC أمر تشغيل الموتور فوراً لحمايته من الاحتراق.
                  </p>
                </div>
              </div>

              {/* 4. Practical Maintenance Checks */}
              <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
                <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-emerald-300">
                  <Wrench className="h-4 w-4" />
                  <span>فحوصات الصيانة السريعة</span>
                </h3>
                <ul className="m-0 list-disc space-y-1 pr-4 text-xs text-slate-200">
                  <li>
                    <strong>فحص توازن الملفات:</strong> بعد فك الكباري، قيس بالأوم بين (<code>U1–U2</code>) و (<code>V1–V2</code>) و (<code>W1–W2</code>) — لازم القيم تكون متساوية تماماً.
                  </li>
                  <li>
                    <strong>فحص القصر مع الجسم (أرضي):</strong> ما ينفعش يكون فيه أي اتصال أو صفارة بين أي طرف من الـ 6 ومسمار الأرضي <code>PE</code>.
                  </li>
                  <li>
                    <strong>عكس اتجاه الدوران:</strong> يتعكس بتبديل أي فازتين فقط من <code>U · V · W</code> (أو من إعدادات الإنفرتر).
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
