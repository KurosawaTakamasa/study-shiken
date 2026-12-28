"use client";
/*
  ================================================================
  ResultView：結果画面（正答率・分野別の正答率・問題ごとの正誤と解説）
  ================================================================
  基本情報のアプリの結果画面の形にならい、得点のすぐ下に「次にやること」、その下に解説を並べます。
  解説は1問ずつ開け閉めでき、最初は不正解の問題だけを開いておきます（長くなりすぎないように）。

  ここに届く正解・解説は、提出のあとにサーバー（ゲストはサーバーアクション、ログイン中は API の操作 submitCertAttempt）が返したものです。
  ログイン中は結果が記録に残ったことを、ゲストにはログインすると記録が残ることを、「次にやること」の中で知らせます。
  "use client" にしているのは、解説の開け閉め（状態）を持つためです。

  ■ 次の回と、苦手な分野への案内（2026-12-01 の UI の点検で足した。基本情報の ResultScreen.tsx の「次にやること」が見本）
    - 「次の回を解く」… 一覧に戻らずに続けられるようにする。どの回を勧めるかは packages/cert-core/src/next-set.ts で決める。
      ゲストには、ログインなしで解ける回だけを勧める（解けない回を勧めても、開いた先でログインを求められるだけのため）。
    - 「苦手な分野を復習する」… いちばん正答率が低かった分野の、練習の第1回へのリンク。
      回と記事の一覧はサーバー側（回のページ）で作って、名前と URL だけを受け取る（正解などは含まない）。
  ■ この分野を記事で復習する（M-1。2026-12-06。docs/spec/19-mini-quiz-backlinks.md。packages/ui/src/ReviewArticles.tsx）
    正答率 60%未満の分野をすべて（最大3つ。なければいちばん低い分野1つ）と、まちがえた問題の分野について、
    その分野の解説記事（各アプリの記事の一覧の relatedDomains で選んだもの）を並べる。選び方は packages/roadmap の pickReviewGroups。
    以前は上の「苦手な分野を復習する」にいちばん低い分野の記事も並べていたが、記事はこちらにまとめた（同じ記事を2度出さないため）。

  ■ AWS AI（apps/aif/src/components/ResultView.tsx）からの変更（AWS-8。2026-12-02）
    - 試験の ID（exam）を受け取り、分野の名前と合格の目安を、試験の設定（packages/cert-core/src/exam-spec.ts）から出す。
    - 合格の目安は「このサイトの目安：CLF 70%・SAA 72%」と出す（開発者の決定 Q8。本番の換算スコアの計算方法は公開されていないため）。
    - 解説の中の問題文の下にも、コードのかたまり（q.code）を出す。
  ■ 情報処理安全確保支援士（SC）のための変更（2026-12-05）
    - 選択肢の記号は、試験の設定の labels（SC は ア〜エ）から出す。問題文の表・コード（q.blocks）と過去問の出典（q.source）も出す
    - 合格の目安の後ろの「本番の合格点」の説明は、試験の設定の passNote があればそれを出す（SC は「100点満点で60点が基準点」。
      AWS の「1,000点中◯点・換算の方法は非公開」の説明は、SC には当てはまらないため）
  ■ 次のステップ（G-4。2026-12-06。docs/spec/17-growth.md 5-3。packages/ui/src/NextSteps.tsx）
    解説のあと（画面のいちばん下）に、試験をまたぐ「次のステップ」を最大3つ出す（packages/roadmap の recommendNext）。
    - 目安に届いた（result.passed。得点の下の「このサイトの目安」と同じ判定）… 次の試験（CLF → SAA など）とその記事
    - 届いていない … 同じ試験の、話題の練習と「〜とは？」の記事。上の「苦手な分野を復習する」はそのまま残し、
      そこに出した練習・今解いた回・「次の回を解く」の回は exclude で外す（同じリンクを2度出さず、ほかの分野の練習を出すため）
    - 「この分野を記事で復習する」に出した記事も exclude で外す（M-1）。同じ記事が重なったときは、次のステップの側を外す。
      分野と正答率を添えた上の欄のほうが「なぜその記事か」が分かり、画面の上のほうで先に目に入るため。
*/

import Link from "next/link";
import { useState } from "react";

