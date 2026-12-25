import React, { useEffect } from 'react';
import { BookOpen, FileCode2, Play, Scissors, Unplug, X } from 'lucide-react';
import { PC_REAL_PHOTOS } from '../assets/mediaMap';
import { psuFaceSvg } from '../data/psuFaceSvg';
import type { DerivedState, InfoMeta, SimState } from '../types/sim';
import { plcArt } from '../engine/carouselLogic';

interface InfoSheetProps {
  open: boolean;
  meta: InfoMeta | null;
  activeKey?: string;
  derived?: DerivedState;
  simState?: SimState;
  wireCut?: { wireId: number; isCut: boolean; desc: string } | null;
  onToggleWireCut?: (wireId: number) => void;
  onOpenPlcBook?: () => void;
  onOpenPlcRef?: () => void;
  onTogglePlcStop?: () => void;
  onOpenInvBook?: () => void;
  onOpenK1Book?: () => void;
  onOpenRelayBook?: () => void;
  onOpenFuseBook?: () => void;
  onOpenPsuBook?: () => void;
  onOpenMotBox?: () => void;
  onOpenMotBook?: () => void;
  onOpenPullBook?: () => void;
  onOpenHmiBook?: () => void;
  onOpenHmiProgram?: () => void;
  onClose: () => void;
  title?: string;
  children?: React.ReactNode;
}

