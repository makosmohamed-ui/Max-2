import React, { useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Keyboard,
  Monitor,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface HmiReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

const FUNCTIONS_LIST = [
  {
    id: 'monitor',
    title: 'مراقبة حالة التشغيل',
    body: 'عرض القيم الحية من جهاز الـ PLC (مثل درجات الحرارة، الضغط، سرعة المحركات، أو عداد الإنتاج) في شكل رسومات بيانية وأرقام واضحة.',
    icon: Activity,
    border: 'border-sky-400/35',
    titleColor: 'text-sky-300',
    iconBg: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
  },
  {
    id: 'control',
    title: 'التحكم وإصدار الأوامر',
    body: 'تشغيل أو إيقاف المعدات، تغيير أوضاع التشغيل (يدوي/أوتوماتيكي)، وضبط القيم المطلوبة (Setpoints) عبر شاشة اللمس أو الأزرار المدمجة (F1–F8).',
    icon: SlidersHorizontal,
    border: 'border-teal-400/35',
    titleColor: 'text-teal-300',
    iconBg: 'bg-teal-500/15 border-teal-400/40 text-teal-300',
  },
  {
    id: 'alarms',
    title: 'إدارة الأعطال والإنذارات (Alarms)',
    body: 'إظهار رسائل تحذير فورية عند حدوث خلل في أي جزء من الماكينة مع تسجيل تاريخ ووقت العطل لتسهيل الصيانة.',
    icon: AlertTriangle,
    border: 'border-amber-400/35',
    titleColor: 'text-amber-300',
    iconBg: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
  },
  {
    id: 'users',
    title: 'حماية الصلاحيات (User Administration)',
    body: 'تحديد مستويات دخول بكلمات مرور بحيث يُسمح للمشغّل العادي بالتشغيل فقط، بينما يمتلك مهندس الصيانة صلاحية تعديل الإعدادات الحساسة.',
    icon: ShieldCheck,
    border: 'border-indigo-400/35',
    titleColor: 'text-indigo-300',
    iconBg: 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300',
  },
  {
    id: 'fkeys',
    title: 'تخصيص أزرار الوظائف (F1 إلى F8)',
    body: 'برمجة كل زر لتنفيذ أمر سريع ومباشر (مثل الانتقال لشاشة معينة، تصفير عداد، أو إعطاء أمر Start/Stop).',
    icon: Keyboard,
    border: 'border-cyan-400/35',
    titleColor: 'text-cyan-300',
    iconBg: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300',
  },
];

export const HmiReferenceModal: React.FC<HmiReferenceModalProps> = ({ open, onClose }) => {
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
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-cyan-400/50 bg-[#101a2c] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-700/80 bg-[#16233a] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
              <Monitor className="h-5 w-5" />
            </div>
            <div>
              <h2 className="m-0 text-base font-extrabold text-slate-100 sm:text-lg">
                مرجع وظيفة شاشة سيمنز (SIMATIC HMI)
              </h2>
              <p className="m-0 text-[11px] text-slate-400" dir="ltr">
                Siemens SIMATIC KTP400 Basic · Core Functions Reference
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm leading-relaxed">
          {FUNCTIONS_LIST.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className={`rounded-xl border ${item.border} bg-slate-900/75 p-3.5`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${item.iconBg}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className={`m-0 mb-1 text-sm font-extrabold ${item.titleColor}`}>
                      {item.title}
                    </h3>
                    <p className="m-0 text-xs text-slate-200">{item.body}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
