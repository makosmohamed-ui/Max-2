import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Cable,
  Cpu,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';

interface InverterReferenceModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTrainer?: () => void;
}

type RefTab = 'role' | 'control' | 'terminals' | 'params';

const TABS: Array<{ id: RefTab; label: string; icon: React.ReactNode }> = [
  { id: 'role', label: 'الوظيفة واللوحة', icon: <Cpu className="h-4 w-4" /> },
  { id: 'control', label: 'طرق التحكم', icon: <Sliders className="h-4 w-4" /> },
  { id: 'terminals', label: 'الأطراف 1..19', icon: <Cable className="h-4 w-4" /> },
  { id: 'params', label: 'البارامترات والأعطال', icon: <AlertTriangle className="h-4 w-4" /> },
];

const TERMINALS: Array<{
  pin: string;
  mark: string;
  group: string;
  desc: string;
  panelUse?: string;
}> = [
  { pin: '1', mark: '10V', group: 'دخل تناظري', desc: 'خرج +10 فولت لتغذية مقاومة متغيرة خارجية (≥ 4.7 kΩ)' },
  {
    pin: '2',
    mark: 'AI1',
    group: 'دخل تناظري',
    desc: 'المدخل التناظري 1 لسرعة الموتور (0–10V أو 0–20mA)',
    panelUse: 'سلك 2 من AQ0 في الـ PLC',
  },
  { pin: '3', mark: 'AI2', group: 'دخل تناظري', desc: 'المدخل التناظري 2 (0–10V / 0–20mA)' },
  { pin: '4', mark: 'AO1', group: 'خرج تناظري', desc: 'خرج تناظري من الإنفرتر لعداد سرعة أو شاشة (0–20mA)' },
  {
    pin: '5',
    mark: '0V',
    group: 'مرجع تناظري',
    desc: 'صفر مشترك للإشارات التناظرية واتصال RS485',
    panelUse: 'سلك 5 من 2M في الـ PLC',
  },
  { pin: '6', mark: 'P+', group: 'RS485', desc: 'طرف اتصال RS485 الموجب (بروتوكول USS / Modbus RTU)' },
  { pin: '7', mark: 'N-', group: 'RS485', desc: 'طرف اتصال RS485 السالب (USS / Modbus RTU)' },
  {
    pin: '8',
    mark: 'DI1',
    group: 'دخل رقمي',
    desc: 'المدخل الرقمي 1 (افتراضياً في Cn002: أمر التشغيل ON/OFF1)',
    panelUse: 'سلك 8 من كونتاكت R2 (11)',
  },
  { pin: '9', mark: 'DI2', group: 'دخل رقمي', desc: 'المدخل الرقمي 2 (افتراضياً في Cn002: عكس الاتجاه Reverse)' },
  { pin: '10', mark: 'DI3', group: 'دخل رقمي', desc: 'المدخل الرقمي 3 (افتراضياً في Cn002: مسح الأعطال Fault Ack)' },
  { pin: '11', mark: 'DI4', group: 'دخل رقمي', desc: 'المدخل الرقمي 4 (افتراضياً في Cn002: تشغيل متقطع JOG)' },
  {
    pin: '12',
    mark: 'DIC',
    group: 'كومن الديجيتال',
    desc: 'النقطة المشتركة للمداخل الرقمية DI1..DI4 (تحدد نظام PNP أو NPN)',
    panelUse: 'كوبري 14↔12 لتفعيل نظام PNP (+24V)',
  },
  {
    pin: '13 (×2)',
    mark: '24V',
    group: 'تغذية ديجيتال',
    desc: 'نقطتان متصلتان داخلياً (+24V DC معزول) لتغذية مفاتيح الدخل الرقمي',
    panelUse: 'سلك 13 من الفتحة الأولى لـ R2 (14)',
  },
  {
    pin: '14 (×2)',
    mark: '0V',
    group: 'مرجع ديجيتال',
    desc: 'نقطتان متصلتان داخلياً (صفر الـ 24V المعزولة عن 0V التناظرية)',
    panelUse: 'كوبري من الفتحة الأولى لـ 12 (DIC)',
  },
  { pin: '15', mark: 'DO1+', group: 'خرج ترانزستور', desc: 'طرف الخرج الرقمي الترانزستور الموجب (إشارة خطأ/تشغيل)' },
  { pin: '16', mark: 'DO1-', group: 'خرج ترانزستور', desc: 'طرف الخرج الرقمي الترانزستور السالب' },
  { pin: '17', mark: 'DO2 NC', group: 'ريليه الخرج', desc: 'ريليه داخلي: نقطة مقفولة طبيعياً (حالة الإنفرتر)' },
  { pin: '18', mark: 'DO2 NO', group: 'ريليه الخرج', desc: 'ريليه داخلي: نقطة مفتوحة طبيعياً (Fault/Run)' },
  { pin: '19', mark: 'DO2 C', group: 'ريليه الخرج', desc: 'ريليه داخلي: الطرف المشترك (Common)' },
];

