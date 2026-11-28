/*
  ================================================================
  /mock：模擬試験（65問・90分）
  ================================================================
  説明はサーバーで作り、問題を始めてからの操作はブラウザ側の部品（ExamRunner）に任せます。
  使える問題が足りないときは、開始ボタンのかわりに「準備中」を出します（問題の状態の決まりは question-status.ts）。
*/

import { ExamRunner } from "@/components/ExamRunner";
import { Notice, PageHeader } from "@/components/ui/Card";
import { domainCounts, MOCK_MINUTES, MOCK_TOTAL, pickQuestions } from "@/lib/exam-plan";
import { loadUsableBodies } from "@/lib/questions.server";

export const metadata = { title: "模擬試験（65問・90分）" };

/** 模擬試験のページ */
export default function MockPage() {
  // 出題に必要な数が、分野ごとにそろっているか（数だけを確かめる。並びは使わないので乱数は 0 でよい）
  const ready = pickQuestions(loadUsableBodies(), domainCounts(MOCK_TOTAL), () => 0) !== null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <PageHeader
        title="模擬試験"
        description={`本番と同じ${MOCK_TOTAL}問・${MOCK_MINUTES}分です。分野の配点どおりに出題します。時間になると、それまでの解答で自動的に提出されます。`}
      />
      {ready ? (
        <ExamRunner request={{ mode: "mock" }} startLabel="模擬試験を始める" />
      ) : (
        <Notice kind="info" title="準備中です" data-testid="not-ready">
          <p>模擬試験に使える問題を確認しています。しばらくお待ちください。</p>
        </Notice>
      )}
    </main>
  );
}
