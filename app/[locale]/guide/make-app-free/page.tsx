import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/lib/i18n/navigation";
import { ArrowRight, Check, ClipboardPaste, Code2, Send, Wand2 } from "lucide-react";
import { BackButton } from "@/components/back-button";
import { JisappLogo } from "@/components/jisapp-logo";
import { createPageMetadata } from "@/lib/seo/metadata";
import { absoluteUrl } from "@/lib/seo/site";

/**
 * 柱になるページ「無料でアプリを作る方法」（日本語だけ）。
 * 「無料 アプリ 作成」「アプリ 作り方 無料」などで探す人に向けて、用意するもの・4ステップ・作れるアプリの例・よくある質問を1枚にまとめる。
 * トップの「かんたん4ステップ」と同じ流れ。事実は lib/seo/llmo.ts のよくある質問に合わせる
 */
const PATH = "/guide/make-app-free";
const URL_JA = absoluteUrl(PATH);
const TITLE = "無料でアプリを作る方法｜AIに頼んで、プログラミングなしで作れる";
const DESCRIPTION =
  "無料でアプリを作成する方法を、4ステップで解説。ChatGPT・Claude・Gemini などのAIにコードを書いてもらい、ジサップに貼るだけ。プログラミングの知識もサーバーもいりません。スマホだけでも作れます。";

export const revalidate = 86400;

export const metadata: Metadata = {
  ...createPageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH }),
  // 日本語だけのページなので、英語版の URL は載せない
  alternates: { canonical: URL_JA, languages: { ja: URL_JA, "x-default": URL_JA } },
};

const STEPS = [
  {
    Icon: Wand2,
    title: "ジサップで、アプリを作るためのプロンプトを作る",
    text: "開発スタジオを開き、作りたいものを1行で書きます（例：「使ったお金を入れると、月の合計が出る家計簿」）。自分だけで使うか、グループで使うかを選ぶと、AIに送るプロンプト（お願いの文）ができます。",
    mock: (
      <div className="space-y-2">
        <p className="text-[11px] font-bold text-slate-500">何を作りますか？</p>
        <p className="rounded-lg bg-white px-3 py-2 text-[13px] text-slate-800 ring-1 ring-slate-200">使ったお金を入れると、月の合計が出る家計簿</p>
        <p className="rounded-full bg-emerald-600 py-2 text-center text-[13px] font-black text-white">プロンプトを作る</p>
      </div>
    ),
  },
  {
    Icon: Send,
    title: "作ったプロンプトを、ChatGPT などのAIに送る",
    text: "「コピーする」を押して、ChatGPT・Claude・Gemini など、ふだん使っているAIの入力欄に貼って送ります。無料プランのAIでも作れます。",
    mock: (
      <div className="space-y-2">
        <p className="ml-auto w-[85%] rounded-2xl rounded-br-sm bg-slate-800 px-3 py-2 text-[12px] leading-relaxed text-white">ジサップで動くアプリを作ってください。使ったお金を入れると、月の合計が出る家計簿…</p>
        <p className="text-right text-[10px] text-slate-400">ChatGPT・Claude・Gemini など</p>
      </div>
    ),
  },
  {
    Icon: Code2,
    title: "AIが、アプリのコードを作ってくれる",
    text: "AIがアプリのコード（HTML）を書いてくれます。中身は読めなくても大丈夫です。最後まで書き終わったら、コードをすべてコピーします。",
    mock: (
      <pre className="overflow-hidden rounded-lg bg-slate-900 px-3 py-2.5 font-mono text-[11px] leading-relaxed text-emerald-200">{`<!DOCTYPE html>
<html lang="ja">
  <h1>家計簿</h1>
  <button>記録する</button>
  …`}</pre>
    ),
  },
  {
    Icon: ClipboardPaste,
    title: "ジサップにコードを貼り付けたら、完成！",
    text: "ジサップの開発スタジオにコードを貼ると、その場でアプリが動きます。「公開する」を押すと、自分だけのアプリのURLができます。ホーム画面に追加すれば、次からアイコン1つで開けます。",
    mock: (
      <div className="flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-emerald-200">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"><Check className="h-5 w-5" strokeWidth={3} /></span>
        <span className="min-w-0">
          <span className="block text-[13px] font-black text-slate-900">家計簿アプリ、完成！</span>
          <span className="block truncate text-[11px] text-slate-500">jisapp.app/apps/…</span>
        </span>
      </div>
    ),
  },
];

