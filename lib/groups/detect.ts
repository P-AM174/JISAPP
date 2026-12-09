import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { usesSharedData } from "@/lib/groups/client";
import { createServerSupabaseClient } from "@/lib/supabase-server";

/** アプリのコードを書き換えたときに、判定の結果を捨てるための印 */
export const groupSharingTag = (appId: string) => `group-sharing:${appId}`;

/** コードからの判定。結果だけを7日使い回す（一覧を出すたびに全コードを読むと、Supabase の通信量の上限を超えるため） */
function detectFromCode(appId: string): Promise<boolean> {
  return unstable_cache(
    async () => {
      // アプリのコードは、公開用の鍵では読めないようにしているので、サーバー専用の鍵で読む
      const { data, error } = await createServerSupabaseClient()
        .from("apps").select("html_code, js_code").eq("id", appId).maybeSingle();
      // 読めなかったときは投げる（「グループ共有ではない」という結果を残さない）
      if (error) throw new Error(error.message);
      return usesSharedData(`${data?.html_code ?? ""}\n${data?.js_code ?? ""}`);
    },
    ["group-sharing-v1", appId],
    { revalidate: 7 * 24 * 60 * 60, tags: [groupSharingTag(appId)] }
  )();
}

// 同じサーバーの中では、10分はキャッシュも見に行かない
const MEMORY_MS = 10 * 60 * 1000;
const memory = new Map<string, { value: boolean; at: number }>();
const CHUNK = 20;

/**
 * 一覧に出すアプリがグループ共有アプリかどうか（サーバー側）。
 * 公開時に作者が選んだ apps.group_sharing を使い、まだ選んでいない（NULL）アプリだけ
 * コードが Jisapp.shared を使っているかで判断する（全アプリのコードは読まない）。
 */
export async function resolveGroupSharing(
  client: SupabaseClient,
  rows: { id: string; group_sharing?: boolean | null }[]
): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  const unknownIds: string[] = [];
  const now = Date.now();
  for (const row of rows) {
    const known = memory.get(row.id);
    if (typeof row.group_sharing === "boolean") result[row.id] = row.group_sharing;
    else if (known && now - known.at < MEMORY_MS) result[row.id] = known.value;
    else unknownIds.push(row.id);
  }

  void client;
  for (let i = 0; i < unknownIds.length; i += CHUNK) {
    const ids = unknownIds.slice(i, i + CHUNK);
    const settled = await Promise.allSettled(ids.map(detectFromCode));
    settled.forEach((r, k) => {
      // 判断できないアプリはグループ共有アプリとして扱わない
      if (r.status !== "fulfilled") return;
      result[ids[k]] = r.value;
      memory.set(ids[k], { value: r.value, at: now });
    });
    // データベースにつながらないときは、残りを問い合わせ続けない
    if (settled.every((r) => r.status === "rejected")) break;
  }
  return result;
}
