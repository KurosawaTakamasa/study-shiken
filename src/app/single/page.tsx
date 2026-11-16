/*
  ================================================================
  /single：1問ずつモード（と、間違えた問題の解き直し）
  ================================================================
  分野・細かい分野・難易度で絞り込み、条件に合う問題を1問ずつ解きます。1問ごとに正誤と解説が出ます。
  「間違えた問題の解き直し」も、この画面のタブで切り替えます（docs/spec/03-features.md 3章）。

  ログインした人の機能です（解いた記録を本人に結びつけるため。無料）。画面の中身はログイン状態によって変わり、
  解答のたびにサーバーとやり取りするので、すべてブラウザ側の部品（SingleScreen）で作ります。
  ログインしているかは、問題を受け取る Lambda（getQuestions など）が毎回確かめます。

  見出し（h1）と説明は、どの画面も共通の部品 PageHeader で作ります（docs/design/guidelines.md）。
*/

import { SingleScreen } from "./SingleScreen";
import { PageHeader } from "@/components/ui/Card";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/single",
  "科目B 1問ずつ演習（分野・難易度を選んで解く）",
  "基本情報技術者試験 科目Bの問題を、分野と難易度を選んで1問ずつ解けます。解答するとすぐに正誤と解説が出て、間違えた問題だけを解き直せます（無料。ログインして使います）。",
);

/** 1問ずつモードのページ（見出しはサーバー側で作り、中身はブラウザ側の SingleScreen に任せる） */
export default function SinglePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="1問ずつ"
        description="分野と難易度を選んで、1問ずつ解けます。解答するとすぐに正誤と解説が出ます。まだ解いていない問題、前にまちがえた問題から順に出ます。"
      />
      <SingleScreen />
    </main>
  );
}
