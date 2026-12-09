import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/**
 * サービスが止まっているか（停止のお知らせ components/service-notice.tsx 用）。
 * Supabase の通信量の上限で止められているとき（402）だけ down。一時的なエラーでは出さない。
 * 復旧すると自動でお知らせが消える。問い合わせを増やさないよう、Vercel 側で1分使い回す
 */
export async function GET() {
  let down = false;
  try {
    const { status } = await createServerSupabaseClient().from("apps").select("id").limit(1);
    down = status === 402;
  } catch {
    /* 判定できないときは出さない */
  }
  return NextResponse.json({ down }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
