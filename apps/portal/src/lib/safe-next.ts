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
    そのため、次の一覧にあるサイトだけは、外のサイトの形（"https://…" で始まる URL）でも戻り先として受け付けます。
    一覧は、ここにぴったり書いたものだけです（「study-shiken.com で終わるもの」のような決め方にすると、よく似た名前のサイトを
    通してしまうおそれがあるため）。

  ■ 2026-12-21（PM-4。docs/spec/23-path-migration.md）に、サイトの決め方を「オリジン」から「オリジン＋住所の頭」に変えた
    情報Ⅰ・生物のサイトは、joho1.study-shiken.com・bio.study-shiken.com から、入口の下の study-shiken.com/joho1・/bio へ移りました。
    入口と同じオリジン（https://study-shiken.com）なので、オリジンだけで比べると、入口のどの画面も「ほかのサイト」として通ってしまいます。
    そこで、オリジンがぴったり同じで、道が住所の頭（/joho1）そのものか、頭＋「/」で始まるもの（/joho1/record）だけを受け付けます
    （"/joho1x" のような、頭の続きに字があるものは別の道なので断る）。
    同じオリジンでも、情報Ⅰ・生物は入口とは別の Worker（別の Next.js のアプリ）です。戻るときは、Next.js の router ではなく、
    ブラウザの移動（location.replace）でページを読み直す必要があります。そのため、戻り先は "https://…" の形のまま返し、
    ログイン画面（src/app/login/LoginScreen.tsx）は "https://…" のときにブラウザの移動を使います。
    手元の開発（next dev）では、手元のサイト（localhost の 3003・3004 番の /joho1・/bio）も受け付けます。本番のビルドには入りません。
    dev（workers.dev）のサイトは入れていません。workers.dev のサイトどうしはログインの印（cookie）を共有できず、戻っても
    ログインしていない形になるためです（apps/api/cloudflare.config.ts の COOKIE_DOMAIN の説明）。
*/

/** 本番で、戻り先として受け付けるほかのサイト（オリジン＋住所の頭。最後に / を付けない） */
export const CROSS_SITE_BASES = ["https://study-shiken.com/joho1", "https://study-shiken.com/bio"] as const;

/** 手元の開発で、戻り先として受け付けるほかのサイト（情報Ⅰ・生物の next dev。各アプリの package.json の dev の番号と住所の頭） */
const LOCAL_BASES = ["http://localhost:3003/joho1", "http://localhost:3004/bio"] as const;

/** 今の動かし方で受け付けるほかのサイト（本番のビルドでは CROSS_SITE_BASES だけ） */
function defaultAllowedBases(): readonly string[] {
  return process.env.NODE_ENV === "production" ? CROSS_SITE_BASES : [...CROSS_SITE_BASES, ...LOCAL_BASES];
}

/**
 * 戻り先として使ってよい URL か確かめ、使ってよければそのまま、だめなら /mypage を返す。
 *
 * @param next ?next= の値（なければ null）
 * @param allowedBases 戻ってよいほかのサイト（オリジン＋住所の頭。省略なら上の一覧。単体テストで差しかえる）
 * @returns 移動してよいパス（このサイトの中の画面）か、決めたほかのサイトの URL（"https://" で始まる）
 */
export function safeNext(next: string | null, allowedBases: readonly string[] = defaultAllowedBases()): string {
  if (next && /^https?:\/\//.test(next)) return safeCrossSiteUrl(next, allowedBases) ?? DEFAULT_NEXT;
  return safeNextPath(next, DEFAULT_NEXT);
}

/**
 * ほかのサイトの URL が、戻ってよいサイトのものか確かめる。
 *
 * @param next "http://"・"https://" で始まる値
 * @param allowedBases 戻ってよいサイト（オリジン＋住所の頭）
 * @returns 使ってよければ、ブラウザが読むのと同じ形に整えた URL。だめなら null
 */
function safeCrossSiteUrl(next: string, allowedBases: readonly string[]): string | null {
  // 制御文字（タブ・改行など）と「\」は、ブラウザが読みかえて別のサイトになることがあるので、どこにあっても受け付けない（safeNextPath と同じ）
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;
  let url: URL;
  try {
    url = new URL(next);
  } catch {
    return null;
  }
  // 「https://study-shiken.com@evil.example/joho1」のような書き方は、URL の決まりでは evil.example のサイトになる。
  // new URL で読んだあとのオリジンで比べるので、こうした値は一覧に合わず断られる。名前・パスワードの入った URL も断る
  if (url.username || url.password) return null;
  /*
    オリジンがぴったり同じで、道が住所の頭そのものか、頭＋「/」で始まるものだけ。
    url.pathname は、new URL が「/joho1/../mypage」を「/mypage」に直したあとの道なので、".." で頭の外へ出る値も断られる。
  */
  const ok = allowedBases.some((base) => {
    const head = new URL(base);
    return url.origin === head.origin && (url.pathname === head.pathname || url.pathname.startsWith(`${head.pathname}/`));
  });
  return ok ? url.href : null;
}
