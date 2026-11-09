"use client";
/*
  ================================================================
  WrongList：間違えた問題の一覧（マイページ。M9）
  ================================================================
  docs/spec/03-features.md 4-2「間違えた問題の一覧と解き直し（克服済みの表示）」。

  データは Lambda getMyStats が作ったもの（MyStats の wrong）を、そのまま受け取ります。
  shared/my-stats.ts の wrongQuestions で「克服していない問題 → 克服済み」の順に並べてあるので、
  この部品では並べ替えをしません。
  解き直しそのものは、1問ずつモード（/single）の「間違えた問題を解き直す」で行います。

  "use client" を付けている理由：
    件数が多いときに最初の20件だけを出し、「すべて表示」ボタンで残りを出すために、
    「今、全部を表示しているか」という状態（useState）を持つ必要があるからです。
    状態やクリックの処理は、ブラウザで動く「クライアントコンポーネント」でしか使えません。
    （表示する中身は本人の間違えた問題の一覧だけで、正解や解説は含まないので、ブラウザに送っても問題ありません）
*/

import Link from "next/link";
import { useState } from "react";

import { jstDate } from "../../../shared/date";
import type { WrongQuestion } from "../../../shared/my-stats";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SUB_CATEGORY_LABELS, UNCLASSIFIED } from "@/types/question";

/** 最初に表示する件数。長すぎる一覧でページが重く・読みにくくならないように */
const INITIAL_COUNT = 20;

/**
 * ISO 形式の日時を、日本の日付「2026年11月9日」の形にする。
 * toLocaleDateString を使わないのは、サーバーとブラウザで時刻の地域（タイムゾーン）が違うと、
 * 表示がずれたり、サーバーで作った HTML とブラウザの表示が食い違ったりするためです。
 * shared/date.ts の jstDate で、どこで動かしても日本の日付になるようにしています。
 *
 * @param iso 例："2026-11-08T23:30:00.000Z"
 * @returns 例："2026年11月9日"（日本では、すでに9日の朝8時半）
 */
function formatJstDate(iso: string): string {
  const [y, m, d] = jstDate(new Date(iso)).split("-").map(Number);
  return `${y}年${m}月${d}日`;
}

/**
 * 間違えた問題の一覧を表示する。
 *
 * @param props.wrong 間違えた問題（克服していないもの → 克服済み、の順）
 */
export function WrongList({ wrong }: { wrong: WrongQuestion[] }) {
  // useState … 部品が覚えておく値（状態）。値を変えると、画面が描き直される
  const [showAll, setShowAll] = useState(false);

  if (wrong.length === 0) {
    return <p className="text-sm text-sub">間違えた問題はありません。</p>;
  }

  const notOvercome = wrong.filter((w) => !w.overcome).length;
  const shown = showAll ? wrong : wrong.slice(0, INITIAL_COUNT);

  return (
    <div>
      <p className="mb-1 text-sm">
        まだ克服していない問題：<span className="font-bold tabular-nums">{notOvercome}問</span>
        <span className="text-sub">（全部で{wrong.length}問）</span>
      </p>
      <p className="mb-3 text-sm">
        <Link href="/single" className="text-navy underline">
          1問ずつモードの「間違えた問題を解き直す」で解き直せます
        </Link>
      </p>

      <ul className="divide-y divide-line rounded-md border border-line bg-paper">
        {shown.map((w) => (
          <li key={w.questionId} className="px-4 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              {/* テーマは長いことがあるので、break-words でスマホ幅でも折り返す */}
              <span className="min-w-0 break-words font-bold">{w.theme}</span>
              {w.overcome && (
                // 色だけでなく、記号「✓」と文字「克服済み」で伝える（色の見分けにくい人にも分かるように）
                <span className="shrink-0 text-sm font-bold text-ok">
                  <span aria-hidden>✓ </span>克服済み
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-sub">
              {CATEGORY_LABELS[w.category]}
              {/* 細かい分野が「未分類」のときは、出しても情報にならないので省く */}
              {w.subCategory !== UNCLASSIFIED && `／${SUB_CATEGORY_LABELS[w.subCategory]}`}
              ・難易度：{DIFFICULTY_LABELS[w.difficulty]}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-sub">
              <span>
                まちがえた回数 <span className="tabular-nums">{w.wrongCount}回</span>
              </span>
              <span>最後にまちがえた日 {formatJstDate(w.lastWrongAt)}</span>
            </p>
          </li>
        ))}
      </ul>

      {!showAll && wrong.length > INITIAL_COUNT && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-3 rounded border border-line bg-paper px-4 py-2 text-sm hover:border-navy"
        >
          すべて表示（あと{wrong.length - INITIAL_COUNT}問）
        </button>
      )}
    </div>
  );
}
