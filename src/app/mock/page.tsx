/*
  ================================================================
  /mock：模擬試験のセット一覧
  ================================================================
  本番と同じ構成（20問・100分）の模擬試験を並べます。すべて無料で、第1〜3回はログインしなくても解けます
  （第4回からはログインが必要。shared/guest-access.ts）。
  中身は練習の一覧（/practice）と共通の部品 SetListPage です。

  セットの情報はだれが見ても同じなので、ビルドのときに HTML を作っておく「静的なページ」になります。
  利用者ごとに違う「前回の得点」だけは、ブラウザ側の部品（SetList）が表示のあとに読みます。
*/

import { SetListPage } from "@/components/sets/SetListPage";
import { publicPage } from "@/lib/seo";
import { getSetsByMode } from "@/lib/sets";

import { GUEST_SET_LIMIT } from "../../../shared/guest-access";

/*
  模擬試験の回の数（例：10）。説明文に「全10回」と書くために、sets.json から数えます。
  数字を直接書くと、セットを増やしたときに説明文だけ古いままになってしまうためです。
*/
const MOCK_COUNT = getSetsByMode("mock").length;

/*
  題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）。
  ■ 題名は短く（2026-11-18 の SEO の更新）
    以前は「全10回無料・第1〜3回は登録不要」まで題名に入れていたため、後ろに付くサイトの名前（layout.tsx の title.template）と
    合わせて60字ほどになり、検索結果では後ろが「…」で切れていました。
    そこで、題名は「何のページか」だけにして、後ろの名前と合わせて35字くらいに収めます。
  ■ 「無料」「登録不要」は説明文へ
    「無料」「登録不要」は、検索する人がよく一緒に入れる言葉なので、説明文の最初のほうに書きます。
    2026-11-16 にすべて無料にしたので「全◯回無料」。第1〜3回は会員登録なしで解けるので、その範囲もはっきり書きます
    （第4回からはログインが必要なので、「すべて登録不要」と読めないようにするため）。
*/
export const metadata = publicPage(
  "/mock",
  "科目B 模擬試験（20問・100分）",
  `全${MOCK_COUNT}回無料・第1〜${GUEST_SET_LIMIT.mock}回は登録不要。基本情報技術者試験 科目Bの模擬試験です。本番と同じ20問（アルゴリズム16問・情報セキュリティ4問）・100分を、CBT に近い画面で解けます（第${GUEST_SET_LIMIT.mock + 1}回からは無料の会員登録で）。全問に解説つき。`,
);

export default function MockListPage() {
  return <SetListPage mode="mock" />;
}
