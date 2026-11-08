/*
  ================================================================
  /single：1問ずつモード（と、間違えた問題の解き直し）
  ================================================================
  分野・細かい分野・難易度で絞り込み、条件に合う問題を1問ずつ解きます。1問ごとに正誤と解説が出ます。
  「間違えた問題の解き直し」も、この画面のタブで切り替えます（docs/spec/03-features.md 3章）。

  有料会員だけの機能です。画面の中身はログイン状態や権利によって変わり、
  解答のたびにサーバーとやり取りするので、すべてブラウザ側の部品（SingleScreen）で作ります。
  有料会員かどうかは、問題を受け取る Lambda（getQuestions など）が毎回確かめます。
*/

import { SingleScreen } from "./SingleScreen";

export const metadata = { title: "1問ずつ" };

export default function SinglePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-navy">1問ずつ</h1>
      <p className="mb-6 text-sub">
        分野と難易度を選んで、1問ずつ解きます。まだ解いていない問題、前にまちがえた問題から出ます。
      </p>
      <SingleScreen />
    </main>
  );
}
