/*
  ================================================================
  /login：ログイン・新規登録・パスワード再設定
  ================================================================
  画面の中身は、ブラウザ側の部品（LoginScreen）にあります。LoginScreen は、3つのアプリで共通のログイン画面
  （packages/ui/src/AuthScreen.tsx。API のログインのしくみを呼ぶ）を出し、ログインが終わったら戻り先へ移動します。
  ログインのあとに戻る先（?next=…）を読むので、<Suspense> で囲んでいます（URL の検索部分はアクセスされるまで分からない値のため）。
*/

import { Suspense } from "react";

import { LoginScreen } from "./LoginScreen";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// ログイン画面は検索から来ても役に立たないので、検索に出さない（src/lib/seo.ts）
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata = privatePage("ログイン", "基本情報技術者試験 科目Bの無料模試サイトのログイン・新規登録の画面です。登録すると、すべての回と1問ずつモードが使えます。");

/** ログイン画面（見出しと、ブラウザ側の部品 LoginScreen を並べる） */
export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      {/* 画面の一番上の見出し（h1）と説明は、どの画面も共通の部品 PageHeader で出す（docs/design/guidelines.md） */}
      <PageHeader
        title="ログイン・新規登録"
        description="登録すると、解いた結果が保存され、マイページで成績や間違えた問題を振り返れます。メールアドレスとパスワードだけで、無料で登録できます。"
      />
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        <LoginScreen />
      </Suspense>
    </main>
  );
}
