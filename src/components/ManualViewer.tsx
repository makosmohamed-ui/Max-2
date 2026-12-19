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
    <div className="fixed inset-0 z-30 flex flex-col bg-[#0b111e] text-slate-100" dir="rtl">
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-[#101829] px-4 py-3">
        <h1 className="m-0 text-base font-bold text-white sm:text-lg">
          {mode === 'm1' ? 'مانوال الكاروسيل (9 شيتات بالعربي)' : 'رسومات لوحة الـ 12 محطة (شيتات 2–18)'}
        </h1>
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3.5 text-sm font-semibold text-slate-100 hover:border-sky-400"
        >
          <ArrowRight className="h-4 w-4" />
          <span>رجوع</span>
        </button>
      </header>

      {mode === 'm1' ? (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="mx-auto flex max-w-4xl flex-col gap-4">
            {MANUAL_SHEETS.map((sheet) => (
              <figure
                key={sheet.id}
                className="overflow-hidden rounded-xl border border-slate-700 bg-white shadow-lg"
              >
                {failedImages[sheet.id] ? (
                  <div className="flex h-48 items-center justify-center bg-slate-900 text-sm text-slate-400">
                    تعذر تحميل {sheet.title}
                  </div>
                ) : (
                  <img
                    src={sheet.src}
                    alt={sheet.title}
                    className="w-full h-auto block"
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
            className="h-full w-full rounded-xl border border-slate-700 bg-white"
          />
        </div>
      )}
    </div>
  );
};
