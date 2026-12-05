/*
  ================================================================
  /mypage/account：アカウントの設定（パスワード・登録メールアドレスの変更）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  入口のマイページ（/mypage）と、基本情報・AWS AI のマイページからリンクします。
  アカウントは3つのサイトで共通（同じログインのしくみ）なので、設定の画面はこの1か所だけに置きます。

  このファイルは「サーバーコンポーネント」で、ページの題名（metadata）と見出しだけを受け持ちます。
  中身（今のメールアドレス・変更の欄）は本人ごとに違うので、ブラウザ側の部品 AccountSettings が読みます
  （CLAUDE.md の Next.js 16 の注意：利用者ごとのデータは "use cache" の中で読まない）。

  検索から来てもだれの役にも立たないので、検索に出さず（noindex）、sitemap.xml にも載せません。
*/

import type { Metadata } from "next";

import { DisplaySwitcher } from "@study-shiken/ui/DisplaySwitcher";
import { TitleBar } from "@study-shiken/ui/MobileParts";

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
    <main className="mx-auto w-full max-w-3xl px-4 py-8 mob:pt-2">
      {/* スマホ・タブレットの見た目のときだけの、上に残る題の帯（左の「＜」でマイページへ。packages/ui/src/MobileParts.tsx の TitleBar） */}
      <TitleBar title="アカウントの設定" backHref="/mypage" backLabel="マイページに戻る" />
      {/* 見出し（h1）。スマホ・タブレットの見た目では、上の帯に題を出すので、見た目は隠して読み上げだけに残す */}
      <div className="mob:sr-only">
        <PageHeader
          title="アカウントの設定"
          description="パスワードと登録メールアドレスを変えられます。基本情報 科目B・AWS 認定の各サイトと共通のアカウントです。"
        />
      </div>
      <AccountSettings />
      {/*
        表示の設定（「表示：スマートフォン｜PC」と色。フッターの切り替えと同じ値を、その端末に覚える。2026-12-06）。
        ログインしていなくても使えるので、AccountSettings の外に置く。
        id="display" ＝ マイページや各試験のマイページの「表示の設定」から、ここへ移るための目印。
      */}
      <section id="display" aria-labelledby="display-title" className="mt-6 scroll-mt-16 overflow-hidden rounded-2xl border border-line/70 bg-paper">
        <h2 id="display-title" className="bg-bg px-4 py-2 text-xs font-bold tracking-wide text-sub">
          表示の設定
        </h2>
        <div className="p-4">
          <DisplaySwitcher variant="settings" />
        </div>
      </section>
    </main>
  );
}
