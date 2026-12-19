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

interface PowerSupplyReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

type RefTab = 'what' | 'terminals' | 'panel' | 'faults';

const TABS: Array<{ id: RefTab; label: string; icon: React.ReactNode }> = [
  { id: 'what', label: 'فكرة العمل والاستخدام', icon: <Cpu className="h-4 w-4" /> },
  { id: 'terminals', label: 'الأطراف والمواصفات', icon: <Cable className="h-4 w-4" /> },
  { id: 'panel', label: 'دوره في اللوحة G-1', icon: <Layers className="h-4 w-4" /> },
  { id: 'faults', label: 'الفحص والأعطال', icon: <AlertTriangle className="h-4 w-4" /> },
];

const TERMINALS: Array<{
  pins: string;
  block: string;
  detail: string;
}> = [
  {
    pins: 'L (طرف 3)',
    block: 'TB1 الدخل (تحت)',
    detail: 'دخول الكهرباء الحية (فاز 100–240VAC أو موجب DC+ من 127–370VDC).',
  },
  {
    pins: 'N (طرف 2)',
    block: 'TB1 الدخل (تحت)',
    detail: 'دخول النيوترال (0V AC أو سالب DC-). يشتغل تلقائياً على تردد 47–63Hz.',
  },
  {
    pins: '⏚ PE / FG (طرف 1)',
    block: 'TB1 الدخل (تحت)',
    detail: 'الأرضي الواقي (Frame Ground) لتفريغ الشحنات ومنع التشويش على إشارات الـ PLC.',
  },
  {
    pins: '+V (طرف 3 و 4)',
    block: 'TB2 الخرج (فوق)',
    detail: 'طرفين موجب +24V DC موصلين داخلياً ببعض لتسهيل توزيع التغذية (أقصى تيار إجمالي 5A / 120W).',
  },
  {
    pins: '-V (طرف 1 و 2)',
    block: 'TB2 الخرج (فوق)',
    detail: 'طرفين سالب 0V DC موصلين داخلياً ببعض (يروحوا لروزيتة X1.024).',
  },
  {
    pins: '+V ADJ & DC OK',
    block: 'الواجهة الأمامية',
    detail: 'مقاومة معايرة لضبط الجهد بين 24V و 28V DC، ولمبة خضرا DC OK بتأكد استقرار الخرج.',
  },
];

const FAULTS: Array<{
  symptom: string;
  cause: string;
  check: string;
}> = [
  {
    symptom: 'لمبة DC OK مطفية ومفيش 24V على الخرج رغم وجود 220V على L و N',
    cause: 'تفعيل حماية زيادة الجهد (OVP عند 29–33V) أو زيادة الحرارة (OTP)، ودول نوع حمايتهم Latching — يعني الباور بيفصل الخرج تماماً ومش بيرجع غير بفصل الكهربا وإعادة تشغيلها.',
    check: 'اقيس 220V على مسامير L و N تحت؛ لو واصلين واللمبة طافية، افصل القاطع الرئيسي 30 ثانية وتأكد من تهوية اللوحة وبعدين ارفع القاطع تاني.',
  },
  {
    symptom: 'اللمبة بترعش أو الجهد بيهبط أقل من 24V عند سحب الكونتاكتور',
    cause: 'دخول الباور سبلاي في وضع تقييد التيار المستمر (Overload Constant Current 105–130%) بسبب سحب تيار أكبر من 5A أو قصر جزئي في الخرج.',
    check: 'افصل أسلاك +V فوق وشوف اللمبة: لو ثبتت على 24V يبقى فيه شورت أو حمل زيادة بعد الباور (خصوصاً بعد فيوز F2).',
  },
  {
    symptom: 'الباور بيسخن جداً ويفصل كل شوية في الصيف',
    cause: 'تركيب أجهزة ملاصقة له بدون فراغات التهوية (التبريد بالهواء الطبيعي Free Air Convection بدون مروحة).',
    check: 'الكتالوج يوصي بترك فراغ 40mm فوقه، 20mm تحته، و5mm على الجانبين (أو 15mm لو جنبه مصدر حرارة زي الإنفرتر).',
  },
  {
    symptom: 'تلف البوتنشيومتر +V ADJ أو خروج جهد غلط (27V أو 28V)',
    cause: 'لف مسمار +V ADJ بمفك غلط أو ضبطه لأقصى اليمين بيزود الفولت لحد 28V وبيسخّن ملفات الـ 24V.',
    check: 'قيس الخرج بالأفوميتر DC واضبط مسمار +V ADJ بالراحة لحد ما تقرا 24.0V DC بالضبط.',
  },
];

