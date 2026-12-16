"use client";

import { Terminal, Sun, MessageSquare, Smartphone, Code2, BookOpen, Wand2, Send, ClipboardPaste, ChevronRight } from "lucide-react";
import type { HeroVisual } from "@/lib/hero/types";
import { useT } from "@/lib/i18n/client";

export function HeroVisual({ type }: { type: HeroVisual | null }) {
  const t = useT();
  if (!type || type === "none") {
    return (
      <div className="relative flex h-full min-h-[220px] items-center justify-center">
        <div className="h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute h-24 w-24 rounded-3xl bg-white/10 backdrop-blur-sm ring-1 ring-white/20" />
      </div>
    );
  }

  if (type === "designs") {
    // 6つのデザインの見本を、カードを広げたように並べる（public/design-templates）
    const cards: [string, string, string][] = [
      ["minimal", "シンプル", "Minimal"],
      ["utility", "業務向け", "Utility"],
      ["editorial", "雑誌風", "Editorial"],
      ["friendly", "やさしい", "Friendly"],
      ["dark", "ダーク", "Dark"],
      ["bold", "ポップ", "Bold"],
    ];
    return (
      <div aria-hidden className="relative mx-auto h-[230px] w-full max-w-md">
        {cards.map(([id, ja, en], i) => {
          const k = i - (cards.length - 1) / 2;
          return (
            <div
              key={id}
              className="absolute left-1/2 top-3 w-[150px] origin-bottom rounded-xl bg-white p-1 shadow-xl ring-1 ring-black/10"
              style={{ transform: `translateX(calc(-50% + ${k * 54}px)) translateY(${Math.abs(k) * 9}px) rotate(${k * 6}deg)`, zIndex: 10 - Math.round(Math.abs(k) * 2) }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/design-templates/${id}.webp`} alt="" className="block aspect-[480/376] w-full rounded-lg object-cover object-left-top" />
              <p className="px-1 pb-0.5 pt-1 text-center text-[11px] font-bold text-slate-700">{t(ja, en)}</p>
            </div>
          );
        })}
      </div>
    );
  }

  if (type === "howto") {
    // 作り方の4ステップ（プロンプトを作る → AIに送る → コードができる → 貼って完成）。
    // 文で並べると読む量が多く「難しそう」に見えるため、丸い絵4つを横に並べ、下に短い言葉だけを添える
    const steps: [typeof Wand2, [string, string], string][] = [
      [Wand2, ["プロンプト", "を作る"], "Make a prompt"],
      [Send, ["AIに", "送る"], "Send to AI"],
      [Code2, ["コードが", "できる"], "Get the code"],
      [ClipboardPaste, ["貼って", "完成！"], "Paste. Done!"],
    ];
    return (
      <ol className="relative mx-auto flex w-full max-w-sm items-start justify-between gap-0.5 lg:max-w-md">
        {steps.map(([Icon, ja, en], i) => (
          <li key={en} className="flex flex-1 items-start">
            <div className="flex flex-1 flex-col items-center gap-1.5 sm:gap-2">
              <span className={`relative flex h-12 w-12 items-center justify-center rounded-full shadow-lg ring-1 sm:h-16 sm:w-16 ${i === 3 ? "bg-white text-emerald-600 ring-white" : "bg-white/15 text-white ring-white/30 backdrop-blur-md"}`}>
                <Icon className="h-5 w-5 sm:h-7 sm:w-7" />
                <span className={`absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black shadow sm:h-6 sm:w-6 sm:text-xs ${i === 3 ? "bg-emerald-600 text-white" : "bg-white text-emerald-700"}`}>{i + 1}</span>
              </span>
              <span className="text-center text-[11px] font-bold leading-tight text-white sm:text-sm">
                {t(<><span className="block">{ja[0]}</span><span className="block">{ja[1]}</span></>, <>{en}</>)}
              </span>
            </div>
            {i < steps.length - 1 && <ChevronRight aria-hidden className="mt-4 h-4 w-4 shrink-0 text-white/60 sm:mt-6 sm:h-5 sm:w-5" />}
          </li>
        ))}
      </ol>
    );
  }

  if (type === "studio") {
    return (
      <div className="relative mx-auto w-full max-w-sm">
        <div className="rounded-3xl bg-white/10 p-4 backdrop-blur-md ring-1 ring-white/25 shadow-2xl">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-300/90" />
            </div>
            <span className="text-[10px] font-bold text-white/70">{t("開発スタジオ", "Jisapp Studio")}</span>
          </div>
          <div className="space-y-2 rounded-2xl bg-black/20 p-3 font-mono text-[10px] leading-relaxed text-emerald-100">
            <p className="text-white/50">&lt;!-- {t("AIが生成したHTML", "HTML written by AI")} --&gt;</p>
            <p>&lt;button&gt;{t("記録する", "Save")}&lt;/button&gt;</p>
            <p className="text-cyan-200">await Jisapp.saveData(...)</p>
          </div>
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-white/90 py-2 text-xs font-black text-emerald-700">
            <Terminal className="h-3.5 w-3.5" />
            {t("貼るだけで動く", "Paste and it runs")}
          </div>
        </div>
        <div className="absolute -right-3 -top-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-lg">
          <Code2 className="h-6 w-6" />
        </div>
      </div>
    );
  }

  if (type === "summer") {
    return (
      <div className="relative mx-auto flex w-full max-w-sm flex-col items-center">
        <div className="rounded-3xl bg-white/15 p-5 backdrop-blur-md ring-1 ring-white/25">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-yellow-300/90 text-amber-900 shadow-lg">
              <Sun className="h-8 w-8" />
            </div>
            <div>
              <p className="text-sm font-black text-white">{t("自由研究ノート", "Project notebook")}</p>
              <p className="text-xs text-white/75">{t("テーマ：生活を便利にするアプリ", "Theme: an app that makes life easier")}</p>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {[t("① アイデア", "① Idea"), t("② AIでコード", "② Code with AI"), t("③ 公開して提出", "③ Publish & submit")].map((step, i) => (
              <div key={step} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[10px]">{i + 1}</span>
                {step}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // コラム：記事のカードが重なった絵
  if (type === "column") {
    const posts = [
      { emoji: "🧳", title: t("旅行の精算、送金2回で終わらせる", "Settle a trip in two transfers"), bg: "bg-[#d5f0ea]" },
      { emoji: "⚽", title: t("遠征の車出しを10秒で割り振る", "Assign carpools in 10 seconds"), bg: "bg-[#dbeafe]" },
    ];
    return (
      <div className="relative mx-auto w-full max-w-sm space-y-3">
        {posts.map((p, i) => (
          <div key={p.title} className={`flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-xl ${i === 0 ? "mr-8" : "ml-8"}`}>
            <span className={`flex h-12 w-16 shrink-0 items-center justify-center rounded-lg text-2xl ${p.bg}`}>{p.emoji}</span>
            <span className="text-[13px] font-bold leading-snug text-gray-800">{p.title}</span>
          </div>
        ))}
        <div className="flex justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>
    );
  }

  if (type === "requests") {
    return (
      <div className="relative mx-auto w-full max-w-sm space-y-3">
        {[
          { who: t("ユーザーA", "User A"), text: t("家計簿アプリ欲しい！", "I want a budget app!") },
          { who: t("ユーザーB", "User B"), text: t("作ってみました！", "I made one!") },
        ].map((msg, i) => (
          <div
            key={msg.who}
            className={`rounded-2xl px-4 py-3 backdrop-blur-md ring-1 ring-white/20 ${
              i === 0 ? "ml-0 mr-8 bg-white/15" : "ml-8 mr-0 bg-emerald-400/25"
            }`}
          >
            <p className="text-[10px] font-bold text-white/60">{msg.who}</p>
            <p className="mt-0.5 text-sm font-semibold text-white">{msg.text}</p>
          </div>
        ))}
        <div className="flex justify-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <MessageSquare className="h-5 w-5 text-white" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-[200px]">
      <div className="rounded-[2rem] bg-gray-900 p-2 shadow-2xl ring-4 ring-white/20">
        <div className="overflow-hidden rounded-[1.6rem] bg-gradient-to-b from-emerald-500 to-teal-600 p-4">
          <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-black/20" />
          <div className="space-y-2">
            <div className="h-8 rounded-lg bg-white/25" />
            <div className="h-8 rounded-lg bg-white/20" />
            <div className="h-8 rounded-lg bg-white/15" />
          </div>
          <div className="mt-4 flex justify-center">
            <Smartphone className="h-6 w-6 text-white/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
