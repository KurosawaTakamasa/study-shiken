/*
  ================================================================
  E2E で期待する「入口のサイトの URL」を決める（Cloudflare 移行の CF-8。2026-12-02。テストだけで使う）
  ================================================================
  このアプリのフッターやログイン画面には、入口のサイト（試験を選ぶページ・利用規約・プライバシーポリシー）への
  リンクがあります。リンク先は、ビルドのときの NEXT_PUBLIC_PORTAL_ORIGIN で決まる（shared/brand.ts の PORTAL_ORIGIN）ので、
  どの画面に当てるかで、期待する URL も変わります。
    - E2E_PORTAL_ORIGIN を付けたとき … その値（ほかの組み合わせで確かめたいときに使う）
    - Cloudflare の dev（E2E_BASE_URL が https://study-shiken-fe-dev.<…>.workers.dev）… dev の入口
      （https://study-shiken-portal-dev.<…>.workers.dev）。dev のビルドは、入口の URL を dev の入口にする
      （package.json の deploy:dev）。
      <…> はアカウントの workers.dev の名前です。個人の名前が入るので、リポジトリには書かず、E2E_BASE_URL から作ります。
    - それ以外（手元・本番）… https://study-shiken.com
*/

/**
 * 期待する入口のサイトの URL（末尾の / なし）を返す。
 *
 * @returns 例："https://study-shiken.com"
 */
export function expectedPortalOrigin(): string {
  if (process.env.E2E_PORTAL_ORIGIN) return process.env.E2E_PORTAL_ORIGIN;
  const base = process.env.E2E_BASE_URL;
  if (base) {
    const url = new URL(base);
    if (url.hostname.startsWith("study-shiken-fe-dev.")) {
      return `${url.protocol}//${url.hostname.replace(/^study-shiken-fe-dev\./, "study-shiken-portal-dev.")}`;
    }
  }
  return "https://study-shiken.com";
}
