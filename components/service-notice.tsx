"use client";

import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import { useT } from "@/lib/i18n/client";

/** 一度閉じたら、そのタブを閉じるまで大きいお知らせは出さない（上の帯は残す） */
const CLOSED_KEY = "jisapp_service_notice_closed";

/** サービス停止中のお知らせ。止まっているか（/api/status）を見て、復旧したら自動で出なくなる */
export function ServiceNotice() {
  const t = useT();
  const [down, setDown] = useState(false);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { down?: boolean } | null) => {
        if (!alive || !d?.down) return;
        setDown(true);
        let closed = false;
        try { closed = sessionStorage.getItem(CLOSED_KEY) === "1"; } catch { /* 読めなければ出す */ }
        setOpen(!closed);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(CLOSED_KEY, "1"); } catch { /* 覚えられなくても閉じる */ }
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!down) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-1.5 bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900"
      >
        <Info className="h-4 w-4 shrink-0" strokeWidth={2.5} />
        {t("サービス停止中（12月15日ごろ再開予定）", "Service paused (back around December 15)")}
      </button>

      {open && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="service-notice-title" className="my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h2 id="service-notice-title" className="whitespace-pre-line text-center text-lg font-black text-gray-900">
              {t("ただいま一時的に\nサービスを停止しています。", "Jisapp is temporarily unavailable")}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              {t(
                "アクセス数の増加により、現在アプリを開く・公開する・データを保存することができません。",
                "Due to increased traffic, you can’t open or publish apps or save data right now."
              )}
            </p>
            <div className="mt-4 space-y-3 rounded-2xl bg-emerald-50 p-4">
              <div>
                <p className="text-[15px] font-black text-emerald-800">{t("アプリやデータは消えていません", "Your apps and data have not been deleted")}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-gray-700">
                  {t("作ったアプリも、保存したデータも残っています。", "The apps you made and the data you saved are still there.")}
                </p>
              </div>
              <div>
                <p className="text-[15px] font-black text-emerald-800">{t("12月15日ごろ元通りになる予定です", "We expect to be back to normal around December 15")}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-gray-700">
                  {t("再開まで、何もしなくて大丈夫です。", "You don’t need to do anything until then.")}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-700">
              {t("今後このようなことが起こらないよう、システムの修正を行っております。ご迷惑をおかけし、申し訳ありません。", "We’re fixing our system to keep this from happening again. We’re sorry for the inconvenience.")}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              className="mt-5 w-full rounded-full bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              {t("閉じる", "Close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
