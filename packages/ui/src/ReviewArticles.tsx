/*
  ================================================================
  ReviewArticles：結果の画面の「この分野を記事で復習する」（M-1。docs/spec/19-mini-quiz-backlinks.md）
  ================================================================
  packages/roadmap の pickReviewGroups が選んだ分野（最大3つ）ごとに、分野の名前と正答率、その分野の解説記事へのリンクを並べます。
  基本情報・支援士・AWS（CLF・SAA・AIB・AIF）・情報Ⅰ・生物基礎の結果の画面で、同じ形で使います。

  ■ 見た目
    ・分野の名前と正答率は1行に。スマホでは、正答率が分野の名前の下に落ちても読めるよう、折り返してよい形（flex-wrap）にする。
    ・記事の題名は長い（50文字近い）ので、リンクは1行に1本、折り返して全部見せる（途中で「…」にしない）。
    ・色だけで「苦手」を伝えないよう、「60%未満」「まちがえた問題がある分野」などの理由を文字でも出す。
    ・色はアプリ共通の色の名前（text-navy・border-line など。packages/ui/src/brand.css）だけを使うので、
      暗い表示に切り替えたときも、各アプリの色の決まりに合わせて変わる。

  正解・解説は受け取りません（分野の名前・正答率・記事の題名と道だけ）。
  状態を持たず、"use client" も付けていないので、ブラウザ側の結果の画面の中にそのまま置けます。
  出すものがないとき（全問正解・記事がないとき）は、何も出しません（null）。
*/

import Link from "next/link";

import { WEAK_RATE_THRESHOLD, type ReviewGroup, type ReviewReason } from "@study-shiken/roadmap/review";

/** 理由ごとの、分野の名前の後ろに付ける短い札 */
const REASON_LABEL: Record<ReviewReason, string> = {
  weak: `正答率${Math.round(WEAK_RATE_THRESHOLD * 100)}%未満`,
  lowest: "いちばん低い分野",
  missed: "まちがえた問題がある分野",
};

/**
 * 「この分野を記事で復習する」の欄。
 *
 * @param props.groups pickReviewGroups の結果（0〜3個）。空なら何も出さない
 * @param props.title 見出し（既定「この分野を記事で復習する」。情報Ⅰのように、論点のページも並べるときに変える）
 * @param props.unit 正答率の後ろのかっこに出す単位（既定「問」。点で数える試験は「点」）
 * @param props.className 外側に足すクラス（上の余白など）
 */
export function ReviewArticles({
  groups,
  title = "この分野を記事で復習する",
  unit = "問",
  className = "",
}: {
  groups: readonly ReviewGroup[];
  title?: string;
  unit?: string;
  className?: string;
}) {
  if (groups.length === 0) return null;
  const linkClass = "text-navy underline underline-offset-4 hover:no-underline";
  return (
    <section className={`rounded-md border border-line bg-paper p-4 text-sm ${className}`} aria-labelledby="review-articles-title" data-testid="review-articles">
      <h3 id="review-articles-title" className="font-bold text-navy">
        {title}
      </h3>
      <p className="mt-1 text-sub">正答率の低かった分野と、まちがえた問題の分野・論点の解説です。</p>
      <ul className="mt-3 space-y-3">
        {groups.map((g) => (
          <li key={g.key} data-testid="review-group">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="jp-phrase font-bold">{g.label}</span>
              <span className="tabular-nums">
                {g.ratePercent}%（{g.correct}/{g.total}
                {unit}）
              </span>
              <span className="text-xs text-sub">{REASON_LABEL[g.reason]}</span>
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass} data-testid="review-article-link">
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
