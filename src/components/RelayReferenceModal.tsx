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

interface RelayReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

type RefTab = 'what' | 'terminals' | 'panel' | 'faults';

const TABS: Array<{ id: RefTab; label: string; icon: React.ReactNode }> = [
  { id: 'what', label: 'فكرة العمل والاستخدام', icon: <Cpu className="h-4 w-4" /> },
  { id: 'terminals', label: 'الأطراف والمواصفات', icon: <Cable className="h-4 w-4" /> },
  { id: 'panel', label: 'الـ 4 ريليهات في اللوحة', icon: <Layers className="h-4 w-4" /> },
  { id: 'faults', label: 'الفحص والأعطال', icon: <AlertTriangle className="h-4 w-4" /> },
];

const TERMINALS: Array<{
  pins: string;
  role: string;
  detail: string;
}> = [
  {
    pins: 'A1 ↔ A2',
    role: 'ملف التشغيل (Coil)',
    detail: 'يتغذى بجهد 12–24V AC/DC (24V قياسي · استهلاك 0.17W · مقاومة 3390Ω) ومعاه دائرة حماية ولمبة LED خضرا.',
  },
  {
    pins: '11 (COM)',
    role: 'الطرف المشترك (Common)',
    detail: 'نقطة دخول الحمل اللي هيتوزع بين 12 (وهو فاصل) و 14 (وهو ساحب).',
  },
  {
    pins: '14 (NO)',
    role: 'نقطة مفتوحة طبيعياً (Normally Open)',
    detail: 'بتوصل مع 11 أول ما الكويل ياخد 24V واللمبة الخضرا تنوّر (ساحب).',
  },
  {
    pins: '12 (NC)',
    role: 'نقطة مقفولة طبيعياً (Normally Closed)',
    detail: 'متوصلة بـ 11 طول ما الكويل فاصل، وبتفتح أول ما الريليه يسحب (للمبات العطل أو الإنترلوك).',
  },
];

const PANEL_RELAYS: Array<{
  tag: string;
  coil: string;
  contact: string;
  role: string;
}> = [
  {
    tag: 'R1',
    coil: 'A1 ← Q0.0 · A2 ← 024',
    contact: '11 ← L1 (220V) · 14 ← L1.3 لبريزة الكمبيوتر SK-1',
    role: 'توصيل كهرباء 220V لشاحن كمبيوتر الإنتاج PC1 بأمان مع عزل كامل عن مخرج الـ PLC.',
  },
  {
    tag: 'R2',
    coil: 'A1 ← Q0.1 · A2 ← 024',
    contact: '11 ← طرف 8 (DI1) · 14 ← طرف 13 (+24V) في الإنفرتر V20',
    role: 'إعطاء أمر التشغيل (RUN) للإنفرتر SINAMICS V20 لما شروط التشغيل تكون سليمة.',
  },
  {
    tag: 'R3',
    coil: 'A1 ← Q0.5 · A2 ← 024',
    contact: '11 ← 024V · 14 ← سلك 23',
    role: 'ياخد نبضة الـ PLC من Q0.5 ويقطع ويوصل الـ 024V للمبة الجانب اليمين ولمبات ستيشنات اليمين العادية.',
  },
  {
    tag: 'R4',
    coil: 'A1 ← Q0.6 · A2 ← 024',
    contact: '11 ← 024V · 14 ← سلك 24',
    role: 'ياخد نبضة الـ PLC من Q0.6 ويقطع ويوصل الـ 024V للمبة الجانب الشمال ولمبات ستيشنات الشمال العادية.',
  },
];

const FAULTS: Array<{
  symptom: string;
  cause: string;
  check: string;
}> = [
  {
    symptom: 'اللمبة الخضرا طافية رغم إن مخرج الـ PLC (Q0.x) منوّر',
    cause: 'قطع في سلك الإشارة الواصل لـ A1، أو فقدان سالب الـ 024V على A2، أو هبوط الجهد أقل من 21.6V.',
    check: 'قيس بالأفوميتر بين A1 و A2: لازم تقرا 24V DC؛ لو مفيش، قيس بين A1 والأرضي/024 عشان تعرف القطع في الموجب ولا السالب.',
  },
  {
    symptom: 'اللمبة الخضرا منوّرة لكن الحمل (الإنفرتر/البريزة) مش شغال',
    cause: 'الريليه الداخلي RSL1AB4BD مهزوز من القاعدة، أو تآكل نقطة 11–14، أو عدم وجود تغذية على طرف 11.',
    check: 'اتأكد إن الكلبس البلاستيكي مقفول كويس، وقيس الفولت على طرف 11 (COM) وبعده على طرف 14 (NO) والريليه ساحب.',
  },
  {
    symptom: 'الخرج شغال والريليه فاصل ويفصل لما الريليه يسحب',
    cause: 'السلك متركب بالغلط على طرف 12 (NC) بدل طرف 14 (NO).',
    check: 'انقل السلك من المسمار العلوي خالص (12 NC) للمسمار اللي تحته (14 NO).',
  },
  {
    symptom: 'تلف أو التصاق التلامس (الريليه معلّق)',
    cause: 'توصيل حمل تياره أعلى من 6A (زي موتور مباشر أو سخان) أو وجود قصر (شورت) على الحمل.',
    check: 'افصل الكهربا وقيس استمرارية 11–14 واللمبة طافية: لو بيزمر يبقى ملتصق — اسحب القاعدة الصغيرة RSL1AB4BD وبدّلها في ثواني بدون فك الأسلاك.',
  },
  {
    symptom: 'فكّان السلك أو تفويت مسمار التربيط',
    cause: 'عدم ربط المسامير أو الربط بعزم مفرط أكبر من 0.5 N·m بيفوّت مسامير M2.5 الرفيعة.',
    check: 'استخدم مفك عادة رفيع مناسب واربط بعزم خفيف (< 0.5 N·m) مع استخدام ترملات أطراف (Ferrules) لمنع تلامس الشعيرات.',
  },
];

