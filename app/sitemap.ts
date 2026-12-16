import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/site";
import { CATEGORIES } from "@/lib/categories";
import { listPublicAppIdsForSitemap } from "@/lib/seo/public-apps";
import { localizePath } from "@/lib/i18n/config";
import { indexedLocales } from "@/lib/features";
import { listPublishedColumnSlugs } from "@/lib/columns/service";

type Entry = MetadataRoute.Sitemap[number];

/**
 * 日本語（言語なしの URL）と英語（/en）、正式公開後はベトナム語（/vi）も載せ、
 * それぞれに hreflang の対応（alternates.languages）をつける。
 */
function localized(path: string, rest: Omit<Entry, "url" | "alternates">): Entry[] {
  const locales = indexedLocales();
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = absoluteUrl(localizePath(path, l));
  return locales.map((l) => ({
    ...rest,
    url: absoluteUrl(localizePath(path, l)),
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticPages: MetadataRoute.Sitemap = [
    ...localized("/", { lastModified: now, changeFrequency: "daily", priority: 1 }),
    ...localized("/faq", { lastModified: now, changeFrequency: "monthly", priority: 0.8 }),
    ...localized("/playground", { lastModified: now, changeFrequency: "weekly", priority: 0.9 }),
    ...localized("/terms", { lastModified: now, changeFrequency: "monthly", priority: 0.3 }),
    ...localized("/search", { lastModified: now, changeFrequency: "weekly", priority: 0.5 }),
    // 柱のページ「無料でアプリを作る方法」（日本語だけ）
    { url: absoluteUrl("/guide/make-app-free"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
  ];

  const categoryPages: MetadataRoute.Sitemap = CATEGORIES.flatMap((category) =>
    localized(`/category/${category.id}`, {
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    })
  );

  const apps = await listPublicAppIdsForSitemap();
  const appPages: MetadataRoute.Sitemap = apps.flatMap((app) =>
    localized(`/apps/${app.id}`, {
      lastModified: app.updatedAt ?? now,
      changeFrequency: "weekly",
      priority: 0.8,
    })
  );

  // コラムは書いた言語の URL だけ（日本語は /column/…、英語は /en/column/…）
  const columns = await listPublishedColumnSlugs();
  const columnPages: MetadataRoute.Sitemap = [
    ...localized("/column", { lastModified: now, changeFrequency: "weekly", priority: 0.6 }),
    ...columns.map((c) => ({
      url: absoluteUrl(localizePath(`/column/${c.slug}`, c.locale)),
      lastModified: new Date(c.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticPages, ...categoryPages, ...appPages, ...columnPages];
}