export const InfoSheet: React.FC<InfoSheetProps> = ({
  open,
  meta,
  activeKey,
  derived,
  simState,
  wireCut,
  onToggleWireCut,
  onOpenPlcBook,
  onOpenPlcRef,
  onTogglePlcStop,
  onOpenInvBook,
  onOpenK1Book,
  onOpenRelayBook,
  onOpenFuseBook,
  onOpenPsuBook,
  onOpenMotBox,
  onOpenMotBook,
  onOpenPullBook,
  onOpenHmiBook,
  onOpenHmiProgram,
  onClose,
  title,
  children,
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

  const isPsu = activeKey === 'psu' && derived;
  const isPlc = (activeKey === 'plc' || activeKey === 'cm' || activeKey === 'sm') && derived;
  const pcPhotoEntry: Record<string, { src: string; alt: string }> = {
    pc: { src: PC_REAL_PHOTOS.pcPorts, alt: 'منافذ كمبيوتر HP Pro Mini الأمامية والخلفية' },
    adp: { src: PC_REAL_PHOTOS.hpAdapter, alt: 'شاحن HP الأصلي بفلتر Ferrite' },
    cpw: { src: PC_REAL_PHOTOS.acPowerCord, alt: 'كابل كهرباء C13 بفيشة شوكو' },
    plg: { src: PC_REAL_PHOTOS.acPowerCord, alt: 'فيشة شوكو وكابل كهرباء الشاحن' },
    cdp: { src: PC_REAL_PHOTOS.usbcToDp, alt: 'كابل DisplayPort الأبيض لشاشة العرض' },
    ceth1: { src: PC_REAL_PHOTOS.rj45Cable, alt: 'كابل شبكة Cat6 بفيشتين RJ-45' },
    pcb: { src: PC_REAL_PHOTOS.stationPcbSchematic, alt: 'مخطط بوردة الستيشن (6 دايودات)' },
  };
  const activePcPhoto = activeKey ? pcPhotoEntry[activeKey] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-t-2xl border-t-2 border-sky-400 bg-[#172236] px-4 pt-4 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="m-0 text-lg font-bold text-slate-100">{title ?? meta?.title}</h2>
            {activeKey === 'inv' && onOpenInvBook && (
              <button
                type="button"
                onClick={onOpenInvBook}
                title="مرجع الإنفرتر الشامل SINAMICS V20"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>مرجع V20</span>
              </button>
            )}
            {activeKey === 'k1' && onOpenK1Book && (
              <button
                type="button"
                onClick={onOpenK1Book}
                title="مرجع الكونتاكتورات الشامل"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>مرجع الكونتاكتور</span>
              </button>
            )}
            {(activeKey === 'r1' || activeKey === 'r2' || activeKey === 'r3' || activeKey === 'r4') && onOpenRelayBook && (
              <button
                type="button"
                onClick={onOpenRelayBook}
                title="مرجع الريليهات الرفيعة الشامل"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-extrabold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25"
              >
                <BookOpen className="h-4 w-4 text-emerald-300" />
                <span>مرجع الريليه</span>
              </button>
            )}
            {(activeKey === 'f1' || activeKey === 'f2') && onOpenFuseBook && (
              <button
                type="button"
                onClick={onOpenFuseBook}
                title="مرجع حامل الفيوزات Mersen CMC101"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-orange-400/60 bg-orange-500/15 px-2.5 text-xs font-extrabold text-orange-200 transition hover:border-orange-300 hover:bg-orange-500/25"
              >
                <BookOpen className="h-4 w-4 text-orange-300" />
                <span>مرجع الفيوز</span>
              </button>
            )}
            {activeKey === 'psu' && onOpenPsuBook && (
              <button
                type="button"
                onClick={onOpenPsuBook}
                title="مرجع الباور سبلاي Mean Well EDR-120-24"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-2.5 text-xs font-extrabold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/25"
              >
                <BookOpen className="h-4 w-4 text-cyan-300" />
                <span>مرجع الباور سبلاي</span>
              </button>
            )}
            {(activeKey === 'plc' || activeKey === 'cm' || activeKey === 'sm') && onOpenPlcRef && (
              <button
                type="button"
                onClick={onOpenPlcRef}
                title="مرجع وظيفة الـ PLC ومبدأ عمله"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-500/15 px-2.5 text-xs font-extrabold text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/25"
              >
                <BookOpen className="h-4 w-4 text-sky-300" />
                <span>مرجع الـ PLC</span>
              </button>
            )}
            {(activeKey === 'plc' || activeKey === 'cm' || activeKey === 'sm') && onOpenPlcBook && (
              <button
                type="button"
                onClick={onOpenPlcBook}
                title="عرض صفحة برنامج اللدر Main [OB1] بالشرح"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-extrabold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25"
              >
                <FileCode2 className="h-4 w-4 text-emerald-300" />
                <span>صفحة اللدر (OB1)</span>
              </button>
            )}
            {activeKey === 'mot' && onOpenMotBox && (
              <button
                type="button"
                onClick={onOpenMotBox}
                title="فتح غطاء علبة توصيل الموتور 1M5 وحساس الحرارة"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/60 bg-sky-500/15 px-2.5 text-xs font-extrabold text-sky-200 transition hover:border-sky-300 hover:bg-sky-500/25"
              >
                <span>🔌 غطا التوصيل والحرارة</span>
              </button>
            )}
            {activeKey === 'mot' && onOpenMotBook && (
              <button
                type="button"
                onClick={onOpenMotBook}
                title="مرجع الموتور 1M5 والبدايات والنهايات"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 text-xs font-extrabold text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>مرجع الموتور</span>
              </button>
            )}
            {(activeKey === 'liml' || activeKey === 'limr') && onOpenPullBook && (
              <button
                type="button"
                onClick={onOpenPullBook}
                title="مرجع مفتاح حبل الطوارئ ووظيفته"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-red-400/60 bg-red-500/15 px-2.5 text-xs font-extrabold text-red-200 transition hover:border-red-300 hover:bg-red-500/25"
              >
                <BookOpen className="h-4 w-4 text-red-300" />
                <span>مرجع مفتاح الحبل</span>
              </button>
            )}
            {activeKey === 'hmi' && onOpenHmiBook && (
              <button
                type="button"
                onClick={onOpenHmiBook}
                title="مرجع وظيفة شاشة سيمنز"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-2.5 text-xs font-extrabold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-500/25"
              >
                <BookOpen className="h-4 w-4 text-cyan-300" />
                <span>مرجع الشاشة</span>
              </button>
            )}
            {activeKey === 'hmi' && onOpenHmiProgram && (
              <button
                type="button"
                onClick={onOpenHmiProgram}
                title="عرض صفحة برنامج الشاشة KTP400 وربطها بالـ PLC"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-2.5 text-xs font-extrabold text-emerald-200 transition hover:border-emerald-300 hover:bg-emerald-500/25"
              >
                <FileCode2 className="h-4 w-4 text-emerald-300" />
                <span>برنامج الشاشة (HMI)</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="اقفل"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-sky-400 hover:text-sky-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Rich PSU Vector + Live DC OK Status Card */}
        {isPsu && (
          <div className="mb-3 rounded-xl border border-slate-700/80 bg-[#0d1525] p-3">
            <svg
              viewBox="0 0 99 302"
              className="mx-auto block h-48 w-auto"
              aria-label="صورة الباور سبلاي"
              dangerouslySetInnerHTML={{ __html: psuFaceSvg(derived.psu, 'G-1') }}
            />
            <div className="mt-2 text-xs leading-7 text-slate-200">
              <div className="font-bold">
                {derived.psu ? '🟢 DC OK منورة: فيه 24V' : '⚪ DC OK مطفية'}
              </div>
              <div>الدخل: L و N وأرضي (<bdi dir="ltr">100-240VAC · 2.6A</bdi>)</div>
              <div>الخرج: طرفين <bdi dir="ltr">+V</bdi> وطرفين <bdi dir="ltr">-V</bdi> (<bdi dir="ltr">24V · 5A · 120W</bdi>)</div>
              <div className="text-slate-400">
                <bdi dir="ltr">+V ADJ</bdi>: ظبط الجهد من 24 لـ 28V · حماية قصر وحمل وحرارة.
              </div>
            </div>
          </div>
        )}

        {/* Rich PLC Live Vector + SB 1232 AQ + SM 1221 DC Status Card */}
        {isPlc && (
          <div className="mb-3 rounded-xl border border-slate-700/80 bg-[#0d1525] p-3">
            <div className="overflow-x-auto" dir="ltr">
              <svg
                viewBox="0 0 1300 645"
                className="mx-auto block max-h-60 w-full"
                aria-label="صورة الـ PLC والتوسعة"
                dangerouslySetInnerHTML={{ __html: plcArt(derived, simState) }}
              />
            </div>
            <p className="mt-2 mb-0 text-xs leading-6 text-slate-300">
              CPU <bdi dir="ltr">S7-1200 1215C</bdi> + وحدة التوسعة <bdi dir="ltr">SM 1221 DC</bdi>: كارت الإشارة <bdi dir="ltr">SB 1232 AQ</bdi> (<bdi dir="ltr" className="font-mono-tech text-cyan-300">{derived.aqVolts.toFixed(2)}V</bdi>) والتوسعة برصتين روزتات <bdi dir="ltr">X10/X11</bdi> فوق (<bdi dir="ltr">1M .0–.3 / 2M .4–.7</bdi>) و<bdi dir="ltr">X12/X13</bdi> تحت (<bdi dir="ltr">3M .0–.3 / 4M .4–.7</bdi>).
            </p>
            {simState?.panel.plcStop && derived.plcPow && onTogglePlcStop && (
              <button
                type="button"
                onClick={onTogglePlcStop}
                className="mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/60 bg-emerald-600/25 px-3 text-xs font-extrabold text-emerald-100 transition hover:bg-emerald-600/40"
              >
                <Play className="h-4 w-4 text-emerald-300" />
                <span>الـ PLC في وضع STOP — اضغط هنا لتحويله إلى RUN</span>
              </button>
            )}
          </div>
        )}

        {activePcPhoto && (
          <div className="mb-3 overflow-hidden rounded-xl border border-slate-700/80 bg-white p-2">
            <img
              src={activePcPhoto.src}
              alt={activePcPhoto.alt}
              className={
                activeKey === 'pcb'
                  ? 'mx-auto max-h-72 w-full rounded-lg object-contain'
                  : 'mx-auto max-h-56 w-auto rounded-lg object-contain'
              }
            />
          </div>
        )}

        {meta && (
          <dl className="my-2 space-y-2 text-sm">
            {[
              ['النوع', meta.type],
              ['بيعمل إيه', meta.job],
              ['جايب منين', meta.from],
              ['مودّي فين', meta.to],
              ['الحالة دلوقتي', meta.state],
            ]
              .filter(([, val]) => Boolean(val))
              .map(([label, val]) => (
                <div key={label} className="rounded-lg border border-slate-700/70 bg-slate-900/50 px-3 py-2">
                  <dt className="text-xs font-semibold text-sky-400">{label}</dt>
                  <dd className="mt-0.5 text-slate-100">{val}</dd>
                </div>
              ))}
          </dl>
        )}

        {/* Interactive Wire Cut / Reconnect Button */}
        {wireCut && onToggleWireCut && (
          <div className="my-3 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
            <p className={`m-0 mb-2 text-sm font-bold ${wireCut.isCut ? 'text-rose-400' : 'text-emerald-400'}`}>
              {wireCut.isCut ? 'السلك ده مفصول حالياً.' : 'السلك ده موصل.'} ({wireCut.desc})
            </p>
            <button
              type="button"
              onClick={() => onToggleWireCut(wireCut.wireId)}
              className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition ${
                wireCut.isCut ? 'bg-emerald-700 hover:bg-emerald-600' : 'bg-rose-800 hover:bg-rose-700'
              }`}
            >
              {wireCut.isCut ? (
                <>
                  <Unplug className="h-4 w-4" />
                  <span>وصّل السلك</span>
                </>
              ) : (
                <>
                  <Scissors className="h-4 w-4" />
                  <span>افصل السلك (اختبار عطل)</span>
                </>
              )}
            </button>
          </div>
        )}

        {children}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[42px] rounded-xl border border-slate-600 bg-slate-800 font-semibold text-slate-100 hover:border-sky-400 hover:bg-slate-700"
        >
          اقفل
        </button>
      </div>
    </div>
  );
};
