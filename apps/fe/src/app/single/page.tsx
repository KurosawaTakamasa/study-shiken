/*
  ================================================================
  /single：1問ずつモード（と、間違えた問題の解き直し）
  ================================================================
  分野・細かい分野・難易度で絞り込み、条件に合う問題を1問ずつ解きます。1問ごとに正誤と解説が出ます。
  「間違えた問題の解き直し」も、この画面のタブで切り替えます（docs/spec/03-features.md 3章）。

  ログインした人の機能です（解いた記録を本人に結びつけるため。無料）。画面の中身はログイン状態によって変わり、
  解答のたびにサーバーとやり取りするので、すべてブラウザ側の部品（SingleScreen）で作ります。
  ログインしているかは、問題を受け取る API の操作（getQuestions など）が毎回確かめます。

  見出し（h1）と説明は、どの画面も共通の部品 PageHeader で作ります（docs/design/guidelines.md）。

  ■ ページの下の説明（SingleGuide。2026-11-21 SEO）
    SingleScreen はブラウザ側で作るので、検索エンジンが読む HTML には中身がほとんどありませんでした。
    そこで、道具（SingleScreen）の下に、18 の細かい分野・難易度の目安・使い方・ログインしないで試せるページを、
    サーバー側の HTML で出します。分野の言葉（「再帰」「認証」など）で問題を探す人に見つけてもらうためです。
    h1 の「1問ずつ」は、ヘッダーのリンクの名前と同じにしておきたいので変えていません。
*/

import { Suspense } from "react";

import { SingleGuide } from "./SingleGuide";
import { SINGLE_LOADING_CLASS } from "./single-loading";
import { SingleScreen } from "./SingleScreen";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamHeading } from "@/components/ExamHeading";
import { PageHeader } from "@/components/ui/Card";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/single",
  "科目B 分野別の練習問題（1問ずつ・解説つき）",
  "基本情報技術者試験 科目Bの問題を、配列・探索・再帰・クラスなどのアルゴリズムと情報セキュリティの分野別・難易度別に、1問ずつ解けます。解答するとすぐに正誤と解説が出ます。無料の会員登録で使えます。",
);

/**
 * 1問ずつモードのページ。
 * 見出しと下の説明（SingleGuide）はサーバー側で作り、問題を解く部分はブラウザ側の SingleScreen に任せる。
 * 道具を上、説明を下にして、ログインして使う人がすぐに問題を選べるようにしている。
 */
export default function SinglePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "1問ずつ", href: "/single" },
        ]}
      />
      <PageHeader
        // 見出しに試験の名前を小さく添える（2026-12-01。ExamHeading の説明）
        title={<ExamHeading>1問ずつ</ExamHeading>}
        description="分野と難易度を選んで、1問ずつ解けます。解答するとすぐに正誤と解説が出ます。まだ解いていない問題、前にまちがえた問題から順に出ます。"
      />
      {/*
        SingleScreen は URL のクエリ（?tab=retry など）を読む（useSearchParams）。クエリはビルドで HTML を作るときには
        分からないので、<Suspense> で囲み、ブラウザで読めるまでは fallback（読み込み中の文）を出す。
        こうすると、見出しや下の説明（SingleGuide）は、今までどおりビルドのときに HTML になる（検索エンジンが読める）。

        ■ 読み込み中の文に高さを取っておく（SINGLE_LOADING_CLASS。2026-11-29 SEO の点検）
          読み込み中の文（1行）が、あとで「ログインすると使えます」の枠（スマホで約220px・PC で約170px）に置き換わると、
          下の説明（SingleGuide）が押し下げられて、画面がガクッと動きます（CLS。Lighthouse の Performance で 0.2 を超えていた）。
          そこで、読み込み中の文にも、その枠と同じくらいの高さ（min-h ＝ 少なくともこの高さ）を取っておきます。読み込みが終わったあとの見た目は変わりません。
      */}
      <Suspense fallback={<p className={SINGLE_LOADING_CLASS}>読み込んでいます…</p>}>
        <SingleScreen />
      </Suspense>
      <SingleGuide />
    </main>
  );
}
