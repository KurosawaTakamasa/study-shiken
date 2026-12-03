"use client";
/*
  ================================================================
  SingleRecordSection：マイページの「1問ずつの記録」（2026-11-30 開発者の依頼）
  ================================================================
  1問ずつのモード（/single）で解いた記録だけをまとめて出す欄です。4つのサイト（基本情報・AWS AI・情報Ⅰ・生物）で同じ形にしています
  （docs/spec/10-multi-exam.md 9-17）。
    1. 解いた数（のべ）・正解の数と正答率・「◯問中 ◯問を解いた」
    2. 分野別の正答率（1問ずつの解答だけ。「いちばん苦手」の印は、受験の「分野別の正答率」と同じ決まり）
    3. 間違えた問題の一覧（1問ずつで最後に解いたときに不正解だった問題。あとで正解すると消える）
    4. ボタン：「間違えた問題を解き直す」（/single?order=wrong）・「まだ解いていない問題を解く」（/single?order=unanswered）
       押すと、1問ずつのモードの「はじめ」の画面で、その出し方が選ばれた状態になる（読み込みは「開始する」を押してから）
    5. 1問ずつの記録が1件もなければ、欄の代わりに短い案内と /single へのリンク

  データは API の操作 getCertMyStats が集計したもの（single。packages/cert-core/src/my-stats.ts の summarizeSingleStats）です。
  AWS AI の部品（apps/aif/src/components/mypage/SingleRecordSection.tsx）の写しで、分野の名前を試験の設定から出すところだけが違います（AWS-8）。
  正解・解説は入っていません（本人の正誤の記録だけ）。

  "use client" を付けている理由：
    間違えた問題が多いときに最初の10件だけを出し、「すべて表示」で残りを出すため、状態（useState）を持つからです。
*/

import { domainName, getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { SingleStats } from "@study-shiken/cert-core/my-stats";
import { useState } from "react";

import { Button, LinkButton } from "../ui/Button";
import { Card } from "../ui/Card";

/** 間違えた問題を、最初に出す件数（長い一覧で、マイページが読みにくくならないように） */
const WRONG_FIRST = 10;

/**
 * ISO 形式の時刻を、日本の日付「11/30」の形にする。
 * timeZone を Asia/Tokyo と決めておくと、どの国の端末で見ても日本の日付になる。
 *
 * @param iso 例："2026-11-29T23:30:00.000Z"
 * @returns 例："11/30"
 */
function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });
}

/**
 * マイページの「1問ずつの記録」の欄（見出しつきのカード）。
 *
 * @param props.exam 試験の ID（分野の名前に使う）
 * @param props.single 1問ずつの記録（API の操作 getCertMyStats の返り値の single）
 */
