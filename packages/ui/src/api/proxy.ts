/*
  ================================================================
  画面の Worker から API の Worker へ、リクエストを取り次ぐ（Cloudflare 移行の CF-6。サーバー側だけで使う）
  ================================================================
  ブラウザは、いま開いているサイトの /api/… を呼びます（例：https://fe.study-shiken.com/api/v1/getSet）。
  各アプリの src/app/api/[...path]/route.ts がこの関数を呼び、API の Worker（apps/api）へ取り次ぎます。

    /api/v1/<操作の名前>  → API の /v1/<操作の名前>（POST だけ）
    /api/auth/<入口>      → API の /auth/<入口>（ログインのしくみ。GET と POST）

  ■ なぜ、ブラウザから API を直接呼ばないのか
    API の Worker は、インターネットに口を開けていません（apps/api/cloudflare.config.ts の workersDev: false）。
    画面の Worker からだけ、Service Binding（Worker どうしを、インターネットを通さずに直接つなぐしくみ。env.API）で呼べます。
    また、ブラウザから見ると「同じサイト」への通信なので、ログインの印（cookie）がそのまま送られ、
    ほかのサイトへの通信の決まり（CORS）を考えずに済みます。

  ■ 手元の開発（next dev）
    Service Binding は Cloudflare の上でしか使えないので、手元では API_ORIGIN（既定は http://localhost:8787。
    apps/api で npm run dev ＝ cf dev を動かしておく）へ、ふつうの通信で取り次ぎます。
    本番（NODE_ENV=production）では env.API だけを使い、見つからないときは取り次がずにエラーにします
    （設定の誤りで、思わぬ先へログインの印を送らないため）。

  ■ セキュリティ
    - 取り次ぐ道は上の2つだけです。ほかの道（/api/ の下の知らない名前）は 404 にします。
    - 取り次ぐ見出し（ヘッダー）は、決まったものだけにします（cookie・content-type・origin など）。
      ブラウザから届いた見出しをそのまま渡すと、API が信じる見出し（送り元の IP など）を書き換えて送れてしまうためです。
      送り元の IP（cf-connecting-ip）は、Cloudflare が付けたものだけを渡します（ログインの回数の制限に使う）。
    - 本文の大きさは API の側でも確かめます（apps/api/src/lib/request.ts）。
*/

import { stripBasePath } from "../base-path";

/** 取り次ぐ見出しの一覧（小文字） */
const FORWARD_HEADERS = ["cookie", "content-type", "origin", "user-agent", "accept", "accept-language", "cf-connecting-ip"];

/** API の Worker を呼ぶ口（Service Binding）の形 */
type Fetcher = { fetch: (request: Request) => Promise<Response> };

/**
 * ブラウザから届いた道（/api/…）を、API の道に直す。取り次がない道なら null。
 *
 * @param pathname リクエストの道（例："/api/v1/getSet"）
 * @param method HTTP のメソッド（GET・POST など）
 * @returns API の道（例："/v1/getSet"）か null
 */
export function apiPathFor(pathname: string, method: string): string | null {
  // 操作：/api/v1/<英数字の名前> を POST で
  const op = /^\/api\/v1\/([A-Za-z0-9]+)$/.exec(pathname);
  if (op) return method === "POST" ? `/v1/${op[1]}` : null;
  // ログインのしくみ：/api/auth/<英数字・ハイフン・スラッシュ> を GET か POST で
  const auth = /^\/api\/auth\/([A-Za-z0-9\-/]+)$/.exec(pathname);
  if (auth && !auth[1].includes("..") && (method === "GET" || method === "POST")) return `/auth/${auth[1]}`;
  return null;
}

/**
 * API の Worker を呼ぶ口を探す。Cloudflare の上なら env.API、手元の開発なら API_ORIGIN への通信。
 *
 * @returns 呼ぶ口。見つからなければ null
 */
export async function apiFetcher(): Promise<Fetcher | null> {
  /*
    手元の開発（next dev。NODE_ENV が production でない）では、getCloudflareContext を呼ばずに、すぐ API_ORIGIN へ取り次ぐ。
    next dev の中で getCloudflareContext を呼ぶと、OpenNext が wrangler でこのアプリの wrangler.jsonc を読み、
    「study-shiken-api という Worker への口」を作ってしまう。手元の API は cf dev（Vite）で動いていて wrangler の名簿に載らないので、
    その口からは見つからず、すべての呼び出しが 503 になったため（2026-12-02）
  */
  if (process.env.NODE_ENV !== "production") {
    const origin = process.env.API_ORIGIN ?? "http://localhost:8787";
    return { fetch: (request) => fetch(new Request(origin + new URL(request.url).pathname + new URL(request.url).search, request)) };
  }
  try {
    /*
      getCloudflareContext ＝ OpenNext（Next.js を Workers で動かす道具）が用意する、env などを取り出す関数。
      Cloudflare の外（next dev など）では例外になるので、そのときは下の手元の開発の口を使う。
      import を関数の中に書くのは、OpenNext を入れていないアプリ（まだ Workers に載せていないもの）でも、このファイルを読めるようにするため
    */
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const api = (env as { API?: Fetcher }).API;
    if (api) return api;
  } catch {
    // Cloudflare の外。下へ
  }
  return null;
}

/**
 * ブラウザからのリクエストを API の Worker へ取り次ぎ、API の応答（ログインの印の Set-Cookie を含む）をそのまま返す。
 * 各アプリの src/app/api/[...path]/route.ts の GET・POST から呼ぶ。
 *
 * @param request ブラウザから届いたリクエスト
 * @returns API の応答
 */
export async function proxyToApi(request: Request): Promise<Response> {
  const url = new URL(request.url);
  /*
    住所の頭（basePath。例："/clf"）が付いた道（/clf/api/v1/getSet）で届くので、頭を外してから見分ける（base-path.ts）。
    頭のないアプリ（入口など）では、そのまま
  */
  const path = apiPathFor(stripBasePath(url.pathname), request.method);
  if (!path) return Response.json({ error: "その操作はありません" }, { status: 404 });

  const api = await apiFetcher();
  if (!api) {
    console.error("API の Worker につなぐ口（Service Binding の API）が設定されていません");
    return Response.json({ error: "サーバーで問題が起きました。時間をおいてもう一度お試しください" }, { status: 502 });
  }

  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const body = request.method === "POST" ? await request.arrayBuffer() : undefined;
  // 取り次ぎ先の URL の「場所」の部分は、Service Binding では使われない（道と問い合わせの部分だけが意味を持つ）
  const target = new Request(`https://api.internal${path}${url.search}`, { method: request.method, headers, body });
  const res = await api.fetch(target);

  /*
    応答は、そのまま返す。ただし、手元の開発（API_ORIGIN への通信）では fetch が中身の圧縮をほどいているのに、
    content-encoding の見出しが残ることがあるので、その見出しは外す（ブラウザが2回ほどこうとして壊れるため）
  */
  const out = new Headers(res.headers);
  out.delete("content-encoding");
  out.delete("content-length");
  return new Response(res.body, { status: res.status, headers: out });
}
