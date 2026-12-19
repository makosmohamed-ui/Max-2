import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cable,
  Cpu,
  Layers,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';

interface FuseReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

type RefTab = 'what' | 'terminals' | 'panel' | 'faults';

const TABS: Array<{ id: RefTab; label: string; icon: React.ReactNode }> = [
  { id: 'what', label: 'فكرة العمل والاستخدام', icon: <Cpu className="h-4 w-4" /> },
  { id: 'terminals', label: 'الأطراف والمواصفات', icon: <Cable className="h-4 w-4" /> },
  { id: 'panel', label: 'فيوزات اللوحة F1 و F2', icon: <Layers className="h-4 w-4" /> },
  { id: 'faults', label: 'الفحص والأعطال', icon: <AlertTriangle className="h-4 w-4" /> },
];

const SPECS: Array<{
  item: string;
  value: string;
  detail: string;
}> = [
  {
    item: 'طرف 1 (فوق) ↔ طرف 2 (تحت)',
    value: 'توصيل على التوالي',
    detail: 'الفيوز الأسطواني 10×38 بيركب جوه الدرج المتحرك وبيقفل المسار بين المسمار العلوي (1) والمسمار السفلي (2).',
  },
  {
    item: 'أقصى تيار وجهد للحامل',
    value: '32A · 690V AC/DC',
    detail: 'الحامل نفسه يتحمل حتى 32 أمبير و690 فولت (وجهد عزل Ui=1000V، وتيار قصر مقنن SCCR 200kA)، بينما قيمة القطع تتحدد بالخرطوشة اللي جواه.',
  },
  {
    item: 'المسامير والأسلاك',
    value: 'PZ2 · 2 N·m · 1–16 mm²',
    detail: 'يقبل سلك مصمت أو مجدول من 1 إلى 16 مم² (أو سلكين حتى 6 مم²)، بمفك صليبة PZ2 أو عادة 5.5×1mm بعزم ربط أقصاه 2 نيوتن·متر.',
  },
  {
    item: 'الحماية والمقاس',
    value: 'IP20 · عرض 17.5 mm',
    detail: 'معزول تماماً ضد لمس الأصابع (Finger-safe IP20) حتى أثناء تبديل الفيوز بيدك، وعرضه موديول واحد 17.5 مم على سكة DIN.',
  },
];

const PANEL_FUSES: Array<{
  tag: string;
  circuit: string;
  rating: string;
  role: string;
}> = [
  {
    tag: 'F1 (في الرسم 1Q5)',
    circuit: 'L1 (من القاطع الرئيسي) ← 1 · 2 ← L1.1 للكونتاكتور K1 (L3)',
    rating: 'فيوز أسطواني 10×38 · 20A (gG)',
    role: 'حماية خط تغذية 220V المتجه للإنفرتر SINAMICS V20؛ لو ضرب، الإنفرتر يفصل تماماً لكن الـ PLC يفضل شغال.',
  },
  {
    tag: 'F2 (في الرسم 1Q2)',
    circuit: 'خرج الباور سبلاي G-1 (+V) ← 1 · 2 ← روزيتة X1 (+24)',
    rating: 'فيوز أسطواني 10×38 · حماية دائرة 24V DC',
    role: 'حماية خط الموجب +24V DC اللي بيغذي الـ PLC والكونتاكتور والستيشنات؛ لو ضرب، الكونتاكتور K1 يفصل وكل دايرة التحكم تقف.',
  },
];