export function SingleRecordSection({ exam, single }: { exam: ExamId; single: SingleStats }) {
  const spec = getExamSpec(exam);
  // useState ＝ 部品が覚えておく値。間違えた問題を全部出しているか
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? single.wrong : single.wrong.slice(0, WRONG_FIRST);
  // まだ解いていない問題が残っているか（全部解いたら「まだ解いていない問題を解く」は出さない）
  const hasUnanswered = single.solvedCount < single.poolTotal;

  return (
    <Card as="section" aria-labelledby="single-record-title" data-testid="single-record">
      <h2 id="single-record-title" className="mb-3 text-lg font-bold text-navy">
        1問ずつの記録
      </h2>

      {single.answered === 0 ? (
        // 5. 記録がまだないとき：数字の代わりに、短い案内とリンクだけを出す
        <div data-testid="single-record-empty">
          <p className="mb-3 text-sub">まだ1問ずつのモードで解いた記録がありません。分野と出し方を選んで、1問ずつ解いてみよう。</p>
          <LinkButton href="/single" variant="secondary">
            1問ずつ解く
          </LinkButton>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. 数字のまとめ。375px では3列だと窮屈なので、スマホは「名前 …… 数字」の1行ずつにする */}
          <dl className="grid gap-2 sm:grid-cols-3">
            <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
              <dt className="text-sm text-sub">解いた数</dt>
              <dd className="text-right sm:text-left">
                <span className="text-xl font-bold tabular-nums text-navy" data-testid="single-record-answered">
                  {single.answered}問
                </span>
                <span className="block text-xs text-sub">のべの数</span>
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
              <dt className="text-sm text-sub">正答率</dt>
              <dd className="text-right sm:text-left">
                <span className="text-xl font-bold tabular-nums text-navy" data-testid="single-record-rate">
                  {single.rate === null ? "—" : `${single.rate}%`}
                </span>
                <span className="block text-xs text-sub">正解 {single.correct}問</span>
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
              <dt className="text-sm text-sub">解いた問題</dt>
              <dd className="text-right sm:text-left">
                <span className="text-xl font-bold tabular-nums text-navy" data-testid="single-record-solved">
                  {single.solvedCount}問
                </span>
                <span className="block text-xs text-sub">全{single.poolTotal}問のうち</span>
              </dd>
            </div>
          </dl>

          {/* 4. ボタン。出し方を選んだ状態で、1問ずつのモードの「はじめ」の画面を開く（parseOrderQuery が読む） */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {single.wrong.length > 0 && (
              <LinkButton href="/single?order=wrong" data-testid="single-record-retry">
                間違えた問題を解き直す
              </LinkButton>
            )}
            {hasUnanswered && (
              <LinkButton
                href="/single?order=unanswered"
                variant={single.wrong.length > 0 ? "secondary" : "primary"}
                data-testid="single-record-unanswered"
              >
                まだ解いていない問題を解く
              </LinkButton>
            )}
          </div>

          {/* 2. 分野別の正答率（1問ずつの解答だけ。見た目は受験の「分野別の正答率」と同じ） */}
          <section aria-labelledby="single-record-domain" className="min-w-0 rounded-md border border-line p-4">
            <h3 id="single-record-domain" className="mb-3 font-bold">
              分野別の正答率
            </h3>
            <ul className="space-y-3">
              {single.byDomain.map((d) => (
                <li key={d.domain} className="text-sm">
                  <div className="mb-1 flex flex-wrap justify-between gap-x-3 max-sm:flex-nowrap">
                    <span className="jp-phrase min-w-0">
                      分野{d.domain}：{domainName(spec, d.domain)}
                      {/* 苦手な分野は、色だけでなく文字でも示す */}
                      {d.domain === single.weakestDomain && single.byDomain.length > 1 && (
                        <span className="ml-2 font-bold text-ng">（いちばん苦手）</span>
                      )}
                    </span>
                    <span className="tabular-nums max-sm:shrink-0 max-sm:text-right">
                      <span className="font-bold">{d.rate}%</span>
                      <span className="max-sm:block max-sm:text-xs max-sm:text-sub">（{d.correct}/{d.total}問）</span>
                    </span>
                  </div>
                  {/* 正答率のバー。数字は上の文字で読み上げられるので、バーは読み上げソフトに読ませない（aria-hidden） */}
                  <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                    <div className="h-full rounded-full bg-navy" style={{ width: `${d.rate}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/*
            3. 間違えた問題（1問ずつで、最後に解いたときに不正解だった問題）。
            section ではなく div にする（基本情報の同じ部品とそろえる。名前つきの section は「領域（region）」になり、
            同じ名前の領域がいくつもあると、読み上げソフトの利用者が区別しにくくなるため）
          */}
          <div className="min-w-0 rounded-md border border-line p-4">
            <h3 className="mb-1 font-bold">
              間違えた問題
              <span className="ml-2 text-sm font-normal text-sub tabular-nums">{single.wrong.length}問</span>
            </h3>
            <p className="mb-3 text-xs text-sub">1問ずつで、最後に解いたときに不正解だった問題です。解き直して正解すると、一覧から消えます。</p>
            {single.wrong.length === 0 ? (
              <p className="text-sm text-sub">ありません。最後に解いたときは、すべて正解しています。</p>
            ) : (
              <>
                <ul className="divide-y divide-line" data-testid="single-record-wrong-list">
                  {shown.map((w) => (
                    <li key={w.questionId} className="py-2 text-sm">
                      {/* 題は長いことがあるので、break-words でスマホ幅でも折り返す */}
                      <p className="min-w-0 font-bold break-words">{w.topic}</p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-sub">
                        <span>
                          分野{w.domain}：{domainName(spec, w.domain)}
                        </span>
                        <span>最後に解いた日 {shortDay(w.lastAnsweredAt)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
                {!showAll && single.wrong.length > WRONG_FIRST && (
                  <Button variant="secondary" className="mt-3" onClick={() => setShowAll(true)}>
                    すべて表示（あと{single.wrong.length - WRONG_FIRST}問）
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