const BOP_KEYS: Array<{ key: string; action: string; detail: string }> = [
  {
    key: 'I (أخضر)',
    action: 'تشغيل الموتور',
    detail: 'يعمل في وضع HAND أو JOG أو AUTO إذا كان مصدر الأمر من الشاشة (P0700=1). معطل في AUTO عند P0700=2.',
  },
  {
    key: 'O (أحمر)',
    action: 'إيقاف الموتور',
    detail: 'ضغطة واحدة: توقف تدريجي حسب زمن التباطؤ (OFF1). ضغطتان أو ضغطة مطولة (>3 ث): فصل حر فوراً (OFF2).',
  },
  {
    key: 'M + OK معاً',
    action: 'تبديل وضع القيادة',
    detail: 'التبديل بين وضع اليدوي HAND (رمز اليد ثابت)، ووضع JOG (رمز اليد يرمش والموتور واقف)، ووضع AUTO (بدون رمز يد).',
  },
  {
    key: 'M',
    action: 'القوائم والرجوع',
    detail: 'ضغطة قصيرة (<2 ث): دخول قائمة البارامترات أو الانتقال بين خانات الرقم. ضغطة مطولة (>2 ث): شاشة العرض أو الإعداد السريع.',
  },
  {
    key: 'OK',
    action: 'تأكيد / تبديل القراءات',
    detail: 'في شاشة العرض يبدّل بين التردد (Hz) والفولت (V) والأمبير (A) وفولت DC. وفي الأعطال يمسح العطل أو يعرض بياناته بالضغط المطول.',
  },
  {
    key: '▲ / ▼',
    action: 'تعديل القيمة أو التردد',
    detail: 'رفع أو خفض القيمة/التردد. الضغط معاً (▲+▼) يعكس اتجاه دوران الموتور في الوضع اليدوي.',
  },
];

const KEY_PARAMS: Array<{ code: string; name: string; values: string; note: string }> = [
  {
    code: 'P0700',
    name: 'مصدر أمر التشغيل',
    values: '1 = من الشاشة BOP · 2 = من الأطراف (لوحتنا) · 5 = RS485',
    note: 'في وضع AUTO يتبع P0700؛ وعند الضغط على M+OK يدخل HAND مؤقتاً.',
  },
  {
    code: 'P1000',
    name: 'مصدر إشارة السرعة',
    values: '1 = الأسهم MOP · 2 = أنالوج AI1 (لوحتنا) · 3 = سرعات ثابتة · 5 = RS485',
    note: 'في لوحتنا مضبوط على 2 ليقرأ إشارة 0–10V القادمة من PLC AQ0 على طرف 2.',
  },
  {
    code: 'P1080 / P1082',
    name: 'أقل وأعلى تردد',
    values: 'P1080 = 0.0 Hz · P1082 = 50.0 Hz (افتراضي)',
    note: 'يحدّان نطاق سرعة الموتور الدنيا والقصوى.',
  },
  {
    code: 'P1120 / P1121',
    name: 'زمن التسارع والتباطؤ',
    values: 'بالثانية (افتراضي 10s، وفي ماكرو السيور AP030 = 5s)',
    note: 'P1120 وقت الوصول من 0 إلى أقصى سرعة، وP1121 وقت الهبوط للصفر.',
  },
  {
    code: 'P0304..P0311',
    name: 'بيانات لوحة الموتور',
    values: 'P0304 فولت · P0305 أمبير · P0307 قدرة kW · P0310 تردد · P0311 RPM',
    note: 'تُكتب من النيم بليت للموتور وتضبط الحماية الحرارية بدقة.',
  },
  {
    code: 'P0100 & P1300',
    name: 'نظام التردد ونوع التحكم',
    values: 'P0100=0 (50Hz kW) · P1300=0 خطي V/f أو 1 V/f+FCC',
    note: 'P1300=1 مع P1312=30% مفيد في السيور والكاروسيل لإقلاع بعزم أعلى.',
  },
  {
    code: 'P0010 / P0970',
    name: 'إعادة ضبط المصنع',
    values: 'اضبط P0010 = 30 ثم P0970 = 1 (أو 21 لمسح بيانات المستخدم)',
    note: 'تظهر 88888 ثواني ثم يرجع الإنفرتر لضبط المصنع ويعود P0010 إلى 0.',
  },
];

