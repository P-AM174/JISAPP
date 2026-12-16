/**
 * アプリのコードに URL として書かれている送り先（ホスト名）を集める。
 * 「https://api.example.com/...」「//api.example.com/...」の形だけを数える。
 * （文字が含まれているかだけで決めると、コメントや文の中に「evil.com」と書くだけで送り先として通ってしまうため）
 */
export function hostsInCode(code: string): Set<string> {
  const hosts = new Set<string>();
  const re = /(?:https?:)?\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)(?::\d+)?(?=[\/?#'"`\s)\]]|$)/gi;
  for (const m of code.matchAll(re)) {
    hosts.add(m[1].toLowerCase().replace(/\.$/, ""));
  }
  return hosts;
}

/** 送り先が、アプリのコードに URL として書かれているホストと完全に同じか */
export function hostWrittenInCode(code: string, host: string): boolean {
  const target = host.toLowerCase().replace(/\.$/, "");
  return !!target && hostsInCode(code).has(target);
}