const EXAMPLES: { group: string; items: string[] }[] = [
  { group: "自分だけで使うアプリ", items: ["家計簿（使ったお金と月の合計）", "勉強時間の記録と週の合計", "筋トレの記録（種目・回数・重さ）", "献立や買い物のメモ"] },
  { group: "みんなで使うアプリ（グループ共有）", items: ["部活・サークルの出欠表", "部費・会費の集金表（誰が払ったか分かる）", "家族の買い物リスト（みんなで追加・チェック）", "シフト表・当番表"] },
];

const FAQS: { q: string; a: string }[] = [
  { q: "本当に無料でアプリを作れますか？", a: "ジサップでアプリを作る・公開するのは無料です。データの保存も無料で、アプリのデータは1人10MBまで、グループで共有するデータは1グループ10MBまで保存できます。コードを書いてもらうAIは、各社の無料プランでも使えます（料金は各社のプランに従います）。" },
  { q: "プログラミングの知識がなくても作れますか？", a: "作れます。コードはAIに書いてもらい、ジサップではコピーして貼り付ける作業が中心です。中身のコードを読めなくても、アプリは動きます。" },
  { q: "スマホだけでも作れますか？", a: "作れます。スマホのブラウザでジサップを開き、ChatGPT などのアプリとコピー・貼り付けで行き来すれば、パソコンなしで作って公開できます。" },
  { q: "会員登録は必要ですか？", a: "登録なしでも作って試せます。作ったアプリをあとで直したい、別の端末でもデータを引き継ぎたい場合は、Google で1タップのログインをおすすめします。" },
  { q: "サーバーやデータベースの契約は必要ですか？", a: "いりません。アプリはブラウザで動き、データの保存はジサップが用意しています。" },
  { q: "家族や部活のみんなで同じデータを使うアプリも作れますか？", a: "作れます。ジサップのグループ共有を使うと、出欠・当番・集金・予定などを、メンバー全員が同じ画面で見たり書き込んだりできます。招待リンクをLINEなどで送るだけで、参加する人はログインもインストールもいりません。" },
];

function jsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "無料でアプリを作る方法（AIとジサップで4ステップ）",
      description: DESCRIPTION,
      url: URL_JA,
      inLanguage: "ja-JP",
      estimatedCost: { "@type": "MonetaryAmount", currency: "JPY", value: "0" },
      supply: [{ "@type": "HowToSupply", name: "スマホまたはパソコン" }],
      tool: [
        { "@type": "HowToTool", name: "ChatGPT・Claude・Gemini など、HTMLを出力できるAI" },
        { "@type": "HowToTool", name: "ジサップ 開発スタジオ", url: absoluteUrl("/playground") },
      ],
      step: STEPS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text, url: `${URL_JA}#step-${i + 1}` })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      url: URL_JA,
      inLanguage: "ja-JP",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
}

