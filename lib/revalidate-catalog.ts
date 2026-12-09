import { revalidatePath, revalidateTag } from "next/cache";

/** 一覧のデータ（lib/home/catalog.ts）の使い回しを捨てるための印 */
export const CATALOG_TAG = "catalog";

/** カタログ一覧を表示するページのキャッシュを無効化 */
export function revalidateCatalogPages() {
  revalidateTag(CATALOG_TAG);
  revalidatePath("/");
  revalidatePath("/search");
}
