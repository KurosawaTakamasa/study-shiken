/*
  ================================================================
  GradedDetail：1問（大問・小問）の答え合わせと解説
  ================================================================
  空欄ごとの正誤の表 → 空欄ごとの短い解説 → 問題全体の解説 → 関係する用語 → 出典 の順に並べます。
  回の結果の画面（ResultView）と、1問ずつの画面（single/SingleView）の両方で使います
  （2026-11-30 に ResultView から取り出した。同じ見た目の解説を2か所で書かないため）。

  ここに届く正解・解説は、解答のあとにサーバー（サーバーアクション submitExam・gradeSingle）が返したものです。
  状態を持たないので "use client" は付けていません（使う側の部品がブラウザで動くので、一緒にブラウザで動きます）。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import type { GradedItem, GradedQuestion } from "@study-shiken/joho1-core/grading";
import { markLabel, type PublicQuestion } from "@study-shiken/joho1-core/types";

import { ExplanationView } from "@/components/ExplanationView";

/**
 * 採点の単位の、答え方の注記（完答・順不同・部分点）。
 *
 * @param item 採点の単位の結果
 * @param hasChoice 解答群の空欄が入っているか（数値の桁は、全部の桁が合うのが当たり前なので「完答」と書かない）
 */
function itemNote(item: GradedItem, hasChoice: boolean): string {
  const notes: string[] = [];
  if (item.order === "any") notes.push("順不同");
  if (item.scoring === "each") notes.push("部分点あり");
  else if (item.blanks.length > 1 && hasChoice) notes.push("完答");
  return notes.length > 0 ? `（${notes.join("・")}）` : "";
}

/**
 * 1問の答え合わせと解説。
 *
 * @param props.graded 採点の結果（サーバーから届いたもの）
 * @param props.question 問題（空欄の種類を知るため）
 * @param props.relatedWords この問題の論点の用語（slug と名前。なければ出さない）
 * @param props.children 出典の前に入れるもの（結果の画面の「問題文をもう一度見る」など）
 */
export function GradedDetail({
  graded,
  question,
  relatedWords = [],
  children,
}: {
  graded: GradedQuestion;
  question: PublicQuestion;
  relatedWords?: { slug: string; term: string }[];
  children?: ReactNode;
}) {
  const typeOf = new Map(question.blanks.map((b) => [b.id, b.type]));
  return (
    <>
      {/* 空欄ごとの正誤。正誤は色だけでなく「◯」「×」と文字でも示す */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              {["空欄", "正解", "あなたの解答", "得点"].map((h) => (
                <th key={h} scope="col" className="border border-line bg-bg px-2 py-1 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {graded.items.map((item) => {
              const hasChoice = item.blanks.some((b) => typeOf.get(b) === "choice");
              const fmt = (vals: (string | null)[]) =>
                vals.map((v, i) => markLabel(typeOf.get(item.blanks[i]) ?? "choice", v)).join(item.order === "any" ? "・" : "");
              return (
                <tr key={item.blanks.join("")}>
                  <td className="border border-line px-2 py-1 font-bold whitespace-nowrap">
                    {item.blanks.join(item.order === "any" || hasChoice ? "・" : "")}
                    <span className="font-normal text-sub">{itemNote(item, hasChoice)}</span>
                  </td>
                  <td className="border border-line px-2 py-1 font-bold text-ok">{fmt(item.answer)}</td>
                  <td className="border border-line px-2 py-1">
                    <span className={item.correct ? "text-ok" : "text-ng"}>{item.correct ? "◯ " : "× "}</span>
                    {fmt(item.selected)}
                  </td>
                  <td className="border border-line px-2 py-1 tabular-nums whitespace-nowrap">
                    {item.earned} / {item.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {Object.keys(graded.blankNotes).length > 0 && (
        <ul className="space-y-1">
          {Object.entries(graded.blankNotes).map(([b, note]) => (
            <li key={b}>
              <span className="font-bold">{b}：</span>
              {note}
            </li>
          ))}
        </ul>
      )}
      <ExplanationView expl={graded.expl} />
      {/* 関係する用語（この問題の論点の用語。まちがえた問題の用語を、そのまま覚えに行けるように） */}
      {relatedWords.length > 0 && (
        <div data-testid="result-related-words">
          <p className="mb-1 font-bold">関係する用語</p>
          <ul className="flex flex-wrap gap-2">
            {relatedWords.map((w) => (
              <li key={w.slug}>
                <Link
                  href={`/words/${w.slug}`}
                  className="inline-flex min-h-11 items-center rounded-md border border-line bg-paper px-3 font-bold text-navy hover:border-navy"
                >
                  {w.term}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children}
      {graded.sources.length > 0 && (
        <div className="text-xs text-sub">
          <p className="font-bold">出典（内容を確かめた資料）</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {graded.sources.map((s) => (
              <li key={s.url + s.title}>
                <a href={s.url} className="underline underline-offset-4 hover:no-underline" rel="noopener noreferrer" target="_blank">
                  {s.title}
                </a>
                （{s.checked} 確認）
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
