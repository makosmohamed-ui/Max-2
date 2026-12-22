import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  BookOpen,
  Cable,
  Check,
  ChevronLeft,
  Cog,
  Cpu,
  Factory,
  Monitor,
  Play,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import type { SimViewId } from '../types/sim';

export type AppScreen = 'home' | 'sim' | 'lab' | 'lab-pan' | 'invs' | 'm1' | 'm2';

interface HomeScreenProps {
  onNavigate: (screen: AppScreen, initialSimView?: SimViewId) => void;
}

const BASE = import.meta.env.BASE_URL;

interface PhotoIconCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  accent: string;
  borderClass: string;
  iconBgClass: string;
  cornerClass: string;
  imageClassName?: string;
  icon: React.FC<{ className?: string }>;
  onClick: () => void;
  featured?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const [subView, setSubView] = useState<'main' | 'koosha'>('main');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Preload lightweight WebP card icons in the background so Koosha view opens instantly
  useEffect(() => {
    const urls = [
      `${BASE}assets/aistudio/IMG_3481-preview.webp`,
      `${BASE}assets/aistudio/card_door_hmi.webp?v=2`,
      `${BASE}assets/aistudio/card_carousel_drive.webp?v=2`,
      `${BASE}assets/aistudio/card_station_box.webp?v=2`,
      `${BASE}assets/aistudio/card_manuals_schematic.webp`,
    ];
    urls.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, []);

  const markImgError = (id: string) => {
    setImgErrors((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const openKoosha = () => {
    setSubView('koosha');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToMain = () => {
    setSubView('main');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const kooshaCards: PhotoIconCard[] = [
    {
      id: 'panel',
      title: 'جوه لوحة كوشا',
      subtitle: 'توزيع المكونات وتتبع الأسلاك والفيوزات والـ PLC',
      image: `${BASE}assets/aistudio/IMG_3481-preview.webp`,
      alt: 'لوحة التحكم الكهربائية الفعلية لخط كارسول كوشا',
      accent: '#e59a4b',
      borderClass: 'border-[#e59a4b]/30 hover:border-[#e59a4b]/65',
      iconBgClass: 'border-[#e59a4b]/35 bg-[#2a1f16]/90 text-[#f0aa60]',
      cornerClass: 'border-[#e59a4b]/80',
      imageClassName: 'object-cover object-[center_42%]',
      icon: Cpu,
      onClick: () => onNavigate('sim', 'panel'),
      featured: true,
    },
    {
      id: 'door',
      title: 'باب اللوحة و HMI',
      subtitle: 'شاشة سيمنز KTP400 وزراير الستارت والطوارئ',
      image: `${BASE}assets/aistudio/card_door_hmi.webp?v=2`,
      alt: 'صورة باب لوحة كوشا الفعلية مع شاشة سيمنز KTP400 وزرار الستارت والطوارئ',
      accent: '#7b8cde',
      borderClass: 'border-[#7b8cde]/30 hover:border-[#7b8cde]/65',
      iconBgClass: 'border-[#7b8cde]/35 bg-[#1b2038]/90 text-[#9aa8ef]',
      cornerClass: 'border-[#7b8cde]/80',
      imageClassName: 'object-cover object-left',
      icon: Monitor,
      onClick: () => onNavigate('sim', 'door'),
    },
    {
      id: 'line',
      title: 'حركة خط الكاروسيل',
      subtitle: 'الموتور والجيربوكس والإنفرتر SINAMICS V20',
      image: `${BASE}assets/aistudio/card_carousel_drive.webp?v=2`,
      alt: 'صورة مجموعة الحركة والجيربوكس وقرص الدوران الفعلية لخط كارسول كوشا',
      accent: '#5d86d6',
      borderClass: 'border-[#5d86d6]/30 hover:border-[#5d86d6]/65',
      iconBgClass: 'border-[#5d86d6]/35 bg-[#162238]/90 text-[#86aaef]',
      cornerClass: 'border-[#5d86d6]/80',
      imageClassName: 'object-cover object-left',
      icon: Cog,
      onClick: () => onNavigate('sim', 'line'),
    },
    {
      id: 'station',
      title: 'الستيشنات (1–16)',
      subtitle: 'علب التحكم واللمبات وإشارات الإدخال I2 / I3',
      image: `${BASE}assets/aistudio/card_station_box.webp?v=2`,
      alt: 'صورة علبة الإيمرجنسي والستيشن الفعلية من خط الكاروسيل بأزرار HELP و RUN و STOP والطوارئ',
      accent: '#2bb59e',
      borderClass: 'border-[#2bb59e]/30 hover:border-[#2bb59e]/65',
      iconBgClass: 'border-[#2bb59e]/35 bg-[#112625]/90 text-[#55d3bd]',
      cornerClass: 'border-[#2bb59e]/80',
      imageClassName: 'object-cover object-left',
      icon: SlidersHorizontal,
      onClick: () => onNavigate('sim', 'station'),
    },
    {
      id: 'manual',
      title: 'مانوال الخط والمخططات',
      subtitle: '9 شيتات رسمية لتوصيلات لوحة كوشا ومراجع القطع',
      image: `${BASE}assets/aistudio/card_manuals_schematic.webp`,
      alt: 'مخططات كهربائية ووحدة PLC صناعية',
      accent: '#39a9c8',
      borderClass: 'border-[#39a9c8]/30 hover:border-[#39a9c8]/65',
      iconBgClass: 'border-[#39a9c8]/35 bg-[#12242c]/90 text-[#6ccae4]',
      cornerClass: 'border-[#39a9c8]/80',
      icon: BookOpen,
      onClick: () => onNavigate('m1'),
    },
  ];

  const renderPhotoCard = (card: PhotoIconCard) => {
    const Icon = card.icon;
    const failed = Boolean(imgErrors[card.id]);
    return (
      <button
        key={card.id}
        type="button"
        onClick={card.onClick}
        className={`group relative isolate flex w-full overflow-hidden rounded-[22px] border bg-[#0e1522] text-right transition duration-200 active:scale-[0.988] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e59a4b]/70 ${card.borderClass} ${
          card.featured
            ? 'min-h-[208px] sm:min-h-[238px] md:col-span-2'
            : 'min-h-[184px] sm:min-h-[204px]'
        }`}
      >
        {!failed ? (
          <img
            src={card.image}
            alt={card.alt}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            onError={() => markImgError(card.id)}
            className={`pointer-events-none absolute inset-y-0 left-0 h-full transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              card.featured ? 'w-[72%] sm:w-[64%]' : 'w-[78%] sm:w-[74%]'
            } ${card.imageClassName ?? 'object-cover object-left'}`}
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 20% 50%, ${card.accent}24, transparent 58%), #0e1522`,
            }}
          />
        )}

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: card.featured
              ? 'linear-gradient(to left, #0c121e 0%, #0c121e 32%, rgba(12,18,30,0.88) 48%, rgba(12,18,30,0.34) 72%, rgba(12,18,30,0.18) 100%)'
              : 'linear-gradient(to left, #0c121e 0%, #0c121e 36%, rgba(12,18,30,0.86) 54%, rgba(12,18,30,0.28) 78%, rgba(12,18,30,0.16) 100%)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#090e18]/85 via-[#090e18]/35 to-transparent" />

        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 border-l-2 border-t-2 ${card.cornerClass}`}
        />

        <span
          aria-hidden="true"
          className={`absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-xl border backdrop-blur-sm transition-transform duration-200 group-hover:scale-105 ${card.iconBgClass}`}
        >
          <Icon className="h-5 w-5" />
        </span>

        <span
          aria-hidden="true"
          className="absolute bottom-4 left-4 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-[#0b111c]/75 backdrop-blur-sm transition duration-200 group-hover:-translate-x-0.5 group-hover:border-white/30 group-hover:bg-[#131d2e]"
        >
          <ChevronLeft className="h-5 w-5" style={{ color: card.accent }} />
        </span>

        <div className="relative z-10 mt-auto flex w-full flex-col items-start justify-end px-5 pb-5 pl-16 pt-16 sm:px-6 sm:pb-6 sm:pl-20">
          <h3
            className={`m-0 font-bold tracking-tight text-white ${
              card.featured ? 'text-2xl sm:text-[26px]' : 'text-xl sm:text-[22px]'
            }`}
          >
            {card.title}
          </h3>
          <p className="mt-1.5 m-0 max-w-md text-xs leading-6 text-slate-300/95 sm:text-sm">
            {card.subtitle}
          </p>
        </div>
      </button>
    );
  };

  if (subView === 'koosha') {
    return (
      <div className="min-h-screen bg-[#0a0f18] text-slate-100" dir="rtl">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0a0f18]/92 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={backToMain}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 text-sm font-semibold text-slate-200 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              <ArrowRight className="h-4 w-4 text-[#e59a4b]" />
              <span>الرئيسية</span>
            </button>

            <span className="hidden font-mono-tech text-sm font-bold tracking-[0.14em] text-slate-300 sm:block">
              MAX POWER
            </span>

            <button
              type="button"
              onClick={() => onNavigate('sim', 'panel')}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#4ade80]/35 bg-[#11241c] px-4 text-xs font-bold text-[#86efac] transition hover:border-[#4ade80]/60 hover:bg-[#163126] sm:text-sm"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>افتح اللوحة</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-12 pt-7 sm:px-6 sm:pt-9 lg:px-8">
          <div className="mb-6 flex flex-col items-start sm:mb-8">
            <div
              className="mb-2 flex items-center gap-2.5 text-xs font-bold tracking-[0.18em] text-[#e59a4b]"
              dir="ltr"
            >
              <span>KOOSHA LINE</span>
              <span aria-hidden="true" className="h-[2px] w-7 bg-[#e59a4b]" />
            </div>
            <h1 className="m-0 text-3xl font-extrabold leading-[1.25] text-white sm:text-4xl">
              كارسول <bdi dir="ltr">koosha</bdi>
            </h1>
            <p className="mt-2 m-0 text-sm text-slate-400 sm:text-base">
              اختر قسمًا لفتح المحاكي التفاعلي أو المخطط الكهربائي
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>PLC S7-1200</span>
              <span aria-hidden="true">·</span>
              <span>SINAMICS V20</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">16 محطة تشغيل</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {kooshaCards.map(renderPhotoCard)}
          </div>
        </main>
      </div>
    );
  }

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
        {/* Clean focused hero without the panel photo or exposed sub-cards */}
        <section className="relative isolate overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#101b2b] px-6 py-10 shadow-2xl shadow-black/20 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(rgba(148,163,184,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,.07)_1px,transparent_1px)] [background-size:34px_34px]" />
          <div className="pointer-events-none absolute -right-36 -top-40 -z-10 h-[430px] w-[430px] rounded-full bg-sky-500/10 blur-[100px]" />

          <div className="max-w-2xl">
            <div className="mb-6 flex w-fit items-center gap-2 rounded-full border border-sky-300/15 bg-sky-300/[0.07] px-3 py-1.5 text-xs font-semibold text-sky-200">
              <Factory className="h-3.5 w-3.5" />
              <span>الصيانة الكهربائية والتحكم</span>
            </div>
            <p className="mb-3 text-xs font-semibold tracking-wide text-slate-500">
              دليل تشغيل ومتابعة خطوط المصنع
            </p>
            <h1 className="m-0 text-3xl font-extrabold leading-[1.35] tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-[46px]">
              تحكّم أوضح.
              <span className="block text-sky-300">وصيانة أسرع.</span>
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              مرجع تفاعلي للفنيين والمهندسين لمتابعة اللوحات، فهم الإشارات، وتتبع التوصيلات ومخططات خطوط الإنتاج.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={openKoosha}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-bold text-white shadow-lg shadow-sky-950/40 transition hover:bg-sky-400 active:scale-[0.98]"
              >
                افتح كارسول koosha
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

          <article className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101a29] transition-colors hover:border-sky-400/35">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
              <button
                type="button"
                onClick={openKoosha}
                className="flex min-w-0 flex-1 items-center gap-3 text-right sm:gap-4"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#17263a] font-mono-tech text-sm font-bold text-slate-300">
                  01
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-base font-bold text-white sm:text-lg">
                    كارسول <bdi dir="ltr">koosha</bdi>
                  </span>
                  <span className="mt-1 block text-xs text-slate-400">
                    لوحة تحكم · باب اللوحة · الكاروسيل · 16 محطة · المانوال
                  </span>
                </span>
              </button>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="hidden items-center gap-1.5 px-2 text-xs font-semibold text-emerald-300 sm:flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  شغال في الخدمة
                </span>
                <button
                  type="button"
                  onClick={openKoosha}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-bold text-white transition hover:bg-sky-400 sm:flex-none"
                >
                  <span>دخول للخط</span>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>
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

          {renderPhotoCard({
            id: 'lab',
            title: 'ورشة التوصيل الحر',
            subtitle: 'توصيل الأسلاك يدويًا، كشف القصر، والتدرب على استخدام الأفوميتر',
            image: `${BASE}assets/aistudio/card_wiring_lab.webp`,
            alt: 'طاولة تدريب توصيل كهربائي مع روزتة وأفوميتر',
            accent: '#d99559',
            borderClass: 'border-[#d99559]/30 hover:border-[#d99559]/65',
            iconBgClass: 'border-[#d99559]/35 bg-[#281e15]/90 text-[#ebb075]',
            cornerClass: 'border-[#d99559]/80',
            icon: Cable,
            onClick: () => onNavigate('lab'),
          })}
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
