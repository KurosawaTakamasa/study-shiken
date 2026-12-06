/*
  ================================================================
  ログインのあとの戻り先（?next=）を、安全なものだけにする（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン画面（src/app/login/LoginScreen.tsx）は、ログインが終わると ?next= に書かれた画面へ移動します。
  ここに外のサイトの URL を書けてしまうと、「study-shiken.com のログイン画面」のリンクを使って、
  ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）ができてしまいます。
  そこで、このサイトの中のパス（"/" で始まるもの）だけを受け付けます。

  ■ 受け付けないもの
    "https://…"     … 外のサイトの URL
    "//evil.com"    … "//" で始まると、ブラウザは「同じ通信のしかた（https）で、別のサイトへ」と読む
    "/\evil.com"    … ブラウザは URL の中の「\」を「/」と同じに読むので、"//evil.com" と同じ意味になる
    "/<タブ>/evil.com" … ブラウザは URL の中のタブ・改行を取り除いて読むので、"//evil.com" になる

  ■ 中身は共通の safeNextPath（Cloudflare 移行の CF-6）
    3つのアプリで同じ決まりにするため、packages/ui/src/auth-screen-logic.ts の safeNextPath を使います。
    以前のこのファイルの決まりは、タブ・改行を確かめていなかったので、"/<タブ>/evil.com" を通してしまう穴がありました。
  （純粋な関数にして、単体テスト safe-next.test.ts で確かめています。）
*/

import { safeNextPath } from "@study-shiken/ui/auth-screen-logic";

/** 戻り先がないとき・使えないときに移動する画面 */
export const DEFAULT_NEXT = "/mypage";

/*
  ■ ほかのサイトへ戻ってよいのは、決めたサイトだけ（G-6。2026-12-06）
    情報Ⅰ・生物のサイトには、ログインの画面がありません。「アカウントに保存（任意）」の欄（packages/ui/src/AccountSyncPanel.tsx）から
    この入口のログインへ来て、ログインのあとは元のサイトの記録のページへ戻ります。
    そのため、次の一覧にあるサイト（URL の「https://〜.study-shiken.com」の部分〈オリジン〉が、ぴったり同じもの）だけは、
    外のサイトの URL でも戻り先として受け付けます。一覧は、ここにぴったり書いたものだけです
    （「study-shiken.com で終わるもの」のような決め方にすると、よく似た名前のサイトを通してしまうおそれがあるため）。
    手元の開発（next dev）では、手元のサイト（localhost の 3003・3004 番）も受け付けます。本番のビルドには入りません。
    dev（workers.dev）のサイトは入れていません。workers.dev のサイトどうしはログインの印（cookie）を共有できず、戻っても
    ログインしていない形になるためです（apps/api/cloudflare.config.ts の COOKIE_DOMAIN の説明）。
*/

/** 本番で、戻り先として受け付けるほかのサイト（オリジン） */
export const CROSS_SITE_ORIGINS = ["https://joho1.study-shiken.com", "https://bio.study-shiken.com"] as const;

/** 手元の開発で、戻り先として受け付けるほかのサイト（情報Ⅰ・生物の next dev。各アプリの package.json の dev の番号） */
const LOCAL_ORIGINS = ["http://localhost:3003", "http://localhost:3004"] as const;

/** 今の動かし方で受け付けるほかのサイト（本番のビルドでは CROSS_SITE_ORIGINS だけ） */
function defaultAllowedOrigins(): readonly string[] {
  return process.env.NODE_ENV === "production" ? CROSS_SITE_ORIGINS : [...CROSS_SITE_ORIGINS, ...LOCAL_ORIGINS];
}

/**
 * 戻り先として使ってよい URL か確かめ、使ってよければそのまま、だめなら /mypage を返す。
 *
 * @param next ?next= の値（なければ null）
 * @param allowedOrigins 戻ってよいほかのサイト（省略なら上の一覧。単体テストで差しかえる）
 * @returns 移動してよいパス（このサイトの中の画面）か、決めたほかのサイトの URL（"https://" で始まる）
 */
export function safeNext(next: string | null, allowedOrigins: readonly string[] = defaultAllowedOrigins()): string {
  if (next && /^https?:\/\//.test(next)) return safeCrossSiteUrl(next, allowedOrigins) ?? DEFAULT_NEXT;
  return safeNextPath(next, DEFAULT_NEXT);
}

/**
 * ほかのサイトの URL が、戻ってよいサイトのものか確かめる。
 *
 * @param next "http://"・"https://" で始まる値
 * @param allowedOrigins 戻ってよいサイト
 * @returns 使ってよければ、ブラウザが読むのと同じ形に整えた URL。だめなら null
 */
function safeCrossSiteUrl(next: string, allowedOrigins: readonly string[]): string | null {
  // 制御文字（タブ・改行など）と「\」は、ブラウザが読みかえて別のサイトになることがあるので、どこにあっても受け付けない（safeNextPath と同じ）
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;
  let url: URL;
  try {
    url = new URL(next);
  } catch {
    return null;
  }
  // 「https://joho1.study-shiken.com@evil.example/」のような書き方は、URL の決まりでは evil.example のサイトになる。
  // new URL で読んだあとのオリジンで比べるので、こうした値は一覧に合わず断られる。名前・パスワードの入った URL も断る
  if (url.username || url.password) return null;
  if (!allowedOrigins.includes(url.origin)) return null;
  return url.href;
}