export const RelayReferenceModal: React.FC<RelayReferenceModalProps> = ({ open, onClose }) => {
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
      aria-label="مرجع الريليهات الرفيعة"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border-t-2 border-emerald-400 bg-[#111a2b] shadow-2xl sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0d1525] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-white">مرجع الريليهات الرفيعة الشامل</h2>
              <p className="m-0 text-xs text-slate-400" dir="ltr">
                Schneider Harmony RSL1PVBU · Socket RSLZVA1 + Relay RSL1AB4BD (24V AC/DC · 6A)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-emerald-400 hover:text-emerald-300"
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
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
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
                <h3 className="m-0 mb-2 text-sm font-extrabold text-emerald-300">أولاً: إيه هو الريليه الرفيع (Slim Interface Relay)؟</h3>
                <p className="m-0 text-xs leading-6 text-slate-200">
                  <b>الريليه الرفيع (<bdi dir="ltr">RSL1PVBU</bdi>)</b> هو حلقة الوصل والحماية بين مخارج الـ <bdi dir="ltr">PLC</bdi> الحساسة وبين الأحمال أو الجهود المختلفة (زي الـ <bdi dir="ltr">220V AC</bdi> أو إشارات الإنفرتر والخط). بيتكون من جزئين: <b>قاعدة مسامير رفيعة بعرض <bdi dir="ltr">6.2mm</bdi> (<bdi dir="ltr">RSLZVA1</bdi>)</b> + <b>قلب ريليه قابل للاستبدال (<bdi dir="ltr">RSL1AB4BD</bdi>)</b>.
                </p>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg border border-sky-500/30 bg-sky-950/25 p-2.5">
                    <div className="font-bold text-sky-300">1. عزل كهربائي 4000V</div>
                    <div className="mt-1 text-slate-300">بيفصل دايرة الـ <bdi dir="ltr">PLC (24V)</bdi> تماماً عن <bdi dir="ltr">220V</bdi> أو خطوط الإنتاج، ولو حصل قصر بره بيضحي بالريليه بدل كارت الـ PLC.</div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                    <div className="font-bold text-emerald-300">2. استبدال فوري بدون فك سلك</div>
                    <div className="mt-1 text-slate-300">الريليه نفسه (<bdi dir="ltr">RSL1AB4BD</bdi>) راكب كبس على القاعدة بكلبس — لو باظ بتخلعه وتركب الجديد في ثانيتين.</div>
                  </div>
                  <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5">
                    <div className="font-bold text-amber-300">3. لمبة LED + دائرة حماية</div>
                    <div className="mt-1 text-slate-300">جوه القاعدة دائرة حماية من الشرارة العكسية (Flyback) ولمبة خضرا توضح فوراً إن الكويل واصل له جهد.</div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-emerald-300">ثانياً: جهود الكويل والفرق عن الكونتاكتور</h3>
                <ul className="m-0 list-disc space-y-1.5 pr-5 text-xs leading-6 text-slate-200">
                  <li><b>جهود الكويل المتاحة في السوق:</b> الريليهات عموماً بتيجي بجهود كويل مختلفة (<bdi dir="ltr">12V / 24V AC-DC / 48V / 110V / 220V AC</bdi>). الموديل اللي عندنا في اللوحة هو <bdi dir="ltr">24V AC/DC</bdi> (نطاق تشغيل <bdi dir="ltr">21.6–28.8V</bdi> — يشتغل DC أو AC بدون قطبية محددة).</li>
                  <li><b>الفرق بينه وبين الكونتاكتور (<bdi dir="ltr">K1</bdi>):</b> الريليه الرفيع تياره أقصاه <bdi dir="ltr">6A</bdi> (أحمال تحكم/إشارة/شاحن)، أما الكونتاكتور فمصمم للأحمال التقيلة والمواتير وتيارات البدء العالية.</li>
                  <li><b>سرعة الاستجابة:</b> زمن التلقيط <bdi dir="ltr">12ms</bdi> وزمن الفصل <bdi dir="ltr">5ms</bdi> — أسرع بكتير من الكونتاكتور ومناسب لإشارات الـ PLC.</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'terminals' && (
            <>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 text-xs leading-6 text-emerald-100">
                <b>بيانات الكتالوج (<bdi dir="ltr">RSL1PVBU</bdi>):</b> تلامس <b><bdi dir="ltr">1 C/O</bdi> (قلاب واحد)</b> سبيكة فضة <bdi dir="ltr">AgSnO2</bdi> · تيار حراري <bdi dir="ltr">6A @ 250V AC</bdi> (أقصى قدرة <bdi dir="ltr">1500VA / 150W</bdi>) · أقل حمل <bdi dir="ltr">100mA / 12V</bdi> · عرض <bdi dir="ltr">6.2mm</bdi> · عزم ربط المسامير <bdi dir="ltr">&lt; 0.5 N·m (M2.5)</bdi>.
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-700/80 bg-[#152035]">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 bg-[#0d1525] text-slate-300">
                      <th className="px-3 py-2 font-bold">الطرف</th>
                      <th className="px-3 py-2 font-bold">الوظيفة</th>
                      <th className="px-3 py-2 font-bold">التفاصيل الفنية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/90">
                    {TERMINALS.map((row) => (
                      <tr key={row.pins}>
                        <td className="px-3 py-2 font-mono font-extrabold text-emerald-300 whitespace-nowrap" dir="ltr">
                          {row.pins}
                        </td>
                        <td className="px-3 py-2 font-semibold text-white">{row.role}</td>
                        <td className="px-3 py-2 text-slate-300">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5 text-xs leading-6">
                <h3 className="m-0 mb-1.5 text-sm font-extrabold text-emerald-300">ترتيب المسامير على الطبيعة (من فوق لتحت):</h3>
                <ul className="m-0 list-disc space-y-1 pr-5 text-slate-300">
                  <li><b>فوق (مدرج التلامس):</b> من فوق لتحت بالترتيب: <bdi dir="ltr">12 (NC)</bdi> ثم <bdi dir="ltr">11 (COM)</bdi> ثم <bdi dir="ltr">14 (NO)</bdi>.</li>
                  <li><b>تحت (مدرج الكويل):</b> المسمار الأعلى <bdi dir="ltr">A1</bdi> (إشارة الـ PLC) والمسمار السفلي للخلف <bdi dir="ltr">A2</bdi> (سالب وكوبري <bdi dir="ltr">024V</bdi>).</li>
                </ul>
              </section>
            </>
          )}

          {tab === 'panel' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3 text-xs leading-6 text-sky-100">
                في لوحتنا راكبين <b>4 ريليهات رفيعة متجاورة (<bdi dir="ltr">R1 · R2 · R3 · R4</bdi>)</b> على سكة الـ DIN شمال الـ <bdi dir="ltr">PLC1</bdi>، كلهم مشتركين في سالب <bdi dir="ltr">024V</bdi> على طرف <bdi dir="ltr">A2</bdi> وبياخدوا أمر التشغيل من مخارج الـ PLC على <bdi dir="ltr">A1</bdi>.
              </div>

              {PANEL_RELAYS.map((r) => (
                <div key={r.tag} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-emerald-300" dir="ltr">
                      {r.tag}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300" dir="ltr">
                      {r.coil}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-sky-300" dir="ltr">
                    {r.contact}
                  </div>
                  <div className="mt-1 text-slate-300">{r.role}</div>
                </div>
              ))}
            </div>
          )}

          {tab === 'faults' && (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-950/25 p-3 text-xs leading-6 text-amber-100">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <b>تنبيه فني مهم:</b> ريليهات <bdi dir="ltr">RSL1PVBU</bdi> مصممة لتيار أقصاه <bdi dir="ltr">6A</bdi> (ومسامير <bdi dir="ltr">M2.5</bdi> رفيعة عزمها أقصاه <bdi dir="ltr">0.5 N·m</bdi>). ما توصلش عليها موتور تقيل مباشرة، واتأكد دايماً من تطابق جهد الكويل (<bdi dir="ltr">24V AC/DC</bdi> عندنا) قبل التوصيل.
                </div>
              </div>

              <div className="space-y-2.5">
                {FAULTS.map((f) => (
                  <div key={f.symptom} className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6">
                    <div className="flex items-center gap-1.5 font-extrabold text-emerald-300">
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
            className="min-h-[40px] rounded-xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 hover:border-emerald-400"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
