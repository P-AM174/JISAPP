import { unstable_cache, unstable_noStore as noStore } from "next/cache";
import { supabase } from "@/lib/supabase";
import { getStampCounts } from "@/lib/stamp-counts";
import { resolveGroupSharing } from "@/lib/groups/detect";
import { CATALOG_TAG } from "@/lib/revalidate-catalog";

export type PopularCreator = {
  name: string;
  appCount: number;
  totalStamps: number;
  topApp: { id: string; title: string; category: string | null } | null;
};

export type CatalogApp = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  creator_name: string | null;
  created_at: string;
  stamp_count?: number;
  /** グループ共有アプリか */
  group_sharing?: boolean;
  /** 「このアプリをもとに作る」から作ったとき、もとのアプリの ID（トップの新着・ゲームの列には出さない） */
  remix_of?: string | null;
};

type CatalogRow = Omit<CatalogApp, "group_sharing"> & { group_sharing?: boolean | null };

/** 一覧の各アプリにグループ共有アプリかどうかを付ける */
async function withGroupSharing(rows: CatalogRow[]): Promise<CatalogApp[]> {
  const sharing = await resolveGroupSharing(supabase, rows);
  return rows.map((row) => ({ ...row, group_sharing: sharing[row.id] ?? false }));
}

type CountedRow = CatalogRow & { stamp_count: number };

/**
 * 一覧のデータは1分使い回す（開かれるたびに読むと、Supabase の通信量の上限を超えて全体が止まるため）。
 * 公開・削除・掲載の変更のときは revalidateCatalogPages ですぐ捨てる。
 * 読めなかったときは投げる（空の一覧を残さない。前に読めた一覧があれば、それが出続ける）
 */
const CACHE = { revalidate: 60, tags: [CATALOG_TAG] };

async function withStampCounts(rows: CatalogRow[]): Promise<CountedRow[]> {
  const counts = await getStampCounts(rows.map((a) => a.id));
  return rows.map((row) => ({ ...row, stamp_count: counts[row.id] ?? 0 }));
}

const loadActiveApps = unstable_cache(
  async () => {
    const { data, error } = await supabase
      .from("apps")
      .select("id, title, description, category, creator_name, creator_id, created_at, group_sharing, remix_of")
      .eq("status", "active")
      .eq("is_listed", true)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return withStampCounts(data ?? []);
  },
  ["catalog-active-v1"],
  CACHE
);

const loadFeaturedApps = unstable_cache(
  async () => {
    const { data, error } = await supabase
      .from("apps")
      .select("id, title, description, category, creator_name, creator_id, created_at, group_sharing")
      .eq("status", "active")
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return withStampCounts(data ?? []);
  },
  ["catalog-featured-v1"],
  CACHE
);

const loadSnsApps = unstable_cache(
  async () => {
    const { data, error } = await supabase
      .from("apps")
      .select("id, title, description, category, creator_name, creator_id, created_at, group_sharing")
      .eq("status", "active")
      .not("sns_order", "is", null)
      .order("sns_order", { ascending: true })
      .limit(100);
    if (error) throw new Error(error.message);
    return withStampCounts(data ?? []);
  },
  ["catalog-sns-v1"],
  CACHE
);

/** 公開中のアプリ（新着順・最大200件）。データベースにつながらないときは null */
async function fetchActiveApps(): Promise<CatalogApp[] | null> {
  noStore();
  try {
    return await withGroupSharing(await loadActiveApps());
  } catch (e) {
    console.error("[catalog]", e);
    return null;
  }
}

const byPopular = (a: CatalogApp, b: CatalogApp) => (b.stamp_count ?? 0) - (a.stamp_count ?? 0);

/** 新着順の一覧。データベースにつながらないときは null */
export async function getCatalogApps(limit = 100): Promise<CatalogApp[] | null> {
  return (await fetchActiveApps())?.slice(0, limit) ?? null;
}

export async function getPopularApps(limit = 50): Promise<CatalogApp[]> {
  return [...((await fetchActiveApps()) ?? [])].sort(byPopular).slice(0, limit);
}

function pickPopularMonth(apps: CatalogApp[], limit: number): CatalogApp[] {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const listed = apps.slice(0, 50);
  const monthApps = listed.filter((app) => app.created_at >= firstDay);
  return [...(monthApps.length > 0 ? monthApps : listed.slice(0, 20))].sort(byPopular).slice(0, limit);
}

function pickPopularCreators(apps: CatalogApp[]): PopularCreator[] {
  const creators = new Map<string, { appCount: number; totalStamps: number; topApp: CatalogApp }>();
  for (const app of apps) {
    const name = app.creator_name ?? "匿名";
    const stamps = app.stamp_count ?? 0;
    const existing = creators.get(name);
    if (!existing) {
      creators.set(name, { appCount: 1, totalStamps: stamps, topApp: app });
    } else {
      existing.appCount++;
      existing.totalStamps += stamps;
      if (stamps > (existing.topApp.stamp_count ?? 0)) existing.topApp = app;
    }
  }
  return [...creators.entries()]
    .map(([name, { topApp, ...val }]) => ({
      name,
      ...val,
      topApp: { id: topApp.id, title: topApp.title, category: topApp.category },
    }))
    .sort((a, b) => b.totalStamps * 3 + b.appCount - (a.totalStamps * 3 + a.appCount))
    .slice(0, 8);
}

/** カテゴリの一覧（新着順）。データベースにつながらないときは null */
export async function getAppsByCategory(categoryId: string, limit = 100): Promise<CatalogApp[] | null> {
  const apps = await fetchActiveApps();
  return apps?.filter((app) => app.category === categoryId).slice(0, limit) ?? null;
}

export async function getFeaturedApps(limit = 8): Promise<CatalogApp[]> {
  noStore();
  try {
    return await withGroupSharing((await loadFeaturedApps()).slice(0, limit));
  } catch {
    return [];
  }
}

/**
 * SNS（ショート動画）で紹介したアプリ。運営画面で決めた並び（apps.sns_order）の順。
 * 列がまだないとき（scripts/add-sns-featured.sql の実行前）は空のまま返す
 */
export async function getSnsFeaturedApps(limit = 100): Promise<CatalogApp[]> {
  noStore();
  try {
    return await withGroupSharing((await loadSnsApps()).slice(0, limit));
  } catch {
    return [];
  }
}

export type HomeCatalogData = {
  playgroundApps: CatalogApp[];
  popularMonth: CatalogApp[];
  popularCreators: PopularCreator[];
  featuredApps: CatalogApp[];
  /** SNSで紹介したアプリ（日本語のトップページで「今月の人気アプリ」の代わりに出す） */
  snsApps: CatalogApp[];
  /** データベースにつながらず、アプリを読み込めなかった（「まだアプリがない」と区別する） */
  loadFailed: boolean;
};

export async function getHomeCatalogData(): Promise<HomeCatalogData> {
  const [active, featuredApps, snsApps] = await Promise.all([
    fetchActiveApps(),
    getFeaturedApps(8),
    getSnsFeaturedApps(8),
  ]);
  const apps = active ?? [];

  return {
    playgroundApps: [...apps].sort(byPopular).slice(0, 50),
    popularMonth: pickPopularMonth(apps, 5),
    popularCreators: pickPopularCreators(apps),
    featuredApps,
    snsApps,
    loadFailed: active === null,
  };
}
