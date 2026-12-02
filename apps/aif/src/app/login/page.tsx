/*
  ================================================================
  /login：ログイン・新規登録・パスワード再設定
  ================================================================
  画面の中身は、3つのアプリで共通のログイン画面 AuthScreen（packages/ui/src/AuthScreen.tsx）を出す
  ブラウザ側の部品（LoginScreen）にあります（Cloudflare 移行の CF-6 で、Amplify UI の Authenticator から置きかえた）。
  ログインのあとに戻る先（?next=…）を読むので、<Suspense> で囲んでいます（URL の検索部分はアクセスされるまで分からない値のため）。

  ログインは、スタディしけんの3つのサイトで共通のアカウントです（docs/spec/10-multi-exam.md 2-3）。
  基本情報のアプリ（apps/fe）にも同じ形のページがあります。片方を直すときは、もう片方も同じように直してください。
*/

import { Suspense } from "react";

import { LoginScreen } from "./LoginScreen";
import { PageHeader } from "@/components/ui/Card";

// ログイン画面は検索から来ても役に立たないので、検索に出さない（index: false）
export const metadata = { title: "ログイン", robots: { index: false, follow: false } };

/** ログイン画面（見出しと、ブラウザ側の部品 LoginScreen を並べる） */
export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      {/* 画面の一番上の見出し（h1）と説明は、どの画面も共通の部品 PageHeader で出す（docs/design/guidelines.md） */}
      <PageHeader
        title="ログイン・新規登録"
        description="登録すると、解いた結果が保存され、マイページで成績や苦手な分野を振り返れます。基本情報 科目B のアカウントをお持ちの方は、同じメールアドレスとパスワードでログインできます。登録は無料です。"
      />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <LoginScreen />
      </Suspense>
    </main>
  );
}
