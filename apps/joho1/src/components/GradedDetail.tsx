/*
  ================================================================
  GradedDetail：1問（大問・小問）の答え合わせと解説
  ================================================================
  「分類」「正解」「解説」の3つの見出しで区切って並べます（2026-12-01 UI の見直し。参考：過去問道場の答えのあとの画面）。
    分類 … 分野・問題の形（大問／小問）・論点
    正解 … あなたの答えの ◯×と得点、空欄ごとの正解・あなたの解答の表
    解説 … 空欄ごとの短い解説と、問題全体の解説（薄い色の枠に入れる）→ 関係する用語 → 出典
  見出しで区切るのは、長い解説の中でも「どこに何があるか」が一目で分かり、読みたいところへすぐ目を移せるようにするためです。
  解説だけ薄い色の枠に入れるのは、解答中の「白い紙に黒い文字」の問題文と見分けやすくするためです（問題文の見た目は変えない）。
  回の結果の画面（ResultView）と、1問ずつの画面（single/SingleView）の両方で使います
  （2026-11-30 に ResultView から取り出した。同じ見た目の解説を2か所で書かないため）。

  ここに届く正解・解説は、解答のあとにサーバー（サーバーアクション submitExam・gradeSingle）が返したものです。
  状態を持たないので "use client" は付けていません（使う側の部品がブラウザで動くので、一緒にブラウザで動きます）。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import type { GradedItem, GradedQuestion } from "@study-shiken/joho1-core/grading";
import { areaName, findTopic } from "@study-shiken/joho1-core/topics";
import { markLabel, type PublicQuestion } from "@study-shiken/joho1-core/types";

import { ExplanationView } from "@/components/ExplanationView";
import { LessonMovie } from "@study-shiken/ui/LessonMovie";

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
 * 区切りの見出し（「分類」「正解」「解説」）。
 * 下に細い線を引いて、区切りの始まりを分かりやすくする。解説の中の見出し（h4。左に太い線）とは見た目を変えて、取り違えないようにする。
 *
 * @param props.children 見出しの文字
 */
function PartHeading({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 border-b border-line pb-1 text-base font-bold text-navy">{children}</h3>;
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
  // 満点のときだけ「正解」（1問ずつの記録と同じ決まり。大問は空欄がたくさんあるので、部分点は「不正解」として得点を添える）
  const allCorrect = graded.earned === graded.points;
  // 論点の名前（一覧にない ID は出さない）
  const topics = question.topics.map((id) => findTopic(id)).filter((t) => t !== undefined);
  return (
    <>
      {/* ---------- 分類 ---------- */}
      <section data-testid="part-category">
        <PartHeading>分類</PartHeading>
        {/* dl ＝ 「項目名と値」の組の一覧。スマホの幅でも読めるよう、項目名と値を横に並べて、値の側だけ折り返す */}
        <dl className="space-y-1">
          <div className="flex gap-2">
            <dt className="shrink-0 text-sub">分野</dt>
            <dd className="min-w-0">
              ({question.area}) {areaName(question.area)}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="shrink-0 text-sub">問題の形</dt>
            <dd className="min-w-0">{question.kind === "daimon" ? "大問" : "小問"}</dd>
          </div>
          {topics.length > 0 && (
            <div className="flex gap-2">
              <dt className="shrink-0 text-sub">論点</dt>
              <dd className="min-w-0">{topics.map((t) => `${t.id} ${t.name}`).join("、")}</dd>
            </div>
          )}
        </dl>
      </section>

      {/* ---------- 正解 ---------- */}
      <section data-testid="part-answer">
        <PartHeading>正解</PartHeading>
        <p className="mb-2 font-bold">
          あなたの答え：
          {/* 色だけでなく、記号と文字でも正誤を示す（色の見分けにくい人にも分かるように） */}
          <span className={allCorrect ? "text-ok" : "text-ng"}>{allCorrect ? "◯ 正解" : "× 不正解"}</span>
          <span className="ml-2 font-normal tabular-nums">
            （{graded.earned} / {graded.points}点）
          </span>
        </p>
        {/*
          空欄ごとの正誤。正誤は色だけでなく「◯」「×」と文字でも示す。
          4つの列はどれも中身が短い（「ア」「⓪」「◯ ⓪」「3 / 3」など）ので、表の幅いっぱいに広げると、
          短い文字がマスの左にぽつんと寄って見える。そこで、どの列も折り返さず・左右も上下も中央にそろえる
          （ほかの表と同じ考え。packages/ui/src/table-layout.ts。2026-12-03）
        */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center">
            <thead>
              <tr>
                {["空欄", "正解", "あなたの解答", "得点"].map((h) => (
                  <th key={h} scope="col" className="border border-line bg-bg px-2 py-1 align-middle whitespace-nowrap">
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
                    <td className="border border-line px-2 py-1 align-middle font-bold whitespace-nowrap">
                      {item.blanks.join(item.order === "any" || hasChoice ? "・" : "")}
                      <span className="font-normal text-sub">{itemNote(item, hasChoice)}</span>
                    </td>
                    <td className="border border-line px-2 py-1 align-middle font-bold whitespace-nowrap text-ok">{fmt(item.answer)}</td>
                    <td className="border border-line px-2 py-1 align-middle whitespace-nowrap">
                      <span className={item.correct ? "text-ok" : "text-ng"}>{item.correct ? "◯ " : "× "}</span>
                      {fmt(item.selected)}
                    </td>
                    <td className="border border-line px-2 py-1 align-middle tabular-nums whitespace-nowrap">
                      {item.earned} / {item.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- 解説 ---------- */}
      <section data-testid="part-explanation" className="space-y-4">
        <PartHeading>解説</PartHeading>
        {/*
          解説は薄い青みの灰色の枠に入れ、左に紺の線を引く（ノートの「解説の欄」のように、問題文と見分けやすくする）。
          中の表・図・プログラムは白い地のまま（ExplanationView）なので、枠の色の上でも読みやすい。
          スマホ（640px 未満）では左右の余白を 8px に詰める（max-sm:px-2）。この枠はカードの中にあり、
          画面の端・カード・この枠の余白が重なって、文の幅が狭くなっていたため（2026-12-12）
        */}
        <div className="space-y-3 rounded-md border-l-4 border-navy/40 bg-[#f6f8fb] p-3 max-sm:px-2 sm:p-4" data-testid="explanation-box">
          {/* 動画解説（ある問題だけ。採点の応答に入っている） */}
          <LessonMovie movie={graded.movie} />
          {Object.keys(graded.blankNotes).length > 0 && (
            <ul className="space-y-1 leading-relaxed">
              {Object.entries(graded.blankNotes).map(([b, note]) => (
                <li key={b}>
                  <span className="font-bold">{b}：</span>
                  {note}
                </li>
              ))}
            </ul>
          )}
          <ExplanationView expl={graded.expl} />
        </div>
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
      </section>
    </>
  );
}
