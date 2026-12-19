import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Cable,
  ChevronDown,
  Cpu,
  LayoutGrid,
} from 'lucide-react';
import type { SimViewId } from '../types/sim';

export type AppScreen = 'home' | 'sim' | 'lab' | 'lab-pan' | 'invs' | 'm1' | 'm2';

interface HomeScreenProps {
  onNavigate: (screen: AppScreen, initialSimView?: SimViewId) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const [openLine, setOpenLine] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#0b111e] text-slate-100" dir="rtl">
      {/* Top Bar: 3-zone contract */}
      <header className="border-b border-slate-800 bg-[#0f1623] px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8">
          <span className="font-mono-tech text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
            MAX
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#lines"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              خطوط الإنتاج
            </a>
            <a
              href="#training"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              تدريب الفنيين
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('sim', 'panel')}
            className="min-h-[42px] rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0"
          >
            افتح لوحة <bdi dir="ltr">koosha</bdi>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-8">
        {/* Page Heading */}
        <section className="flex flex-col gap-2 border-b border-slate-800/80 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>قسم الصيانة الكهربائية والتحكم</span>
            <span aria-hidden="true">·</span>
            <span>دليل تشغيل ومتابعة خطوط المصنع</span>
          </div>
          <h1
            className="m-0 text-2xl font-bold tracking-tight text-white sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            خطوط الإنتاج ولوحات التحكم
          </h1>
          <p className="m-0 max-w-2xl text-sm leading-relaxed text-slate-300">
            مرجع عملي للفنيين وقت الشغل لمتابعة حالة اللوحات، تتبع الأسلاك والإشارات، ومراجعة المخططات الكهربائية الخاصة بكل خط.
          </p>
        </section>

        {/* Section 1: Production Lines Hub */}
        <section id="lines" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="m-0 text-base font-bold text-slate-100">
              الخطوط المسجلة
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              1 خط نشط · جاهز لإضافة باقي الخطوط
            </span>
          </div>

          {/* Line 01: كارسول koosha (Collapsible Accordion) */}
          <div
            className={`overflow-hidden rounded-lg border transition-colors ${
              openLine
                ? 'border-sky-500/40 bg-[#131b2b]'
                : 'border-slate-800 bg-[#131b2b] hover:border-slate-700'
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenLine((v) => !v)}
              aria-expanded={openLine}
              aria-controls="koosha-details"
              className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-right transition-colors hover:bg-slate-800/40 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono-tech shrink-0 text-xs font-bold text-emerald-400 tabular-nums">
                  01
                </span>
                <img
                  src={`${import.meta.env.BASE_URL}assets/aistudio/IMG_3481-thumb.webp`}
                  width={44}
                  height={44}
                  alt=""
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="h-11 w-11 shrink-0 rounded-md border border-slate-700/80 object-cover object-center"
                />
                <div className="min-w-0">
                  <h3 className="m-0 truncate text-base font-bold text-white sm:text-lg">
                    كارسول <bdi dir="ltr">koosha</bdi>
                  </h3>
                  <div className="mt-0.5 hidden items-center gap-2 text-xs text-slate-400 tabular-nums sm:flex">
                    <span>16 محطة</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr">PLC S7-1200 / V20</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <span className="whitespace-nowrap text-xs font-semibold text-emerald-400">
                  شغال في الخدمة
                </span>
                <ChevronDown
                  className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${
                    openLine ? 'rotate-180 text-sky-400' : ''
                  }`}
                />
              </div>
            </button>

            {openLine && (
              <div
                id="koosha-details"
                className="grid items-stretch border-t border-slate-800 lg:grid-cols-[1.35fr_1fr]"
              >
                <div className="flex flex-col justify-between gap-6 p-5 sm:p-6">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums sm:hidden">
                      <span>16 محطة</span>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr">PLC S7-1200 / V20</span>
                    </div>

                    <p className="m-0 text-sm leading-relaxed text-slate-300">
                      متابعة لوحة التحكم الداخلية للخط بترتيبها الفعلي، فحص تغذية الكمبيوتر والسويتش والـ PLC، وحالة محطات التشغيل وباب اللوحة.
                    </p>
                  </div>

                  {/* Direct Line Controls */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('sim', 'panel')}
                      className="flex min-h-[46px] items-center justify-between gap-2 rounded-md bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 whitespace-nowrap"
                    >
                      <span className="flex items-center gap-2">
                        <Cpu className="h-4 w-4 shrink-0" />
                        <span>جوه اللوحة الكهربائية</span>
                      </span>
                      <ArrowLeft className="h-4 w-4 shrink-0 opacity-80" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('sim', 'line')}
                      className="flex min-h-[46px] items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <span className="flex items-center gap-2">
                        <LayoutGrid className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span>حركة خط الكاروسيل</span>
                      </span>
                      <ArrowLeft className="h-4 w-4 shrink-0 opacity-60" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('sim', 'door')}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-800/60 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <span>باب اللوحة وشاشة HMI</span>
                      <ArrowLeft className="h-4 w-4 shrink-0 opacity-50" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('sim', 'station')}
                      className="flex min-h-[44px] items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-800/60 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <span>الستيشنات (1–16)</span>
                      <ArrowLeft className="h-4 w-4 shrink-0 opacity-50" />
                    </button>
                  </div>

                  {/* Line-specific Documentation Bar inside كارسول koosha's file */}
                  <div className="space-y-2 border-t border-slate-800 pt-4">
                    <div className="text-xs font-semibold text-slate-400">
                      ملف ومانوال خط <bdi dir="ltr">koosha</bdi>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('m1')}
                      className="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-md border border-slate-700/80 bg-[#0e1523] px-3.5 py-2 text-right transition-colors hover:border-sky-500/60 hover:bg-slate-800/80"
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold text-sky-300 whitespace-nowrap">
                        <BookOpen className="h-4 w-4 shrink-0" />
                        <span>مانوال الخط (9 شيتات صيانة وتشغيل بالعربي)</span>
                      </span>
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    </button>
                  </div>
                </div>

                {/* Real Factory Panel Visual */}
                <div className="relative min-h-[240px] border-t border-slate-800 bg-[#0d1422] lg:border-t-0 lg:border-r lg:border-slate-800">
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/IMG_3481-preview.webp`}
                    alt="اللوحة الكهربائية الفعلية لخط كارسول koosha"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b111e] via-[#0b111e]/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-xs text-slate-200">
                    <div className="font-semibold text-white">صورة اللوحة الفعلية في الموقع</div>
                    <div className="mt-0.5 text-slate-300">
                      كارسول <bdi dir="ltr">koosha</bdi> · التغذية والتحكم
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Upcoming Lines Directory */}
          <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#111827] divide-y divide-slate-800">
            <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-tech text-xs text-slate-500 tabular-nums shrink-0">02</span>
                <span className="font-semibold text-slate-300 truncate">خط الإنتاج الثاني</span>
                <span className="hidden sm:inline text-xs text-slate-500 truncate">
                  لوحة التحكم + المخططات الكهربائية
                </span>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                قيد التجهيز
              </span>
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-tech text-xs text-slate-500 tabular-nums shrink-0">03</span>
                <span className="font-semibold text-slate-300 truncate">خط الإنتاج الثالث</span>
                <span className="hidden sm:inline text-xs text-slate-500 truncate">
                  لوحة التحكم + المخططات الكهربائية
                </span>
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                قيد التجهيز
              </span>
            </div>
          </div>
        </section>

        {/* Section 2: Separated Training Lab for Technicians */}
        <section id="training" className="space-y-4 border-t border-slate-800/90 pt-8 pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="m-0 text-base font-bold text-slate-200">
              قسم تدريب وتأهيل الفنيين
            </h2>
            <span className="text-xs text-slate-500">
              منفصل عن التشغيل الفعلي للخطوط
            </span>
          </div>

          <div className="grid gap-4">
            <button
              type="button"
              onClick={() => onNavigate('lab')}
              className="flex min-h-[72px] items-center justify-between gap-4 rounded-lg border border-slate-800 bg-[#111827] px-5 py-4 text-right transition-colors hover:border-slate-600 hover:bg-[#151e30]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Cable className="h-5 w-5 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-100">ورشة التوصيل الحر</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    سحب وتوصيل الأسلاك باليد، كشف القصر، واستخدام الأفوميتر
                  </div>
                </div>
              </div>
              <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
