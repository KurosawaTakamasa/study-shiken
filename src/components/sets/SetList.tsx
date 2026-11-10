"use client";
/*
  ================================================================
  SetList：セット一覧（模擬試験・練習で共通）
  ================================================================
  セット名・問題数・標準の試験時間・無料／有料・前回の得点を、カードの形で並べます
  （docs/spec/03-features.md 3章、見た目は docs/design/guidelines.md）。

  "use client" にしているのは、「前回の得点」がログイン状態やブラウザの保存場所によって変わり、
  ブラウザで読む必要があるためです（useLastResults）。セットの情報そのものは、
  ページ（サーバー側）が sets.json から読んで、props で渡します。

  有料セットにも、だれでも開始画面までは進めます。開始画面で、ゲストにはログインを、
  有料会員でない人には案内を出し、サーバー（Lambda）でも権利を確かめます。
*/

import Link from "next/link";

import type { LastResult } from "@/lib/guest-storage";
import { useLastResults } from "@/lib/use-last-results";

import { SCORING_RULES } from "../../../shared/grading";

/** 一覧に出すセットの情報（画面に渡すのは表示に使う項目だけ） */
export type SetListItem = {
  id: string;
  title: string;
  questionCount: number;
  minutes: number | null;
  isFree: boolean;
};

/*
  合格ライン（600点）は、採点の決まり（shared/grading.ts の SCORING_RULES）から読みます。
  画面に 600 と直接書くと、採点の決まりを変えたときに、ここだけ古い数字のまま残ってしまうためです。
*/
const MOCK_RULE = SCORING_RULES.mock;
const PASS_LINE = MOCK_RULE.kind === "points" ? MOCK_RULE.passLine : null;

/**
 * 前回の結果を、一覧のカード向けの短い文字にする。
 * 模擬試験は点数（例：720点）、練習は正解数（例：3/5問 正解）、まだ解いていなければ「未受験」。
 *
 * @param r 前回の結果（なければ undefined）
 */
function shortResult(r: LastResult | undefined): string {
  if (!r) return "未受験";
  return r.score !== null ? `${r.score}点` : `${r.correctCount}/${r.total}問 正解`;
}

/**
 * 前回の得点が合格ラインに届いているか（模擬試験だけ。練習は点数がないので false）。
 *
 * @param r 前回の結果
 */
function reachedPassLine(r: LastResult | undefined): boolean {
  return !!r && r.score !== null && PASS_LINE !== null && r.score >= PASS_LINE;
}

/**
 * セット一覧。
 *
 * @param props.sets 並べるセット（第1回から）
 */
export function SetList({ sets }: { sets: SetListItem[] }) {
  const last = useLastResults(sets.map((s) => s.id));

  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid="set-list">
      {sets.map((s) => {
        const r = last.bySetId[s.id];
        const passed = last.ready && reachedPassLine(r);
        return (
          <li key={s.id}>
            {/*
              カード全体を1つのリンク（<a>）にします。<div onClick> にしないのは、
              キーボード（Tab で移動・Enter で開く）や読み上げソフトで、ふつうのリンクとして使えるようにするためです。
              見た目は Card 部品と同じ枠にし、キーボードで選んだときは focus-visible の枠を出します。
            */}
            <Link
              href={`/sets/${s.id}`}
              className="flex h-full min-h-11 flex-col gap-2 rounded-lg border border-line bg-paper p-4 shadow-sm transition-colors hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel sm:p-5"
              data-set-id={s.id}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-lg font-bold text-navy">{s.title}</span>
                {/* 無料・有料は、色だけでなく文字と記号で示す（色の見分けにくい人にも伝わるように） */}
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${
                    s.isFree ? "border-ok text-ok" : "border-line text-sub"
                  }`}
                >
                  {s.isFree ? "無料" : "🔒 有料"}
                </span>
              </span>

              <span className="text-sm text-sub">
                {s.questionCount}問・{s.minutes === null ? "時間制限なし" : `${s.minutes}分`}
              </span>

              <span className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-2 text-sm">
                <span data-testid="last-score">
                  <span className="text-sub">前回：</span>
                  <span className="font-bold">{last.ready ? shortResult(r) : "…"}</span>
                </span>
                {passed && (
                  // 合格ラインに届いた印も、色だけでなく「◯」と文字で示す
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-bold text-ok">
                    ◯ 合格ライン到達
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
