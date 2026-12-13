/*
  ================================================================
  DiaryAutoRecord：その日に解いた問題の「自動の記録」（学習日記 M15。03-features.md 11章）
  ================================================================
  「解いた問題 12問・正答率 75%」のように、その日に解いた問題の数（のべ）と正答率を出します。
  入力は要りません。数字はサーバー（API の getMyStudyDiary）が、全部の試験の解答の記録（AnswerHistory・AifAnswerHistory・CertAnswerHistory）から
  そのつど求めたものです（日記には写していないので、日記を書いたあとに解いた分も、次に開いたときに反映されます）。

  ■ 試験ごとの内わけ（2026-12-14）
    入口のマイページでは、合計の下に「どの試験を何問解いたか」を1行ずつ出します（daily.byExam）。
    試験のサイト（基本情報・AWS AI・CLF など）では、日記の部品にその試験の ID を渡すので、
    数はその試験の分だけになり（diary-api.ts の fetchStudyDiary が dailyForExam でしぼる）、byExam はなくなります。
    試験の短い名前は、呼ぶ側（入口）から examLabel で受け取ります。共通の部品が入口の試験の一覧を
    知らなくてすむように、名前の決め方は入口に置いたままにしています。

  "use client" を付けていないのは、状態もイベントも持たない「表示するだけ」の部品だからです
  （ブラウザ側の部品 StudyDiarySection の中から使うので、結果としてブラウザで動きます）。
*/

import { accuracyPercent, type DailyAnswers } from "../../../../apps/fe/shared/study-diary";

/** 試験の ID（例 "fe"）から、画面に出す短い名前（例 "基本情報"）を返す関数。知らない ID なら ID のまま返してよい */
export type ExamLabelFn = (exam: string) => string;

/**
 * その日の自動の記録。
 *
 * @param props.daily その日の { answered, correct }。その日に1問も解いていなければ null
 * @param props.isToday 今日か（0件のときの文を「今日はまだ…」にするため）
 * @param props.examLabel 試験の短い名前を返す関数。渡さなければ、試験の ID をそのまま出す
 */
export function DiaryAutoRecord({
  daily,
  isToday,
  examLabel,
}: {
  daily: DailyAnswers | null;
  isToday: boolean;
  examLabel?: ExamLabelFn;
}) {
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
    <div data-testid="diary-auto-record">
      <p className="text-sm">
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
      {/*
        試験ごとの内わけ（2026-12-14 開発者の依頼「解いた数は試験ごとに」）。解いた数の多い順。
        入口は全部の試験の日記なので、合計の下に、どの試験を何問解いたかを1行ずつ出す。
      */}
      {daily.byExam && daily.byExam.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm" data-testid="diary-by-exam">
          {daily.byExam.map((e) => (
            <li key={e.exam} className="flex items-center gap-2" data-testid={`diary-exam-${e.exam}`}>
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: `var(--color-exam-${e.exam})` }} />
              <span className="min-w-0 flex-1 text-sub">{examLabel ? examLabel(e.exam) : e.exam}</span>
              <span className="tabular-nums">
                <strong className="text-ink">{e.answered}</strong>問
                {accuracyPercent(e) !== null && <span className="ml-2 text-sub">正答率 {accuracyPercent(e)}%</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
