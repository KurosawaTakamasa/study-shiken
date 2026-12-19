/*
  ================================================================
  住所の頭（basePath）を扱う小さな関数（2026-12-20。docs/spec/23-path-migration.md）
  ================================================================
  各試験のサイトを、サブドメイン（https://clf.study-shiken.com/…）から、入口の下の住所
  （https://study-shiken.com/clf/…）へ移します。そのとき Next.js の basePath（住所の頭に "/clf" を付ける設定）を使います。

  Next.js は、next/link・router・画像・/_next/ の部品には、basePath を自動で付けます。
  でも、自分で書いた fetch("/api/…") や、Service Worker の登録（"/sw.js"）、manifest の start_url などには付けません。
  そこで、この関数で頭を付けます。

  ■ 値の出どころ
    各アプリの next.config.ts で、basePath と同じ値を env.NEXT_PUBLIC_BASE_PATH に入れます。
    next.config.ts の env に書いた値は、ビルドのときにブラウザ用・サーバー用のプログラムの両方へ埋め込まれます。
    basePath を使わないアプリ（入口・まだ移していない試験）は何も書かないので、空文字（""）になり、今までと同じ動きです。

  ■ 値の決まり
    "" か、"/" で始まり "/" で終わらない文字（例："/clf"）。next.config.ts の basePath と同じ決まりです。
*/

/** このアプリの住所の頭（例："/clf"）。basePath を使わないアプリでは "" */
export const BASE_PATH: string = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

/**
 * 住所の頭の値を、決まりの形にそろえる（空・"/" は ""、最後の "/" は外す）。
 *
 * @param value 環境変数の値（ないときは undefined）
 * @returns "" か "/clf" の形
 */
export function normalizeBasePath(value: string | undefined): string {
  if (!value || value === "/") return "";
  const head = value.startsWith("/") ? value : `/${value}`;
  return head.replace(/\/+$/, "");
}

/**
 * サイトの中の道（"/" で始まる）に、住所の頭を付ける。
 * 例：BASE_PATH が "/clf" なら、"/api/v1/getSet" → "/clf/api/v1/getSet"。BASE_PATH が "" なら、そのまま。
 *
 * @param path "/" で始まる道
 * @param basePath 住所の頭（省略なら、このアプリの BASE_PATH。テストで値を変えるための引数）
 * @returns 頭を付けた道
 */
export function withBasePath(path: string, basePath: string = BASE_PATH): string {
  if (!basePath) return path;
  return path === "/" ? `${basePath}/` : `${basePath}${path}`;
}

/**
 * 道から住所の頭を外す（頭が付いていなければ、そのまま）。
 * 例：BASE_PATH が "/clf" なら、"/clf/api/v1/getSet" → "/api/v1/getSet"、"/clf" → "/"。
 * サーバーが受け取ったリクエストの道（request.url）には頭が付いているので、道で見分ける前に外すために使う。
 *
 * @param pathname リクエストの道
 * @param basePath 住所の頭（省略なら、このアプリの BASE_PATH）
 * @returns 頭を外した道（"/" で始まる）
 */
export function stripBasePath(pathname: string, basePath: string = BASE_PATH): string {
  if (!basePath) return pathname;
  if (pathname === basePath) return "/";
  return pathname.startsWith(`${basePath}/`) ? pathname.slice(basePath.length) : pathname;
}
