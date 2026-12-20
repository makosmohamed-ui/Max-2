import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpLeft,
  Activity,
  BookOpen,
  Cable,
  Check,
  ChevronDown,
  Cpu,
  Factory,
  Gauge,
  LayoutGrid,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { SimViewId } from '../types/sim';

export type AppScreen = 'home' | 'sim' | 'lab' | 'lab-pan' | 'invs' | 'm1' | 'm2';

interface HomeScreenProps {
  onNavigate: (screen: AppScreen, initialSimView?: SimViewId) => void;
}

const BASE = import.meta.env.BASE_URL;

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const [openLine, setOpenLine] = useState(false);

  return (
    <div className="min-h-screen overflow-hidden bg-[#080e18] text-slate-100" dir="rtl">
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080e18]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          <a href="#" className="flex items-center gap-3" aria-label="ماكس باور - الرئيسية">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-sky-300/20 bg-gradient-to-br from-sky-400 to-blue-700 text-sm font-black tracking-tight text-white shadow-lg shadow-sky-950/40">
              M
            </span>
            <span className="leading-tight">
              <span className="block font-mono-tech text-base font-bold tracking-[0.16em] text-white">MAX</span>
              <span className="block text-[10px] font-medium tracking-wide text-slate-500">POWER SYSTEMS</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-400 md:flex">
            <a href="#lines" className="transition-colors hover:text-white">خطوط الإنتاج</a>
            <a href="#training" className="transition-colors hover:text-white">التدريب الفني</a>
            <span className="flex items-center gap-2 border-r border-white/10 pr-5 text-xs text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
              دليل تفاعلي للصيانة والتحكم
            </span>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('sim', 'panel')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-bold text-white shadow-lg shadow-sky-950/40 transition hover:bg-sky-400 active:scale-[0.98] sm:px-5"
          >
            <Cpu className="h-4 w-4" />
            <span>افتح المحاكي</span>
            <ArrowLeft className="h-4 w-4 opacity-80" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-14 pt-7 sm:px-7 sm:pt-10 lg:px-10">
        <section className="relative isolate overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#101b2b] shadow-2xl shadow-black/20">
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(rgba(148,163,184,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.07)_1px,transparent_1px)] [background-size:34px_34px]" />
          <div className="pointer-events-none absolute -right-36 -top-40 -z-10 h-[430px] w-[430px] rounded-full bg-sky-500/10 blur-[100px]" />

          <div className="grid min-h-[410px] lg:grid-cols-[1.02fr_.98fr]">
            <div className="flex flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
              <div className="mb-6 flex w-fit items-center gap-2 rounded-full border border-sky-300/15 bg-sky-300/[0.07] px-3 py-1.5 text-xs font-semibold text-sky-200">
                <Factory className="h-3.5 w-3.5" />
                <span>الصيانة الكهربائية والتحكم</span>
              </div>
              <p className="mb-3 text-xs font-semibold tracking-wide text-slate-500">
                دليل تشغيل ومتابعة خطوط المصنع
              </p>
              <h1 className="m-0 max-w-2xl text-3xl font-extrabold leading-[1.35] tracking-tight text-white sm:text-4xl lg:text-[46px]">
                تحكّم أوضح.
                <span className="block text-sky-300">وصيانة أسرع.</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                مرجع تفاعلي للفنيين والمهندسين لمتابعة اللوحات، فهم الإشارات، وتتبع التوصيلات ومخططات خطوط الإنتاج.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('sim', 'panel')}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-bold text-white shadow-lg shadow-sky-950/40 transition hover:bg-sky-400 active:scale-[0.98]"
                >
                  ابدأ بمحاكي اللوحة
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <a
                  href="#lines"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-sm font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08]"
                >
                  استكشف الخطوط
                  <ArrowUpLeft className="h-4 w-4" />
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> محاكاة تفاعلية</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> مخططات ومانيوالات</span>
                <span className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-400" /> تدريب فني عملي</span>
              </div>
            </div>

            <div className="relative min-h-[250px] overflow-hidden border-t border-white/[0.07] bg-[#0b1320] sm:min-h-[330px] lg:min-h-[410px] lg:border-r lg:border-t-0">
              <img
                src={`${BASE}assets/aistudio/IMG_3481-preview.webp`}
                alt="لوحة التحكم الفعلية لخط كارسول koosha"
                width={1080}
                height={1440}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-[center_45%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080e18] via-[#080e18]/15 to-[#080e18]/10 lg:bg-gradient-to-l lg:from-[#101b2b]/95 lg:via-[#101b2b]/25 lg:to-transparent" />
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-6 sm:bottom-6">
                <div className="rounded-2xl border border-white/10 bg-[#07101d]/80 px-4 py-3 shadow-xl backdrop-blur-md">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]" />
                    الخط النشط
                  </div>
                  <div className="mt-1 text-lg font-bold text-white">كارسول <bdi dir="ltr">koosha</bdi></div>
                  <div className="mt-1 text-[11px] text-slate-400" dir="ltr">PLC S7-1200 · SINAMICS V20</div>
                </div>
                <div className="hidden rounded-xl border border-white/10 bg-[#07101d]/80 px-3 py-2 text-left text-xs text-slate-300 shadow-xl backdrop-blur-md sm:block">
                  <span className="block font-mono-tech text-lg font-bold text-white">16</span>
                  محطة تشغيل
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 sm:mt-12" id="lines">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-semibold tracking-wide text-sky-300">دليل المصنع</p>
              <h2 className="m-0 text-xl font-bold text-white sm:text-2xl">خطوط الإنتاج</h2>
            </div>
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-xs font-medium text-emerald-300">
              <Activity className="h-3.5 w-3.5" />
              خط نشط واحد
            </span>
          </div>

          <article className={`overflow-hidden rounded-2xl border bg-[#101a29] transition-colors ${openLine ? 'border-sky-400/35' : 'border-white/[0.09]'}`}>
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setOpenLine((value) => !value)}
                aria-expanded={openLine}
                aria-controls="koosha-details"
                className="flex min-w-0 flex-1 items-center gap-3 text-right sm:gap-4"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#17263a] font-mono-tech text-sm font-bold text-slate-400">01</span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-bold text-white sm:text-lg">كارسول <bdi dir="ltr">koosha</bdi></span>
                  <span className="mt-1 block text-xs text-slate-400">لوحة تحكم · 16 محطة · PLC S7-1200 / V20</span>
                </span>
              </button>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="hidden items-center gap-1.5 px-2 text-xs font-semibold text-emerald-300 sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  شغال في الخدمة
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('sim', 'panel')}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-bold text-white transition hover:bg-sky-400 sm:flex-none"
                >
                  <Cpu className="h-4 w-4" />
                  افتح اللوحة
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenLine((value) => !value)}
                  aria-label={openLine ? 'إخفاء تفاصيل الخط' : 'عرض تفاصيل الخط'}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:bg-white/[0.08]"
                >
                  <ChevronDown className={`h-5 w-5 transition-transform ${openLine ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>

            {openLine && (
              <div id="koosha-details" className="border-t border-white/[0.08] p-4 sm:p-6">
                <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
                  <div className="flex flex-col justify-between gap-5">
                    <div>
                      <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-sky-200">
                        <Gauge className="h-4 w-4" />
                        لوحة التحكم ومتابعة التشغيل
                      </div>
                      <p className="m-0 text-sm leading-7 text-slate-300">
                        تابع مكونات اللوحة بترتيبها الفعلي، وافحص تغذية الكمبيوتر والسويتش والـ PLC ومحطات التشغيل وباب اللوحة.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button type="button" onClick={() => onNavigate('sim', 'line')} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm font-semibold text-slate-100 transition hover:border-sky-300/30 hover:bg-sky-300/[0.06]">
                        <span className="flex items-center gap-2"><LayoutGrid className="h-4 w-4 text-emerald-300" /> حركة خط الكاروسيل</span>
                        <ArrowLeft className="h-4 w-4 text-slate-500" />
                      </button>
                      <button type="button" onClick={() => onNavigate('sim', 'door')} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm font-semibold text-slate-100 transition hover:border-sky-300/30 hover:bg-sky-300/[0.06]">
                        <span className="flex items-center gap-2"><Cpu className="h-4 w-4 text-sky-300" /> باب اللوحة وHMI</span>
                        <ArrowLeft className="h-4 w-4 text-slate-500" />
                      </button>
                      <button type="button" onClick={() => onNavigate('sim', 'station')} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm font-semibold text-slate-100 transition hover:border-sky-300/30 hover:bg-sky-300/[0.06]">
                        <span className="flex items-center gap-2"><Activity className="h-4 w-4 text-amber-300" /> الستيشنات (1–16)</span>
                        <ArrowLeft className="h-4 w-4 text-slate-500" />
                      </button>
                      <button type="button" onClick={() => onNavigate('m1')} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm font-semibold text-slate-100 transition hover:border-sky-300/30 hover:bg-sky-300/[0.06]">
                        <span className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-violet-300" /> مانوال الخط · 9 شيتات</span>
                        <ArrowLeft className="h-4 w-4 text-slate-500" />
                      </button>
                    </div>
                  </div>
                  <div className="relative min-h-[230px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b1320] sm:min-h-[300px]">
                    <img
                      src={`${BASE}assets/aistudio/IMG_3481-preview.webp`}
                      alt="اللوحة الكهربائية الفعلية لخط كارسول koosha"
                      width={1080}
                      height={1440}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#080e18]/90 via-transparent to-transparent" />
                    <div className="absolute bottom-4 right-4 flex items-center gap-2 text-xs font-semibold text-white">
                      <ShieldCheck className="h-4 w-4 text-emerald-300" />
                      صورة اللوحة الفعلية في الموقع
                    </div>
                  </div>
                </div>
              </div>
            )}
          </article>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {['خط الإنتاج الثاني', 'خط الإنتاج الثالث'].map((line, index) => (
              <div key={line} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3.5">
                <span className="font-mono-tech text-xs text-slate-600">0{index + 2}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-400">{line}</span>
                  <span className="mt-0.5 block text-xs text-slate-600">لوحة التحكم والمخططات الكهربائية</span>
                </span>
                <span className="shrink-0 rounded-full border border-white/[0.07] px-2.5 py-1 text-[10px] text-slate-500">قيد التجهيز</span>
              </div>
            ))}
          </div>
        </section>

        <section id="training" className="mt-12 border-t border-white/[0.08] pt-8 sm:mt-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-semibold tracking-wide text-amber-300">تطوير المهارات</p>
              <h2 className="m-0 text-xl font-bold text-white sm:text-2xl">التدريب الفني</h2>
            </div>
            <span className="text-xs text-slate-500">تدريب تفاعلي منفصل عن التشغيل الفعلي</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="group flex w-full flex-wrap items-center gap-4 rounded-2xl border border-white/[0.09] bg-[#101a29] p-4 text-right transition hover:border-amber-300/25 hover:bg-[#121f31] sm:p-5"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-amber-300/15 bg-amber-300/[0.07] text-amber-200">
              <Cable className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold text-white">ورشة التوصيل الحر</span>
              <span className="mt-1 block text-sm leading-6 text-slate-400">توصيل الأسلاك يدويًا، كشف القصر، والتدرب على استخدام الأفوميتر.</span>
            </span>
            <span className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-slate-200 transition group-hover:border-amber-300/25 group-hover:text-white sm:w-auto">
              ابدأ التدريب
              <ArrowLeft className="h-4 w-4" />
            </span>
          </button>
        </section>
      </main>

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:px-7 lg:px-10">
          <span className="font-mono-tech font-bold tracking-[0.14em] text-slate-400">MAX POWER</span>
          <span className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5" /> مرجع فني للتشغيل والصيانة</span>
        </div>
      </footer>
    </div>
  );
};
