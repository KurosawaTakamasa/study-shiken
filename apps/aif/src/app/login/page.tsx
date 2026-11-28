/*
  ================================================================
  /login：ログイン・新規登録・パスワード再設定
  ================================================================
  画面の中身は、Amplify UI の Authenticator（ログインの画面一式を用意してくれる部品）を使う
  ブラウザ側の部品（LoginScreen）にあります。ログインのあとに戻る先（?next=…）を読むので、
  <Suspense> で囲んでいます（URL の検索部分はアクセスされるまで分からない値のため）。

  ■ 基本情報のアプリ（apps/fe）からのコピー（2026-11-29 MX-7 後半）
    AWS AI のアプリも、基本情報と同じ Cognito のアカウントでログインします（docs/spec/10-multi-exam.md 2-3）。
    このファイルは apps/fe の同じ名前のファイルをコピーして、AWS AI 用に少しだけ直したものです。
    共通の部品（packages/）にまとめると、基本情報の画面にも手が入るため、今回はコピーにしました。
    片方を直すときは、もう片方も同じように直してください（まとめるかどうかは、あとで決める）。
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
