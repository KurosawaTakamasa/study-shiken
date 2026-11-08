/*
  ================================================================
  /login：ログイン・新規登録・パスワード再設定
  ================================================================
  画面の中身は、Amplify UI の Authenticator（ログインの画面一式を用意してくれる部品）を使う
  ブラウザ側の部品（LoginScreen）にあります。ログインのあとに戻る先（?next=…）を読むので、
  <Suspense> で囲んでいます（URL の検索部分はアクセスされるまで分からない値のため）。
*/

import { Suspense } from "react";

import { LoginScreen } from "./LoginScreen";

export const metadata = { title: "ログイン" };

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="mb-2 text-2xl font-bold text-navy">ログイン・新規登録</h1>
      <p className="mb-6 text-sm text-sub">
        ログインすると、解答の途中保存と結果の記録ができます。メールアドレスとパスワードで登録できます。
      </p>
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <LoginScreen />
      </Suspense>
    </main>
  );
}
