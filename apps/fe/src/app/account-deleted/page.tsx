/*
  ================================================================
  /account-deleted：退会が終わったあとの画面（M6）
  ================================================================
  退会の手続き（/mypage/delete）が成功したあと、ここへ移動します（履歴を置き換える replace で移動）。
  アカウントはもう消えていて、ログアウトも済んでいるので、だれが見ても同じ内容の「静的なページ」です。
  静的なページ ＝ ビルドのときに HTML を作っておき、毎回同じものを返すページ。
  人によって表示を変える必要がないので、"use client" も、ログイン状態の読み込みも使いません。

  この URL はだれでも開けますが、表示するのはお礼とリンクだけで、何も消したり変えたりしません。
  （本当に退会したかどうかは、この画面ではなくサーバーの処理で決まる）
*/

import type { Metadata } from "next";

import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { SITE_NAME } from "@/lib/brand";
import { privatePage } from "@/lib/seo";

/*
  ブラウザのタブに「退会しました｜スタディしけん｜…」と出る（layout.tsx の template）。
  robots の index: false ＝ 検索サイトの検索結果に出さないための設定（出ても役に立たないページのため）。
*/
// 説明（description）もページごとに書く（2026-11-29 SEO の点検。書かないとトップページの説明が付くため。src/lib/seo.ts の privatePage）
export const metadata: Metadata = privatePage("退会しました", "アカウントと学習の記録を削除しました。ご利用ありがとうございました。");

/** 退会が終わったあとの画面（受け取る値はない） */
export default function AccountDeletedPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageHeader title="退会しました" description="アカウントと学習の記録を削除しました。" />
      <p className="mb-6">
        これまで{SITE_NAME}を使っていただき、ありがとうございました。試験の合格を応援しています。
      </p>
      {/* 行き止まりにならないよう、トップページへのリンクを置く */}
      <LinkButton href="/">トップページへ</LinkButton>
    </main>
  );
}