function Cta() {
  return (
    <Link href="/playground" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-[15px] font-black text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98]">
      無料でアプリを作ってみる
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export default async function MakeAppFreeGuidePage({ params }: { params: Promise<{ locale: string }> }) {
  // 日本語の検索向けのページなので、英語版は用意しない
  const { locale } = await params;
  if (locale !== "ja") notFound();
  return (
    <div className="font-column min-h-screen bg-white text-slate-800">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
          <BackButton hideLabelOnMobile fallbackHref="/" />
          <JisappLogo href="/" />
          <span className="ml-1 text-sm text-gray-300">/</span>
          <span className="truncate text-sm text-gray-500">無料でアプリを作る方法</span>
        </div>
      </header>

      <main className="mx-auto max-w-[680px] px-5 pb-16">
        <section className="border-b border-gray-100 pb-7 pt-7">
          <p className="text-[11px] font-bold tracking-[0.2em] text-emerald-500">GUIDE</p>
          <h1 className="mt-1 text-[1.55rem] font-bold leading-[1.5]">無料でアプリを作る方法<span className="block text-[1.05rem] text-slate-600">AIに頼んで、プログラミングなしで作れる</span></h1>
          <p className="mt-4 text-[15px] leading-[1.9]">
            自分だけの家計簿、部活の出欠表、家族の買い物リスト。こうした「ちょっと欲しいアプリ」は、今は<strong>無料で、プログラミングを覚えなくても作れます</strong>。ChatGPT などのAIにアプリのコードを書いてもらい、それをジサップに貼るだけです。このページでは、その作り方を4ステップで説明します。
          </p>
          <div className="mt-5"><Cta /></div>
        </section>

        <section className="border-b border-gray-100 py-7">
          <h2 className="text-[1.2rem] font-bold">用意するもの</h2>
          <ul className="mt-3 space-y-2 text-[15px] leading-[1.8]">
            {["スマホかパソコン（スマホだけでも作れます）", "ChatGPT・Claude・Gemini など、ふだん使っているAI（無料プランで大丈夫）", "ジサップ（無料・登録なしで試せます）"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" strokeWidth={3} />{x}</li>
            ))}
          </ul>
        </section>

        <section className="border-b border-gray-100 py-7">
          <h2 className="text-[1.2rem] font-bold">無料でアプリを作る4ステップ</h2>
          <ol className="mt-4 space-y-6">
            {STEPS.map((s, i) => (
              <li key={s.title} id={`step-${i + 1}`} className="scroll-mt-20">
                <h3 className="flex items-start gap-3 text-[16px] font-bold leading-[1.6]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-black text-white">{i + 1}</span>
                  <span className="flex-1">{s.title}</span>
                  <s.Icon className="mt-1 h-5 w-5 shrink-0 text-emerald-600" />
                </h3>
                <p className="mt-2 pl-10 text-[14.5px] leading-[1.9] text-slate-700">{s.text}</p>
                <div aria-hidden className="ml-10 mt-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">{s.mock}</div>
              </li>
            ))}
          </ol>
          <div className="mt-7 rounded-2xl bg-emerald-50 p-4 text-center ring-1 ring-emerald-100">
            <p className="text-[14px] font-bold text-emerald-900">ここまで、早ければ5分ほどです。</p>
            <div className="mt-3"><Cta /></div>
          </div>
        </section>

        <section className="border-b border-gray-100 py-7">
          <h2 className="text-[1.2rem] font-bold">どんなアプリが作れる？</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {EXAMPLES.map((g) => (
              <div key={g.group} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
                <h3 className="text-[14px] font-bold">{g.group}</h3>
                <ul className="mt-2 space-y-1.5 text-[13.5px] leading-[1.7] text-slate-700">
                  {g.items.map((x) => <li key={x} className="flex gap-1.5"><span className="text-emerald-600">・</span>{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[14.5px] leading-[1.9]">
            実際に作られたアプリは<Link href="/search" className="font-bold text-emerald-700 underline underline-offset-2">みんなが作ったアプリ</Link>で、作るまでの話は<Link href="/column" className="font-bold text-emerald-700 underline underline-offset-2">コラム</Link>で読めます。
          </p>
        </section>

        <section className="border-b border-gray-100 py-7">
          <h2 className="text-[1.2rem] font-bold">ジサップなら無料でできること</h2>
          <ul className="mt-3 space-y-2 text-[15px] leading-[1.8]">
            {[
              "アプリを作って公開する（URLができ、だれでも開ける）",
              "データの保存（1人10MBまで。ログインすると別の端末でも続きが使える）",
              "グループのみんなで同じデータを使う（招待リンクを送るだけ）",
              "ホーム画面に追加して、アプリのように開く",
            ].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" strokeWidth={3} />{x}</li>
            ))}
          </ul>
        </section>

        <section className="py-7">
          <h2 className="text-[1.2rem] font-bold">よくある質問</h2>
          <dl className="mt-3 divide-y divide-gray-100">
            {FAQS.map((f) => (
              <div key={f.q} className="py-4">
                <dt className="text-[15px] font-bold">Q. {f.q}</dt>
                <dd className="mt-1.5 text-[14.5px] leading-[1.9] text-slate-700">{f.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[13px] text-slate-500">ほかの質問は<Link href="/faq" className="font-bold text-emerald-700 underline underline-offset-2">よくある質問</Link>へ。</p>
        </section>

        <section className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 p-6 text-center text-white">
          <p className="text-[17px] font-black leading-snug">あなただけのアプリを、無料で作ってみませんか？</p>
          <p className="mt-1.5 text-[13px] text-white/85">登録なしで、今すぐ試せます。</p>
          <Link href="/playground" className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-black text-emerald-700 shadow-sm hover:bg-emerald-50">
            無料でアプリを作ってみる
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
