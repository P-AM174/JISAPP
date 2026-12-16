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
  id,
  fallbackGradient,
  fallbackCategoryId,
  height = 120,
  live = "always",
  html,
  enabled = true,
}: {
  id: string | number;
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
  // published apps always use a static cover. `live` remains in the public props so callers
  // do not need a coordinated migration; only an unpublished draft passed via `html` runs here.
  void live;

  // 直接渡したコードも、カメラ・マイクを使うなら動かさず静止画にする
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

      {(!loaded || errored) && (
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

      {enabled && !errored && html == null && (
        // 公開済みアプリの一覧ではコードを実行せず、CDNで1日キャッシュする静止カバーを表示する。
        // /api/apps/:id/preview を呼ばないため、一覧表示でSupabaseからコード全文を転送しない。
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/og/apps/${encodeURIComponent(String(id))}.png`}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-x-0 bottom-0 w-full object-cover object-center"
          style={{ top: "26px", height: `${Math.max(0, height - 26)}px` }}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
        />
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
