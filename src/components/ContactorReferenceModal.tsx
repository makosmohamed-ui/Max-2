import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cable,
  Cpu,
  GitBranch,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';

interface ContactorReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

type RefTab = 'what' | 'terminals' | 'circuits' | 'faults';

const TABS: Array<{ id: RefTab; label: string; icon: React.ReactNode }> = [
  { id: 'what', label: 'فكرة العمل والاستخدام', icon: <Cpu className="h-4 w-4" /> },
  { id: 'terminals', label: 'الأقطاب والأطراف', icon: <Cable className="h-4 w-4" /> },
  { id: 'circuits', label: 'التثبيت والدوائر', icon: <GitBranch className="h-4 w-4" /> },
  { id: 'faults', label: 'الفحص والأعطال', icon: <AlertTriangle className="h-4 w-4" /> },
];

const TERMINALS: Array<{
  pins: string;
  role: string;
  type: string;
  panelUse: string;
}> = [
  {
    pins: '1 L1 ↔ 2 T1',
    role: 'قطب القوى الرئيسي 1 (Power Contact)',
    type: 'مفتوح طبيعياً (NO) · حتى 9A AC-3',
    panelUse: 'احتياطي (غير موصّل حالياً في اللوحة)',
  },
  {
    pins: '3 L2 ↔ 4 T2',
    role: 'قطب القوى الرئيسي 2 (Power Contact)',
    type: 'مفتوح طبيعياً (NO)',
    panelUse: 'يمرّر +24V إلى مدخل الـ PLC (I0.0) للتأكيد إن K1 ساحب',
  },
  {
    pins: '5 L3 ↔ 6 T3',
    role: 'قطب القوى الرئيسي 3 (Power Contact)',
    type: 'مفتوح طبيعياً (NO)',
    panelUse: 'يمرّر فاز الكهربا 220V (L1.1 ← L1.2) من F1 لتغذية الإنفرتر INV-1',
  },
  {
    pins: '13 NO ↔ 14 NO',
    role: 'نقطة مساعدة مفتوحة (Auxiliary Contact)',
    type: 'نقطة تحكم مساعدة NO',
    panelUse: 'نقطة التثبيت (Latch) بالتوازي مع زرار الستارت (سلك 10 ↔ سلك 9)',
  },
  {
    pins: 'A1 ↔ A2',
    role: 'أطراف الملف المغناطيسي (Coil)',
    type: 'يتوفر 24V / 110V / 220V حسب الموديل (لوحتنا 24V DC)',
    panelUse: 'A1 ياخد +24V من سلسلة الأمان (سلك 9)، و A2 متوصل بـ 024 (0V)',
  },
];

const FAULTS: Array<{
  symptom: string;
  cause: string;
  check: string;
}> = [
  {
    symptom: 'الكونتاكتور مش بيسحب خالص لما تدوس ستارت',
    cause: 'انقطاع مسار الأمان (طوارئ الباب أو حبل الشمال/اليمين) أو تلف الملف أو عدم وجود 24V.',
    check: 'قيس بالأفوميتر بين A1 و A2 وقت الضغط على الستارت: لو مفيش 24V راجع أسلاك 10 و9 وسلسلة الأمان؛ لو فيه 24V وما سحبش يبقى الملف قاطع.',
  },
  {
    symptom: 'يسحب وإيدك على الزرار ويفصل أول ما تسيبه',
    cause: 'فقدان التثبيت الذاتي (Self-Holding Latch) عبر النقطة المساعدة 13–14 NO.',
    check: 'راجع سلك 10 على طرف 13 وسلك 9 على طرف 14، أو افحص استمرارية 13–14 أثناء ضغط الكونتاكتور يدوياً (والكهربا مفصولة).',
  },
  {
    symptom: 'الكونتاكتور ساحب لكن الإنفرتر فاصل أو الـ PLC مش شايف I0.0',
    cause: 'تأكسد أو تآكل أحد أقطاب القوى الرئيسية (L3-T3 أو L2-T2) أو فك مسمار السلك.',
    check: 'قيس الفولت على الخرج T3 مع النيوترال (لازم 220V) وعلى T2 مع 024 (لازم 24V)، واربط المسامير كويس.',
  },
  {
    symptom: 'طقطقة متكررة أو زنة في الكونتاكتور (Chattering)',
    cause: 'هبوط جهد الـ 24V، أو لوز في سلك الأمان/الستارت، أو اتساخ القلب الحديدي (في كونتكتورات AC).',
    check: 'اتأكد من ثبات خرج الباور سبلاي G-1 (24V DC) وراجع ربط روزتة X1 وأطراف A1/A2.',
  },
  {
    symptom: 'الكونتاكتور بيفضل موصّل كهربا حتى بعد فصل الملف (Contact Welding)',
    cause: 'التصاق/تلحيم نقط التلامس الداخلية بسبب قصر (شورت) أو تيار بدء عالي جداً.',
    check: 'افصل الكهربا تماماً وقيس استمرارية L-T بالبازر: لو موصّل وهو فاصل يبقى ملحوم ولازم يتغير فوراً.',
  },
];

