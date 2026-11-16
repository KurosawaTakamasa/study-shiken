/*
  ================================================================
  /mock：模擬試験のセット一覧
  ================================================================
  本番と同じ構成（20問・100分）の模擬試験を並べます。すべて無料で、ログインしなくても解けます。
  中身は練習の一覧（/practice）と共通の部品 SetListPage です。

  セットの情報はだれが見ても同じなので、ビルドのときに HTML を作っておく「静的なページ」になります。
  利用者ごとに違う「前回の得点」だけは、ブラウザ側の部品（SetList）が表示のあとに読みます。
*/

import { SetListPage } from "@/components/sets/SetListPage";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/mock",
  "科目B 模擬試験（本番と同じ20問・100分、第1回は無料）",
  "基本情報技術者試験 科目Bの模擬試験。本番と同じ20問（アルゴリズム16問・情報セキュリティ4問）・100分を、CBT に近い画面で解けます。第1回は無料で、会員登録なしでも始められます。全問に解説つき。",
);

export default function MockListPage() {
  return <SetListPage mode="mock" />;
}
