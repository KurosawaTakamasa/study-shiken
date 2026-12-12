/*
  ================================================================
  公開の問題ページの「解答 → 採点 → 解説」の部分（ブラウザ側の部品）
  ================================================================
  "use client" ＝ この部品はブラウザ側で動かす、という印です。
  「どの選択肢を選んだか」を覚えたり、ボタンを押したときに動いたりするには、ブラウザ側で動く必要があります
  （サーバー側の部品は、最初に HTML を作るだけで、押されたことを知れないため）。

  この部品が最初に受け取るのは、問題ID と選択肢の数だけです。正解・解説は受け取りません。
  「解答する」を押すと、サーバーの関数（actions.ts の gradeSnsAnswer）を呼び、
  そこで初めて、正誤と正解・解説がブラウザに届きます（正解を先に送らないため）。
*/
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { ExplanationView } from "@/components/question/ExplanationView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHOICES, type Choice } from "@/types/question";

import { gradeSnsAnswer, type SnsGradeResult } from "./actions";

/**
 * 解答ボタン・「解答する」ボタン・採点のあとの表示。
 *
 * @param props.questionId 問題ID（採点のときにサーバーへ送る）
 * @param props.optionCount 選択肢の数（解答ボタンの数）
 */
export function SnsAnswerPanel({ questionId, optionCount }: { questionId: string; optionCount: number }) {
  /*
    useState ＝ 部品に「覚えておく値」を持たせる React の機能。値が変わると、画面が描き直されます。
      chosen … 選んでいる答え（まだなら null）
      result … 採点の結果（まだなら null）
      failed … 採点できなかったか（通信の失敗など）
  */
  const [chosen, setChosen] = useState<Choice | null>(null);
  const [result, setResult] = useState<Extract<SnsGradeResult, { ok: true }> | null>(null);
  const [failed, setFailed] = useState(false);
  /*
    useTransition ＝ 時間のかかる処理（ここではサーバーでの採点）の「途中かどうか」を教えてくれる React の機能。
    isPending が true の間は、ボタンを「採点しています…」にして、2回押せないようにします。
  */
  const [isPending, startTransition] = useTransition();

  /** 「解答する」を押したとき：サーバーで採点して、結果を覚える */
  function answer() {
    if (!chosen) return;
    setFailed(false);
    startTransition(async () => {
      try {
        const graded = await gradeSnsAnswer(questionId, chosen);
        if (graded.ok) setResult(graded);
        else setFailed(true);
      } catch {
        // 通信が切れたときなど。画面を止めずに、もう一度試せるようにする
        setFailed(true);
      }
    });
  }

  const locked = result !== null || isPending; // 採点のあと・採点の途中は、答えを選び直せない

  return (
    <>
      <section aria-labelledby="sns-answer-heading" className="mb-4 rounded-lg border border-line bg-paper p-3 shadow-sm sm:p-4">
        <h2 id="sns-answer-heading" className="mb-3 text-sm font-bold">
          解答
          <span className="ml-2 font-normal text-sub">（選択中：{chosen ?? "なし"}）</span>
        </h2>
        {/* ボタンは 56px 四方（指で押しやすい大きさ。1問ずつモードの解答ボタンと同じ見た目） */}
        <div className="flex flex-wrap gap-2 sm:gap-3">
          {CHOICES.slice(0, optionCount).map((c) => (
            <button
              key={c}
              type="button"
              // aria-pressed ＝ 「押された状態か」を読み上げソフトに伝える属性
              aria-pressed={chosen === c}
              disabled={locked}
              onClick={() => setChosen(c)}
              className={`h-14 min-w-14 rounded-md border-2 px-3 text-xl font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel disabled:cursor-default ${
                chosen === c
                  ? "border-sel bg-sel text-white"
                  : "border-line bg-white text-ink enabled:hover:border-sel enabled:hover:bg-[#f3f6fb]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {!result ? (
        <div className="mb-8">
          <Button size="lg" className="w-full sm:w-auto" onClick={answer} disabled={!chosen || isPending}>
            {isPending ? "採点しています…" : "解答する"}
          </Button>
          {!chosen && <p className="mt-2 text-sm text-sub">選択肢から答えを1つ選ぶと、解答できます。</p>}
          {failed && (
            <p role="alert" className="mt-2 text-sm font-bold text-ng">
              採点できませんでした。通信の状態を確かめて、もう一度お試しください。
            </p>
          )}
        </div>
      ) : (
        <div className="mb-8">
          {/*
            正誤は、色だけでなく ◯・× の大きな記号と文字でも示す（色の見分けがつきにくい人にも伝わるように）。
            role="status" ＝ 中身が出たときに、読み上げソフトが読んでくれる場所
          */}
          <div
            role="status"
            data-testid="sns-verdict"
            className={`mb-4 flex items-center gap-3 rounded-lg border-2 px-4 py-3 ${
              result.correct ? "border-ok bg-green-50 text-ok" : "border-ng bg-red-50 text-ng"
            }`}
          >
            <span aria-hidden="true" className="text-4xl leading-none font-bold">
              {result.correct ? "◯" : "×"}
            </span>
            <p className="text-lg font-bold">
              {result.correct ? "正解です" : `不正解です（正解は ${result.questionKey.answer}）`}
            </p>
          </div>

          {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
          <Card as="section" className="mb-6 max-sm:p-3" aria-label="解説">
            {/* このページの見出しは h1 → h2（解答）なので、解説の中の見出しは h3（ExplanationView の説明） */}
            <ExplanationView questionKey={result.questionKey} headingLevel={3} />
          </Card>

          {/* ほかの問題への案内（どれも無料。2026-11-16 から） */}
          <section aria-labelledby="sns-next-heading">
            <h2 id="sns-next-heading" className="section-title mb-2">
              ほかの問題も解いてみませんか
            </h2>
            <p className="mb-4">
              本番の CBT に近い画面で、科目B の模擬試験と練習ができます。すべて無料で、模擬試験の第1〜3回と練習の第1〜5回は、会員登録なしで解けます。
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/mock" size="lg">
                模擬試験を見る
              </LinkButton>
              <LinkButton href="/practice" variant="secondary" size="lg">
                練習を見る
              </LinkButton>
            </div>
            {/* 解説のトレース表を自分で確かめたい人のために、擬似言語を動かすページへも案内する */}
            <p className="mt-4 text-sm">
              プログラムの動きを自分で確かめたいときは、
              <Link href="/playground" className="text-navy underline underline-offset-4 hover:no-underline">
                擬似言語を動かすページ
              </Link>
              で実行できます。
            </p>
          </section>
        </div>
      )}
    </>
  );
}
