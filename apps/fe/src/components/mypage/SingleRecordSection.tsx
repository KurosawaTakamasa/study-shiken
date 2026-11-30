"use client";
/*
  ================================================================
  SingleRecordSection：マイページの「1問ずつの記録」（2026-11-30 開発者の依頼）
  ================================================================
  1問ずつモード（/single）で解いた記録だけをまとめて出す欄です。4つのサイト（基本情報・AWS AI・情報Ⅰ・生物）で同じ形にしています
  （docs/spec/10-multi-exam.md 9-17）。
    1. 解いた数（のべ）・正解の数と正答率・「135問中 45問を解いた」
    2. 細かい分野別の正答率（1問ずつの解答だけ。「苦手」の印はマイページのほかの表と同じ決まり：5問以上で60%未満）
    3. 間違えた問題の一覧（1問ずつで最後に解いたときに不正解だった問題。あとで正解すると消える）
    4. ボタン：「間違えた問題を解き直す」（/single?order=wrong）・「まだ解いていない問題を解く」（/single?order=unanswered）
       押すと、1問ずつモードの「はじめ」の画面で、その出し方が選ばれた状態になる（読み込みは「開始する」を押してから）
    5. 1問ずつの記録が1件もなければ、欄の代わりに短い案内と /single へのリンク

  データは Lambda getMyStats が集計したもの（MyStats の single。shared/single-stats.ts の summarizeSingleStats）を、そのまま受け取ります。
  正解・解説は入っていません（本人の正誤の記録だけ）。

  "use client" を付けている理由：
    間違えた問題が多いときに最初の10件だけを出し、「すべて表示」で残りを出すため、「全部を表示しているか」の状態（useState）を持つからです。
*/

import { useState } from "react";

import { jstDate } from "../../../shared/date";
import type { SingleStats } from "../../../shared/single-stats";
import { singleHref } from "../../../shared/single-query";
import { StatList } from "@/components/mypage/WeaknessTable";
import { Button, LinkButton } from "@/components/ui/Button";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SUB_CATEGORY_LABELS } from "@/types/question";

/** 間違えた問題を、最初に出す件数（長い一覧で、マイページが読みにくくならないように） */
const WRONG_FIRST = 10;

/**
 * ISO 形式の日時を、日本の日付「2026年11月30日」にする（WrongList と同じ書き方。jstDate で、どこで動かしても日本の日付になる）。
 *
 * @param iso 例："2026-11-29T23:30:00.000Z"
 * @returns 例："2026年11月30日"
 */
function formatJstDate(iso: string): string {
  const [y, m, d] = jstDate(new Date(iso)).split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 数字1つ分（「解いた数　12問」など）。<dt>・<dd> は「用語と、その説明」の組を表す HTML の要素。
 * スマホ幅では「名前 …… 数字」の1行に、広い画面では「名前の下に数字」にする（マイページの概要と同じ形）。
 *
 * @param label 何の数字か
 * @param value 数字（単位つき）
 * @param note 数字の下に添える補足
 * @param testId E2E テストで探すための目印
 */
function Stat({ label, value, note, testId }: { label: string; value: string; note?: string; testId?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
      <dt className="shrink-0 text-sm text-sub">{label}</dt>
      <dd className="min-w-0 text-right sm:mt-1 sm:text-left">
        <span className="text-xl font-bold break-words text-navy tabular-nums" data-testid={testId}>
          {value}
        </span>
        {note && <span className="block text-xs break-words text-sub">{note}</span>}
      </dd>
    </div>
  );
}

/**
 * マイページの「1問ずつの記録」の中身（見出しは MyPageScreen の Section が付ける）。
 *
 * @param props.single 1問ずつの記録（Lambda getMyStats の返り値の single）
 */
export function SingleRecordSection({ single }: { single: SingleStats }) {
  // useState ＝ 部品が覚えておく値。間違えた問題を全部出しているか
  const [showAll, setShowAll] = useState(false);

  // 5. 1問ずつの記録がまだないとき：数字の代わりに、短い案内とリンクだけを出す
  if (single.answered === 0) {
    return (
      <div data-testid="single-record-empty">
        <p className="mb-3 text-sm text-sub">
          まだ1問ずつモードで解いた記録がありません。分野と難易度を選んで、1問ずつ解いてみよう。
        </p>
        <LinkButton href="/single" variant="secondary">
          1問ずつ解く
        </LinkButton>
      </div>
    );
  }

  const shown = showAll ? single.wrong : single.wrong.slice(0, WRONG_FIRST);
  // まだ解いていない問題が残っているか（全部解いたら「まだ解いていない問題を解く」は出さない）
  const hasUnanswered = single.solvedCount < single.poolTotal;

  return (
    <div className="space-y-5" data-testid="single-record">
      {/* 1. 数字のまとめ */}
      <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        <Stat label="解いた数" value={`${single.answered}問`} note="のべの数" testId="single-record-answered" />
        <Stat
          label="正答率"
          value={single.rate === null ? "—" : `${single.rate}%`}
          note={`正解 ${single.correct}問`}
          testId="single-record-rate"
        />
        <Stat
          label="解いた問題"
          value={`${single.solvedCount}問`}
          note={`全${single.poolTotal}問のうち`}
          testId="single-record-solved"
        />
      </dl>

      {/* 4. ボタン。出し方を選んだ状態で、1問ずつモードの「はじめ」の画面を開く（shared/single-query.ts の singleHref） */}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {single.wrong.length > 0 && (
          <LinkButton href={singleHref({ order: "wrong" })} data-testid="single-record-retry">
            間違えた問題を解き直す
          </LinkButton>
        )}
        {hasUnanswered && (
          <LinkButton
            href={singleHref({ order: "unanswered" })}
            variant={single.wrong.length > 0 ? "secondary" : "primary"}
            data-testid="single-record-unanswered"
          >
            まだ解いていない問題を解く
          </LinkButton>
        )}
      </div>

      {/* 2. 細かい分野別の正答率（マイページの「分野別・難易度別の正答率」と同じ部品・同じ「苦手」の印） */}
      <StatList title="細かい分野別の正答率" stats={single.bySubCategory} label={(k) => SUB_CATEGORY_LABELS[k]} />

      {/*
        3. 間違えた問題（1問ずつで、最後に解いたときに不正解だった問題）。
        section ではなく div にする。section に見出しの名前を付けると「領域（region）」になり、マイページの「間違えた問題」
        （すべての解答の一覧）と同じ名前の領域が2つできて、読み上げソフトの利用者が区別しにくくなるため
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
                  <p className="min-w-0 font-bold break-words">{w.theme}</p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-sub">
                    <span>
                      {CATEGORY_LABELS[w.category]}／{SUB_CATEGORY_LABELS[w.subCategory]}・難易度：{DIFFICULTY_LABELS[w.difficulty]}
                    </span>
                    <span>最後に解いた日 {formatJstDate(w.lastAnsweredAt)}</span>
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
  );
}
