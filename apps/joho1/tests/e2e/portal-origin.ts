/*
  E2E（画面の通し確認）で、画面のリンクや構造化データに出るはずの「入口のサイトの URL」を決める部品。
  guest.spec.ts（フッターのリンク）と words.spec.ts（構造化データの運営者の @id）で使います。
  AWS AI のアプリの E2E（apps/aif/tests/e2e/guest.spec.ts）と同じ考え方です。
*/

/**
 * 画面に出るはずの、入口のサイトの URL を決める。
 *
 * dev の Worker に当てるとき（E2E_BASE_URL が https://study-shiken-joho1-dev.〈アカウントの workers.dev の名前〉）は、
 * dev のビルドが dev の入口（https://study-shiken-portal-dev.〈同じ名前〉）へリンクする（package.json の deploy:dev。CF-8）。
 * アカウントの workers.dev の名前は個人の名前を含むので、ここに書かず、E2E_BASE_URL から作ります。
 * ほかの形の URL に当てるときは、E2E_PORTAL_ORIGIN で入口の URL を渡せます。
 *
 * @returns 入口のサイトの URL（最後の / なし）
 */
export function expectedPortalOrigin(): string {
  if (process.env.E2E_PORTAL_ORIGIN) return process.env.E2E_PORTAL_ORIGIN;
  const base = process.env.E2E_BASE_URL;
  if (base) {
    const url = new URL(base);
    if (url.hostname.startsWith("study-shiken-joho1-dev.")) {
      return `${url.protocol}//${url.hostname.replace(/^study-shiken-joho1-dev\./, "study-shiken-portal-dev.")}`;
    }
  }
  return "https://study-shiken.com";
}
