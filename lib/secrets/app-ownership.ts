import { createServerSupabaseClient } from "@/lib/supabase-server";

/**
 * そのアプリの持ち主（作者）か。
 *
 * 作者（apps.creator_id）だけで決める。マイプロジェクト（user_projects）の行は本人が自由に作れるので、
 * 「そのアプリにつながったマイプロジェクトを持っている」ことを持ち主の証拠にしてはいけない
 * （他人のアプリの ID を入れたマイプロジェクトを作るだけで、上書き・APIキーの操作ができてしまうため）
 */
export async function userOwnsApp(
  userId: string,
  appId: string
): Promise<boolean> {
  if (!userId || !appId) return false;
  const supabase = createServerSupabaseClient();

  const { data: byCreator } = await supabase
    .from("apps")
    .select("id")
    .eq("id", appId)
    .eq("creator_id", userId)
    .maybeSingle();
  return !!byCreator;
}
