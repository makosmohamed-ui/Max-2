import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Power, RotateCcw, Wrench, ZoomIn, ZoomOut } from 'lucide-react';
import { V20_FACE_SVG } from '../data/v20FaceSvg';

const TERM: Record<string, [string, string, string, number, number]> = {
  '1': ['10V', 'خرج 10 فولت لمقاومة سرعة خارجية', 'مش مستخدم في المانوال', 120, 1650],
  '2': ['AI1', 'مدخل تناظري: إشارة السرعة', 'من خرج الـ PLC التناظري AQ (0-10V)', 163, 1650],
  '3': ['AI2', 'مدخل تناظري تاني', 'مش مستخدم في المانوال', 206, 1650],
  '4': ['AO1', 'خرج تناظري من الانفرتر', 'مش مستخدم في المانوال', 249, 1650],
  '5': ['0V', 'صفر الإشارة التناظرية', 'الطرف التاني من AQ', 292, 1650],
  '6': ['P+', 'اتصال RS485', 'مش مستخدم في المانوال', 335, 1650],
  '7': ['N-', 'اتصال RS485', 'مش مستخدم في المانوال', 378, 1650],
  '8': ['DI1', 'مدخل رقمي 1: أمر التشغيل', 'من كونتاكت ريلاي R2', 421, 1650],
  '9': ['DI2', 'مدخل رقمي 2', 'مش مستخدم في المانوال', 464, 1650],
  '10': ['DI3', 'مدخل رقمي 3', 'مش مستخدم في المانوال', 507, 1650],
  '11': ['DI4', 'مدخل رقمي 4', 'مش مستخدم في المانوال', 550, 1650],
  '12': ['DIC', 'كومن المداخل الرقمية', 'جسر مع طرف 14', 454, 1515],
  '13': ['24V', 'خرج +24 فولت من الانفرتر', 'الطرف التاني من كونتاكت R2', 282, 1515],
  '14': ['0V', 'صفر الـ 24 فولت', 'جسر مع طرف 12', 368, 1515],
  '15': ['DO1+', 'خرج رقمي 1 (ترانزستور)', 'مش مستخدم في المانوال', 497, 1515],
  '16': ['DO1-', 'الطرف التاني للخرج الرقمي 1', 'مش مستخدم في المانوال', 540, 1515],
  '17': ['DO2NC', 'ريلاي الخرج 2: مقفول طبيعي', 'مش مستخدم في المانوال', 652, 1650],
  '18': ['DO2NO', 'ريلاي الخرج 2: مفتوح طبيعي', 'مش مستخدم في المانوال', 712, 1650],
  '19': ['DO2C', 'كومن ريلاي الخرج 2', 'مش مستخدم في المانوال', 772, 1650],
};

const SRC: Record<string, [string, number, string]> = {
  RA: ['R2 أ', 150, '#f87171'],
  RB: ['R2 ب', 330, '#f87171'],
  AP: ['AQ +', 510, '#facc15'],
  AM: ['AQ M', 690, '#60a5fa'],
};

const FULL_WIRES: Array<[string, string]> = [
  ['RA', '8'],
  ['RB', '13'],
  ['AP', '2'],
  ['AM', '5'],
  ['12', '14'],
];

export interface InverterTrainerProps {
  initialState?: { pw?: boolean; r2?: boolean; aq?: number };
  onBack: () => void;
  backLabel?: string;
}

