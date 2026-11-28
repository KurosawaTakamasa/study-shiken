/*
  ================================================================
  RelatedArticles：関係する解説記事へのリンクのまとまり
  ================================================================
  模擬試験・練習の一覧、セットの開始画面、擬似言語を動かすページ、今日の1問のページの最後に置き、
  そのページに関係する解説記事（/articles/<名前>）を、記事の題名をリンクの文字にして並べます。

  ■ なぜ一覧ページ（/articles）だけでなく、個々の記事へ直接リンクするのか
    1. 検索エンジンは、サイトの中で「たくさんのページからリンクされているページ」を大事なページと考えます。
       フッターの「科目Bの解説記事」は一覧ページへのリンクなので、個々の記事には一覧を1回たどった先からしか
       リンクがなく、大事さが伝わりにくい状態でした（2026-11-21 に本番の HTML で確かめた）。
    2. リンクの文字（アンカーテキスト）が記事の題名になるので、「その記事が何について書いてあるか」も
       検索エンジンに伝わります。「こちら」「記事を読む」のような文字では、それが伝わりません。
    3. 問題を解いた人・これから解く人が、そのとき知りたいこと（時間配分、トレースのやり方など）の記事へ、
       一覧から探さずに1回で行けます。

  ■ サーバー側の部品
    記事の題名は src/lib/articles.ts に書いてあり、だれが見ても同じなので、"use client" を付けず、
    サーバーで HTML を作ります。ブラウザへ送る JavaScript も増えません。
*/

import Link from "next/link";

import { Card } from "@/components/ui/Card";
import { getArticle } from "@/lib/articles";

/**
 * 関係する解説記事へのリンクのまとまり（見出し ＋ 記事の題名のリンクの箇条書き）。
 * 見た目は、トップページ（src/app/page.tsx）の「科目Bの解説記事」と同じにしています。
 *
 * @param props.heading まとまりの見出し（h2。例：「解く前に読む記事」）
 * @param props.slugs 並べる記事の名前（slug）の配列。この順に並ぶ
 * @param props.lead 見出しの下に出す説明の1文（省略できる）
 * @param props.id 見出しの id（aria-labelledby で section と結ぶのに使う）。1ページに2つ置くときだけ変える
 */
export function RelatedArticles({
  heading,
  slugs,
  lead,
  id = "related-articles-heading",
}: {
  heading: string;
  slugs: readonly string[];
  lead?: string;
  id?: string;
}) {
  /*
    getArticle は、一覧（ARTICLES）にない名前だとエラーにします。
    記事の名前を打ちまちがえたり、記事を消したのにここを直し忘れたりすると、ビルド（ページを作る処理）が失敗するので、
    リンク切れのまま公開してしまうことがありません。
  */
  const articles = slugs.map((slug) => getArticle(slug));

  return (
    // section には見出しを付け、aria-labelledby で結ぶ（読み上げソフトで「どのまとまりか」が伝わるように）
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="mb-3 text-lg font-bold text-navy">
        {heading}
      </h2>
      {lead && <p className="mb-3 text-sm text-sub">{lead}</p>}
      <Card>
        <ul className="list-disc space-y-2 pl-6">
          {articles.map((a) => (
            <li key={a.slug}>
              <Link href={`/articles/${a.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                {a.title}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
