"use client";

import Link from "@/lib/i18n/navigation";
import { ArrowRight } from "lucide-react";
import { CATEGORY_MAP } from "@/lib/categories";
import { CategoryIcon } from "@/lib/category-icon";
import { HERO_BG_PATTERN_CLASS, HERO_THEME_STYLES } from "@/lib/hero/themes";
import type { HeroSlidePublic } from "@/lib/hero/types";
import { HeroSlideCopy } from "./hero-slide-copy";
import { HeroVisual } from "./hero-visual";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";

function HeroBackground({ slide }: { slide: HeroSlidePublic }) {
  const theme = HERO_THEME_STYLES[slide.theme];
  const pattern = slide.bgPattern ? HERO_BG_PATTERN_CLASS[slide.bgPattern] : "";

  return (
    <>
      <div className={cn("absolute inset-0 bg-gradient-to-br", theme.gradient)} />
      <div className={cn("pointer-events-none absolute inset-0", pattern)} />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-8 -left-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      </div>
    </>
  );
}

export function HeroSlideTwoColumn({ slide }: { slide: HeroSlidePublic }) {
  return (
    <div className="relative min-h-[320px]">
      <HeroBackground slide={slide} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-2">
        <HeroSlideCopy slide={slide} />
        <HeroVisual type={slide.visualType} />
      </div>
    </div>
  );
}

/**
 * 作り方の4ステップのスライド（日本語版の1枚目）。
 * カルーセルはスマホで高さが決まっていて、右の絵が下に回ると切れて見えないため、
 * スマホでは「見出し → 4ステップ → ボタン」の順に詰めて並べる。PC では左に文章、右に4ステップ。
 * 文字が多いと「難しそう」に見えるため、見出しは1行・説明は短い1行、手順は丸い絵と短い言葉だけにする
 */
export function HeroSlideHowto({ slide }: { slide: HeroSlidePublic }) {
  const theme = HERO_THEME_STYLES[slide.theme];
  const cta = slide.ctaEnabled && slide.ctaLabel && slide.ctaHref ? (
    <Link href={slide.ctaHref} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold shadow-md transition hover:bg-emerald-50 active:scale-[0.98]">
      <span className={theme.accent}>{slide.ctaLabel}</span>
      <ArrowRight className={`h-4 w-4 ${theme.accent}`} />
    </Link>
  ) : null;
  return (
    <div className="relative min-h-[320px]">
      <HeroBackground slide={slide} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-4 px-4 py-5 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-2">
        <div className="text-center md:text-left">
          {slide.badge && (
            <div className="mb-1.5 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm sm:mb-2.5 sm:py-1 sm:text-xs">
              <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${theme.badgeDot}`} />
              {slide.badge}
            </div>
          )}
          {/* 「。」のあとで改行する（スマホで途中で折り返さないように） */}
          <h2 className="text-[1.6rem] font-black leading-snug tracking-tight text-white sm:text-3xl lg:text-4xl">
            {slide.title.split(/(?<=。)/).map((part, i) => <span key={i} className="inline-block">{part}</span>)}
          </h2>
          <p className="mt-1 text-sm font-bold text-white/90 sm:mt-2 sm:text-base">{slide.subtitle}</p>
          {cta && <div className="mt-4 hidden lg:block">{cta}</div>}
        </div>
        <HeroVisual type="howto" />
        {cta && <div className="text-center lg:hidden [&>a]:px-4 [&>a]:py-1.5 [&>a]:text-[13px]">{cta}</div>}
      </div>
    </div>
  );
}

export function HeroSlideTheme({ slide }: { slide: HeroSlidePublic }) {
  return (
    <div className="relative min-h-[340px]">
      <HeroBackground slide={slide} />
      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <HeroSlideCopy slide={slide} large />
          <div className="scale-105 lg:scale-110">
            <HeroVisual type={slide.visualType ?? "summer"} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSlideCard({ slide }: { slide: HeroSlidePublic }) {
  const t = useT();
  const theme = HERO_THEME_STYLES[slide.theme];
  const apps = slide.featuredApps ?? [];

  return (
    <div className="relative min-h-[360px]">
      <HeroBackground slide={slide} />
      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="overflow-hidden rounded-3xl bg-white/10 p-6 backdrop-blur-md ring-1 ring-white/25 shadow-2xl sm:p-8">
          <div className="max-w-2xl">
            <HeroSlideCopy slide={slide} />
          </div>
          {apps.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {apps.slice(0, 3).map((app) => {
                const cat = app.category ? CATEGORY_MAP[app.category] : null;
                return (
                  <Link
                    key={app.id}
                    href={`/apps/${app.id}`}
                    className="group rounded-2xl bg-white/95 p-3 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div
                      className={cn(
                        "mb-2 flex h-16 items-center justify-center rounded-xl bg-gradient-to-br",
                        cat?.gradient ?? "from-emerald-500 to-teal-600"
                      )}
                    >
                      <CategoryIcon categoryId={app.category} className="h-7 w-7 text-white" />
                    </div>
                    <p className="line-clamp-2 text-sm font-bold text-gray-900 group-hover:text-emerald-700">
                      {app.title}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-emerald-600">FREE</p>
                  </Link>
                );
              })}
            </div>
          )}
          {!apps.length && (
            <p className={`mt-4 text-xs text-white/70`}>
              {t("アプリ未指定時は人気アプリを自動表示します", "Popular apps are shown when none are chosen")}
            </p>
          )}
        </div>
        {t(<p className="sr-only">{theme.label}</p>, null)}
      </div>
    </div>
  );
}

function HeroSlideBody({ slide }: { slide: HeroSlidePublic }) {
  if (slide.visualType === "howto") return <HeroSlideHowto slide={slide} />;
  switch (slide.layout) {
    case "card":
      return <HeroSlideCard slide={slide} />;
    case "theme":
      return <HeroSlideTheme slide={slide} />;
    default:
      return <HeroSlideTwoColumn slide={slide} />;
  }
}

export function HeroSlideRenderer({ slide }: { slide: HeroSlidePublic }) {
  // 「デザイン見本」のスライドは、どこを押してもボタンの先（詳しいコラム）へ移る
  const linkAll = slide.visualType === "designs" && slide.ctaEnabled && slide.ctaHref;
  if (!linkAll) return <HeroSlideBody slide={slide} />;
  return (
    <div className="relative">
      <HeroSlideBody slide={slide} />
      <Link href={slide.ctaHref!} aria-label={slide.ctaLabel ? `${slide.title} — ${slide.ctaLabel}` : slide.title} className="absolute inset-0 z-20 cursor-pointer" />
    </div>
  );
}
