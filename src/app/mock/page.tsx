/*
  ================================================================
  /mock：模擬試験のセット一覧
  ================================================================
  本番と同じ構成（20問・100分）の模擬試験を並べます。第1回は無料、ほかは有料会員向けです。
  中身は練習の一覧（/practice）と共通の部品 SetListPage です。

  セットの情報はだれが見ても同じなので、ビルドのときに HTML を作っておく「静的なページ」になります。
  利用者ごとに違う「前回の得点」だけは、ブラウザ側の部品（SetList）が表示のあとに読みます。
*/

import { SetListPage } from "@/components/sets/SetListPage";

export const metadata = { title: "模擬試験" };

export default function MockListPage() {
  return <SetListPage mode="mock" />;
}
