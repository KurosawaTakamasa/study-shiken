/*
  ================================================================
  SingleGuide：1問ずつモードのページの下に出す説明（選べる分野・難易度の目安・使い方）
  ================================================================
  /single の上半分（SingleScreen）は、ログインした人が問題を解く「道具」で、ブラウザ側で作ります。
  そのため検索エンジンが読む HTML には、ほとんど中身がありませんでした。
  この部品は、だれが見ても同じ説明（18 の細かい分野・3つの難易度・使い方・ログインしないで試せるページ）を、
  サーバー側で HTML にして出します。「科目B 分野別」「科目B 練習問題 再帰」のように、
  分野の言葉で問題を探す人に、このページを見つけてもらうためです。

  ■ 道具の下に置く理由
    ログインして使う人は、ページを開いたらすぐに問題を選びたいはずです。説明を上に置くと、
    毎回スクロールしないと道具にたどり着けません。説明は、はじめて来た人と検索エンジンのために、下に置きます。

  ■ サーバー側の部品
    "use client" を付けていません。文章は src/lib/single-guide.ts などに書いた決まった内容で、
    ログイン状態によって変わらないので、ブラウザへ JavaScript を送る必要がないためです。

  ■ ログインしている人には出さない文（2026-11-27 の使いやすさの改善 C）
    「ログインしないで試すなら」の章と、「ログインして使います」の文は、ゲスト向けの案内なので、
    ログインしている人には出しません（GuestOnly で囲む）。サーバーの HTML には入るので、検索エンジンは今までどおり読めます。

  ■ 出さないもの
    問題プールの問題の本文・正解・解説は1文字も出しません（CLAUDE.md の「絶対に守るルール」1）。
    ここにあるのは、分野そのものの説明だけです。
*/

import Link from "next/link";

import { GUEST_SET_LIMIT } from "../../../shared/guest-access";
import { GuestOnly } from "@/components/GuestOnly";
import { Card } from "@/components/ui/Card";
import { pickArticlesForSubCategory } from "@/lib/articles";
import { DIFFICULTY_GUIDE, SUB_CATEGORY_GUIDE } from "@/lib/single-guide";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  SUB_CATEGORIES_BY_CATEGORY,
  SUB_CATEGORY_LABELS,
} from "@/types/question";

/** 本文の中のリンクの見た目（ほかのページの記事へのリンクと同じ） */
const LINK_CLASS = "text-navy underline underline-offset-4 hover:no-underline";

/** 見出し（h2）の見た目（トップページなどの h2 と同じ） */
const H2_CLASS = "mb-3 text-lg font-bold text-navy";

/**
 * 1問ずつモードの説明のまとまり（4つの章）。
 * 受け取る値はありません。いつ、だれが見ても同じ HTML になります。
 */
export function SingleGuide() {
  return (
    <div className="mt-12 space-y-10" data-testid="single-guide">
      <SubCategorySection />
      <DifficultySection />
      <UsageSection />
      <GuestOnly>
        <GuestSection />
      </GuestOnly>
    </div>
  );
}

/**
 * 「選べる分野」：分野（アルゴリズム・情報セキュリティ）ごとに、細かい分野の名前と説明を並べる。
 * 名前と説明の組なので、dl（説明つきの一覧）・dt（名前）・dd（説明）を使います。
 * 読み上げソフトにも「この言葉の説明がこれ」という組だと伝わります。
 */
