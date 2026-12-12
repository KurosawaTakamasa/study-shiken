"use client";
/*
  ================================================================
  答えのページ（/q/<ID>）の「選んで答える」部分（ブラウザで動く部品。S-2。5つの試験のサイトで共通）
  ================================================================
  "use client" ＝ ブラウザで動く部品の印。選んだ答え（useState ＝ 部品の中で覚えておく値）を持ち、
  「解答する」を押したら、サーバーの関数（grade。各アプリの actions.ts の Server Action）に答えを送って、
  届いた正誤・正解・解説を出します。

  ■ この部品が受け取らないもの
    正解・解説は受け取りません（props に入れると、ページの HTML と一緒にブラウザへ届き、解く前に見えてしまうため）。
    受け取るのは、問題の ID・選択肢・記号・正解の数（「2つ選択」と出す本番と同じ情報）だけです。
    正解・解説は、「解答する」を押したあとに、サーバーの関数の戻り値として初めて届きます（CLAUDE.md の「絶対に守るルール」1）。
*/

import { useState, useTransition } from "react";

import type { SnsGradeAction, SnsGradeResult } from "../../lib/sns";
import { AnswerSections } from "../ExplanationView";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

/**
 * 選んで答える部分と、採点の結果。
 *
 * @param props.questionId 問題の ID
 * @param props.choices 選択肢の文
 * @param props.labels 選択肢の記号（支援士は ア〜、AWS は A〜。choices と同じ数）
 * @param props.answerCount 正解の数（2なら「2つ選択」）
 * @param props.domainLabel 分野の表示（結果の「分類」に出す）
 * @param props.topic 問題のテーマ（結果の「分類」に出す）
 * @param props.grade 採点するサーバーの関数
 */
export function SnsAnswerPanel({
  questionId,
  choices,
  labels,
  answerCount,
  domainLabel,
  topic,
  grade,
}: {
  questionId: string;
  choices: readonly string[];
  labels: readonly string[];
  answerCount: number;
  domainLabel: string;
  topic: string;
  grade: SnsGradeAction;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<SnsGradeResult | null>(null);
  /*
    useTransition ＝ 時間のかかる処理（ここではサーバーへの問い合わせ）の間、「処理中」の印（pending）を立てておくしくみ。
    押したあとに pending の間はボタンを押せなくして、2回送らないようにします。
  */
  const [pending, startTransition] = useTransition();
  const answered = result?.ok === true;

  /** 選択肢を押したとき。1つ選ぶ問題は選び直し、複数選ぶ問題は付けたり外したりする（正解の数より多くは選べない） */
  function toggle(label: string) {
    if (answered) return;
    if (answerCount === 1) {
      setSelected([label]);
      return;
    }
    setSelected((now) => (now.includes(label) ? now.filter((l) => l !== label) : now.length < answerCount ? [...now, label] : now));
  }

  /** 「解答する」を押したとき。サーバーで採点して、結果を受け取る */
  function submit() {
    startTransition(async () => {
      setResult(await grade(questionId, selected));
    });
  }

  return (
    // max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12）
    <Card as="section" aria-labelledby="sns-answer-heading" className="mb-4 max-sm:p-3" data-testid="sns-answer">
      <h2 id="sns-answer-heading" className="section-title mb-3">
        答えを選ぶ
      </h2>
      {answerCount > 1 && <p className="mb-3 text-sm font-bold text-navy">（{answerCount}つ選択）</p>}
      <ul className="space-y-2">
        {choices.map((choice, i) => {
          const label = labels[i];
          const on = selected.includes(label);
          return (
            <li key={label}>
              {/* aria-pressed ＝ 押された状態か（選んだか）を読み上げソフトに伝える。色だけでなく「✓」でも示す。スマホでは左右の余白とすき間を少し詰める（max-sm:。2026-12-12） */}
              <button
                type="button"
                aria-pressed={on}
                disabled={answered}
                onClick={() => toggle(label)}
                className={`flex min-h-11 w-full items-start gap-3 rounded-md border-2 px-3 py-2 text-left max-sm:gap-2 max-sm:px-2.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel ${
                  on ? "border-sel bg-blue-50" : "border-line bg-white hover:border-navy"
                }`}
              >
                <span className="font-bold">
                  {on ? "✓" : ""}
                  {label}
                </span>
                <span className="jp-text min-w-0 break-words">{choice}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {!answered && (
        <div className="mt-4">
          <Button onClick={submit} disabled={pending || selected.length !== answerCount} data-testid="sns-submit">
            {pending ? "採点しています…" : "解答する"}
          </Button>
        </div>
      )}
      {result?.ok === false && (
        <p role="alert" className="mt-3 text-sm text-ng">
          採点できませんでした。ページを読み込み直してから、もう一度お試しください。
        </p>
      )}

      {result?.ok === true && (
        // aria-live ＝ 中身が変わったら、読み上げソフトが読む（解答のあとに出る結果を伝える）
        <div className="mt-5" aria-live="polite" data-testid="sns-result">
          <p className={`mb-4 text-lg font-bold ${result.correct ? "text-ok" : "text-ng"}`}>{result.correct ? "◯ 正解" : "× 不正解"}</p>
          <AnswerSections
            domainLabel={domainLabel}
            topic={topic}
            answer={result.answer}
            selected={result.selected}
            correct={result.correct}
            expl={result.expl}
            choiceNotes={result.choiceNotes}
          />
        </div>
      )}
    </Card>
  );
}