const FAULTS: Array<{
  symptom: string;
  cause: string;
  check: string;
}> = [
  {
    symptom: 'تحذير مهم: DO NOT OPERATE UNDER LOAD',
    cause: 'حامل Mersen CMC101 فئته AC20B / DC20B — يعني مصمم كحامل عزل فقط ومش قاطع لفصل الأحمال تحت تيار.',
    check: 'قبل ما تشد درج الفيوز، افصل القاطع الرئيسي Q0 أو وقّف الحمل الأول؛ فتح الحامل تحت سحب تيار بيعمل قوس كهربائي وشرارة جوه الدرج.',
  },
  {
    symptom: 'الفيوز F1 ضرب (فصل التغذية عن الإنفرتر)',
    cause: 'قصر في كابل 220V بعد الكونتاكتور K1، أو عطل داخلي في دائرة توحيد الإنفرتر، أو تيار زيادة مستمر عن سعة الفيوز (20A).',
    check: 'افصل الكهربا، طلع خرطوشة 10×38 وقيسها على وضع البازر (الجرس) بالأفوميتر؛ لو ما زمّرتش يبقى محروق — دور على سبب القصر قبل ما تركب الجديد.',
  },
  {
    symptom: 'الفيوز F2 ضرب (فصل الـ +24V والـ PLC طفى)',
    cause: 'قصر بين سلك +24V وسلك 024V أو جسم اللوحة في كابل الستيشن أو حساسات/كويلات اللوحة.',
    check: 'قيس مقاومة بين +24 و024 بعد فك الدرج؛ لو فيه قصر افصل فروع X1 فرع فرع لحد ما تحدد السلك اللي عامل الشورت.',
  },
  {
    symptom: 'سخونة عالية في الحامل أو انصهار البلاستيك عند المسمار',
    cause: 'ترخية في مسمار التربيط 1 أو 2 أو ربط السلك على العازل البلاستيك، أو تركيب خرطوشة أكبر من 3W فاقد حراري.',
    check: 'اقرط المسامير بمفك PZ2 على عزم 2 N·m، واتأكد إن النحاس/الترملة داخل كامل جوه البندة.',
  },
];

