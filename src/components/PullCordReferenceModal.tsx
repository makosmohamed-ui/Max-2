import React, { useEffect } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cable,
  CheckCircle2,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';

interface PullCordReferenceModalProps {
  open: boolean;
  onClose: () => void;
  liml: boolean;
  limr: boolean;
  chainOk: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

export const PullCordReferenceModal: React.FC<PullCordReferenceModalProps> = ({
  open,
  onClose,
  liml,
  limr,
  chainOk,
  onToggleLeft,
  onToggleRight,
}) => {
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
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-red-400/50 bg-[#101a2c] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-700/80 bg-[#16233a] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-400/50 bg-red-500/15 text-red-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-100 sm:text-lg">
                مرجع مفتاح حبل الطوارئ (Pull-Cord Safety Switch)
              </h2>
              <p className="m-0 text-[11px] text-slate-400">
                الوظيفة · فكرة العمل بالشد والارتخاء · التوصيل بسلسلة الأمان X1 (11/12/13)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-red-400 hover:text-red-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm leading-relaxed">
          {/* Live Interactive Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#0b1322] p-3">
            <div className="flex items-center gap-2 text-xs font-bold">
              {chainOk && !liml && !limr ? (
                <span className="flex items-center gap-1.5 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>سلسلة الأمان موصلة (الحبلين سليمين)</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 rounded-md border border-red-400/50 bg-red-500/20 px-2.5 py-1 text-red-200">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    {liml || limr
                      ? 'سلسلة الأمان مقطوعة بسبب شد حبل الطوارئ!'
                      : 'سلسلة الأمان مفتوحة من نقطة تانية'}
                  </span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleLeft}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                  liml
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-red-400/60 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                }`}
              >
                {liml ? '✅ إرجاع حبل الشمال (Reset)' : '🚨 شد حبل الشمال'}
              </button>
              <button
                type="button"
                onClick={onToggleRight}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                  limr
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-red-400/60 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                }`}
              >
                {limr ? '✅ إرجاع حبل اليمين (Reset)' : '🚨 شد حبل اليمين'}
              </button>
            </div>
          </div>

          {/* 1. Function */}
          <div className="rounded-xl border border-red-400/30 bg-slate-900/75 p-3.5">
            <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-red-300">
              <BookOpen className="h-4 w-4" />
              <span>وظيفة مفتاح الحبل وأهميته</span>
            </h3>
            <p className="m-0 text-xs text-slate-200">
              مفتاح حبل الطوارئ (<strong className="text-amber-300">Emergency Pull-Cord Switch</strong>) هو خط حماية بطول جانبي الكاروسيل بالكامل (واحد للجانب الشمال وواحد للجانب اليمين).
              <br />
              بدلاً من أن يبحث العامل أو الفني عن أقرب زر طوارئ مشروم أثناء الخطر، يكفي{' '}
              <strong className="text-red-300">شد الحبل من أي نقطة على طول الخط</strong> لإيقاف حركة الكاروسيل فوراً ومنع الحوادث.
            </p>
          </div>

          {/* 2. Mechanical Mechanism */}
          <div className="rounded-xl border border-amber-400/30 bg-slate-900/75 p-3.5">
            <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-amber-300">
              <Wrench className="h-4 w-4" />
              <span>فكرة العمل الميكانيكية (الشد والارتخاء + زر الريست)</span>
            </h3>
            <ul className="m-0 list-disc space-y-1.5 pr-4 text-xs text-slate-200">
              <li>
                <strong>سوستة الشد في آخر الخط:</strong> الحبل مربوط من أوله في حلقة المفتاح ومن آخره في سوستة شد موزونة؛ طول ما الشد في المنطقة الآمنة، نقط التلامس الداخلية تفضل مقفولة وموصلة.
              </li>
              <li>
                <strong>الحماية المزدوجة (شد أو قطع):</strong> المفتاح بيفصل في حالتين: لو حد <strong className="text-red-300">شد الحبل</strong> لزيادة التوتر، أو لو الحبل <strong className="text-red-300">اتقطع أو فكّ</strong> فقلّ الشد (Slack Rope Protection).
              </li>
              <li>
                <strong>قفل ميكانيكي (Latch) وزر الريسيت:</strong> أول ما يفصل، اللسان الداخلي يثبت وضع الفصل وتظهر علامة حمراء — وما يرجعش يوصل تاني غير لما تظبط شد الحبل وتضغط/تلف <strong className="text-emerald-300">زر الريسيت (Reset)</strong> على المفتاح، وبعدها تدوس ستارت من وش اللوحة.
              </li>
            </ul>
          </div>

          {/* 3. Electrical Wiring */}
          <div className="rounded-xl border border-sky-400/30 bg-slate-900/75 p-3.5">
            <h3 className="mb-1.5 flex items-center gap-2 text-sm font-extrabold text-sky-300">
              <Cable className="h-4 w-4" />
              <span>التوصيل الكهربائي مع اللوحة (سلسلة الأمان)</span>
            </h3>
            <p className="m-0 text-xs text-slate-200">
              المفتاح يحتوي على نقاط تلامس <strong className="text-emerald-300">NC (مقفولة طبيعياً)</strong> متوصلة{' '}
              <strong className="text-amber-300">على التوالي (Series)</strong> داخل سلسلة الأمان في روزيتا اللوحة{' '}
              <code>X1: 11 / 12 / 13</code> مع:
              <br />
              حبل الشمال ← حبل اليمين ← طوارئ الستيشنات الـ16 ← طوارئ باب اللوحة ← ملف الكونتاكتور{' '}
              <strong className="text-sky-200">K1</strong>.
              <br />
              بمجرد شد أي حبل، تنقطع الـ24V عن ملف <code>K1</code>، فيفصل الباور عن الإنفرتر <code>V20</code> ويقف الموتور فوراً، وكمان إشارة العطل بتروح لبرج الإشارة ولمبات التحذير.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
