/*
  ================================================================
  古い住所 → 新しい住所 を決める（純粋な関数。index.ts が使う。2026-12-20。docs/spec/23-path-migration.md）
  ================================================================
  各試験のサイトを、サブドメイン（https://clf.study-shiken.com/…）から、入口の下（https://study-shiken.com/clf/…）へ移しました。
  古い住所に来た人（検索・ブックマーク・X のシェア・ほかのサイトのリンク）を、同じページの新しい住所へ送ります。

  ■ 301 にする理由
    301 は「ずっと引っ越した」という印です。検索エンジンは、古い住所の評価を新しい住所へ引き継ぎ、
    検索結果の住所も新しいほうに入れ替えます（302 は「一時的」なので、引き継がれません）。

  ■ 新しいサブドメインを足すとき
    1. 下の SUBDOMAIN_TO_PATH に1行足す
    2. wrangler.jsonc の routes に、そのサブドメインを custom_domain で足す
    （移す試験のアプリの wrangler.jsonc からは、同じサブドメインを外しておく。1つのサブドメインは1つの Worker にしかつなげない）
*/

/** 新しい住所の場所（入口のサイト） */
export const NEW_ORIGIN = "https://study-shiken.com";

/**
 * 古いサブドメイン → 新しい住所の頭。
 * 住所の名前は、今のサブドメインと同じにする決まり（計画書の Q1）。
 */
export const SUBDOMAIN_TO_PATH: Readonly<Record<string, string>> = {
  "clf.study-shiken.com": "/clf",
  // 2026-12-21 の PM-3 で足した
  "aib.study-shiken.com": "/aib",
  "saa.study-shiken.com": "/saa",
  "sc.study-shiken.com": "/sc",
  "gkentei.study-shiken.com": "/gkentei",
  "python-jissen.study-shiken.com": "/python-jissen",
  "aif.study-shiken.com": "/aif",
  // 2026-12-21 の PM-4 で足した（ゲストの記録の引き継ぎつき。/__migrate は migrate.ts）
  "fe.study-shiken.com": "/fe",
  "joho1.study-shiken.com": "/joho1",
  "bio.study-shiken.com": "/bio",
};

/** 入口のサイト（study-shiken.com）にある、規約・ポリシーの道 */
const LEGAL_PATHS: ReadonlySet<string> = new Set(["/legal/terms", "/legal/privacy"]);

/**
 * 古い住所のリクエストを、新しい住所に直す。
 * 道（/sets/clf-mock-01）と問い合わせ（?from=x）は、そのまま引き継ぐ。
 *
 * @param url 古い住所のリクエストの URL
 * @returns 新しい住所（知らないホストなら null）
 */
export function newLocationFor(url: URL): string | null {
  const head = SUBDOMAIN_TO_PATH[url.hostname];
  if (head === undefined) return null;
  /*
    基本情報の前の規約・ポリシーの住所（fe.study-shiken.com/legal/terms・/legal/privacy）は、入口のページへ直接送る。
    /fe/legal/… へ送ると、基本情報のアプリ（next.config.ts の redirects）がもう1回転送するので、2回の転送になるため（2026-12-21）。
  */
  if (url.hostname === "fe.study-shiken.com" && LEGAL_PATHS.has(url.pathname)) return `${NEW_ORIGIN}${url.pathname}${url.search}`;
  // いちばん上（"/"）は "/clf/" に。それ以外は "/clf" ＋ 道
  const path = url.pathname === "/" ? `${head}/` : `${head}${url.pathname}`;
  return `${NEW_ORIGIN}${path}${url.search}`;
}

/*
  古い住所に残っている Service Worker（sw.js）を片付ける中身。
  古い住所で前にサイトを開いた人のブラウザには、そのサイトの Service Worker が入ったままです。
  ブラウザは、ときどき sw.js を取りに来て新しい版に入れ替えます。そのとき、この中身を返すと、
    1. すぐに新しい版として動き始め（skipWaiting）、
    2. 古い住所のキャッシュをすべて消し、
    3. 自分の登録を外し（unregister）、
    4. 開いているタブを読み直させる（読み直すと、301 で新しい住所へ行く）。
  sw.js まで 301 にすると、ブラウザは Service Worker の更新に失敗して、古い版が残り続けるので、これだけは 200 で返します。
*/
export const KILL_SWITCH_SW = `self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){e.waitUntil((async function(){
var names=await caches.keys();await Promise.all(names.map(function(n){return caches.delete(n)}));
await self.registration.unregister();
var list=await self.clients.matchAll({type:"window"});list.forEach(function(c){c.navigate(c.url)});
})())});
`;
