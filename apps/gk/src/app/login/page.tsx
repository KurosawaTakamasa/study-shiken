/*
  ログイン・新規登録（/login）。アカウントは基本情報・AWS AI などと共通（ログインのしくみは API の Worker）。
  中身は共有の部品（packages/cert-ui/src/pages/Simple.tsx の LoginPageBody）。検索に載せない。
*/

import { LoginPageBody } from "@study-shiken/cert-ui/pages/Simple";

import { SITE } from "@/lib/site";

export const metadata = { title: "ログイン", robots: { index: false, follow: false } };

/** ログイン画面 */
export default function LoginPage() {
  return <LoginPageBody site={SITE} />;
}