function SubCategorySection() {
  return (
    <section aria-labelledby="single-guide-categories">
      <h2 id="single-guide-categories" className={H2_CLASS}>
        選べる分野
      </h2>
      <p className="mb-4 text-sm text-sub">
        科目Bの問題は、アルゴリズムとプログラミング、情報セキュリティの2つの分野に分かれます。このページでは、さらに細かい分野を選んで解けます。
      </p>
      <div className="space-y-6">
        {CATEGORIES.map((category) => (
          <Card key={category}>
            <h3 className="mb-3 font-bold text-navy">{CATEGORY_LABELS[category]}</h3>
            <dl className="space-y-4">
              {SUB_CATEGORIES_BY_CATEGORY[category].map((sub) => {
                /*
                  解説記事は、問題のページの「この分野の解説記事」と同じ関数で1本だけ選ぶ。
                  分野と記事のつながりを src/lib/articles.ts の1か所にまとめておき、ページによって違う記事を
                  案内してしまわないようにするためです。合う記事がない分野（文字列処理など）にも、
                  分野ごとの代わりの記事（アルゴリズムの解き方・セキュリティの記事）が必ず1本返ります。
                */
                const [article] = pickArticlesForSubCategory(sub, category, 1);
                return (
                  <div key={sub}>
                    <dt className="font-bold">{SUB_CATEGORY_LABELS[sub]}</dt>
                    <dd className="mt-1 text-sm">
                      <p>{SUB_CATEGORY_GUIDE[sub]}</p>
                      {article && (
                        <p className="mt-1">
                          解説記事：
                          <Link href={`/articles/${article.slug}`} className={LINK_CLASS}>
                            {article.title}
                          </Link>
                        </p>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Card>
        ))}
      </div>
    </section>
  );
}

/** 「難易度の目安」：基礎・標準・応用の3つと、その説明 */
function DifficultySection() {
  return (
    <section aria-labelledby="single-guide-difficulty">
      <h2 id="single-guide-difficulty" className={H2_CLASS}>
        難易度の目安
      </h2>
      <Card>
        <dl className="space-y-3">
          {DIFFICULTIES.map((d) => (
            <div key={d}>
              <dt className="font-bold">{DIFFICULTY_LABELS[d]}</dt>
              <dd className="mt-1 text-sm">{DIFFICULTY_GUIDE[d]}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </section>
  );
}

/**
 * 「1問ずつモードの使い方」：SingleScreen.tsx と shared/single-mode.ts の今の動きのとおりに書く。
 * 動きを変えたときは、ここの文も合わせて直します。
 */
function UsageSection() {
  return (
    <section aria-labelledby="single-guide-usage">
      <h2 id="single-guide-usage" className={H2_CLASS}>
        1問ずつモードの使い方
      </h2>
      <Card>
        <ol className="list-decimal space-y-2 pl-6 text-sm">
          <li>
            「分野・難易度を選ぶ」のタブで、分野・細かい分野・難易度と出し方を選び、「開始する」を押します。おすすめ順では、まだ解いていない問題、前にまちがえた問題、前に正解した問題の順に出ます。ランダム、未解答の問題だけ、前回間違えた問題だけも選べます。
          </li>
          <li>解答すると、すぐに正誤と解説が出ます。そのまま次の問題へ進めます。</li>
          <li>
            「終了する」を押すと、その回に解いた数・正解数・正答率と、解いた問題の一覧が出ます。そこから、同じ条件で続けたり、条件を変えたりできます。
          </li>
          <li>
            「間違えた問題を解き直す」のタブでは、まちがえたままの問題だけを解き直せます。正解すると、その問題は「克服済み」になります。
          </li>
          <li>
            解いた記録は、模擬試験・練習の記録といっしょに、
            <Link href="/mypage" className={LINK_CLASS}>
              マイページ
            </Link>
            の分野別・難易度別の正答率に出ます。苦手な分野を見つけて、このページで続けて練習できます。
          </li>
        </ol>
        <GuestOnly>
          <p className="mt-3 text-sm text-sub">解いた記録を残すので、ログインして使います（登録は無料です）。</p>
        </GuestOnly>
      </Card>
    </section>
  );
}

/**
 * 「ログインしないで試すなら」：会員登録なしで解けるページへのリンク。
 * 解ける回の数は shared/guest-access.ts の GUEST_SET_LIMIT から読みます。
 * 数を変えたときに、ここの文を直し忘れて、サーバーの判断と食い違うことがないようにするためです。
 */
function GuestSection() {
  return (
    <section aria-labelledby="single-guide-guest">
      <h2 id="single-guide-guest" className={H2_CLASS}>
        ログインしないで試すなら
      </h2>
      <p className="mb-3 text-sm">
        会員登録をしなくても、今日の1問と、模擬試験の第1〜{GUEST_SET_LIMIT.mock}回、練習の第1〜
        {GUEST_SET_LIMIT.practice}回は解けます（結果は保存されません）。
      </p>
      <Card>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <Link href="/q" className={LINK_CLASS}>
              今日の1問
            </Link>
          </li>
          <li>
            <Link href="/sets/practice-01" className={LINK_CLASS}>
              練習 第1回（5問・時間制限なし）
            </Link>
          </li>
          <li>
            <Link href="/sets/mock-01" className={LINK_CLASS}>
              模擬試験 第1回（20問・100分）
            </Link>
          </li>
        </ul>
      </Card>
    </section>
  );
}