import { domainName, getExamSpec, PASS_RATE_NOTE, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { GradedSet } from "@study-shiken/cert-core/grading";
import type { PublicQuestion } from "@study-shiken/cert-core/types";
import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { pickReviewGroups, type ReviewArea } from "@study-shiken/roadmap/review";
import { NextSteps } from "@study-shiken/ui/NextSteps";
import { PromoSlot } from "@study-shiken/ui/PromoSlot";
import { ReviewArticles } from "@study-shiken/ui/ReviewArticles";

import { ChoiceText } from "./ChoiceText";
import { CodeBlockView } from "./CodeBlockView";
import { AnswerSections, PastSourceNote, QuestionBlocksView } from "./ExplanationView";
import { useGlossaryLinks } from "./GlossaryLinks";
import { Button, LinkButton } from "./ui/Button";
import { Card } from "./ui/Card";
import { roadmapExamOf } from "../lib/exam-ids";

/** 結果の画面に出す「次の回」（ID と名前だけ） */
export type NextSetLink = { id: string; title: string };

/** 分野ごとの復習のリンク（その分野の練習の第1回と、その分野の解説記事）。回のページ（サーバー側）で作る */
export type DomainLinks = Record<number, { practice: NextSetLink | null; articles: { slug: string; title: string }[] }>;

/**
 * 結果画面。
 *
 * @param props.exam 試験の ID（分野の名前・合格の目安に使う）
 * @param props.result 採点の結果
 * @param props.questions 出題した問題（問題文と選択肢を表示するため）
 * @param props.onRestart 「もう一度解く」を押したとき（解いた直後の結果画面）
 * @param props.restartHref 「もう一度解く」のリンク先（過去の受験の見直し /result/[attemptId] では、その回の開始画面へ）
 * @param props.saved 記録に残ったか（ログイン中に提出した）。ゲストなら false
 * @param props.late 締め切りを過ぎて届き、途中保存の解答で採点したか
 * @param props.loginHref ゲストに出す「ログイン」のリンク先（ログインのあと、この回に戻る）
 * @param props.setId 今解いた回の ID（苦手な分野の練習が、今の回と同じならリンクを出さないため）
 * @param props.next 次に解く回（ゲストなら解ける回だけ）。ないときは null か省略（ボタンを出さない）
 * @param props.domainLinks 分野ごとの復習のリンク。省略したら「苦手な分野を復習する」を出さない
 */
export function ResultView({
  exam,
  result,
  questions,
  onRestart,
  restartHref,
  saved,
  late = false,
  loginHref,
  setId,
  next,
  domainLinks,
}: {
  exam: ExamId;
  result: GradedSet;
  questions: PublicQuestion[];
  onRestart?: () => void;
  restartHref?: string;
  saved: boolean;
  late?: boolean;
  loginHref: string;
  setId?: string;
  next?: NextSetLink | null;
  domainLinks?: DomainLinks;
}) {
  const spec = getExamSpec(exam);
  // 解説の中の用語を用語集へのリンクにする設定（SC の回のページ・見直しのページだけが GlossaryLinksProvider で囲む。ほかの試験では null）
  const glossary = useGlossaryLinks();
  // 最初に開いておく解説：不正解の問題
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.items.filter((i) => !i.correct).map((i) => i.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const wrong = result.items.filter((i) => !i.correct).length;
  /*
    いちばん正答率が低かった分野（全問正解の分野しかないときは null）。
    同じ正答率なら、先に並んでいる（番号の小さい）分野にする。reduce ＝ 配列を1つの値にまとめる関数
  */
  const weakest = result.byDomain
    .filter((d) => d.total > 0 && d.rate < 100)
    .reduce<(typeof result.byDomain)[number] | null>((min, d) => (min === null || d.rate < min.rate ? d : min), null);
  const weakLinks = weakest && domainLinks ? domainLinks[weakest.domain] : undefined;
  const weakPractice = weakLinks?.practice && weakLinks.practice.id !== setId ? weakLinks.practice : null;
  /*
    この分野を記事で復習する（M-1。決め方はファイルの先頭の説明）。
    AWS・支援士は「分野」と「まちがえた問題の論点」のくくり方が同じ（分野の番号）なので、missed にも同じ並びを渡す
    （pickReviewGroups が、もう出した分野を外し、まちがえた問題のある残りの分野で枠を埋める）。
  */
  const reviewAreas: ReviewArea[] = domainLinks
    ? result.byDomain.map((d) => ({
        key: String(d.domain),
        label: `分野${d.domain}：${domainName(spec, d.domain)}`,
        correct: d.correct,
        total: d.total,
        links: (domainLinks[d.domain]?.articles ?? []).map((a) => ({ href: `/articles/${a.slug}`, title: a.title })),
      }))
    : [];
  const reviewGroups = pickReviewGroups({ areas: reviewAreas, missed: reviewAreas });
  // 道（roadmap）の試験の ID（G検定は cert-core の "gk" と違う "g-kentei"。lib/exam-ids.ts）
  const roadmapExam = roadmapExamOf(exam);
  const reviewHrefs = reviewGroups.flatMap((g) => g.links.map((l) => stepHref(roadmapExam, l.href)));
  // 次のステップ（G-4。決め方はファイルの先頭の説明）
  const roadmapSteps = recommendNext({
    where: "result",
    exam: roadmapExam,
    passed: result.passed,
    exclude: [...[setId, next?.id, weakPractice?.id].map((id) => (id ? stepHref(roadmapExam, `/sets/${id}`) : null)), ...reviewHrefs],
  });

  /** 1問の解説を開く・閉じる */
  function toggle(id: string) {
    const nextOpen = new Set(open);
    if (nextOpen.has(id)) nextOpen.delete(id);
    else nextOpen.add(id);
    setOpen(nextOpen);
  }

  return (
    // data-focus-screen ＝ 結果の画面の印（暗い表示と下のタブバーを使わない。packages/ui/src/mobile.css）
    <div className="space-y-6" data-testid="result" data-focus-screen>
      <Card as="section" aria-labelledby="score-title">
        <h2 id="score-title" className="section-title">
          結果
        </h2>
        <p className="mt-2">
          {/* num-display ＝ 大きな数字の決まり（字の幅をそろえ、字の間を少し詰める。packages/ui/src/brand.css。2026-12-05） */}
          <span className="num-display text-5xl text-navy" data-testid="score-rate">
            {result.rate}
            <span className="num-unit">%</span>
          </span>
          <span className="ml-3 text-sub">
            {result.correct} / {result.total} 問 正解
          </span>
        </p>
        <p className="mt-2 text-sm text-sub">
          {PASS_RATE_NOTE}：正答率 {spec.passRate}%
          {spec.passNote
            ? `（${spec.passNote}）。`
            : `（本番の合格点は 1,000 点中 ${spec.passRate * 10} 点ですが、スコアの計算方法は公開されていないので、ここでは正答率で示しています）。`}
        </p>
      </Card>

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title mb-3">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {wrong > 0 && (
            <Button onClick={() => document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth" })}>
              間違えた{wrong}問の解説を見る
            </Button>
          )}
          {/* 次の回。全問正解のときは、これをいちばん目立つボタンにする（間違いがあれば、解説を読むのが先なので2番め） */}
          {next && (
            <LinkButton href={`/sets/${next.id}`} variant={wrong > 0 ? "secondary" : "primary"} data-testid="next-set-link">
              次の回を解く（{next.title}）
            </LinkButton>
          )}
          {onRestart ? (
            <Button variant="secondary" onClick={onRestart}>
              もう一度解く
            </Button>
          ) : (
            restartHref && (
              <LinkButton href={restartHref} variant="secondary">
                もう一度解く
              </LinkButton>
            )
          )}
          {saved ? (
            <LinkButton href="/mypage" variant="secondary">
              マイページで成績を見る
            </LinkButton>
          ) : (
            <LinkButton href={loginHref} variant="secondary">
              ログインして記録を残す
            </LinkButton>
          )}
        </div>
        <p className="mt-3 text-sm text-sub" data-testid="save-note">
          {saved
            ? "この結果は記録に残りました。マイページで、分野別の正答率や受験の履歴を見られます。"
            : "ログインしないで解いたので、この結果は記録に残りません（登録は無料です）。"}
        </p>
        {late && (
          <p className="mt-2 text-sm font-bold text-ng">
            時間を過ぎてから届いたので、時間内に保存されていた解答で採点しました。
          </p>
        )}
        {weakest && weakPractice && (
          <div className="mt-4 border-t border-line pt-4" data-testid="weak-domain">
            <h3 className="font-bold">
              苦手な分野を復習する：<span className="jp-phrase">分野{weakest.domain}：{domainName(spec, weakest.domain)}</span>（{weakest.rate}%）
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
              <li>
                <Link href={`/sets/${weakPractice.id}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  この分野の練習（{weakPractice.title}）を解く
                </Link>
              </li>
            </ul>
          </div>
        )}
        {/* この分野を記事で復習する（M-1。出す記事がなければ何も出ない） */}
        <ReviewArticles groups={reviewGroups} className="mt-4" />
      </Card>

      <Card as="section" aria-labelledby="domain-title">
        <h2 id="domain-title" className="section-title mb-3">
          分野別の正答率
        </h2>
        <ul className="space-y-3">
          {result.byDomain.map((d) => (
            <li key={d.domain} className="text-sm">
              {/* スマホでは「分野名（左）｜正答率（右）」を折り返さずに並べる（正答率だけが次の行に落ちないように） */}
              <div className="mb-1 flex flex-wrap justify-between gap-x-3 max-sm:flex-nowrap">
                <span className="jp-phrase min-w-0">
                  分野{d.domain}：{domainName(spec, d.domain)}
                </span>
                <span className="tabular-nums max-sm:shrink-0 max-sm:text-right">
                  <span className="font-bold">{d.rate}%</span>
                  {/* スマホでは、問題数を正答率の下の行に出す（右の列が広くなりすぎないように） */}
                  <span className="max-sm:block max-sm:text-xs max-sm:text-sub">（{d.correct}/{d.total}問）</span>
                </span>
              </div>
              {/* 正答率のバー（数字は上の文字で読み上げられるので、バーは読み上げない） */}
              <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                <div className="h-full rounded-full bg-navy" style={{ width: `${d.rate}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <section aria-labelledby="expl-title">
        <h2 id="expl-title" className="section-title mb-3">
          解説
        </h2>
        <ol className="space-y-3">
          {result.items.map((item, n) => {
            const q = byId.get(item.id);
            if (!q) return null;
            const isOpen = open.has(item.id);
            return (
              <li key={item.id}>
                {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
                <Card className="max-sm:p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* 正誤は色だけでなく「◯」「×」と文字でも示す */}
                    <p className="font-bold">
                      問{n + 1}{" "}
                      <span className={item.correct ? "text-ok" : "text-ng"}>{item.correct ? "◯ 正解" : "× 不正解"}</span>
                    </p>
                    <Button variant="secondary" onClick={() => toggle(item.id)} aria-expanded={isOpen} aria-controls={`expl-${item.id}`}>
                      {isOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                  <div id={`expl-${item.id}`} hidden={!isOpen} className="mt-3 space-y-3 text-sm">
                    {q.source && <PastSourceNote source={q.source} />}
                    <p className="whitespace-pre-wrap">{q.question}</p>
                    {q.code && <CodeBlockView code={q.code} />}
                    {q.blocks && q.blocks.length > 0 && <QuestionBlocksView blocks={q.blocks} />}
                    <ul className="space-y-1">
                      {q.choices.map((c, i) => {
                        const label = spec.labels[i];
                        const isAns = item.answer.includes(label);
                        const picked = item.selected.includes(label);
                        return (
                          <li key={label} className={isAns ? "font-bold text-ok" : ""}>
                            {q.codeChoices ? (
                              // 選択肢がコードの問題（Python 3 実践試験の codeChoices）：記号の右に、等幅・折り返さず・横にスクロールで出す（ChoiceText）
                              <span className="flex gap-1">
                                <span className="shrink-0">{label}.</span>
                                <ChoiceText text={c} code>
                                  {isAns && "（正解）"}
                                  {picked && "（あなたの解答）"}
                                </ChoiceText>
                              </span>
                            ) : (
                              <>
                                {label}. {c}
                                {isAns && "（正解）"}
                                {picked && "（あなたの解答）"}
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    {/* 「分類」「正解」（あなたの答えの ◯×）「解説」の見出しで区切って出す（2026-12-01。ExplanationView.tsx の AnswerSections） */}
                    <AnswerSections
                      domainLabel={`分野${q.domain}：${domainName(spec, q.domain)}`}
                      topic={q.topic}
                      answer={item.answer}
                      selected={item.selected}
                      correct={item.correct}
                      expl={item.expl}
                      choiceNotes={item.choiceNotes}
                      movie={item.movie}
                      glossary={glossary}
                    />
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 次のステップ（いちばん下。すすめるものがなければ何も出ない） */}
      <NextSteps steps={roadmapSteps} currentExam={roadmapExam} />

      {/*
        差し込む枠（G-5。2026-12-07 から結果の画面にも）：対策の本の紹介（PR）。点数・解説・次のステップより下の、いちばん下に置く
        （勉強のじゃまをせず、広告を答えと見まちがえないため）。目安に届いていなければテキスト、届いていれば問題集から出す（packages/ui/src/PromoSlot.tsx）
      */}
      <PromoSlot placement="result-below" exam={roadmapExam} passed={result.passed} />
    </div>
  );
}