export const FuseReferenceModal: React.FC<FuseReferenceModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<RefTab>('what');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="مرجع حوامل الفيوزات Mersen CMC101"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border-t-2 border-orange-400 bg-[#111a2b] shadow-2xl sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1525] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-500/40 bg-orange-500/15 text-orange-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-white">مرجع حامل الفيوزات الشامل</h2>
              <p className="m-0 text-xs text-slate-400" dir="ltr">
                Mersen Modulostar® CMC101 · 10×38 mm Cylindrical Fuse Holder (32A · 690V)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-orange-400 hover:text-orange-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800 bg-[#0f1729] px-4 py-2.5 sm:grid-cols-4">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition ${
                  active
                    ? 'border-orange-400 bg-orange-500/15 text-orange-200'
                    : 'border-slate-700/80 bg-[#162136] text-slate-300 hover:border-slate-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm leading-relaxed text-slate-200">
          {tab === 'what' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-orange-300">أولاً: إيه هو حامل الفيوز Mersen CMC101؟</h3>
                <p className="m-0 text-xs leading-6 text-slate-200">
                  هو <b>حامل فيوز معياري أحادي القطب (<bdi dir="ltr">1P</bdi>)</b> من سلسلة <bdi dir="ltr">Modulostar® CMC10</bdi> مصمم لاستقبال <b>فيوزات أسطوانية بمقاس <bdi dir="ltr">10.3 × 38.1 mm</bdi></b> (سواء فئة <bdi dir="ltr">gG</bdi> للحماية العامة، أو <bdi dir="ltr">aM</bdi> للمواتير، أو <bdi dir="ltr">Protistor®</bdi> فائق السرعة للإنفرتر). بيتميز بدرج سحب أمامي سهل الفتح بأصبع اليد بدون أدوات ومعزول بدرجة <bdi dir="ltr">IP20</bdi>.
                </p>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-orange-500/30 bg-orange-950/25 p-2.5">
                    <div className="font-bold text-orange-300">1. حماية فائقة من القصر</div>
                    <div className="mt-1 text-slate-300">يتحمل تيار قصر مقنن حتى <bdi dir="ltr">200kA (SCCR)</bdi> مع الخرطوشة المناسبة، وبيقطع في أجزاء من المللي ثانية.</div>
                  </div>
                  <div className="rounded-lg border border-sky-500/30 bg-sky-950/25 p-2.5">
                    <div className="font-bold text-sky-300">2. تبديل آمن (IP20)</div>
                    <div className="mt-1 text-slate-300">تصميم <bdi dir="ltr">Finger-Safe</bdi> يخفي الأجزاء الحية جوه الجسم البلاستيك المقاوم للحريق (<bdi dir="ltr">UL94V2 · 960°C</bdi>)، وقابل للقفل بترباس أو سلك رصاص.</div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                    <div className="font-bold text-emerald-300">3. موديل بلمبة أو بدون</div>
                    <div className="mt-1 text-slate-300">موديل <bdi dir="ltr">CMC101</bdi> بدون لمبة بيان، وموديل <bdi dir="ltr">CMC101I</bdi> فيه لمبة بيان بتنور لما الفيوز يضرب (<bdi dir="ltr">50–700V</bdi>).</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-orange-300">ثانياً: الفرق بين أنواع الخراطيش جوه 10×38</h3>
                <ul className="m-0 list-disc space-y-1.5 pr-5 text-xs leading-6 text-slate-200">
                  <li><b>فئة <bdi dir="ltr">gG</bdi> (الأكثر شيوعاً في اللوحات):</b> حماية مزدوجة من زيادة الحمل (Overload) والقصر (Short-Circuit)، ومناسبة للأسلاك والباور سبلاي ودوائر التحكم.</li>
                  <li><b>فئة <bdi dir="ltr">aM</bdi> (أحمال المواتير والمحولات):</b> تتحمل تيار البدء العالي اللحظي وتفصل عند القصر الشديد فقط (بتتركب مع أوفرلود أو إنفرتر).</li>
                  <li><b>لماذا مكتوب <bdi dir="ltr">DO NOT OPERATE UNDER LOAD</bdi>؟</b> لأن الحامل فئته <bdi dir="ltr">AC20B / DC20B</bdi> يعني غير مخصص لإطفاء شرارة الفصل تحت تيار شغال — لازم تفصل المصدر أو توقف الحمل قبل فتح الدرج.</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'terminals' && (
            <>
              <div className="overflow-x-auto rounded-xl border border-slate-700/80 bg-[#152035]">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 bg-[#0d1525] text-slate-300">
                      <th className="px-3 py-2 font-bold">العنصر</th>
                      <th className="px-3 py-2 font-bold">القيمة</th>
                      <th className="px-3 py-2 font-bold">التفاصيل الفنية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/90">
                    {SPECS.map((row) => (
                      <tr key={row.item}>
                        <td className="px-3 py-2 font-semibold text-white">{row.item}</td>
                        <td className="px-3 py-2 font-mono font-extrabold text-orange-300 whitespace-nowrap" dir="ltr">
                          {row.value}
                        </td>
                        <td className="px-3 py-2 text-slate-300">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5 text-xs leading-6">
                <h3 className="m-0 mb-1.5 text-sm font-extrabold text-orange-300">ملاحظة على تركيب المسامير والفتحتين الأماميتين:</h3>
                <ul className="m-0 list-disc space-y-1 pr-5 text-slate-300">
                  <li><b>الدخل والخرج:</b> المسمار العلوي (طرف <bdi dir="ltr">1</bdi>) عادةً ياخد التغذية اللي جاية من المصدر، والمسمار السفلي (طرف <bdi dir="ltr">2</bdi>) يخرج للحمل (أو العكس حسب مسار اللوحة).</li>
                  <li><b>الفتحتين الدائريتين في الدرج:</b> دول مكان نافذة لمبة البيان (في موديل <bdi dir="ltr">CMC101I</bdi>) ومكان ربط/تثبيت التجميع لو بتربط كذا فيوز جنب بعض (<bdi dir="ltr">CMC102 / CMC103</bdi>).</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'panel' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 text-xs leading-6 text-sky-100">
                في لوحتنا راكبين <b>2 حامل فيوز <bdi dir="ltr">Mersen CMC101</bdi> متجاورين (<bdi dir="ltr">F1</bdi> و <bdi dir="ltr">F2</bdi>)</b> لحماية دايرة الباور <bdi dir="ltr">220V</bdi> ودايرة التحكم <bdi dir="ltr">24V DC</bdi> كل واحدة مستقلة عن التانية.
              </div>

              {PANEL_FUSES.map((f) => (
                <div key={f.tag} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-orange-300" dir="ltr">
                      {f.tag}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300" dir="ltr">
                      {f.rating}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-sky-300" dir="ltr">
                    {f.circuit}
                  </div>
                  <div className="mt-1 text-slate-300">{f.role}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'faults' && (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-950/25 p-3 text-xs leading-6 text-amber-100">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <b>أمان التبديل:</b> عمرك ما تستبدل فيوز مضروب بسلك نحاس (شعرة) أو بفيوز أمبيره أعلى! ده بيلغي الحماية وبيحرق الباور سبلاي أو الإنفرتر أو الأسلاك في ثواني.
                </div>
              </div>

              <div className="space-y-2.5">
                {FAULTS.map((f) => (
                  <div key={f.symptom} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                    <div className="flex items-center gap-1.5 font-extrabold text-orange-300">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>{f.symptom}</span>
                    </div>
                    <div className="mt-1 text-slate-300">
                      <b>السبب المحتمل:</b> {f.cause}
                    </div>
                    <div className="mt-0.5 text-sky-300">
                      <b>طريقة الفحص:</b> {f.check}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-800 bg-[#0d1525] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 hover:border-orange-400"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