export const PowerSupplyReferenceModal: React.FC<PowerSupplyReferenceModalProps> = ({ open, onClose }) => {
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
      aria-label="مرجع الباور سبلاي Mean Well EDR-120-24"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border-t-2 border-cyan-400 bg-[#111a2b] shadow-2xl sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1525] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-white">مرجع الباور سبلاي الصناعي الشامل</h2>
              <p className="m-0 text-xs text-slate-400" dir="ltr">
                Mean Well EDR-120-24 · 120W Industrial DIN Rail (24V DC · 5A)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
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
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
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
                <h3 className="m-0 mb-2 text-sm font-extrabold text-cyan-300">أولاً: إيه هو الباور سبلاي وبيعمل إيه؟</h3>
                <p className="m-0 text-xs leading-6 text-slate-200">
                  الباور سبلاي هو <b>محول تيار كهربائي</b> وظيفته الأساسية إنه ياخد <b>التيار المتردد (<bdi dir="ltr">AC</bdi>)</b> من كهرباء العمومي (<bdi dir="ltr">220V AC</bdi> أو أي جهد من <bdi dir="ltr">90–264V AC</bdi>) ويحوّله لـ <b>تيار مستمر ثابت ومنظّم (<bdi dir="ltr">24V DC</bdi>)</b> بتيار حتى <bdi dir="ltr">5A</bdi> (قدرة <bdi dir="ltr">120W</bdi>)، عشان يشغّل دايرة التحكم زي الـ <bdi dir="ltr">PLC</bdi> والكونتاكتورات والريليهات والحساسات بأمان وبدون تذبذب.
                </p>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/25 p-2.5">
                    <div className="font-bold text-cyan-300">1. دخل عالمي وكفاءة 87.5%</div>
                    <div className="mt-1 text-slate-300">يقبل أي فولت من <bdi dir="ltr">90</bdi> لحد <bdi dir="ltr">264V AC</bdi> مع فلتر EMI داخلي وعزل <bdi dir="ltr">3kVAC</bdi> بين الدخل والخرج.</div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                    <div className="font-bold text-emerald-300">2. 4 حمايات مدمجة</div>
                    <div className="mt-1 text-slate-300">حماية ضد القصر (Short Circuit)، زيادة الحمل (Overload)، زيادة الجهد (OVP)، وزيادة الحرارة (OTP).</div>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5">
                    <div className="font-bold text-amber-300">3. تبريد طبيعي -20..+60°C</div>
                    <div className="mt-1 text-slate-300">بدون مروحة (لا يسحب تراب أو يتعطل ميكانيكياً) — يعطي 100% من قدرته حتى <bdi dir="ltr">50°C</bdi> عند 230V.</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-cyan-300">ثانياً: عائلة EDR-120 وفرق الموديلات</h3>
                <ul className="m-0 list-disc space-y-1.5 pr-5 text-xs leading-6 text-slate-200">
                  <li><b>تسمية الموديل (<bdi dir="ltr">EDR-120-24</bdi>):</b> <bdi dir="ltr">EDR</bdi> اسم السلسلة الاقتصادية النحيفة · <bdi dir="ltr">120</bdi> القدرة بالواط (<bdi dir="ltr">120W</bdi>) · <bdi dir="ltr">24</bdi> جهد الخرج (<bdi dir="ltr">24V DC · 5A</bdi>).</li>
                  <li><b>باقي العائلة:</b> يتوفر منها <bdi dir="ltr">EDR-120-12 (12V · 10A)</bdi> و<bdi dir="ltr">EDR-120-48 (48V · 2.5A)</bdi> بنفس الحجم.</li>
                  <li><b>تحمل الأحمال الحثية والسعوية:</b> مزود بنظام تقييد تيار ثابت (<bdi dir="ltr">Constant Current Limiting</bdi>) يتحمل لحظة سحب كويل الكونتاكتور والريليهات ويرجع أوتوماتيكياً بمجرد زوال العطل.</li>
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
                      <th className="px-3 py-2 font-bold">الطرف</th>
                      <th className="px-3 py-2 font-bold">المكان</th>
                      <th className="px-3 py-2 font-bold">الوظيفة والتفاصيل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/90">
                    {TERMINALS.map((row) => (
                      <tr key={row.pins}>
                        <td className="px-3 py-2 font-mono font-extrabold text-cyan-300 whitespace-nowrap" dir="ltr">
                          {row.pins}
                        </td>
                        <td className="px-3 py-2 font-semibold text-white whitespace-nowrap">{row.block}</td>
                        <td className="px-3 py-2 text-slate-300">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5 text-xs leading-6">
                <h3 className="m-0 mb-1.5 text-sm font-extrabold text-cyan-300">ملاحظات توصيل مهمة:</h3>
                <ul className="m-0 list-disc space-y-1 pr-5 text-slate-300">
                  <li><b>عزم ربط المسامير:</b> مكتوب على الواجهة <bdi dir="ltr">9 Lb-in</bdi> (حوالي <bdi dir="ltr">1.0 N·m</bdi>) باستخدام سلك نحاس فقط.</li>
                  <li><b>نقاء الخرج:</b> الجهد الخارج ثابت ونقي جداً (تموج أقل من <bdi dir="ltr">120mVp-p</bdi>) مناسب تماماً لمداخل الـ PLC وإشارات الأنالوج الحساسة.</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'panel' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 text-xs leading-6 text-sky-100">
                في لوحتنا الباور سبلاي رمزُه <b><bdi dir="ltr">G-1</bdi></b> وهو شريان دايرة التحكم بالكامل — بياخد <bdi dir="ltr">220V AC</bdi> ويطلع <bdi dir="ltr">24V DC</bdi> نقي ومعزول.
              </div>

              <div className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                <div className="font-bold text-cyan-300">مسار التغذية من الدخل للخرج:</div>
                <ul className="mt-1.5 m-0 list-disc space-y-1.5 pr-5 text-slate-300">
                  <li><b>الدخل (تحت):</b> طرف <bdi dir="ltr">L</bdi> بياخد <bdi dir="ltr">L1</bdi> من روزيتة <bdi dir="ltr">X1.L1</bdi>، وطرف <bdi dir="ltr">N</bdi> بياخد النيوترال من <bdi dir="ltr">X1.N1#2</bdi> (بعد القاطع الرئيسي مباشرة، فبيشتغل أول ما ترفع الرئيسي).</li>
                  <li><b>الموجب (فوق <bdi dir="ltr">+V</bdi>):</b> بيطلع لفيوز الحماية <b><bdi dir="ltr">F2 (1Q2)</bdi></b> ومنه لروزيتة التوزيع <bdi dir="ltr">X1.+24</bdi> اللي بتغذي الـ PLC (<bdi dir="ltr">L+</bdi>) وسلسلة الأمان والكونتاكتور <bdi dir="ltr">K1</bdi> وسويتش الشبكة <bdi dir="ltr">SW-1</bdi>.</li>
                  <li><b>السالب (فوق <bdi dir="ltr">-V</bdi>):</b> بيروح مباشرة لروزيتة <bdi dir="ltr">X1.024</bdi> كمرجع سالب مشترك (<bdi dir="ltr">024V</bdi>) لكويلات الكونتاكتور والريليهات الـ 4 (<bdi dir="ltr">R1–R4</bdi>) ومدخل <bdi dir="ltr">M</bdi> في الـ PLC.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'faults' && (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-950/25 p-3 text-xs leading-6 text-amber-100">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <b>تنبيه أمان مهم:</b> جهد الـ <b><bdi dir="ltr">24V DC</bdi></b> آمن للمس، لكن مسامير <bdi dir="ltr">L و N</bdi> اللي تحت عليهم <b><bdi dir="ltr">220V AC</bdi></b> ومكثفات الدخل بتحتفظ بالشحنة ثواني بعد الفصل — افصل القاطع واستنى قبل فك أي طرف تحت.
                </div>
              </div>

              <div className="space-y-2.5">
                {FAULTS.map((f) => (
                  <div key={f.symptom} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                    <div className="flex items-center gap-1.5 font-extrabold text-cyan-300">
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
            className="min-h-[40px] rounded-xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 hover:border-cyan-400"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
