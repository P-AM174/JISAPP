"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import Link from "@/lib/i18n/navigation";
import { useT } from "@/lib/i18n/client";
import { JisappLogoIcon } from "@/components/jisapp-logo";
import { engagement } from "@/lib/analytics/engagement";

/** 閉じてから、もう一度出すまでの日数 */
const HIDE_DAYS = 14;
const CLOSED_KEY = "jisapp:made_with_closed_at";

/**
 * アプリのページの下に出す「自分だけのアプリを無料で作る」の帯（作った本人以外に・1行）。
 * 共有や検索でアプリを見に来た人を、次の作り手にする入口。押すと開発スタジオ（何もない状態）を開く。
 * 「このアプリを元にして作る」は、10/22 から置いていたが元にして公開されたアプリが0個だったため出さない。
 * 閉じたら、この端末では14日間出さない。表示・押した記録は engagement（made_with_*）で送る
 */
export function MadeWithBanner({ appId }: { appId: string }) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let closedAt = 0;
    try { closedAt = Number(localStorage.getItem(CLOSED_KEY) ?? 0); } catch { /* noop */ }
    if (Date.now() - closedAt < HIDE_DAYS * 86400000) return;
    setVisible(true);
    engagement("made_with_shown", appId);
  }, [appId]);
  if (!visible) return null;
  function close() {
    setVisible(false);
    engagement("made_with_closed", appId);
    try { localStorage.setItem(CLOSED_KEY, String(Date.now())); } catch { /* noop */ }
  }
  return (
    <div className="shrink-0 border-t border-emerald-100 bg-emerald-50 px-3 py-1.5">
      <div className="mx-auto flex max-w-3xl items-center gap-2.5">
        <JisappLogoIcon className="h-5 w-5 shrink-0" />
        <Link
          href="/playground"
          onClick={() => engagement("made_with_create", appId)}
          className="rounded-full bg-emerald-600 px-4 py-2 text-[13px] font-black text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98]"
        >
          {t("自分だけのアプリを無料で作る", "Make your own app for free")}
        </Link>
        <span className="flex-1" />
        <button type="button" onClick={close} aria-label={t("閉じる", "Close")} className="shrink-0 rounded-full p-1 text-emerald-700 hover:bg-emerald-100">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
