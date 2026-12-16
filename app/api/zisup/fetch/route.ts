import { NextResponse } from "next/server";
import { proxyExternalFetch } from "@/lib/zisup/fetch-proxy";
import { hostWrittenInCode } from "@/lib/zisup/code-hosts";
import { getAppSecretConfig } from "@/lib/secrets/app-secrets";
import { applySecretToRequest } from "@/lib/secrets/apply-secret";
import { validateSecretName } from "@/lib/secrets/constants";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import { clientIp, countHit, isLimited, TOO_MANY_ATTEMPTS } from "@/lib/security/rate-limit";

/** Gemini 等の AI API 呼び出し向け（Vercel Pro 以上推奨） */
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string | null;
    appId?: string;
    secret?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const url = (body.url ?? "").trim();
  if (!url) {
    return NextResponse.json({ error: "URLが必要です" }, { status: 400 });
  }

  // ジサップが踏み台に使われないように、同じ送り元からの呼び出しは1分に60回まで
  const ipKey = `proxy:ip:${clientIp(request.headers)}`;
  if ((await isLimited(ipKey, 60)).limited) {
    return NextResponse.json({ error: TOO_MANY_ATTEMPTS }, { status: 429 });
  }
  await countHit(ipKey, 60);

  let fetchUrl = url;
  let headers = { ...(body.headers ?? {}) };
  /** APIキーを付けるヘッダー（ふつうは通さない名前でも、今回だけ通す） */
  const extraAllowedHeaders: string[] = [];

  const secretName = (body.secret ?? "").trim();
  if (secretName) {
    const appId = (body.appId ?? "").trim();
    if (!appId) {
      return NextResponse.json({ error: "secret 利用時は appId が必要です" }, { status: 400 });
    }

    const nameError = validateSecretName(secretName);
    if (nameError) {
      return NextResponse.json({ error: nameError }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { data: app } = await supabase
      .from("apps")
      .select("id, admin_deleted, status, html_code, js_code, css_code")
      .eq("id", appId)
      .maybeSingle();

    if (!app || app.admin_deleted) {
      return NextResponse.json({ error: "アプリが見つかりません" }, { status: 404 });
    }

    // APIキーを盗まれないように：送り先が、そのアプリのコード（持ち主が書いたもの）に書かれているときだけキーを付ける。
    // 攻撃者が「このアプリのキーを付けて、自分のサーバーへ送れ」と頼んでも、自分のサーバーはアプリのコードにないので断られる
    let targetHost = "";
    try {
      targetHost = new URL(fetchUrl).hostname.toLowerCase();
    } catch {
      return NextResponse.json({ error: "URLが不正です" }, { status: 400 });
    }
    // コードに URL として書かれた送り先と完全に同じときだけ（「api.example.com.evil.com」や、コメントの中の文字では通さない）
    const appCode = `${app.html_code ?? ""}\n${app.js_code ?? ""}\n${app.css_code ?? ""}`;
    if (!targetHost || !hostWrittenInCode(appCode, targetHost)) {
      return NextResponse.json(
        { error: "このアプリのコードに書かれていない送り先には、APIキーを付けて送れません。送り先を変えたときは、アプリを公開し直してください" },
        { status: 403 }
      );
    }

    const secretConfig = await getAppSecretConfig(appId, secretName);
    if (!secretConfig) {
      return NextResponse.json({ error: "シークレットが見つかりません" }, { status: 404 });
    }

    // 持ち主の APIキーの使いすぎ（料金）を防ぐ：同じ送り元から同じアプリのキーを使うのは10分に120回まで
    const secretKey = `proxy:secret:${appId}:${clientIp(request.headers)}`;
    if ((await isLimited(secretKey, 120)).limited) {
      return NextResponse.json({ error: TOO_MANY_ATTEMPTS }, { status: 429 });
    }
    await countHit(secretKey, 10 * 60);

    const applied = applySecretToRequest(fetchUrl, headers, secretConfig);
    fetchUrl = applied.url;
    headers = applied.headers;
    if (secretConfig.attach_type !== "query") extraAllowedHeaders.push(secretConfig.header_name?.trim() || "Authorization");
  }

  try {
    const result = await proxyExternalFetch({
      url: fetchUrl,
      method: body.method,
      headers,
      body: body.body ?? null,
      // APIキーを付けたときは、ほかの送り先への転送にはついていかない（キーが別のサーバーに渡らないように）
      followRedirects: !secretName,
      extraAllowedHeaders,
    });
    return NextResponse.json(result);
  } catch (err) {
    const raw = err instanceof Error ? err.message : "外部APIへの接続に失敗しました";
    const timedOut =
      raw.includes("タイムアウト") ||
      raw.toLowerCase().includes("abort");
    const message = timedOut
      ? "外部APIの応答がタイムアウトしました。AIの処理に時間がかかっている可能性があります。"
      : raw;
    return NextResponse.json({ error: message }, { status: timedOut ? 504 : 400 });
  }
}
