/*
  ================================================================
  ログインの記録（cookie）を、スタディしけんのサイトどうしで共有する（2026-11-29。docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログインすると、Amplify はログインの記録（トークン）を cookie に保存します（Amplify.configure の ssr: true）。
  cookie は、ふつうは保存したサイト（例：fe.study-shiken.com）でしか読めません。
  そこで、本番のサイト（study-shiken.com と、そのサブドメイン）では、cookie の Domain を「.study-shiken.com」にして、
  入口・基本情報・AWS AI のどのサイトでログインしても、ほかのサイトでもログインしたままになるようにします（開発者の決定）。

  ■ Domain を付けるのは study-shiken.com のときだけ
    dev（*.amplifyapp.com）や手元（localhost）では、今までどおりサイトごとの cookie にします。
    amplifyapp.com は、ほかの人のアプリも同じドメインの下にあるので、そこで Domain を広げてはいけません。

  ■ dev と本番の記録はぶつからない
    dev のサブドメイン（dev-fe.study-shiken.com など）も .study-shiken.com に入りますが、
    cookie の名前に Cognito のアプリの ID（クライアント ID）が入っていて、dev と本番では ID が違うので、混ざりません。

  ■ 前の cookie からの引っ越し
    この仕組みを入れる前にログインした人は、サイトごとの cookie（Domain なし）を持っています。
    同じ名前の cookie が2つあると、どちらが読まれるか分からないので、最初の1回だけ、
    サイトごとの cookie の値を Domain 付きの cookie に書き写し、サイトごとの cookie を消します（migrateHostOnlyCookies）。

  ■ セキュリティ
    cookie は Secure（https だけで送る）と SameSite=Lax（ほかのサイトからのフォームの送信などでは送らない）にします。
    中身は Cognito のトークンで、サーバー側（Lambda・AppSync）は毎回トークンの署名を確かめるので、
    共有しても「ログインしているかの判定はサーバーでも行う」決まり（CLAUDE.md のルール2）は変わりません。
*/

import { cognitoUserPoolsTokenProvider } from "aws-amplify/auth/cognito";
import { CookieStorage } from "aws-amplify/utils";

/** 共有する cookie の Domain（先頭の . は「このドメインとサブドメインのすべて」という意味） */
export const SHARED_COOKIE_DOMAIN = ".study-shiken.com";

/** 引っ越しが済んだことを覚えておく localStorage のキー */
const MIGRATED_KEY = "study-shiken.auth-cookie-shared.v1";

/**
 * そのサイトで、cookie の Domain をどうするかを決める（純粋な関数。単体テストあり）。
 *
 * @param hostname 開いているサイトのホスト名（window.location.hostname）
 * @returns 共有するなら ".study-shiken.com"、しないなら null
 */
export function sharedCookieDomain(hostname: string): string | null {
  const h = hostname.toLowerCase();
  return h === "study-shiken.com" || h.endsWith(".study-shiken.com") ? SHARED_COOKIE_DOMAIN : null;
}

/**
 * 前のサイトごとの cookie を、Domain 付きの cookie に書き写す（最初の1回だけ）。
 *
 * document.cookie からは Domain が見えないので、Cognito の cookie（名前が CognitoIdentityServiceProvider. で始まるもの）を
 * いったん読み、サイトごとの cookie を消してから、同じ値を Domain 付きで書き直します。
 *
 * @param domain 共有する Domain
 */
function migrateHostOnlyCookies(domain: string) {
  try {
    if (localStorage.getItem(MIGRATED_KEY)) return;
    const cookies = document.cookie.split("; ").filter((c) => c.startsWith("CognitoIdentityServiceProvider."));
    for (const c of cookies) {
      const eq = c.indexOf("=");
      const name = c.slice(0, eq);
      const value = c.slice(eq + 1);
      // Domain を付けずに過去の日付で書く ＝ サイトごとの cookie を消す
      document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      // 同じ値を Domain 付きで書く（期限は Amplify の既定に近い 365日）
      document.cookie = `${name}=${value}; Domain=${domain}; Path=/; Max-Age=${365 * 24 * 60 * 60}; Secure; SameSite=Lax`;
    }
    localStorage.setItem(MIGRATED_KEY, "1");
  } catch {
    // localStorage が使えない（プライベートブラウズなど）ときは、引っ越しをしない。ログインし直せば新しい cookie になる
  }
}

/**
 * ログインの記録の置き場所を、共有する cookie にする。Amplify.configure(outputs, { ssr: true }) のすぐあとに呼ぶ。
 * study-shiken.com 以外（dev・手元）では何もしない。
 */
export function setupSharedAuthCookie() {
  if (typeof window === "undefined") return;
  const domain = sharedCookieDomain(window.location.hostname);
  if (!domain) return;
  migrateHostOnlyCookies(domain);
  cognitoUserPoolsTokenProvider.setKeyValueStorage(
    new CookieStorage({ domain, path: "/", expires: 365, sameSite: "lax", secure: true }),
  );
}
