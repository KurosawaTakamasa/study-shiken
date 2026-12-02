/*
  ================================================================
  /login：ログイン・新規登録・パスワード再設定
  ================================================================
  画面の中身は、3つのアプリで共通のログインの画面 AuthScreen（packages/ui/src/AuthScreen.tsx）を使う
  ブラウザ側の部品（LoginScreen）にあります。ログインのあとに戻る先（?next=…）を読むので、
  <Suspense> で囲んでいます（URL の検索部分はアクセスされるまで分からない値のため）。

  ■ ログインのしくみ（Cloudflare 移行の CF-6）
    入口のサイトも、基本情報・AWS 認定と同じアカウントでログインします。
    以前は Amplify UI の Authenticator（Cognito）でしたが、今は API の Worker のログインのしくみ（Better Auth）を、
    このサイトの /api/auth/… から呼びます（src/app/api/[...path]/route.ts が API へ取り次ぐ）。
*/

import { Suspense } from "react";

import { LoginScreen } from "./LoginScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// ログイン画面は検索から来ても役に立たないので、検索に出さない（noindex。src/lib/seo.ts の privatePage）
export const metadata = privatePage(
  "ログイン",
  "スタディしけんのログイン・新規登録のページです。基本情報 科目B・AWS AI プラクティショナーで共通のアカウントで、登録は無料です。",
);

/** ログイン画面（見出しと、ブラウザ側の部品 LoginScreen を並べる） */
export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      {/* 画面の一番上の見出し（h1）と説明は、どの画面も共通の部品 PageHeader で出す（docs/design/guidelines.md） */}
      <PageHeader
        title="ログイン・新規登録"
        description="基本情報 科目B・AWS AI プラクティショナーで共通のアカウントです。ログインすると、マイページで試験ごとの学習の状況（正答率・苦手な分野・合格の目安まで）をまとめて見られます。登録は無料です。"
      />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <LoginScreen />
      </Suspense>
    </main>
  );
}
