import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { MANUAL_SHEETS, SCHEMATICS_URL } from '../assets/mediaMap';

interface ManualViewerProps {
  mode: 'm1' | 'm2';
  onBack: () => void;
}

export const ManualViewer: React.FC<ManualViewerProps> = ({ mode, onBack }) => {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0a0f18] text-slate-100" dir="rtl">
      <header className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0d1320] px-3 py-2.5 sm:px-4">
        <div className="min-w-0">
          <h1 className="m-0 truncate text-sm font-bold text-white sm:text-base">
            {mode === 'm1' ? 'مانوال الكاروسيل (9 شيتات بالعربي)' : 'رسومات لوحة الـ 12 محطة (شيتات 2–18)'}
          </h1>
          <p className="m-0 mt-0.5 hidden text-[11px] text-slate-400 sm:block">
            مرجع المخططات الكهربائية الرسمي · ماكس باور
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#e59a4b]/40 bg-[#e59a4b]/10 px-3.5 text-xs font-bold text-[#f0aa60] transition hover:border-[#e59a4b]/70 hover:bg-[#e59a4b]/20 sm:text-sm"
        >
          <ArrowRight className="h-4 w-4" />
          <span>رجوع</span>
        </button>
      </header>

      {mode === 'm1' ? (
        <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-4">
          <div className="mx-auto flex max-w-4xl flex-col gap-4">
            {MANUAL_SHEETS.map((sheet) => (
              <figure
                key={sheet.id}
                className="overflow-hidden rounded-2xl border border-white/[0.1] bg-white shadow-xl shadow-black/30"
              >
                {failedImages[sheet.id] ? (
                  <div className="flex h-48 items-center justify-center bg-[#0e1522] text-sm text-slate-400">
                    تعذر تحميل {sheet.title}
                  </div>
                ) : (
                  <img
                    src={sheet.src}
                    alt={sheet.title}
                    className="block h-auto w-full"
                    loading="lazy"
                    onError={() => setFailedImages((prev) => ({ ...prev, [sheet.id]: true }))}
                  />
                )}
              </figure>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 p-2 sm:p-4">
          <iframe
            title="رسومات لوحة الـ 12 محطة"
            src={SCHEMATICS_URL}
            className="h-full w-full rounded-2xl border border-white/[0.1] bg-white"
          />
        </div>
      )}
    </div>
  );
};