const FAULTS_ALARMS: Array<{ code: string; title: string; cause: string; fix: string; isAlarm?: boolean }> = [
  {
    code: 'F1',
    title: 'زيادة تيار (Overcurrent)',
    cause: 'قصر في كابل الموتور، حِمل ميكانيكي محشور في الجنزير، أو زمن تسارع P1120 قصير جداً.',
    fix: 'افحص دوران السير/الجنزير والأسلاك U/V/W وتأكد أن زمن التسارع مناسب، ثم اضغط OK.',
  },
  {
    code: 'F2',
    title: 'زيادة فولت DC (Overvoltage)',
    cause: 'زمن التباطؤ P1121 سريع جداً مع حمل ثقيل يولّد طاقة راجعة، أو ارتفاع فولت المصدر.',
    fix: 'زوّد زمن التباطؤ P1121 أو افحص استقرار كهرباء الدخل 230V.',
  },
  {
    code: 'F3',
    title: 'نقص فولت (Undervoltage)',
    cause: 'انخفاض جهد التغذية أو فصل مفاجئ على L1 و L2/N أثناء التشغيل.',
    fix: 'تأكد من وصول 230V على L1 و L2/N ومن سلامة الفيوز F1 والكونتاكتور K1.',
  },
  {
    code: 'F4 / F11',
    title: 'سخونة الإنفرتر أو الموتور',
    cause: 'انسداد فتحات التهوية، درجة حرارة اللوحة عالية، أو تيار الموتور أعلى من P0305 لفترة طويلة.',
    fix: 'نظّف فتحات التهوية وتأكد من مسافة التهوية (10 سم فوق وتحت) ومن ضبط P0305.',
  },
  {
    code: 'F80',
    title: 'فقدان إشارة الدخل التناظري (AI)',
    cause: 'قطع في سلك 2 (AI1) أو سلك 5 (0V) مع تفعيل مراقبة الإشارة في P0756.',
    fix: 'راجع توصيل سلكي 2 و 5 بين الإنفرتر وأطراف AQ0/2M في الـ PLC.',
  },
  {
    code: 'A501',
    title: 'تحذير حد التيار (Current limit)',
    cause: 'الموتور وصل لحد التيار الأقصى أثناء التسارع أو التحميل.',
    fix: 'خفّف الحمل الميكانيكي أو زوّد زمن التسارع P1120 (يختفي التحذير تلقائياً عند زوال السبب).',
    isAlarm: true,
  },
  {
    code: 'A922',
    title: 'لا يوجد حمل على الخرج (No load)',
    cause: 'الموتور غير موصل على U/V/W أو أحد الفازات مقطوع أو القاطع مفتوح.',
    fix: 'افحص أسلاك الموتور U و V و W وعلبة روزيتا الموتور 1M5.',
    isAlarm: true,
  },
];