export const ContactorReferenceModal: React.FC<ContactorReferenceModalProps> = ({ open, onClose }) => {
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
      aria-label="مرجع الكونتاكتور"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border-t-2 border-amber-400 bg-[#111a2b] shadow-2xl sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1525] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-white">مرجع الكونتاكتورات الشامل</h2>
              <p className="m-0 text-xs text-slate-400" dir="ltr">
                Contactor Guide · Eaton DIL M9-10 (XTCE009B10 · 24VDC)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-400 hover:text-amber-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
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
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#162136] text-slate-300 hover:border-slate-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm leading-relaxed text-slate-200">
          {tab === 'what' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">أولاً: إيه هو الكونتاكتور وبيعمل إيه؟</h3>
                <p className="m-0 text-xs leading-6 text-slate-200">
                  <b>الكونتاكتور (Contactor)</b> هو مفتاح كهربائي كهرومغناطيسي بيتحكم في توصيل وفصل أحمال القوى العالية (زي الموتورات والإنفرتر والسخانات) عن بُعد، باستخدام إشارة تحكم آمنة ومنخفضة (عندنا <bdi dir="ltr">24V DC</bdi>) بدل ما يمر تيار القوى في أزرار الباب أو الحساسات.
                </p>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-sky-500/30 bg-sky-950/25 p-2.5">
                    <div className="font-bold text-sky-300">1. أمان عالي وعزل</div>
                    <div className="mt-1 text-slate-300">أزرار الباب وحبل الطوارئ شغالة على <bdi dir="ltr">24V</bdi> آمنة، والكونتاكتور هو اللي بيشيل جهد <bdi dir="ltr">220V / 380V</bdi>.</div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                    <div className="font-bold text-emerald-300">2. حماية انعدام الجهد</div>
                    <div className="mt-1 text-slate-300">لو الكهربا قطعت ورجعت أو حبل الطوارئ اتفك، الماكينة ما ترجعش تشتغل لوحدها غير بأمر ستارت جديد.</div>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5">
                    <div className="font-bold text-amber-300">3. إطفاء الشرارة</div>
                    <div className="mt-1 text-slate-300">مصمم يتحمل تيار بدء الموتورات العالي وآلاف مرات الفصل والتوصيل بدون ما يسيح.</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">ثانياً: الكونتاكتور بيشتغل إزاي من جوه؟</h3>
                <ol className="m-0 list-decimal space-y-1.5 pr-5 text-xs leading-6 text-slate-200">
                  <li><b>الملف (Coil A1–A2):</b> لما ياخد جهده المحدد بيتحول لمغناطيس كهربائي. <b>مهم:</b> الكونتاكتور بيتصنع بكويلات بجهود مختلفة (<bdi dir="ltr">24V DC/AC</bdi> أو <bdi dir="ltr">110V AC</bdi> أو <bdi dir="ltr">220V AC</bdi>) حسب تصميم لوحة الكنترول — وفي لوحتنا الكويل <bdi dir="ltr">24V DC</bdi>.</li>
                  <li><b>القلب الحديدي والزنبرك:</b> المغناطيس يسحب الجزء المتحرك لجوه ضد السوستة (المبين الميكانيكي في الواجهة ينضغط لجوه).</li>
                  <li><b>قفل التلامسات:</b> التلامسات الرئيسية (<bdi dir="ltr">L1-T1 / L2-T2 / L3-T3</bdi>) ونقطة المساعدة (<bdi dir="ltr">13-14 NO</bdi>) بيقفلوا مع بعض فوراً.</li>
                  <li><b>الفصل الفوري:</b> أول ما ينقطع الجهد عن <bdi dir="ltr">A1–A2</bdi>، السوستة ترجع الجزء المتحرك وتفتح كل التلامسات في جزء من الثانية.</li>
                </ol>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">ثالثاً: الفرق بين الكونتاكتور والريليه</h3>
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">الكونتاكتور (K1)</div>
                    <div className="mt-1 text-slate-300">مخصص لأحمال القوى وتيارات التشغيل العالية، فيه غرف لإطفاء القوس الكهربائي، ومساحات تلامس كبيرة (عندنا 9A AC-3).</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">الريليه الرفيع (R1–R4)</div>
                    <div className="mt-1 text-slate-300">مخصص لإشارات التحكم الخفيفة والربط مع مخارج الـ PLC فقط (عندنا 6A)، وما يتحملش يفتح ويقفل على موتور تقيل مباشرة.</div>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === 'terminals' && (
            <>
              <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 text-xs leading-6 text-sky-100">
                <b>موديل لوحتنا:</b> <bdi dir="ltr">Eaton DIL M9-10 (XTCE009B10)</bdi> — تيار <bdi dir="ltr">9A (AC-3)</bdi> حتى <bdi dir="ltr">4kW @ 400V</bdi> · جهد الملف <bdi dir="ltr">24V DC</bdi> مكتوب تحت طرف <bdi dir="ltr">A1</bdi> · يحتوي على 3 أقطاب قوى + نقطة مساعدة <bdi dir="ltr">13-14 NO</bdi>.
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-700/80 bg-[#152035]">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 bg-[#0d1525] text-slate-300">
                      <th className="px-3 py-2 font-bold">الأطراف</th>
                      <th className="px-3 py-2 font-bold">الوظيفة</th>
                      <th className="px-3 py-2 font-bold">النوع</th>
                      <th className="px-3 py-2 font-bold">في لوحتنا (koosha)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/90">
                    {TERMINALS.map((row) => (
                      <tr key={row.pins}>
                        <td className="px-3 py-2 font-mono font-extrabold text-amber-300 whitespace-nowrap" dir="ltr">
                          {row.pins}
                        </td>
                        <td className="px-3 py-2 font-semibold text-white">{row.role}</td>
                        <td className="px-3 py-2 text-slate-300">{row.type}</td>
                        <td className="px-3 py-2 text-emerald-300">{row.panelUse}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3.5 text-xs leading-6">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">جهود الكويل (A1–A2) المتاحة في الكونتاكتورات:</h3>
                <p className="m-0 mb-2.5 text-slate-200">
                  نفس جسم الكونتاكتور (زي <bdi dir="ltr">DIL M9-10</bdi>) ممكن تشتغل دايرة القوى فيه على أي جهد (<bdi dir="ltr">220V / 380V</bdi>)، لكن <b>ملف التشغيل (A1–A2)</b> بيتصنع بـ 3 جهود أساسية حسب نظام الكنترول — ودايماً بتلاقي الجهد مكتوب تحت <bdi dir="ltr">A1</bdi>:
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-emerald-500/40 bg-[#0d1525] p-2.5">
                    <div className="font-extrabold text-emerald-300" dir="ltr">24V DC / 24V AC</div>
                    <div className="mt-1 text-slate-300">الأكثر أماناً، شائع في لوحات الـ PLC ودوائر الأمان (<bdi dir="ltr">24VDC</bdi> في لوحتنا).</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-extrabold text-sky-300" dir="ltr">110V AC (50/60Hz)</div>
                    <div className="mt-1 text-slate-300">مشهور في اللوحات اللي فيها محول تحكم <bdi dir="ltr">Control Transformer</bdi> لتقليل جهد الكنترول.</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-extrabold text-amber-300" dir="ltr">220V – 230V AC</div>
                    <div className="mt-1 text-slate-300">شائع في دوائر الكلاسيك كنترول المباشرة بدون باور سبلاي أو محول.</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5 text-xs leading-6">
                <h3 className="m-0 mb-1.5 text-sm font-extrabold text-amber-300">قاعدة ترقيم النقط المساعدة (مهمة للفني):</h3>
                <ul className="m-0 list-disc space-y-1 pr-5 text-slate-300">
                  <li><b>أرقام تنتهي بـ <bdi dir="ltr">3 و 4</bdi> (زي <bdi dir="ltr">13–14 / 23–24</bdi>):</b> نقط مفتوحة طبيعياً (<b>NO</b>) — تقفل لما الكونتاكتور يسحب.</li>
                  <li><b>أرقام تنتهي بـ <bdi dir="ltr">1 و 2</bdi> (زي <bdi dir="ltr">21–22 / 31–32</bdi>):</b> نقط مقفولة طبيعياً (<b>NC</b>) — تفتح لما الكونتاكتور يسحب (تُستخدم في الإنترلوك ولمبات الإيقاف).</li>
                  <li>يمكن تركيب <b>بلوك نقط مساعدة خارجي</b> على وش الكونتاكتور أو أوفرلود حراري على أطراف الخرج <bdi dir="ltr">T1-T2-T3</bdi>.</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'circuits' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">1. فكرة التثبيت الذاتي (Latch) في لوحة koosha</h3>
                <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-3 text-xs leading-6 text-slate-200">
                  <div>
                    مسار الأمان: <bdi dir="ltr">+24V</bdi> ← حبل الطوارئ الشمال ← حبل الطوارئ اليمين ← مشروم طوارئ الباب (<bdi dir="ltr">NC</bdi>) ← <b>سلك <bdi dir="ltr">10</bdi></b>
                  </div>
                  <div className="mt-1">
                    من سلك <bdi dir="ltr">10</bdi> يتفرع مسارين بالتوازي: <b>زرار الستارت (<bdi dir="ltr">NO</bdi>)</b> + نقطة <b><bdi dir="ltr">13–14 NO</bdi></b> في الكونتاكتور ← ويطلعوا على <b>سلك <bdi dir="ltr">9</bdi></b> لملف <b><bdi dir="ltr">A1</bdi></b> (وطرف <b><bdi dir="ltr">A2</bdi></b> واخد <bdi dir="ltr">024</bdi>).
                  </div>
                  <div className="mt-2 rounded border border-emerald-500/35 bg-emerald-950/25 px-2.5 py-1.5 text-emerald-200">
                    أول ما تدوس ستارت، K1 يسحب ويقفل <bdi dir="ltr">13–14</bdi> فيمسك نفسه، ولو أي أمان اتفصل لحظة واحدة الكونتاكتور يفصل ويحمي الخط وما يرجعش إلا بستارت جديد.
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">2. أشهر دوائر الكونتاكتور في المصانع</h3>
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">تشغيل مباشر (DOL Starter)</div>
                    <div className="mt-1 text-slate-300">كونتاكتور واحد + أوفرلود حراري لتشغيل موتورات السيور والمضخات الصغيرة مباشرة.</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">عكس حركة (Forward / Reverse)</div>
                    <div className="mt-1 text-slate-300">كونتاكتورين يبدّلوا فازتين مع إنترلوك بنقط <bdi dir="ltr">NC (21-22)</bdi> لمنع سحب الاتنين مع بعض.</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">ستار / دلتا (Star-Delta)</div>
                    <div className="mt-1 text-slate-300">3 كونتاكتورات وتايمر لتقليل تيار البدء في المواتير الكبيرة (أكبر من 5.5 kW).</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white">قاطع أمان قبل الإنفرتر (لوحتنا)</div>
                    <div className="mt-1 text-slate-300">K1 يفصل ويوصل الـ <bdi dir="ltr">220V</bdi> عن الإنفرتر <bdi dir="ltr">V20</bdi> ويبلّغ الـ <bdi dir="ltr">PLC (I0.0)</bdi> بحالة الأمان.</div>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === 'faults' && (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-950/30 p-3 text-xs leading-6 text-rose-100">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <div>
                  <b>تحذير مهم عند تغيير الكونتاكتور:</b> اتأكد دايماً من جهد الملف المكتوب تحت <bdi dir="ltr">A1</bdi>. الموديل اللي راكب في لوحتنا ملفه <bdi dir="ltr">24V DC</bdi> (<bdi dir="ltr">XTCE009B10</bdi>). لو ركبت بداله كويل <bdi dir="ltr">110V</bdi> أو <bdi dir="ltr">220V AC</bdi> مش هيسحب على دايرة الـ <bdi dir="ltr">24V</bdi>، والعكس لو حطيت <bdi dir="ltr">220V</bdi> على كويل <bdi dir="ltr">24V</bdi> الملف بيتحرق في ثانية!
                </div>
              </div>

              <div className="space-y-2.5">
                {FAULTS.map((f) => (
                  <div key={f.symptom} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                    <div className="flex items-center gap-1.5 font-extrabold text-amber-300">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>{f.symptom}</span>
                    </div>
                    <div className="mt-1 text-slate-300">
                      <b>السبب المحتمل:</b> {f.cause}
                    </div>
                    <div className="mt-0.5 text-emerald-300">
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
            className="min-h-[40px] rounded-xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 hover:border-amber-400"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
