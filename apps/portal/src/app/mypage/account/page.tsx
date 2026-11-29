/*
  ================================================================
  /mypage/account：アカウントの設定（パスワード・登録メールアドレスの変更）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  入口のマイページ（/mypage）と、基本情報・AWS AI のマイページからリンクします。
  アカウントは3つのサイトで共通（同じ Cognito）なので、設定の画面はこの1か所だけに置きます。

  このファイルは「サーバーコンポーネント」で、ページの題名（metadata）と見出しだけを受け持ちます。
  中身（今のメールアドレス・変更の欄）は本人ごとに違うので、ブラウザ側の部品 AccountSettings が読みます
  （CLAUDE.md の Next.js 16 の注意：利用者ごとのデータは "use cache" の中で読まない）。

  検索から来てもだれの役にも立たないので、検索に出さず（noindex）、sitemap.xml にも載せません。
*/

import type { Metadata } from "next";

import { AccountSettings } from "@/components/account/AccountSettings";
import { PageHeader } from "@/components/ui/Card";
import { privatePage } from "@/lib/seo";

// 検索に出さない（noindex。src/lib/seo.ts の privatePage）
export const metadata: Metadata = privatePage(
  "アカウントの設定",
  "スタディしけんのアカウントの設定です。パスワードと登録メールアドレスを変えられます。",
);

/**
 * アカウントの設定のページ。
 *
 * @returns 見出しと、ブラウザ側の部品 AccountSettings
 */
export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="アカウントの設定"
        description="パスワードと登録メールアドレスを変えられます。基本情報 科目B・AWS AI プラクティショナーと共通のアカウントです。"
      />
      <AccountSettings />
    </main>
  );
}