export const InverterReferenceModal: React.FC<InverterReferenceModalProps> = ({
  open,
  onClose,
  onOpenTrainer,
}) => {
  const [tab, setTab] = useState<RefTab>('role');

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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-2.5 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="المرجع الشامل لإنفرتر SINAMICS V20"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0f172a] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#131d31] px-4 py-3 sm:px-5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-white sm:text-lg">
                المرجع الشامل · <bdi dir="ltr">Siemens SINAMICS V20</bdi>
              </h2>
              <p className="m-0 mt-0.5 text-xs text-slate-300">
                الموديل في اللوحة (<bdi dir="ltr">NVR1</bdi>): دخل <bdi dir="ltr">1AC 230V</bdi> · خرج{' '}
                <bdi dir="ltr">3AC · 0.75 kW · 4.2 A</bdi> · حجم <bdi dir="ltr">FSAA/FSAB</bdi>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المرجع"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:border-sky-400 hover:text-sky-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-slate-800 bg-[#0b111e] px-3 py-2 sm:grid-cols-4 sm:px-4" role="tablist">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700/80 bg-[#172236] text-slate-300 hover:border-slate-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 sm:px-5">
          {tab === 'role' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 flex items-center gap-2 text-sm font-extrabold text-sky-300">
                  <Activity className="h-4 w-4" />
                  <span>وظيفة الإنفرتر ودوره في لوحة الكاروسيل</span>
                </h3>
                <p className="m-0 text-xs leading-6 text-slate-200 sm:text-sm">
                  الإنفرتر (<bdi dir="ltr">VFD</bdi>) يستقبل تغذية فاز واحد (<bdi dir="ltr">230V AC</bdi>) على{' '}
                  <bdi dir="ltr">L1 و L2/N</bdi>، يحوّلها داخلياً إلى تيار مستمر (<bdi dir="ltr">DC Link</bdi>) ثم يولّد خرج 3 فاز بتردد وجهد متغيّر على{' '}
                  <bdi dir="ltr">U / V / W</bdi> لتشغيل موتور الكاروسيل <bdi dir="ltr">1M5</bdi> بالسرعة المطلوبة من الشاشة.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="text-xs font-bold text-amber-300">التحكم في السرعة</div>
                    <div className="mt-1 text-xs leading-5 text-slate-300">
                      يقرأ إشارة <bdi dir="ltr">0–10V</bdi> من مخرج الـ <bdi dir="ltr">PLC AQ0</bdi> ليحوّلها لتردد <bdi dir="ltr">0–50 Hz</bdi> حسب السرعة المضبوطة على شاشة اللمس.
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="text-xs font-bold text-emerald-300">إقلاع وتوقف ناعم</div>
                    <div className="mt-1 text-xs leading-5 text-slate-300">
                      يمنع الصدمة الميكانيكية للجنزير والعربيات عن طريق تسارع وتباطؤ تدريجي (<bdi dir="ltr">P1120 / P1121</bdi>).
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="text-xs font-bold text-rose-300">حماية الموتور</div>
                    <div className="mt-1 text-xs leading-5 text-slate-300">
                      حماية إلكترونية من زيادة التيار (<bdi dir="ltr">150%</bdi> لمدة 60 ثانية)، السخونة، أو ارتفاع/هبوط الفولت.
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2.5 text-sm font-extrabold text-emerald-300">
                  الوظائف والمزايا الأساسية للإنفرتر (<bdi dir="ltr">VFD</bdi>)
                </h3>
                <div className="grid gap-2 text-xs leading-5 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-amber-300">التحكم الدقيق في السرعة</div>
                    <p className="m-0 mt-1 text-slate-300">
                      زيادة أو تقليل سرعة الموتور بسلاسة (مثلاً من <bdi dir="ltr">0</bdi> إلى <bdi dir="ltr">50</bdi> هرتز أو أكثر) لتناسب سرعة خط الإنتاج أو ضغط المضخة أو الكمبروسور.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-emerald-300">
                      إقلاع وإيقاف ناعم (<bdi dir="ltr">Soft Start / Soft Stop</bdi>)
                    </div>
                    <p className="m-0 mt-1 text-slate-300">
                      يمنع السحب العالي المفاجئ للأمبير لحظة التشغيل (<bdi dir="ltr">Inrush Current</bdi>)، ويحمي الجيربوكس والسيور والمحاور من الصدمات الميكانيكية.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-sky-300">توفير استهلاك الكهرباء</div>
                    <p className="m-0 mt-1 text-slate-300">
                      في تطبيقات مثل الطلمبات والمراوح والكمبروسورات، تقليل السرعة بنسبة بسيطة يقلل استهلاك الطاقة بشكل كبير مقارنة بالتشغيل المباشر (<bdi dir="ltr">DOL</bdi>).
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-cyan-300">عكس اتجاه الدوران إلكترونيًا</div>
                    <p className="m-0 mt-1 text-slate-300">
                      يعكس حركة الموتور عن طريق إشارة تحكم دون الحاجة لكونتاكتورات عكس حركة.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-rose-300">حماية متكاملة للموتور</div>
                    <p className="m-0 mt-1 text-slate-300">
                      يحمي من زيادة الحمل (<bdi dir="ltr">Overload</bdi>)، وارتفاع أو انخفاض الجهد، وسقوط فازة (<bdi dir="ltr">Phase Loss</bdi>)، وزيادة السخونة، والقصر الكهربائي.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-violet-300">الربط مع أنظمة الأتمتة</div>
                    <p className="m-0 mt-1 text-slate-300">
                      يستقبل أوامر السرعة والتشغيل من الـ <bdi dir="ltr">PLC</bdi> عبر إشارات تناظرية (<bdi dir="ltr">0-10V</bdi> أو <bdi dir="ltr">4-20mA</bdi>) أو بروتوكولات اتصال صناعية مثل <bdi dir="ltr">Modbus</bdi> و<bdi dir="ltr">PROFINET</bdi> (كما في أجهزة مثل <bdi dir="ltr">Siemens SINAMICS V20</bdi> أو <bdi dir="ltr">G120</bdi>).
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">مسار الدائرة داخل لوحة الكاروسيل</h3>
                <div className="space-y-2 text-xs leading-6 text-slate-200 sm:text-sm">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] px-3 py-2">
                    <b className="text-sky-300">1. دائرة القدرة (230V → 3AC):</b> من <bdi dir="ltr">L1</bdi> عبر فيوز{' '}
                    <bdi dir="ltr">F1 (1Q5)</bdi> ثم كونتاكتور <bdi dir="ltr">K1 (L3-T3)</bdi> إلى <bdi dir="ltr">L1</bdi> والنيوترال <bdi dir="ltr">N1</bdi> إلى <bdi dir="ltr">L2/N</bdi>، والأرضي <bdi dir="ltr">PE</bdi> في جسم الإنفرتر. والخارج <bdi dir="ltr">U / V / W</bdi> لموتور <bdi dir="ltr">1M5</bdi>.
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] px-3 py-2">
                    <b className="text-emerald-300">2. أمر التشغيل (24V):</b> مخرج <bdi dir="ltr">Q0.1</bdi> في الـ PLC يشغّل الريليه <bdi dir="ltr">R2</bdi>، فيقفل كونتاكت <bdi dir="ltr">R2 (14–11)</bdi> ليوصل <bdi dir="ltr">+24V</bdi> من طرف <bdi dir="ltr">13</bdi> إلى <bdi dir="ltr">DI1</bdi> (طرف <bdi dir="ltr">8</bdi>) مع وجود كوبري <bdi dir="ltr">14 ↔ 12</bdi>.
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] px-3 py-2">
                    <b className="text-amber-300">3. مرجع السرعة (0–10V):</b> من مخرج <bdi dir="ltr">AQ0</bdi> على طرف <bdi dir="ltr">2 (AI1)</bdi> و<bdi dir="ltr">2M</bdi> على طرف <bdi dir="ltr">5 (0V)</bdi>.
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-slate-100">بيانات التركيب والمقاطع (من المانوال ص 10–11)</h3>
                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2">
                    <div className="text-slate-400">جهد التغذية</div>
                    <div className="mt-0.5 font-bold text-white" dir="ltr">200–240V AC 1~</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2">
                    <div className="text-slate-400">سلك الدخل L1/N</div>
                    <div className="mt-0.5 font-bold text-white" dir="ltr">4.0 mm² · 1.0 Nm</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2">
                    <div className="text-slate-400">سلك الموتور U/V/W</div>
                    <div className="mt-0.5 font-bold text-white" dir="ltr">1.0 mm² · 1.0 Nm</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2">
                    <div className="text-slate-400">سلك التحكم I/O</div>
                    <div className="mt-0.5 font-bold text-white" dir="ltr">0.5–1.5 mm²</div>
                  </div>
                </div>
                <p className="m-0 mt-2 text-xs text-rose-300">
                  ⚠ تنبيه أمان: انتظر 5 دقائق بعد فصل الكهرباء قبل لمس أطراف الباور أو التحكم حتى تفرغ مكثفات الـ DC. وممنوع فتح قاطع بين الإنفرتر والموتور أثناء الدوران.
                </p>
              </section>
            </>
          )}

          {tab === 'control' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-sky-300">أولاً: التحكم من الشاشة المدمجة (BOP)</h3>
                <div className="space-y-2">
                  {BOP_KEYS.map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-col gap-1 rounded-lg border border-slate-700 bg-[#0d1525] p-2.5 sm:flex-row sm:items-start sm:gap-3"
                    >
                      <span className="inline-block w-28 shrink-0 rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-center text-xs font-extrabold text-amber-300" dir="ltr">
                        {item.key}
                      </span>
                      <div className="text-xs leading-5 text-slate-200">
                        <div className="font-bold text-white">{item.action}</div>
                        <div className="text-slate-300">{item.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 rounded-lg border border-slate-700 bg-[#0d1525] p-2.5 text-xs leading-6 text-slate-300">
                  <b className="text-amber-300">شاشات القراءة المتتالية بزر OK:</b> التردد الفعلي (<bdi dir="ltr">r0021 Hz</bdi>) ← التردد المطلوب (<bdi dir="ltr">r1078</bdi>) ← فولت الخرج (<bdi dir="ltr">r0025 V</bdi>) ← تيار الموتور (<bdi dir="ltr">r0027 A</bdi>) ← جهد الـ DC الداخلي (<bdi dir="ltr">r0026 Vdc</bdi>).
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-emerald-300">
                  ثانياً: التحكم من الأطراف الخارجية — توصيلة اللوحة (PNP / NPN)
                </h3>
                <p className="m-0 text-xs leading-6 text-slate-200 sm:text-sm">
                  في <bdi dir="ltr">SINAMICS V20</bdi> تقدر تشغّل المداخل الرقمية (<bdi dir="ltr">DI1..DI4</bdi>) إما بنظام{' '}
                  <b>PNP</b> (أمر موجب <bdi dir="ltr">+24V</bdi>) أو <b>NPN</b> (أمر سالب <bdi dir="ltr">0V</bdi>) بنفس البارامترات عن طريق طرف <bdi dir="ltr">12 (DIC)</bdi>:
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-xs leading-5">
                    <div className="font-extrabold text-emerald-300">نظام PNP (المستخدم في لوحتنا)</div>
                    <p className="m-0 mt-1 text-slate-200">
                      نوصّل كوبري بين <b>14 (0V) ↔ 12 (DIC)</b>. فيستقبل الطرف <bdi dir="ltr">8 (DI1)</bdi> إشارة{' '}
                      <bdi dir="ltr">+24V</bdi> قادمة من طرف <bdi dir="ltr">13</bdi> عبر كونتاكت <bdi dir="ltr">R2</bdi>.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5 text-xs leading-5">
                    <div className="font-extrabold text-slate-200">نظام NPN (بديل في المانوال)</div>
                    <p className="m-0 mt-1 text-slate-300">
                      لو وصّلنا كوبري بين <b>13 (24V) ↔ 12 (DIC)</b>، ساعتها المداخل <bdi dir="ltr">DI1..DI4</bdi> تشتغل لما ييجيلها{' '}
                      <bdi dir="ltr">0V</bdi> من طرف 14.
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2 text-sm font-extrabold text-amber-300">ثالثاً: الماكروهات الجاهزة (Cn و AP)</h3>
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white" dir="ltr">Cn001 · BOP Control</div>
                    <div className="mt-0.5 text-slate-300">التشغيل والسرعة بالكامل من أزرار وشاشة الإنفرتر فقط (<bdi dir="ltr">P0700=1, P1000=1</bdi>).</div>
                  </div>
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/20 p-2.5">
                    <div className="font-bold text-amber-300" dir="ltr">Cn002 · Terminals (لوحتنا)</div>
                    <div className="mt-0.5 text-slate-200">تشغيل <bdi dir="ltr">ON/OFF1</bdi> من <bdi dir="ltr">DI1 (8)</bdi> وسرعة <bdi dir="ltr">0–10V</bdi> من <bdi dir="ltr">AI1 (2/5)</bdi> (<bdi dir="ltr">P0700=2, P1000=2</bdi>).</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-white" dir="ltr">Cn003..Cn007 / Cn010..011</div>
                    <div className="mt-0.5 text-slate-300">سرعات ثابتة (<bdi dir="ltr">Cn003/004</bdi>)، أزرار بوش بوتون (<bdi dir="ltr">Cn006/007</bdi>)، أو <bdi dir="ltr">RS485 Modbus RTU (Cn011)</bdi>.</div>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                    <div className="font-bold text-sky-300" dir="ltr">AP030 · Conveyor Applications</div>
                    <div className="mt-0.5 text-slate-300">ماكرو السيور: تسارع/تباطؤ <bdi dir="ltr">5s</bdi>، تحكم <bdi dir="ltr">V/f + FCC (P1300=1)</bdi>، وعزم بداية <bdi dir="ltr">30%</bdi>.</div>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === 'terminals' && (
            <>
              <div className="overflow-x-auto rounded-xl border border-slate-700/80 bg-[#152035]">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-700 bg-[#0d1525] text-slate-300">
                      <th className="px-3 py-2 font-bold">الرقم</th>
                      <th className="px-3 py-2 font-bold">الرمز</th>
                      <th className="px-3 py-2 font-bold">الوظيفة</th>
                      <th className="px-3 py-2 font-bold">في لوحتنا</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/90">
                    {TERMINALS.map((t) => (
                      <tr key={t.pin} className={t.panelUse ? 'bg-sky-950/25' : ''}>
                        <td className="px-3 py-2 font-mono font-extrabold text-amber-300 tabular-nums" dir="ltr">
                          {t.pin}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-white" dir="ltr">
                          {t.mark}
                        </td>
                        <td className="px-3 py-2 text-slate-200">{t.desc}</td>
                        <td className="px-3 py-2">
                          {t.panelUse ? (
                            <span className="inline-block rounded-md border border-emerald-500/40 bg-emerald-950/40 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                              {t.panelUse}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3 text-xs leading-6 text-slate-200">
                <b className="text-sky-300">أطراف القدرة (فوق وتحت):</b> فوق <bdi dir="ltr">PE</bdi> (أرضي المصدر) و<bdi dir="ltr">L1 / L2/N</bdi> (دخل <bdi dir="ltr">230V AC</bdi>)، وتحت{' '}
                <bdi dir="ltr">U · V · W</bdi> (خرج الموتور 3 فاز) و<bdi dir="ltr">DC- · DC+</bdi> (ناقل DC لمقاومة الفرملة/الربط) ومسمار <bdi dir="ltr">PE</bdi> أسفل اليمين لأرضي الموتور.
              </section>
            </>
          )}

          {tab === 'params' && (
            <>
              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2.5 text-sm font-extrabold text-sky-300">أهم البارامترات في البرمجة والصيانة</h3>
                <div className="space-y-2">
                  {KEY_PARAMS.map((p) => (
                    <div key={p.code} className="rounded-lg border border-slate-700 bg-[#0d1525] p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-amber-300 sm:text-sm" dir="ltr">
                          {p.code}
                        </span>
                        <span className="text-xs font-bold text-white">{p.name}</span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-sky-200" dir="ltr">
                        {p.values}
                      </div>
                      <div className="mt-1 text-xs leading-5 text-slate-300">{p.note}</div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-700/80 bg-[#152035] p-3.5">
                <h3 className="m-0 mb-2.5 text-sm font-extrabold text-rose-300">أشهر الأعطال (F) والتحذيرات (A) وحلولها</h3>
                <div className="space-y-2">
                  {FAULTS_ALARMS.map((f) => (
                    <div
                      key={f.code}
                      className={`rounded-lg border p-2.5 text-xs leading-5 ${
                        f.isAlarm
                          ? 'border-amber-500/40 bg-amber-950/15'
                          : 'border-rose-500/40 bg-rose-950/15'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono font-extrabold ${
                            f.isAlarm ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/25 text-rose-300'
                          }`}
                          dir="ltr"
                        >
                          {f.code}
                        </span>
                        <span className="font-bold text-white">{f.title}</span>
                      </div>
                      <div className="mt-1 text-slate-300">
                        <b>السبب:</b> {f.cause}
                      </div>
                      <div className="mt-0.5 text-emerald-300">
                        <b>الحل:</b> {f.fix}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="m-0 mt-2.5 text-xs text-slate-300">
                  لمسح العطل (<bdi dir="ltr">F</bdi>) بعد إصلاح السبب: اضغط <b>OK</b> على الشاشة، أو <b>M</b> لتجاهل العرض مؤقتاً. أما التحذيرات (<bdi dir="ltr">A</bdi>) فتزول تلقائياً بمجرد زوال السبب.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#131d31] px-4 py-3 sm:px-5">
          {onOpenTrainer ? (
            <button
              type="button"
              onClick={onOpenTrainer}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-sky-400/60 bg-sky-500/15 px-3 text-xs font-bold text-sky-200 hover:bg-sky-500/25 sm:flex-none sm:text-sm"
            >
              <Wrench className="h-4 w-4" />
              <span>جرّب عملي على مدرّب V20</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-slate-600 bg-slate-800 px-5 text-xs font-bold text-slate-100 hover:border-sky-400 sm:text-sm"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
