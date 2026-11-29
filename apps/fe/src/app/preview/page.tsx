/*
  ================================================================
  /preview：問題のプレビュー画面（開発用）
  ================================================================
  問題プールの全問を1ページに並べて、本文と正解・解説の見た目を確かめるための画面です。
  問題を取り込んだり、新しく作ったりしたあとに、表示が崩れていないかを目で確かめます。

  本番では 404（ページが見つからない）にします。
  この画面は正解・解説をそのまま表示するので、本番で開けると、模擬試験・練習の問題の答えを
  解く前にだれでも見られてしまうからです（CLAUDE.md の「絶対に守るルール」1）。
*/

import { notFound } from "next/navigation";

import { ExplanationView } from "@/components/question/ExplanationView";
import { QuestionView } from "@/components/question/QuestionView";
import { getQuestionKey } from "@/lib/question-keys";
import { getAllQuestionBodies } from "@/lib/questions";
import { privatePage } from "@/lib/seo";
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from "@/types/question";

// 開発用の画面（本番では 404）。念のため検索に出さない
export const metadata = privatePage("問題プレビュー（開発用）", "問題の表示を確かめる開発用の画面です。");

export default function PreviewPage() {
  /*
    process.env.NODE_ENV は、Next.js が自動で入れる「今どのモードで動いているか」の値です。
    npm run dev のときは "development"、npm run build ／ start（本番）のときは "production" になります。
    notFound() を呼ぶと、そこで処理が止まり、404 の画面が表示されます。
  */
  if (process.env.NODE_ENV === "production") notFound();

  const questions = getAllQuestionBodies();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <h1 className="mb-1 text-xl font-bold">問題プレビュー（開発用）</h1>
      <p className="mb-4 text-sm text-sub">
        全 {questions.length} 問。本番では表示されません。番号を押すと、その問題へ移動します。
      </p>

      {/* 目次：問題IDの一覧。# で始まるリンクは、同じページの中の id へ移動する */}
      <nav aria-label="問題の一覧" className="mb-8 flex flex-wrap gap-1 text-sm">
        {questions.map((q) => (
          <a
            key={q.id}
            href={`#${q.id}`}
            className="rounded border border-line bg-white px-2 py-0.5 hover:border-navy"
          >
            {q.id}
          </a>
        ))}
      </nav>

      {questions.map((q) => {
        const key = getQuestionKey(q.id);
        return (
          <article
            key={q.id}
            id={q.id}
            data-question-id={q.id}
            className="mb-10 scroll-mt-4 rounded-md border border-line bg-white p-4 sm:p-6"
          >
            <header className="mb-4 border-b border-line pb-2 text-sm text-sub">
              <span className="mr-3 font-bold text-ink">{q.id}</span>
              {CATEGORY_LABELS[q.category]}・{DIFFICULTY_LABELS[q.difficulty]}・{q.theme}
              <span className="ml-3">
                （subCategory：{q.subCategory}／status：{q.status}／選択肢 {q.optionCount} 個）
              </span>
            </header>

            <QuestionView question={q} number={1} />

            {/* details ＝ 押すと開く・閉じる HTML の部品。解説は最初は閉じておく */}
            <details className="mt-4 border-t-2 border-navy pt-3">
              <summary className="cursor-pointer font-bold text-navy">正解と解説</summary>
              <div className="mt-3">
                {key ? (
                  <ExplanationView questionKey={key} />
                ) : (
                  <p className="text-ng">正解・解説のファイルがありません</p>
                )}
              </div>
            </details>
          </article>
        );
      })}
    </main>
  );
}
