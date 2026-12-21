/*
  ================================================================
  ゲストの記録の引き継ぎのページ（/__migrate。2026-12-21。docs/spec/23-path-migration.md の 4章・PM-4）
  ================================================================
  基本情報・情報Ⅰ・生物は、ログインしないで解いた人（ゲスト）の記録を、ブラウザの保存場所（localStorage）に置いています。
  localStorage は住所（オリジン）ごとに分かれているので、サイトを https://fe.study-shiken.com から
  https://study-shiken.com/fe へ移すと、古い住所の記録が新しい住所から見えなくなります。

  そこで、古い住所の /__migrate だけは 301 にせず、この小さなページを 200 で返します。
  新しい住所のページが、見えない枠（iframe）でこのページを開くと、このページのスクリプトが
    1. 古い住所の localStorage から、そのサイトの記録の鍵（下の MIGRATE_PREFIXES の頭で始まるもの）だけを集め、
    2. postMessage で、親のページ（https://study-shiken.com）にだけ送ります。
  受け取る側は packages/ui/src/guest-migration.ts（送り主・形を確かめて、まだない鍵だけを書く）。

  ■ 安全のための決まり
    - postMessage の送り先（targetOrigin）は "https://study-shiken.com" とぴったり書く。"*" にすると、
      このページをどこかのサイトが枠で開いたときに、記録をそのサイトへ渡してしまうため。
    - Content-Security-Policy の frame-ancestors で、このページを枠で開いてよいのを https://study-shiken.com だけにする。
    - Cache-Control: no-store … 記録は人ごとのものではないが（ページの中身は同じ）、古い版がどこかに残らないよう、取っておかせない。
    - 集めるのは決まった頭の鍵だけ。表示の設定（ss-view など）や、ほかのものには触らない。読むだけで、消さない。

  ■ いつ外すか
    計画書の PM-6（半年ほどあと）で、このページと、新しい住所の側の部品（GuestDataMigration）を外します。
*/

/** 記録を受け取ってよい、ただ1つの親（新しい住所の入口のサイト） */
export const PARENT_ORIGIN = "https://study-shiken.com";

/** 引き継ぎのページの道（packages/ui/src/guest-migration.ts の MIGRATE_PATH と同じ） */
export const MIGRATE_PATH = "/__migrate";

/** 送る知らせの種類（packages/ui/src/guest-migration.ts の MIGRATE_MESSAGE_TYPE と同じ） */
export const MIGRATE_MESSAGE_TYPE = "ss-migrate";

/**
 * 古い住所 → そのサイトの記録の鍵の頭（packages/ui/src/guest-migration.ts の MIGRATE_PREFIXES と同じ中身）。
 * この Worker は packages を読み込まない小さな作りなので、同じ値をここにも書いています。変えるときは両方を直す。
 *   fe    … "kamokub:exam-date"・"kamokub:exam-session"・"kamokub:last-result:…"・"kamokub:playground:source" など
 *   joho1 … "joho1.guest-records.v1"・"joho1.word-progress.v1"・"joho1.single-record.v1"
 *   bio   … "study-shiken-bio-history-v1"・"study-shiken-bio-words-v1"・"study-shiken-bio-single-v1"
 */
export const MIGRATE_PREFIXES: Readonly<Record<string, string>> = {
  "fe.study-shiken.com": "kamokub:",
  "joho1.study-shiken.com": "joho1.",
  "bio.study-shiken.com": "study-shiken-bio-",
};

/**
 * 記録を集めて親へ送るスクリプト（ページの <script> の中身）。
 * 古いブラウザでも動くよう、var と function だけで書いています。
 * localStorage が読めないとき（catch）は、何も送らずに終わります。「記録なし」と送らないためです。
 * 送らなければ、新しい住所の側は時間切れであきらめ、済みの印を付けないので、次に開いたときにまた試せます。
 *
 * @param prefix 集める鍵の頭（例："kamokub:"）
 * @returns スクリプトの文字
 */
export function migrateScript(prefix: string): string {
  // JSON.stringify で、値を JavaScript の文字として安全に埋め込む（" や \ があっても壊れない）
  return `(function(){
var prefix=${JSON.stringify(prefix)};
var items={};
try{
  var store=window.localStorage;
  for(var i=0;i<store.length;i++){
    var key=store.key(i);
    if(key!==null&&key.indexOf(prefix)===0){var value=store.getItem(key);if(value!==null)items[key]=value;}
  }
}catch(e){return;}
if(window.parent&&window.parent!==window){
  window.parent.postMessage({type:${JSON.stringify(MIGRATE_MESSAGE_TYPE)},items:items},${JSON.stringify(PARENT_ORIGIN)});
}
})();`;
}

/**
 * 引き継ぎのページの応答を作る。引き継ぐサイトの古い住所でなければ null。
 *
 * @param url 届いたリクエストの URL
 * @returns 200 の HTML の応答か null
 */
export function migrateResponse(url: URL): Response | null {
  if (url.pathname !== MIGRATE_PATH) return null;
  const prefix = MIGRATE_PREFIXES[url.hostname];
  if (prefix === undefined) return null;
  const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>記録の引き継ぎ</title></head><body><script>${migrateScript(prefix)}</script></body></html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      /*
        default-src 'none' … 画像・通信・ほかのファイルを読み込ませない
        script-src 'unsafe-inline' … このページに直接書いたスクリプトだけを動かす（よそのファイルは読めない）。
          ページの中身は決まった文字で、外から入る値はないので、書きかえられる心配はない
        frame-ancestors … このページを枠で開いてよいのは、新しい住所の入口のサイトだけ
      */
      "content-security-policy": `default-src 'none'; script-src 'unsafe-inline'; frame-ancestors ${PARENT_ORIGIN}`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      // 検索エンジンに載せない（ページの meta と同じ意味を、ヘッダーでも伝える）
      "x-robots-tag": "noindex",
    },
  });
}
