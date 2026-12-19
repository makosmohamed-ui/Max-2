import React, { useEffect } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  Cpu,
  X,
} from 'lucide-react';

interface PlcReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export const PlcReferenceModal: React.FC<PlcReferenceModalProps> = ({ open, onClose }) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-teal-400/50 bg-[#101a2c] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-700/80 bg-[#16233a] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/50 bg-teal-500/15 text-teal-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-100 sm:text-lg">
                مرجع وظيفة الـ PLC ومبدأ عمله
              </h2>
              <p className="m-0 text-[11px] text-slate-400" dir="ltr">
                SIMATIC S7-1200 · CPU 1215C + SM 1221 DC + SB 1232 AQ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-teal-400 hover:text-teal-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm leading-relaxed">
          {/* Intro */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
            <p className="m-0 text-xs leading-6 text-slate-200">
              يُعتبر جهاز الـ <bdi dir="ltr" className="font-bold text-teal-300">PLC</bdi> (المتحكم المنطقي القابل للبرمجة) بمثابة{' '}
              <strong className="text-amber-300">«العقل المدبر»</strong> للماكينة أو خط الإنتاج، حيث يتولى أتمتة العمليات الصناعية بالكامل واتخاذ القرارات اللحظية بدقة وسرعة عالية دون تدخل بشري مستمر.
              <br />
              بينما تعمل شاشة الـ <bdi dir="ltr" className="font-bold text-cyan-300">HMI</bdi> (مثل{' '}
              <bdi dir="ltr" className="font-bold text-cyan-300">KTP400</bdi>) كواجهة للعرض وإدخال الأوامر من قِبل الفني، يقوم الـ{' '}
              <bdi dir="ltr" className="font-bold text-teal-300">PLC</bdi> بالعمل الفعلي في الخلفية من خلال ثلاث خطوات مستمرة:
            </p>
          </div>

          {/* 3-Step Visual Cycle Bar */}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-[#0b1322] px-3 py-2.5 text-[11px] font-extrabold">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-sky-200">
              <ArrowDownToLine className="h-3.5 w-3.5 text-sky-300" />
              <span>1. المدخلات (Inputs)</span>
            </span>
            <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 text-indigo-200">
              <Cpu className="h-3.5 w-3.5 text-indigo-300" />
              <span>2. المعالجة (CPU)</span>
            </span>
            <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
              <ArrowUpFromLine className="h-3.5 w-3.5 text-emerald-300" />
              <span>3. المخرجات (Outputs)</span>
            </span>
          </div>

          {/* Step 1: Inputs */}
          <div className="rounded-xl border border-sky-400/35 bg-slate-900/75 p-3.5">
            <h3 className="m-0 mb-1.5 flex items-center gap-2 text-sm font-extrabold text-sky-300">
              <ArrowDownToLine className="h-4 w-4 shrink-0" />
              <span>1. استقبال الإشارات (المدخلات - Inputs)</span>
            </h3>
            <p className="m-0 mb-2 text-xs text-slate-200">
              يجمع الـ <bdi dir="ltr">PLC</bdi> البيانات من أرض الواقع عبر الحساسات والمفاتيح الموصلة به، مثل:
            </p>
            <ul className="m-0 list-disc space-y-1 pr-4 text-xs text-slate-200">
              <li>أزرار التشغيل والإيقاف (<bdi dir="ltr">Push Buttons</bdi>) ومفاتيح الطوارئ.</li>
              <li>حساسات الحركة والتقارب (<bdi dir="ltr">Proximity Sensors</bdi>) ونهاية الشوط (<bdi dir="ltr">Limit Switches</bdi>).</li>
              <li>حساسات القياس التناظرية (<bdi dir="ltr">Analog</bdi>) مثل قياس درجة الحرارة، الضغط، أو مستوى السوائل.</li>
            </ul>
            <div className="mt-2.5 rounded-lg border border-sky-400/25 bg-[#0b1322] p-2.5 text-[11px] leading-5 text-slate-300">
              <div className="mb-1 font-extrabold text-sky-200">أمثلة من لوحة الكاروسيل:</div>
              <div>
                <bdi dir="ltr" className="font-mono-tech font-bold text-sky-300">I0.0</bdi> تأكيد الكونتاكتور <bdi dir="ltr">K1</bdi> ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-sky-300">I0.1</bdi> حساس حرارة الموتور ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-sky-300">I0.2</bdi> حساس العدّاد ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-sky-300">I0.3–I1.0</bdi> أزرار <bdi dir="ltr">HELP / STOP</bdi> وطوارئ الجنبين ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-sky-300">I2.0–I3.7</bdi> إشارات الستيشنات الـ 16 عبر موديول <bdi dir="ltr">SM 1221 DC</bdi>.
              </div>
            </div>
          </div>

          {/* Step 2: CPU Processing */}
          <div className="rounded-xl border border-indigo-400/35 bg-slate-900/75 p-3.5">
            <h3 className="m-0 mb-1.5 flex items-center gap-2 text-sm font-extrabold text-indigo-300">
              <Cpu className="h-4 w-4 shrink-0" />
              <span>2. المعالجة واتخاذ القرار (البرنامج - CPU)</span>
            </h3>
            <p className="m-0 text-xs leading-6 text-slate-200">
              يقوم معالج الـ <bdi dir="ltr">PLC</bdi> بقراءة هذه الإشارات ومقارنتها بالبرنامج المخزن بداخله (الذي يكتبه المهندس بلغة مثل{' '}
              <bdi dir="ltr" className="font-bold text-indigo-200">Ladder</bdi> أو{' '}
              <bdi dir="ltr" className="font-bold text-indigo-200">FBD</bdi>) ليقرر الخطوة التالية في أجزاء من الثانية؛ فمثلاً:
              {' '}«إذا وصلت درجة الحرارة إلى 80 درجة، قم بإيقاف السخان وتشغيل مروحة التبريد».
            </p>
            <div className="mt-2.5 rounded-lg border border-indigo-400/25 bg-[#0b1322] p-2.5 text-[11px] leading-5 text-slate-300">
              <div className="mb-1 font-extrabold text-indigo-200">أمثلة من لوحة الكاروسيل:</div>
              <div>
                المعالج <bdi dir="ltr" className="font-mono-tech font-bold text-indigo-300">CPU 1215C</bdi> يقرأ مداخل الأمان والحساسات وقيم السرعة والتارجت القادمة من شاشة{' '}
                <bdi dir="ltr">KTP400</bdi> عبر شبكة <bdi dir="ltr">PROFINET</bdi>، ثم يقرّر تشغيل أو إيقاف الكاروسيل وتحديث العداد وإرسال أمر الإنذار وحساب قيمة السرعة الأنالوج (<bdi dir="ltr" className="font-mono-tech text-indigo-200">QW64</bdi>).
              </div>
            </div>
          </div>

          {/* Step 3: Outputs */}
          <div className="rounded-xl border border-emerald-400/35 bg-slate-900/75 p-3.5">
            <h3 className="m-0 mb-1.5 flex items-center gap-2 text-sm font-extrabold text-emerald-300">
              <ArrowUpFromLine className="h-4 w-4 shrink-0" />
              <span>3. تنفيذ الأوامر (المخرجات - Outputs)</span>
            </h3>
            <p className="m-0 mb-2 text-xs text-slate-200">
              يرسل الـ <bdi dir="ltr">PLC</bdi> إشارات كهربائية لتشغيل أو إيقاف المعدات التنفيذية في اللوحة والماكينة، مثل:
            </p>
            <ul className="m-0 list-disc space-y-1 pr-4 text-xs text-slate-200">
              <li>الكونتاكتورات (<bdi dir="ltr">Contactors</bdi>) والريليهات (<bdi dir="ltr">Relays</bdi>) لتشغيل المحركات.</li>
              <li>الصمامات الكهربائية (<bdi dir="ltr">Solenoid Valves</bdi>) للتحكم في الهواء أو السوائل.</li>
              <li>مغيرات السرعة (<bdi dir="ltr">Inverters / VFDs</bdi>) للتحكم في سرعة المواتير.</li>
              <li>لمبات البيان وأجراس الإنذار.</li>
            </ul>
            <div className="mt-2.5 rounded-lg border border-emerald-400/25 bg-[#0b1322] p-2.5 text-[11px] leading-5 text-slate-300">
              <div className="mb-1 font-extrabold text-emerald-200">أمثلة من لوحة الكاروسيل:</div>
              <div>
                <bdi dir="ltr" className="font-mono-tech font-bold text-emerald-300">Q0.0</bdi> ريليه <bdi dir="ltr">R1</bdi> لتغذية الكمبيوتر ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-emerald-300">Q0.1</bdi> ريليه <bdi dir="ltr">R2</bdi> لتشغيل الإنفرتر <bdi dir="ltr">V20</bdi> ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-emerald-300">Q0.5 / Q0.6</bdi> ريليهَي <bdi dir="ltr">R3 / R4</bdi> للمبات الجنب ·{' '}
                <bdi dir="ltr" className="font-mono-tech font-bold text-emerald-300">Q0.2–Q0.4 / Q0.7</bdi> لمبات وجرس برج الإشارة ·{' '}
                وخرج <bdi dir="ltr" className="font-mono-tech font-bold text-emerald-300">0–10V</bdi> من كارت <bdi dir="ltr">SB 1232 AQ</bdi> لضبط سرعة الإنفرتر <bdi dir="ltr">V20</bdi>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
