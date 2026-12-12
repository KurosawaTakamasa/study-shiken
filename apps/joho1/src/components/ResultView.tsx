"use client";
/*
  ================================================================
  ResultView：結果画面（得点・大問ごとの得点・分野ごとの得点・空欄ごとの正誤と解説）
  ================================================================
  AWS AI のアプリの結果画面（apps/aif/src/components/ResultView.tsx）の形にならい、得点のすぐ下に「次にやること」、
  その下に大問ごと・分野ごとの得点、いちばん下に問題ごとの解説を並べます。
  解説は1問ずつ開け閉めでき、最初は満点でなかった問題だけを開いておきます（長くなりすぎないように）。

  2026-12-01 の UI の点検で、「次にやること」に「次の回を解く」（主なボタン）と、
  いちばん得点の割合が低かった分野・論点の練習と記事へのリンクを足しました
  （基本情報のアプリの結果画面 apps/fe/src/components/result/ResultScreen.tsx の NextSteps と同じ考え方）。
  結果を見たあと、何を解けばよいかを迷わず選べるようにするためです。

  ここに届く正解・解説は、提出のあとにサーバー（サーバーアクション submitExam）が返したものです。
  結果はサーバーには残らず、この端末の localStorage にだけ残ります（ExamRunner が保存する）。
  "use client" にしているのは、解説の開け閉め（状態）を持つためです。

  ■ 次のステップ（G-4。2026-12-06。docs/spec/17-growth.md 5-3。packages/ui/src/NextSteps.tsx）
    解説のあと（画面のいちばん下）に「次のステップ」を最大3つ出す（packages/roadmap の recommendNext）。
    共通テストには合格の目安がなく、この画面も「目安に届いたか」の値を持たない（得点を本番に換算していない）ので、
    passed は渡さない ＝「届いたか分からない」として、この試験の話題の練習と「〜とは？」の記事を出す
    （ほかの試験〈基本情報〉へのすすめは、入口や記事の「次のステップ」に任せる）。
    今解いた回と「次の回を解く」の回は exclude で外す。上の「得点の割合が低かったところを練習する」は今のまま
    （分野の練習の一覧へのリンクで、回への直接のリンクではないので、行き先は重ならない）。
    「この分野を記事で復習する」に出した記事・論点のページも exclude で外す（M-1）。同じリンクが重なったときは、次のステップの側を外す。
    分野と得点の割合を添えた上の欄のほうが「なぜそのリンクか」が分かり、画面の上のほうで先に目に入るため。

  ■ この分野を記事で復習する（M-1。2026-12-06。docs/spec/19-mini-quiz-backlinks.md。packages/ui/src/ReviewArticles.tsx）
    得点の割合が 60%未満の分野をすべて（最大3つ。なければいちばん低い分野1つ）について、その分野の解説記事を並べ、
    残りの枠に、満点でなかった問題の論点（問題の主な論点 ＝ topics の先頭）の論点のページ（/topics/<ID>。論点の解説と練習の回）を並べる。
    選び方は packages/roadmap の pickReviewGroups。記事と論点の名前は、回のページ（サーバー）が studyLinks で渡す。
    以前（2026-12-01〜）は「得点の割合が低かったところを練習する」に、いちばん低い分野の記事と、いちばん低い論点のページを1つずつ
    並べていた。それをこちらへまとめ、上の欄には分野の練習の一覧へのリンクだけを残した（同じリンクを2度出さないため）。
*/

import Link from "next/link";
import { useState } from "react";

import type { GradedSet } from "@study-shiken/joho1-core/grading";
import { questionLabels, type SetSection } from "@study-shiken/joho1-core/sets";
import { areaName, type AreaId } from "@study-shiken/joho1-core/topics";
import type { PublicQuestion } from "@study-shiken/joho1-core/types";
import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { pickReviewGroups, tallyByKey, type ReviewArea } from "@study-shiken/roadmap/review";
import { NextSteps } from "@study-shiken/ui/NextSteps";
import { ReviewArticles } from "@study-shiken/ui/ReviewArticles";

