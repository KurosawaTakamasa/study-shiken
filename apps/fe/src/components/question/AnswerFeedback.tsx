"use client";
/*
  ================================================================
  AnswerFeedback：1問を採点したあとの表示（正誤・解説・評価と報告の欄）
  ================================================================
  1問ずつモード（/single）と、今日のおすすめ問題（/daily）で使います。
  （もとは SingleScreen.tsx の中にあった部品を、2つの画面で使うために、ここへ移しました。2026-11-22）
  解説の下に置くボタン（「次の問題へ」など）は画面ごとに違うので、actions として受け取ります。

  "use client" ＝ ブラウザで動く部品。評価と報告の欄（useFeedback）がログイン状態を読むため。

  正解・解説（result.key）は、サーバーが採点したあとにだけ届くものです（CLAUDE.md の「絶対に守るルール」1）。
*/

import type { ReactNode } from "react";

import { QuestionFeedback } from "@/components/feedback/QuestionFeedback";
import { ExplanationView } from "@/components/question/ExplanationView";
import { Card } from "@/components/ui/Card";
import type { SingleResult } from "@/lib/api";
import { useFeedback } from "@/lib/use-feedback";
import type { QuestionBody } from "@/types/question";

/**
 * 採点のあとの表示：正誤・克服済み・解説・評価と報告の欄・画面ごとのボタン。
 *
 * @param props.result 採点の結果（submitSingle・submitDailyQuestion が返したもの）
 * @param props.fontScale 文字の大きさ（%）
 * @param props.actions 解説の下に置くボタンなど（ReactNode ＝ 画面に置ける部品や文字なら何でも入る型）
 * @param props.question 解いた問題の分類（分野・細かい分野・難易度。問題本文にある情報）。
 *   渡すと、解説の上に「分類」の見出しで出す（2026-12-01。ExplanationView の「見出しで3つに区切る」）。
 *   問題文の部品（blocks）も入っていれば、プログラムのある問題で「このプログラムを実行する」のリンクも出す（2026-12-13）
 */
export function AnswerFeedback({
  result,
  fontScale,
  actions,
  question,
}: {
  result: SingleResult;
  fontScale: number;
  actions?: ReactNode;
  question?: Pick<QuestionBody, "category" | "subCategory" | "difficulty"> & Partial<Pick<QuestionBody, "id" | "blocks">>;
}) {
  // 誤り報告・評価の欄（M10）に使う「ログインしているか」と「前につけた星」
  const feedback = useFeedback();
  return (
    <div className="mb-6">
      {/*
        正誤は、色だけでなく ◯・× の大きな記号と文字でも示す（色の見分けがつきにくい人にも伝わるように）。
        role="status" ＝ 中身が出たときに、読み上げソフトが読んでくれる場所
      */}
      <div
        role="status"
        data-testid="single-verdict"
        className={`mb-4 flex items-center gap-3 rounded-lg border-2 px-4 py-3 ${
          result.correct ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
        }`}
      >
        <span aria-hidden="true" className="text-4xl leading-none font-bold">
          {result.correct ? "◯" : "×"}
        </span>
        <div>
          <p className="text-lg font-bold">
            {result.correct ? "正解です" : `不正解です（正解は ${result.answer}）`}
          </p>
          {result.overcame && <p className="text-sm font-bold">この問題は「克服済み」になりました</p>}
        </div>
      </div>

      {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
      <Card as="section" className="mb-4 max-sm:p-3" aria-label="解説">
        {/* 「分類」「正解」（あなたの答えの ◯×）「解説」の見出しで区切って出す（2026-12-01） */}
        <ExplanationView
          questionKey={result.key}
          fontScale={fontScale}
          classification={question}
          yourAnswer={{ chosen: result.chosen, correct: result.correct }}
          // 問題文の部品も渡されたときだけ、「このプログラムを実行する」のリンクを出す（RunProgramLink）
          program={question?.blocks ? { id: question.id ?? result.questionId, blocks: question.blocks } : undefined}
        />
        <QuestionFeedback
          questionId={result.questionId}
          access={feedback.access}
          myScore={feedback.scores[result.questionId]}
          onRated={feedback.setScore}
        />
      </Card>

      {actions}
    </div>
  );
}