export const InverterTrainer: React.FC<InverterTrainerProps> = ({
  initialState,
  onBack,
  backLabel = 'رجوع للوحة',
}) => {
  const [wires, setWires] = useState<Array<[string, string]>>(FULL_WIRES.map((a) => [...a] as [string, string]));
  const [pick, setPick] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [pw, setPw] = useState(initialState?.pw ?? true);
  const [r2, setR2] = useState(initialState?.r2 ?? false);
  const [aq, setAq] = useState(initialState?.aq ?? 6);
  const [hand, setHand] = useState(false);
  const [hrun, setHrun] = useState(false);
  const [hz, setHz] = useState(30);
  const [f, setF] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [msg, setMsg] = useState('السلك الملوّن هو توصيل المانوال. دوس على أي طرف تعرف وظيفته أو توصل أسلاكك.');
  const mTimeRef = useRef(0);

  const has = (a: string, b: string) => wires.some((w) => w.includes(a) && w.includes(b));
  const nm = (id: string) => (SRC[id] ? SRC[id][0] : `طرف ${id}`);
  const pos = (id: string): [number, number] =>
    SRC[id] ? [SRC[id][1], 2150] : [TERM[id][3], TERM[id][4]];

  const chk = (): Array<[string, boolean]> => [
    ['كونتاكت R2 بين 8 و 13', (has('RA', '8') && has('RB', '13')) || (has('RA', '13') && has('RB', '8'))],
    ['جسر بين 12 و 14', has('12', '14')],
    ['AQ + على طرف 2', has('AP', '2')],
    ['AQ M على طرف 5', has('AM', '5')],
  ];

  const target = (): number => {
    if (!pw) return 0;
    if (hand) return hrun ? hz : 0;
    const c = chk();
    if (!(c[0][1] && c[1][1] && r2)) return 0;
    return c[2][1] && c[3][1] ? aq * 5 : 0;
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      const tg = target();
      setF((prev) => {
        const diff = tg - prev;
        if (Math.abs(diff) <= 0.01) return tg;
        return Math.abs(diff) < 1.5 ? tg : prev + Math.sign(diff) * 1.5;
      });
    }, 100);
    return () => window.clearInterval(id);
  });

  const itap = (id: string) => {
    if (pick && pick !== id) {
      const a = pick;
      setPick(null);
      if (has(a, id)) {
        setMsg('السلك ده موصل أصلاً.');
      } else if (SRC[a] && SRC[id]) {
        setMsg('وصّل من الطرف الخارجي لطرف في الانفرتر.');
      } else {
        setWires((prev) => [
          ...prev.filter((w) => ![a, id].some((e) => SRC[e] && w.includes(e))),
          [a, id],
        ]);
        setMsg(`وصّلت ${nm(a)} مع ${nm(id)}.`);
      }
      setSel(SRC[id] ? null : id);
      return;
    }
    if (pick === id) {
      setPick(null);
      setMsg('لغيت اختيار الطرف.');
      return;
    }
    setPick(id);
    setSel(id);
    if (SRC[id]) {
      setMsg(`**${nm(id)}**: دلوقتي دوس على طرف الانفرتر اللي عايز توصله.`);
    } else {
      const t = TERM[id];
      const to = wires
        .filter((w) => w.includes(id))
        .map((w) => nm(w[0] === id ? w[1] : w[0]));
      setMsg(
        `طرف ${id} (${t[0]}): ${t[1]} — في اللوحة: ${t[2]} — موصل دلوقتي: ${to.join('، ') || 'مفيش'}. (دوس على الطرف التاني للتوصيل)`,
      );
    }
  };

  const ikey = (k: string) => {
    if (!pw) {
      setMsg('الشاشة مطفية: وصّل الكهربا الأول.');
      return;
    }
    const swap = () => {
      setHand((prev) => {
        const next = !prev;
        setHrun(false);
        setMsg(
          next
            ? 'وضع يدوي HAND: التشغيل من زرار I والسرعة من الأسهم.'
            : 'وضع AUTO: التشغيل من R2 والسرعة من الـ PLC.',
        );
        return next;
      });
    };
    if (k === 'M') {
      mTimeRef.current = Date.now();
      setMsg('دوست M. دوس OK بعدها للتبديل بين AUTO و HAND.');
    } else if (k === 'OK') {
      if (Date.now() - mTimeRef.current < 2500) {
        swap();
        mTimeRef.current = 0;
      } else {
        setMsg('OK لوحده: تأكيد اختيار في القوائم.');
      }
    } else if (k === 'HAND') {
      swap();
    } else if (!hand) {
      setMsg('انت في AUTO: التشغيل من R2. للتشغيل من الزراير دوس M وبعدها OK.');
    } else if (k === 'I') {
      setHrun(true);
      setMsg('تشغيل يدوي.');
    } else if (k === 'O') {
      setHrun(false);
      setMsg('إيقاف.');
    } else {
      setHz((prev) => {
        const next = Math.max(0, Math.min(50, prev + (k === 'UP' ? 5 : -5)));
        setMsg(`السرعة المطلوبة ${next} Hz`);
        return next;
      });
    }
  };

  const vb = zoom ? [40, 1450, 780, 830] : [0, 0, 900, 2260];
  const run = f > 0;

  const svgMarkup = useMemo(() => {
    let o = V20_FACE_SVG;
    if (pw) {
      o +=
        `<rect x="212" y="548" width="478" height="194" rx="6" fill="#b9c7a4"/>` +
        `<text x="668" y="690" style="text-anchor:end;direction:ltr;font:700 112px monospace;fill:#1d241b">${f.toFixed(2)}</text>` +
        `<text x="232" y="590" style="text-anchor:start;direction:ltr;font:700 32px monospace;fill:#1d241b">${hand ? 'HAND' : 'AUTO'}${run ? ' ▶' : ''}</text>` +
        `<text x="668" y="728" style="text-anchor:end;direction:ltr;font:700 28px monospace;fill:#1d241b">Hz</text>`;
    }
    const at = (x: number, y: number, w: number, h: number, k: string) =>
      `<rect data-b="${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="transparent" style="cursor:pointer"/>`;
    [
      [196, 833, 'O'],
      [330, 833, 'I'],
      [462, 833, 'M'],
      [596, 836, 'OK'],
    ].forEach(([x, y, k]) => {
      o += at(x as number, y as number, 106, 105, k as string);
    });
    o += at(727, 600, 108, 105, 'UP') + at(726, 758, 108, 105, 'DN') + at(505, 945, 150, 60, 'HAND');

    wires.forEach((w, n) => {
      const a = pos(w[0]);
      const b = pos(w[1]);
      const col = (SRC[w[0]] || SRC[w[1]] || [0, 0, '#22c55e'])[2];
      const low = !SRC[w[0]] && !SRC[w[1]];
      const dStr = low
        ? `M${a[0]} ${a[1]}C${a[0]} 1420 ${b[0]} 1420 ${b[0]} ${b[1]}`
        : `M${a[0]} ${a[1]}C${a[0]} ${a[1] - 100 - n * 8} ${b[0]} ${b[1] + 90 + n * 14} ${b[0]} ${b[1]}`;
      o +=
        `<path d="${dStr}" fill="none" stroke="#000" stroke-width="12" opacity=".55"/>` +
        `<path d="${dStr}" fill="none" stroke="${col}" stroke-width="7" ${r2 && run ? 'stroke-dasharray="18 7"' : ''}/>`;
    });

    [...Object.keys(TERM).map((i) => [i, ...pos(i)] as [string, number, number]), ['13', 325, 1515] as [string, number, number], ['14', 411, 1515] as [string, number, number]].forEach(
      ([i, x, y]) => {
        const s = sel === i || pick === i;
        o +=
          `<g data-t="${i}" style="cursor:pointer">` +
          `<rect x="${x - 22}" y="${y - 50}" width="44" height="100" fill="transparent"/>` +
          `<circle cx="${x}" cy="${y}" r="${s ? 24 : 10}" fill="${s ? '#38bdf877' : 'transparent'}" stroke="${s ? '#fff' : 'none'}" stroke-width="4"/></g>`;
      },
    );

    Object.entries(SRC).forEach(([k, [n, x, c]]) => {
      o +=
        `<g data-t="${k}" style="cursor:pointer">` +
        `<rect x="${x - 82}" y="2150" width="164" height="90" rx="14" fill="#1e293b" stroke="${pick === k ? '#fff' : c}" stroke-width="5"/>` +
        `<circle cx="${x}" cy="2150" r="13" fill="${c}"/>` +
        `<text x="${x}" y="2210" style="text-anchor:middle;direction:ltr;font:700 36px sans-serif;fill:#fff">${n}</text></g>`;
    });

    return o;
  }, [pw, f, hand, run, wires, r2, sel, pick]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0a0f18] text-slate-100" dir="rtl">
      <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0d1320] px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <h1 className="m-0 truncate text-sm font-extrabold text-white sm:text-base">
            مدرّب الإنفرتر · SINAMICS V20
          </h1>
          <p className="m-0 mt-0.5 truncate text-[11px] text-slate-400 sm:text-xs">
            INV-1 · تجربة أطراف التحكم والتشغيل اليدوي/الأوتوماتيك
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e59a4b]/40 bg-[#e59a4b]/10 px-3 text-xs font-bold text-[#f0aa60] transition hover:border-[#e59a4b]/70 hover:bg-[#e59a4b]/20 sm:text-sm"
        >
          <ArrowRight className="h-4 w-4" />
          <span>{backLabel}</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {/* Sticky motor & message bar */}
          <div className="sticky top-0 z-10 rounded-2xl border border-white/[0.08] bg-[#0e1522]/95 p-3 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <span
                className={`inline-block text-2xl ${run ? 'animate-spin text-[#4ade80]' : 'text-slate-500'}`}
                style={{ animationDuration: run ? `${Math.max(0.25, 12 / f)}s` : undefined }}
              >
                ✳
              </span>
              <b className="text-sm text-white">
                {!pw ? 'الكهربا مفصولة' : run ? `الموتور شغال ${f.toFixed(1)} Hz` : 'الموتور واقف'}
              </b>
            </div>
            <p className="mt-2 mb-0 rounded-xl border border-white/[0.07] bg-[#090e17] px-3 py-2 text-xs leading-relaxed text-slate-200 whitespace-pre-line">
              {msg}
            </p>
          </div>

          {/* Interactive V20 SVG */}
          <div dir="ltr" className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080c14]">
            <svg
              viewBox={vb.join(' ')}
              className="mx-auto block w-full max-w-xl"
              aria-label="صورة الانفرتر"
              onClick={(e) => {
                const targetEl = e.target as Element;
                const tEl = targetEl.closest('[data-t]') as HTMLElement | null;
                if (tEl?.dataset.t) {
                  itap(tEl.dataset.t);
                  return;
                }
                const bEl = targetEl.closest('[data-b]') as HTMLElement | null;
                if (bEl?.dataset.b) {
                  ikey(bEl.dataset.b);
                }
              }}
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          </div>

          {/* Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setPw((p) => {
                  const next = !p;
                  setHrun(false);
                  if (!next) {
                    setF(0);
                    setHand(false);
                  }
                  setMsg(
                    next
                      ? 'الكهربا وصلت.'
                      : 'الكهربا اتفصلت. في الحقيقة استنى 5 دقايق على الأقل قبل ما تلمس أي طرف.',
                  );
                  return next;
                });
              }}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border text-sm font-bold transition active:scale-[0.98] ${
                pw
                  ? 'border-rose-500/50 bg-[#261318] text-rose-200 hover:bg-[#311920]'
                  : 'border-[#4ade80]/40 bg-[#11241c] text-[#86efac] hover:bg-[#163126]'
              }`}
            >
              <Power className="h-4 w-4" />
              <span>{pw ? 'فصل الكهربا' : 'توصيل الكهربا'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setR2((prev) => {
                  const next = !prev;
                  const bad = chk().filter((c) => !c[1]);
                  setMsg(
                    next
                      ? bad.length
                        ? 'R2 قفل، بس فيه توصيل ناقص. دوس «راجع التوصيل».'
                        : 'R2 قفل: أمر التشغيل وصل لـ DI1.'
                      : 'R2 فتح: الانفرتر هيهدّي ويقف.',
                  );
                  return next;
                });
              }}
              className={`min-h-[46px] rounded-xl border text-sm font-bold transition active:scale-[0.98] ${
                r2
                  ? 'border-[#2bb59e]/60 bg-[#2bb59e]/15 text-[#67dec9]'
                  : 'border-white/[0.1] bg-[#121b2a] text-slate-200 hover:border-white/25'
              }`}
            >
              {r2 ? 'R2 مقفول (تشغيل)' : 'R2 مفتوح'}
            </button>
          </div>

          {/* Analog speed 0-10V slider */}
          <label className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0e1522] px-3 py-2.5 text-sm">
            <span className="shrink-0 font-semibold text-slate-200">سرعة من الـ PLC:</span>
            <input
              type="range"
              min="0"
              max="10"
              step="0.5"
              value={aq}
              dir="ltr"
              onChange={(e) => setAq(Number(e.target.value))}
              className="flex-1 accent-[#e59a4b]"
            />
            <b className="w-14 text-left font-mono-tech tabular-nums text-[#f0aa60]" dir="ltr">
              {aq.toFixed(1)} V
            </b>
          </label>

          {/* Zoom toggle */}
          <button
            type="button"
            onClick={() => setZoom((z) => !z)}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#121b2a] text-sm font-bold text-slate-100 transition hover:border-[#e59a4b]/50"
          >
            {zoom ? <ZoomOut className="h-4 w-4 text-[#e59a4b]" /> : <ZoomIn className="h-4 w-4 text-[#e59a4b]" />}
            <span>{zoom ? 'صورة كاملة' : 'كبّر الأطراف'}</span>
          </button>

          {/* 19 Terminal Chips */}
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7" dir="ltr">
            {Object.entries(TERM).map(([id, info]) => {
              const active = sel === id || pick === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => itap(id)}
                  className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 py-1 text-center transition ${
                    active
                      ? 'border-[#e59a4b]/60 bg-[#e59a4b]/15 text-[#f7c88d]'
                      : 'border-white/[0.08] bg-[#121b2a] text-slate-200 hover:border-white/25'
                  }`}
                >
                  <b className="text-xs tabular-nums">{id}</b>
                  <span className="text-[10px] text-slate-400">{info[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Wiring actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setPick(null);
                const c = chk();
                const extra = wires
                  .filter(
                    (w) =>
                      !FULL_WIRES.some((fItem) => w.includes(fItem[0]) && w.includes(fItem[1])) &&
                      !(w.some((e) => e === 'RA' || e === 'RB') && w.some((e) => e === '8' || e === '13')),
                  )
                  .map((w) => `${nm(w[0])} مع ${nm(w[1])}`);
                setMsg(
                  c.map(([n, ok]) => `${ok ? '✅' : '❌'} ${n}`).join('\n') +
                    (extra.length ? `\n⚠ سلك مش في المانوال: ${extra.join('، ')}` : ''),
                );
              }}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#4ade80]/35 bg-[#11241c] px-2 text-xs font-bold text-[#86efac] transition hover:bg-[#163126]"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>راجع التوصيل</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWires([]);
                setPick(null);
                setSel(null);
                setR2(false);
                setMsg('السلك اتفك. وصّل بنفسك ودوس «راجع التوصيل».');
              }}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[#e59a4b]/45 bg-[#231910] px-2 text-xs font-bold text-[#f0aa60] transition hover:bg-[#2d2115]"
            >
              <Wrench className="h-4 w-4" />
              <span>فك ووصّل بنفسك</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setWires(FULL_WIRES.map((a) => [...a] as [string, string]));
                setPick(null);
                setSel(null);
                setMsg('رجّعت توصيل المانوال.');
              }}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-white/[0.1] bg-[#121b2a] px-2 text-xs font-bold text-slate-200 transition hover:border-white/25"
            >
              <RotateCcw className="h-4 w-4" />
              <span>توصيل المانوال</span>
            </button>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#0e1522] p-3.5 text-xs leading-relaxed text-slate-400">
            <h2 className="m-0 mb-1 text-sm font-bold text-[#f0aa60]">بيانات الليبل</h2>
            <div>SINAMICS V20 · 0.75 kW (1 HP)</div>
            <div>دخل: فاز واحد 200-240V · حوالي 10A · 50/60Hz</div>
            <div>خرج: 3 فاز · 4.2A · 0-550Hz · IP20</div>
          </div>
        </div>
      </div>
    </div>
  );
};
