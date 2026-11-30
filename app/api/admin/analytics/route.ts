import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { classifySource, type TrafficSource } from "@/lib/analytics/sources";
import { summarizeEngagement } from '@/lib/analytics/engagement-summary';
import { summarizeGoal, type CreatedApp } from '@/lib/analytics/retention';
import { OFFICIAL_CREATOR_NAME } from '@/lib/agent/official-creator';
import { prisma } from '@/lib/db';
import { EXCLUDED_ACCOUNT_NAMES, filterExcludedEvents } from '@/lib/analytics/excluded';
import { summarizeColumns } from '@/lib/analytics/columns-summary';

/**
 * 運営画面用：計測の集計（期間のまとめ・継続利用・アプリ作成数・2つ目のアプリ、イベント × 言語 × 流入元、コラム）。
 * ?locale=ja / en で、その言語のページで起きたことだけに絞る（今月の目標は全体・日本語版・英語版をいつも全部出す）
 */
export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin.ok) {
    return NextResponse.json({ error: "管理者権限が必要です" }, { status: 403 });
  }
  const days = Math.min(Math.max(parseInt(req.nextUrl.searchParams.get("days") ?? "30") || 30, 1), 365);
  const localeParam = req.nextUrl.searchParams.get("locale");
  const locale = localeParam === "ja" || localeParam === "en" ? localeParam : null;
  const supabase = createServerSupabaseClient();
  const summary = await supabase.rpc("analytics_summary", { p_days: days });
  if (summary.error) {
    return NextResponse.json(
      {
        error:
          "計測の表がまだありません。Supabase の SQL Editor で scripts/add-analytics-events.sql を実行してください",
        detail: summary.error?.message,
      },
      { status: 503 }
    );
  }
  // 作成数の「1週間前との比較」には15日分の記録が要るので、期間が短いときも15日分は読む（継続利用は期間の中だけで数える）
  const periodSince = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const since = new Date(Date.now() - Math.max(days, 15) * 24 * 60 * 60 * 1000).toISOString();
  type Ev = {
    name: string;
    locale: string | null;
    path: string | null;
    created_at: string;
    session_id: string | null;
    country: string | null;
    utm_source: string | null;
    utm_medium: string | null;
    props: ({ ref?: string; ok?: boolean; issue?: string } & Record<string, unknown>) | null;
  };
  // Supabase は1回に1000件までしか返さないので、1000件ずつ読む（最大10万件）。
  // 以前は1回で読んでいたため、1000件を超えると国別の訪問・貼り付けの内訳が途中で切れていた
  const evs: Ev[] = [];
  for (let from = 0; from < 100000; from += 1000) {
    const { data, error } = await supabase
      .from("analytics_events")
      .select("name, locale, path, created_at, session_id, country, utm_source, utm_medium, props")
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error || !data?.length) break;
    evs.push(...(data as Ev[]));
    if (data.length < 1000) break;
  }

  // 運営・本人（lib/analytics/excluded.ts）のアカウント。この人が作ったアプリと、その人のブラウザの記録は、どの数にも入れない
  const excludedUsers = await prisma.user.findMany({
    where: { OR: [{ role: "ADMIN" }, ...EXCLUDED_ACCOUNT_NAMES.map((name) => ({ name: { equals: name, mode: "insensitive" as const } }))] },
    select: { id: true },
  }).catch(() => [] as { id: string }[]);
  const excludedUserIds = new Set(excludedUsers.map((u) => u.id));
  const excludedAppIds = new Set<string>();
  // アプリの作成数・2つ目のアプリ（apps 表。公式のアプリは除く。消されたアプリは数えられない）
  const apps: CreatedApp[] = [];
  for (let from = 0; from < 200000; from += 1000) {
    const { data, error } = await supabase
      .from("apps")
      .select("id, created_at, creator_id, creator_name")
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error || !data?.length) break;
    for (const a of data as { id: string; created_at: string; creator_id: string | null; creator_name: string | null }[]) {
      // 運営・本人のアカウントで作ったアプリは数えない（そのアプリの記録も下で除く）
      if (a.creator_id && excludedUserIds.has(a.creator_id)) { excludedAppIds.add(a.id); continue; }
      if (a.creator_name !== OFFICIAL_CREATOR_NAME) apps.push({ id: a.id, created_at: a.created_at, creator_id: a.creator_id });
    }
    if (data.length < 1000) break;
  }
  const allEvs = filterExcludedEvents(evs, excludedAppIds);
  const inLocale = (e: Ev) => !locale || e.locale === locale;
  const periodEvs = allEvs.filter((e) => new Date(e.created_at).getTime() >= new Date(periodSince).getTime() && inLocale(e));
  // 開発スタジオの貼り付けの内訳（動いた・さっきのプロンプト・文章・途中で切れた）
  const pasteBreakdown: Record<string, number> = {};
  for (const r of periodEvs) {
    if (r.name !== "studio_paste") continue;
    // 内訳を数え始める前の記録は「動いた／動かなかった」だけ
    const k = r.props?.issue ?? (r.props?.ok ? "none" : "unknown");
    pasteBreakdown[k] = (pasteBreakdown[k] ?? 0) + 1;
  }
  // 国別の訪問
  const byCountry = new Map<string, { views: number; sessions: Set<string> }>();
  for (const r of periodEvs) {
    if (r.name !== "page_view") continue;
    const c = r.country ?? "??";
    const v = byCountry.get(c) ?? { views: 0, sessions: new Set<string>() };
    v.views++;
    if (r.session_id) v.sessions.add(r.session_id);
    byCountry.set(c, v);
  }
  const countries = [...byCountry.entries()]
    .map(([country, v]) => ({ country, views: v.views, visits: v.sessions.size }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 30);

  // どこから来たか：訪問（セッション）ごとに、最初のイベントの utm と参照元で決め、その訪問で貼り付け・公開・登録まで進んだかを数える
  const visits = new Map<string, { source: TrafficSource; day: string; bucket: string; paste: boolean; publish: boolean; signup: boolean }>();
  for (const e of periodEvs) {
    if (!e.session_id) continue;
    let v = visits.get(e.session_id);
    if (!v) {
      v = {
        source: classifySource({ utmSource: e.utm_source, utmMedium: e.utm_medium, ref: e.props?.ref }),
        // 日本時間の日付
        day: new Date(new Date(e.created_at).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10),
        // グラフ用：日本時間の日付（直近24時間のときは「日付T時」）
        bucket: new Date(new Date(e.created_at).getTime() + 9 * 3600 * 1000).toISOString().slice(0, days === 1 ? 13 : 10),
        paste: false,
        publish: false,
        signup: false,
      };
      visits.set(e.session_id, v);
    } else if (v.source.kind === "direct" && e.props?.ref) {
      // 最初のイベントが計測の前に送られた場合に備え、あとのページ表示の参照元でも決め直す
      v.source = classifySource({ utmSource: e.utm_source, utmMedium: e.utm_medium, ref: e.props.ref });
    }
    if (e.name === "studio_paste") v.paste = true;
    if (e.name === "publish") v.publish = true;
    if (e.name === "signup") v.signup = true;
  }
  const bySource = new Map<string, { name: string; kind: string; visits: number; paste: number; publish: number; signup: number }>();
  const aiDaily = new Map<string, Record<string, number>>();
  for (const v of visits.values()) {
    const s = bySource.get(v.source.name) ?? { name: v.source.name, kind: v.source.kind, visits: 0, paste: 0, publish: 0, signup: 0 };
    s.visits++;
    if (v.paste) s.paste++;
    if (v.publish) s.publish++;
    if (v.signup) s.signup++;
    bySource.set(v.source.name, s);
    if (v.source.kind === "ai") {
      const d = aiDaily.get(v.day) ?? {};
      d[v.source.name] = (d[v.source.name] ?? 0) + 1;
      aiDaily.set(v.day, d);
    }
  }
  const sources = [...bySource.values()].sort((a, b) => b.visits - a.visits);
  const aiByDay = [...aiDaily.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([day, counts]) => ({ day, counts }));

  const engagement = summarizeEngagement(periodEvs.filter(e=>e.name==='engagement'));

  // 期間のまとめ：訪問・ページ表示・アプリ作成数・公開・新規登録
  const sessionsOf = (name?: string) => new Set(periodEvs.filter((e) => !name || e.name === name).map((e) => e.session_id).filter(Boolean)).size;
  const periodStart = new Date(periodSince).getTime();
  const overview = {
    visits: sessionsOf(),
    pageViews: periodEvs.filter((e) => e.name === "page_view").length,
    // 全体は apps 表。言語別は「公開」の記録（上書きを除く）のページの言語（今月の目標の作成数と同じ数え方）
    appsCreated: locale
      ? periodEvs.filter((e) => e.name === "publish" && e.props?.overwrite !== true).length
      : apps.filter((a) => new Date(a.created_at).getTime() >= periodStart).length,
    publishes: periodEvs.filter((e) => e.name === "publish").length,
    signups: periodEvs.filter((e) => e.name === "signup").length,
  };

  // コラム：記事の題名は columns 表から
  const titles = new Map<string, string>();
  const { data: cols } = await supabase.from("columns").select("slug, title").limit(1000);
  for (const c of (cols ?? []) as { slug: string; title: string | null }[]) titles.set(c.slug, c.title || c.slug);
  const columns = summarizeColumns(periodEvs, titles);

  // 今月の目標（継続利用など）：全体・日本語版・英語版
  const goal = summarizeGoal({ events: allEvs, apps, periodDays: days });

  // 利用の流れ（イベント × 言語 × 流入元）：運営・本人を除いたあとの記録から数える
  const funnel = new Map<string, { name: string; locale: string; utm_source: string; events: number; sessions: Set<string> }>();
  for (const e of periodEvs) {
    const key = `${e.name}|${e.locale ?? "-"}|${e.utm_source ?? "-"}`;
    const row = funnel.get(key) ?? { name: e.name, locale: e.locale ?? "-", utm_source: e.utm_source ?? "-", events: 0, sessions: new Set<string>() };
    row.events++;
    if (e.session_id) row.sessions.add(e.session_id);
    funnel.set(key, row);
  }
  const summaryRows = [...funnel.values()].map((r) => ({ name: r.name, locale: r.locale, utm_source: r.utm_source, events: r.events, sessions: r.sessions.size }));

  // グラフ用：項目をタップしたときの折れ線。項目ごとに「日（日本時間）→ 数」を返す。直近24時間のときは1時間ごと。
  // キーは「種類:名前」（overview:visits・funnel:prompt_copy:ja・paste:none・source:ChatGPT・country:JP）。
  // 訪問（セッション）の数は、その日（時間）の中で数える（2日にまたがる訪問は両方の日に入る）
  const hourly = days === 1;
  const jst = (t: number) => new Date(t + 9 * 3600 * 1000).toISOString();
  const bucketOf = (iso: string) => (hourly ? jst(new Date(iso).getTime()).slice(0, 13) : jst(new Date(iso).getTime()).slice(0, 10));
  const buckets: string[] = [];
  {
    const step = hourly ? 3600 * 1000 : 24 * 3600 * 1000;
    const end = Date.now();
    for (let t = periodStart; ; t += step) {
      const b = bucketOf(new Date(Math.min(t, end)).toISOString());
      if (buckets[buckets.length - 1] !== b) buckets.push(b);
      if (t >= end) break;
    }
  }
  const counts: Record<string, Record<string, number>> = {};
  const sessionSets = new Map<string, Set<string>>();
  const bump = (key: string, bucket: string) => {
    const c = (counts[key] ??= {});
    c[bucket] = (c[bucket] ?? 0) + 1;
  };
  /** 同じ日（時間）の同じ訪問は1回だけ数える */
  const bumpSession = (key: string, bucket: string, sessionId: string | null) => {
    if (!sessionId) return;
    const k = `${key}|${bucket}`;
    const set = sessionSets.get(k) ?? new Set<string>();
    if (set.has(sessionId)) return;
    set.add(sessionId);
    sessionSets.set(k, set);
    bump(key, bucket);
  };
  for (const e of periodEvs) {
    const b = bucketOf(e.created_at);
    bumpSession("overview:visits", b, e.session_id);
    if (e.name === "page_view") {
      bump("overview:pageViews", b);
      bumpSession(`country:${e.country ?? "??"}`, b, e.session_id);
    }
    if (e.name === "publish") {
      bump("overview:publishes", b);
      if (locale && e.props?.overwrite !== true) bump("overview:appsCreated", b);
    }
    if (e.name === "signup") bump("overview:signups", b);
    if (e.name === "studio_paste") bump(`paste:${e.props?.issue ?? (e.props?.ok ? "none" : "unknown")}`, b);
    bumpSession(`funnel:${e.name}:${e.locale ?? "-"}`, b, e.session_id);
  }
  if (!locale) for (const a of apps) if (new Date(a.created_at).getTime() >= periodStart) bump("overview:appsCreated", bucketOf(a.created_at));
  // 流入元は、訪問の最初の記録の日（時間）に数える（表の「訪問」と合う）
  for (const v of visits.values()) bump(`source:${v.source.name}`, v.bucket);

  // 継続利用の「公開後の共有・ホーム画面・再利用」：アプリ×ブラウザごとに、初めて起きた日（時間）に数える（summarizeEngagement と同じ単位）。
  // 割合は「案内を見た日」ごとに、そのアプリ×ブラウザがあとで押したかを数える
  const ratios: Record<string, Record<string, { n: number; d: number }>> = {};
  {
    const firstAt = new Map<string, string>(); // `${action}|${app}:${visitor}` → 初めての日（時間）
    const hitKeys = new Map<string, Set<string>>(); // action → そのことをしたアプリ×ブラウザ
    const shareIds = new Set<string>();
    for (const e of periodEvs) {
      if (e.name !== "engagement") continue;
      const p = (e.props ?? {}) as Record<string, unknown>;
      const action = String(p.action ?? ""), app = String(p.appId ?? ""), visitor = String(p.visitor || e.session_id || "");
      if (!app || !visitor) continue;
      const key = `${app}:${visitor}`, b = bucketOf(e.created_at);
      (hitKeys.get(action) ?? hitKeys.set(action, new Set()).get(action)!).add(key);
      // 共有リンクは、同じアプリ×ブラウザが何回押しても、リンクごとに数える（表の「発行」と同じ）
      if (action === "share_clicked" && p.shareId && !shareIds.has(String(p.shareId))) {
        shareIds.add(String(p.shareId));
        bump("eng:shareLinks", b);
      }
      const fk = `${action}|${key}`;
      if (firstAt.has(fk)) continue;
      firstAt.set(fk, b);
      if (action === "home_first_launch") {
        bump("eng:homeInstalls", b);
        if (p.owner !== true) bump("eng:homeInstallsOthers", b);
      }
      if (action === "home_installed") bump("eng:installed", b);
    }
    const rateByFirst = (name: string, base: string, hit: string) => {
      const r = (ratios[name] ??= {});
      const hits = hitKeys.get(hit) ?? new Set<string>();
      for (const [fk, b] of firstAt) {
        if (!fk.startsWith(`${base}|`)) continue;
        const cell = (r[b] ??= { n: 0, d: 0 });
        cell.d++;
        if (hits.has(fk.slice(base.length + 1))) cell.n++;
      }
    };
    rateByFirst("eng:shareRate", "share_shown", "share_clicked");
    rateByFirst("eng:homeGuideRate", "home_shown", "home_howto");
    rateByFirst("eng:madeWithCreateRate", "made_with_shown", "made_with_create");
  }

  // コラム：今の数え方（summarizeColumns）を、日（時間）ごとに分けた記録にそのまま使う。
  // 日をまたいだ訪問は両方の日に入るので、グラフの合計は表より少し多くなることがある
  {
    const byBucket = new Map<string, Ev[]>();
    for (const e of periodEvs) {
      const b = bucketOf(e.created_at);
      (byBucket.get(b) ?? byBucket.set(b, []).get(b)!).push(e);
    }
    const add = (key: string, b: string, n: number) => {
      if (!n) return;
      const c = (counts[key] ??= {});
      c[b] = (c[b] ?? 0) + n;
    };
    for (const [b, list] of byBucket) {
      const s = summarizeColumns(list, titles);
      add("column:articles.visits", b, s.articles.visits);
      add("column:list.visits", b, s.list.visits);
      add("column:progress.studio_paste", b, s.articles.progress.studio_paste);
      add("column:progress.publish", b, s.articles.progress.publish);
      for (const src of s.articles.sources) add(`column:source:${src.name}`, b, src.visits);
      for (const r of s.rows) add(`column:article:${r.slug}`, b, r.visits);
    }
  }

  // 継続利用の割合は「初めて開いた日」ごと（日単位）なので、直近24時間のときも日の横軸を使う
  const dayBuckets: string[] = [];
  for (let t = periodStart; ; t += 24 * 3600 * 1000) {
    const d = jst(Math.min(t, Date.now())).slice(0, 10);
    if (dayBuckets[dayBuckets.length - 1] !== d) dayBuckets.push(d);
    if (t >= Date.now()) break;
  }
  const trends = { hourly, buckets, dayBuckets, counts, ratios };

  return NextResponse.json({ days, locale: locale ?? "all", overview, columns, excludedAccounts: excludedUserIds.size, summary: summaryRows, pasteBreakdown, countries, sources, aiByDay, engagement, goal, trends });
}
