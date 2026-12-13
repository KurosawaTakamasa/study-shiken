/*
  ================================================================
  DiaryAutoRecord：その日に解いた問題の「自動の記録」（学習日記 M15。03-features.md 11章）
  ================================================================
  「解いた問題 12問・正答率 75%」のように、その日に解いた問題の数（のべ）と正答率を出します。
  入力は要りません。数字はサーバー（API の getMyStudyDiary）が、解答の記録（AnswerHistory）から
  そのつど求めたものです（日記には写していないので、日記を書いたあとに解いた分も、次に開いたときに反映されます）。

  "use client" を付けていないのは、状態もイベントも持たない「表示するだけ」の部品だからです
  （ブラウザ側の部品 StudyDiarySection の中から使うので、結果としてブラウザで動きます）。
*/

import { accuracyPercent, type DailyAnswers } from "../../../../fe/shared/study-diary";

/**
 * その日の自動の記録。
 *
 * @param props.daily その日の { answered, correct }。その日に1問も解いていなければ null
 * @param props.isToday 今日か（0件のときの文を「今日はまだ…」にするため）
 */
export function DiaryAutoRecord({ daily, isToday }: { daily: DailyAnswers | null; isToday: boolean }) {
  // 0件のときは「0問・正答率 —」ではなく、文で伝える（数字が並ぶより分かりやすいため）
  if (!daily || daily.answered === 0) {
    return (
      <p className="text-sm text-sub" data-testid="diary-auto-record">
        {isToday ? "今日はまだ問題を解いていません。" : "この日は問題を解いていません。"}
      </p>
    );
  }

  const accuracy = accuracyPercent(daily);
  return (
    <p className="text-sm" data-testid="diary-auto-record">
      解いた問題
      <span className="mx-1 text-lg font-bold text-navy tabular-nums">{daily.answered}</span>問
      {accuracy !== null && (
        <>
          <span className="mx-2 text-sub" aria-hidden="true">
            ・
          </span>
          正答率
          <span className="mx-1 text-lg font-bold text-navy tabular-nums">{accuracy}</span>%
        </>
      )}
    </p>
  );
}