import { GradedDetail } from "@/components/GradedDetail";
import { LOCAL_NOTE } from "@/components/GuestRecordList";
import { QuestionView } from "@/components/question/QuestionView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/**
 * 点数のバー（数字は横の文字で読み上げられるので、バーは読み上げない）。
 *
 * @param props.earned 得点
 * @param props.points 満点
 */
function ScoreBar({ earned, points }: { earned: number; points: number }) {
  const pct = points === 0 ? 0 : Math.round((earned / points) * 100);
  return (
    <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
      <div className="h-full rounded-full bg-navy" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * 問題の ID → その問題の論点に関係する用語（slug と用語の名前だけ）。
 * 回のページ（サーバー）で作って渡します。ここで用語のデータ全体を読み込むと、解答の画面の JavaScript が重くなるためです。
 */
export type RelatedWordMap = Record<string, { slug: string; term: string }[]>;

/** 次に解く回（ID と見出し）。回のページ（サーバー）が作って渡す */
export type NextSetRef = { id: string; title: string };

/**
 * 苦手な分野・論点の案内に使う材料（回のページ〈サーバー〉が作って渡す。記事の題名と論点の名前だけで、正解・解説は入っていない）。
 *   areaArticles … 分野（1〜4）→ その分野の解説記事
 *   topicPages   … 論点の ID → 論点の名前（論点のページ /topics/<ID> がある論点だけ）
 */
export type StudyLinks = {
  areaArticles: Record<number, { slug: string; title: string }[]>;
  topicPages: Record<string, string>;
};

/**
 * 得点の割合がいちばん低いもの（満点のものは除く）を選ぶ。
 * 同じ割合なら、満点の大きいほう（落とした点の多いほう）を選ぶ。
 *
 * @param items 名前と得点・満点の並び
 * @returns いちばん低いもの。すべて満点なら undefined
 */
function weakest<T extends { points: number; earned: number }>(items: T[]): T | undefined {
  const rate = (x: T) => (x.points === 0 ? 1 : x.earned / x.points);
  return items
    .filter((x) => x.points > 0 && x.earned < x.points)
    .sort((a, b) => rate(a) - rate(b) || b.points - a.points)[0];
}

/**
 * 結果画面。
 *
 * @param props.result 採点の結果
 * @param props.questions 出題した問題（問題文と空欄の種類を表示するため）
 * @param props.sections 回の区切り（問題の呼び名に使う）
 * @param props.onRestart 「もう一度解く」を押したとき
 * @param props.saved 端末に記録を残せたか（localStorage が使えないブラウザでは false）
 * @param props.relatedWords 問題ごとの関係する用語（解説の下に、用語のページへのリンクとして出す）
 * @param props.nextSet 次に解く回（最後の回なら null。「次の回を解く」を出さない）
 * @param props.studyLinks 分野の記事と論点のページ（省略すると、苦手な分野・論点の案内を出さない）
 * @param props.setId 今解いた回の ID（次のステップで、今の回を2度すすめないため。省略できる）
 */
export function ResultView({
  result,
  questions,
  sections,
  onRestart,
  saved,
  relatedWords = {},
  nextSet = null,
  studyLinks,
  setId,
}: {
  result: GradedSet;
  questions: PublicQuestion[];
  sections: SetSection[];
  onRestart: () => void;
  saved: boolean;
  relatedWords?: RelatedWordMap;
  nextSet?: NextSetRef | null;
  studyLinks?: StudyLinks;
  setId?: string;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.questions.filter((q) => q.earned < q.points).map((q) => q.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const labels = questionLabels(sections);
  const missed = result.questions.filter((q) => q.earned < q.points).length;

  // いちばん得点の割合が低かった分野（満点のものは除く）。「得点の割合が低かったところを練習する」の分野の練習へのリンクに使う
  const weakArea = weakest(result.byArea);

  /*
    この分野を記事で復習する（M-1。決め方はファイルの先頭の説明）。
    areas  … 分野（1〜4）ごとの得点と、その分野の解説記事
    missed … 問題の主な論点（topics の先頭）ごとの得点と、その論点のページ。論点のページがある論点だけを候補にする
             （ページのない論点へリンクすると、リンク切れになるため）。分野のキーと重ならないよう、分野は "area-" を付ける
  */
  const reviewAreas: ReviewArea[] = studyLinks
    ? result.byArea.map((a) => ({
        key: `area-${a.area}`,
        label: `(${a.area}) ${areaName(a.area)}`,
        correct: a.earned,
        total: a.points,
        links: (studyLinks.areaArticles[a.area] ?? []).map((x) => ({ href: `/articles/${x.slug}`, title: x.title })),
      }))
    : [];
  const topicScores = tallyByKey(
    result.questions.flatMap((g) => {
      const t = byId.get(g.id)?.topics[0];
      return t && studyLinks?.topicPages[t] ? [{ key: t, correct: g.earned, total: g.points }] : [];
    }),
  );
  const reviewMissed: ReviewArea[] = [...topicScores].map(([t, sc]) => ({
    key: t,
    label: `論点 ${t} ${studyLinks?.topicPages[t] ?? ""}`,
    correct: sc.correct,
    total: sc.total,
    links: [{ href: `/topics/${t}`, title: `論点 ${t} の解説と練習の回` }],
  }));
  const reviewGroups = pickReviewGroups({ areas: reviewAreas, missed: reviewMissed });
  const reviewHrefs = reviewGroups.flatMap((g) => g.links.map((l) => stepHref("joho1", l.href)));
  // 次のステップ（G-4。決め方はファイルの先頭の説明。passed は渡さない）
  const roadmapSteps = recommendNext({
    where: "result",
    exam: "joho1",
    exclude: [...[setId, nextSet?.id].map((id) => (id ? stepHref("joho1", `/sets/${id}`) : null)), ...reviewHrefs],
  });

  /** 1問の解説を開く・閉じる */
  function toggle(id: string) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpen(next);
  }

  return (
    // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
    <div className="space-y-6" data-testid="result" data-focus-screen>
      <Card as="section" aria-labelledby="score-title">
        <h2 id="score-title" className="section-title">
          結果
        </h2>
        <p className="mt-2">
          <span className="num-display text-5xl text-navy" data-testid="score">
            {result.earned}
          </span>
          <span className="ml-2 text-sub">/ {result.points} 点</span>
        </p>
        {result.points !== 100 && (
          <p className="mt-2 text-sm text-sub">この回は {result.points} 点満点です（本番は 100 点満点）。</p>
        )}
      </Card>

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title mb-3">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {/*
            次の回を解く（主なボタン）。このアプリは、すべての回を登録なしで解けるので、ゲストにもそのまま勧める。
            最後の回のときは出さず、解説を見るボタンを主なボタンにする
          */}
          {nextSet && (
            <LinkButton href={`/sets/${nextSet.id}`} data-testid="next-set-link">
              次の回を解く（{nextSet.title}）
            </LinkButton>
          )}
          {missed > 0 && (
            <Button
              variant={nextSet ? "secondary" : "primary"}
              onClick={() => document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth" })}
            >
              満点でなかった{missed}問の解説を見る
            </Button>
          )}
          <Button variant="secondary" onClick={onRestart}>
            もう一度解く
          </Button>
          <LinkButton href="/record" variant="secondary">
            これまでの記録を見る
          </LinkButton>
        </div>
        {/* 苦手な分野の練習（全部の分野が満点なら出さない） */}
        {studyLinks && weakArea && <WeakSpots area={weakArea.area} />}
        {/* この分野を記事で復習する（M-1。出すものがなければ何も出ない）。得点で数えるので、単位は「点」 */}
        <ReviewArticles groups={reviewGroups} unit="点" className="mt-4" />
        <p className="mt-3 text-sm text-sub" data-testid="save-note">
          {saved ? LOCAL_NOTE : "このブラウザでは記録を保存できませんでした（プライベートブラウズなど）。結果はこの画面でだけ見られます。"}
        </p>
      </Card>

      <Card as="section" aria-labelledby="section-title">
        <h2 id="section-title" className="section-title mb-3">
          大問ごとの得点
        </h2>
        <ul className="space-y-3" data-testid="section-scores">
          {result.sections.map((s) => (
            <li key={s.title} className="text-sm">
              <div className="mb-1 flex flex-wrap justify-between gap-x-3">
                <span>{s.title}</span>
                <span className="tabular-nums">
                  <span className="font-bold">{s.earned}</span> / {s.points} 点
                </span>
              </div>
              <ScoreBar earned={s.earned} points={s.points} />
            </li>
          ))}
        </ul>
        <h3 className="mt-5 mb-2 font-bold text-navy">分野ごとの得点</h3>
        <ul className="space-y-3">
          {result.byArea.map((a) => (
            <li key={a.area} className="text-sm">
              <div className="mb-1 flex flex-wrap justify-between gap-x-3">
                <span>
                  ({a.area}) {areaName(a.area)}
                </span>
                <span className="tabular-nums">
                  <span className="font-bold">{a.earned}</span> / {a.points} 点
                </span>
              </div>
              <ScoreBar earned={a.earned} points={a.points} />
            </li>
          ))}
        </ul>
      </Card>

      <section aria-labelledby="expl-title">
        <h2 id="expl-title" className="section-title mb-3">
          解説
        </h2>
        <ol className="space-y-3">
          {result.questions.map((g) => {
            const q = byId.get(g.id);
            if (!q) return null;
            const isOpen = open.has(g.id);
            return (
              <li key={g.id}>
                {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
                <Card className="max-sm:p-3" data-testid="result-question">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">
                      {labels.get(g.id)}：{q.title}
                      <span className={`ml-2 tabular-nums ${g.earned === g.points ? "text-ok" : "text-ng"}`}>
                        {g.earned} / {g.points} 点
                      </span>
                    </p>
                    <Button variant="secondary" onClick={() => toggle(g.id)} aria-expanded={isOpen} aria-controls={`expl-${g.id}`}>
                      {isOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                  <div id={`expl-${g.id}`} hidden={!isOpen} className="mt-3 space-y-4 text-sm">
                    {/* 空欄ごとの正誤・解説・関係する用語・出典（src/components/GradedDetail.tsx。1問ずつの画面と同じ部品） */}
                    <GradedDetail graded={g} question={q} relatedWords={relatedWords[g.id] ?? []}>
                      <details className="rounded-md border border-line p-3">
                        <summary className="min-h-11 cursor-pointer font-bold text-navy">問題文をもう一度見る</summary>
                        <div className="mt-3">
                          <QuestionView question={q} />
                        </div>
                      </details>
                    </GradedDetail>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 次のステップ（いちばん下。すすめるものがなければ何も出ない） */}
      <NextSteps steps={roadmapSteps} currentExam="joho1" />
    </div>
  );
}

/**
 * 「得点の割合が低かったところを練習する」の案内（2026-12-01）。得点の割合がいちばん低かった分野の、論点の練習の一覧へのリンク。
 * 2026-12-06（M-1）から、記事と論点のページへのリンクは「この分野を記事で復習する」（ReviewArticles）に移した
 * （60%未満の分野をすべて出す決まりにしたため。同じリンクを2度出さないため）。
 *
 * @param props.area いちばん低かった分野
 */
function WeakSpots({ area }: { area: AreaId }) {
  const linkClass = "text-navy underline underline-offset-4 hover:no-underline";
  return (
    <div className="mt-4 rounded-md border border-line p-3 text-sm" data-testid="weak-spots">
      <h3 className="font-bold text-navy">得点の割合が低かったところを練習する</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>
          分野 ({area}) {areaName(area)} の{" "}
          {/* 論点の練習の一覧の、その分野の見出し（id="area-<番号>"）へ飛ぶ */}
          <Link href={`/practice#area-${area}`} className={linkClass}>
            論点の練習
          </Link>
        </li>
      </ul>
    </div>
  );
}
