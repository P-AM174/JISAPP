"use client";

import { useMemo, useState } from "react";
import { CategoryIcon } from "@/lib/category-icon";
import { buildSrcDoc } from "@/lib/products/build-srcdoc";
import {
  THUMBNAIL_IFRAME_ALLOW,
  buildMediaPosterHtml,
  detectMediaUsage,
} from "@/lib/apps/media-usage";

export function MiniPreview({
  title,
  fallbackGradient,
  fallbackCategoryId,
  height = 120,
  live = "always",
  html,
  enabled = true,
}: {
  /** 既存呼び出しとの互換用。公開カードの描画には通信不要。 */
  id: string | number;
  title?: string | null;
  fallbackGradient: string;
  /** 読み込み前に表示するカテゴリアイコン用 */
  fallbackCategoryId?: string | null;
  height?: number;
  /**
   * 互換性のため残している指定。公開済みアプリは常に静止カバーを表示する。
   */
  live?: "hover" | "always";
  /** 未公開の下書きなど、URLがないアプリはコードを直接渡して表示する */
  html?: string | null;
  /** false の間はアプリを読み込まず、カテゴリ色の表示のままにする */
  enabled?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  // 公開カードは既に取得したタイトルをブラウザで描画する。OGP画像はSNS共有専用。
  // 下書き（html 指定）だけは従来通り iframe でプレビューする。
  void live;

  // 直接渡したコードも、カメラ・マイクを使うなら動かさず静止画にする
  const coverTitle = title?.trim();
  const showTitleCover = enabled && html == null && !!coverTitle;
  const srcDoc = useMemo(() => {
    if (html == null) return null;
    const media = detectMediaUsage(html);
    return media ? buildMediaPosterHtml(media) : buildSrcDoc(html, null, null);
  }, [html]);

  return (
    <div
      className="relative overflow-hidden bg-gray-950"
      style={{ height: `${height}px` }}
    >
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center gap-1 bg-gray-900 px-2.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-red-500/70" />
        <span className="h-2 w-2 rounded-full bg-yellow-500/70" />
        <span className="h-2 w-2 rounded-full bg-green-500/70" />
        <div className="mx-2 h-3.5 flex-1 rounded-sm bg-gray-700/60 text-[9px] text-gray-500 flex items-center px-1.5 truncate">
          jisapp.app
        </div>
      </div>

      {!showTitleCover && (html == null || !enabled || !loaded || errored) && (
        <div
          className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${fallbackGradient} opacity-75`}
          style={{ top: "26px" }}
        >
          <CategoryIcon
            categoryId={fallbackCategoryId}
            className="h-8 w-8 text-white drop-shadow"
            strokeWidth={2.25}
          />
        </div>
      )}

      {showTitleCover && (
        // 一覧を開くたびに専用PNGを生成しない。SNSのOGP URLや画像生成処理は変更しない。
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 flex flex-col justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-3 sm:px-4"
          style={{ top: "26px" }}
        >
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-emerald-200/40" />
          <div className="pointer-events-none absolute -bottom-12 -left-8 h-28 w-28 rounded-full bg-teal-200/30" />
          <div className="relative flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-teal-900">
              {/* 共通の3KBの静的アイコン。個別の画像生成は不要。 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-icon.png" alt="" width={15} height={15} />
              Jisapp
            </span>
            <span className="h-1 w-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400" />
            <span
              className="line-clamp-2 break-words font-extrabold leading-tight text-teal-950"
              style={{ fontSize: height <= 90 ? 13 : height <= 140 ? 17 : 22, overflowWrap: "anywhere" }}
            >
              {coverTitle}
            </span>
          </div>
        </div>
      )}

      {enabled && !errored && html != null && (
        <div
          className="absolute overflow-hidden"
          style={{ top: "26px", left: 0, right: 0, bottom: 0 }}
        >
          <iframe
            srcDoc={srcDoc ?? undefined}
            // カメラ・マイクなどの許可を求めさせない（見分けに漏れたアプリの保険）
            allow={THUMBNAIL_IFRAME_ALLOW}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "500%",
              // 上の疑似ブラウザバー（26px）を除いた高さを、縮小率 0.2 で割り戻す
              height: `${Math.max(0, height - 26) / 0.2}px`,
              transform: "scale(0.2)",
              transformOrigin: "top left",
              pointerEvents: "none",
              border: "none",
            }}
            // 直接渡したコードは同一オリジン扱いにしない（サムネ表示に不要な権限を与えない）
            sandbox="allow-scripts"
            tabIndex={-1}
            aria-hidden
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
          />
        </div>
      )}
    </div>
  );
}
