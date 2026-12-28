"use client";
/*
  ================================================================
  ResultView：結果画面（得点・分野別・問う力別・問題ごとの正誤と解説）
  ================================================================
  apps/aif の結果画面の形にならい、得点のすぐ下に「次にやること」、その下に分野別・問う力別の点、いちばん下に解説を並べます。
  解説は中問ごとに開け閉めでき、最初は満点でなかった中問だけを開いておきます（長くなりすぎないように）。

  ここに届く正解・解説は、提出のあとにサーバー（src/app/actions.ts の submitExam）が返したものです。
  "use client" にしているのは、解説の開け閉め（状態）を持つためです。

  ■ 答えたあとを見出しで区切る（2026-12-01 開発者の決定。参考：過去問道場の解説の画面）
    中問ごとに「分類」（分野・章・レクチャー・問う力）、小問ごとに「正解」（正解と、あなたの答えの ◯×）と「解説」の見出しを付けます。
    長い解説の中で「どこに何が書いてあるか」がすぐ分かり、読み上げソフトでも見出しで飛べるようにするためです。
    解説は薄い色の付いた枠（左に線）に入れて、問題文や選択肢と見分けやすくします。
    この部品（QuestionClassify・PartResult）は、1問ずつの画面（SingleView）でも使うので、両方に同じ形で効きます。
    解答中の画面（ExamRunner の PartView）には使わないので、解いている間の見た目は変わりません。

  ■ 次の回と、苦手な章への案内（2026-12-01 の UI の点検で足した。見本は apps/fe/src/components/result/ResultScreen.tsx）
    「次にやること」に、次の回を解くボタン（いちばん目立つ主なボタン）と、
    いちばん正答率が低かった章の「練習」「記事」へのリンクを置きます。
    以前は「もう一度解く」と「記録を見る」しかなく、続けて解きたい人や苦手な章を復習したい人が、一覧に戻って探す必要があったためです。
    このアプリはログインのないゲストだけのアプリで、どの回も登録なしで解けるので、次の回はそのまま勧めます。
    次の回・章の練習の第1回は、回のページ（サーバー）が sets.json から ID と名前だけを選んで渡します。
    どの章が苦手かは、採点の結果（byField。サーバーが計算した点）から、この画面で選びます。

  ■ 本番の点への換算はしない
    共通テストの平均点は年によって大きく動くので、「本番なら何点」とは言えません（docs/spec/11-biology.md 2-2）。

  ■ 次のステップ（G-4。2026-12-06。docs/spec/17-growth.md 5-3。packages/ui/src/NextSteps.tsx）
    解説のあと（画面のいちばん下）に「次のステップ」を出す（packages/roadmap の recommendNext）。
    共通テストには合格の目安がなく、この画面も「目安に届いたか」の値を持たない（本番の点に換算していない）ので、passed は渡さない。
    生物はほかの試験への道がないので、出るのはこの試験の練習と「〜とは？」の記事だけ。
    今解いた回・「次の回を解く」の回・苦手な章の練習（上の案内にあるもの）は exclude で外す（同じリンクを2度出さないため）。
    「この分野を記事で復習する」に出した記事も exclude で外す（M-1）。同じ記事が重なったときは、次のステップの側を外す。
    章と正答率を添えた上の欄のほうが「なぜその記事か」が分かり、画面の上のほうで先に目に入るため。

  ■ この分野を記事で復習する（M-1。2026-12-06。docs/spec/19-mini-quiz-backlinks.md。packages/ui/src/ReviewArticles.tsx）
    正答率 60%未満の章をすべて（最大3つ。なければいちばん低い章1つ）と、まちがえた問題の章について、
    その章の解説記事（記事の一覧 src/lib/articles.ts の relatedDomains で選んだもの）を並べる。選び方は packages/roadmap の pickReviewGroups。
    以前（2026-12-01〜）は、いちばん低い章の案内の中に記事を1本だけ出していた。記事はこちらにまとめ、
    いちばん低い章の案内には練習と用語へのリンクを残す（出せる記事が1本もないときだけ、記事の一覧へのリンクを残す）。
*/

import Link from "next/link";
import { useState } from "react";

import { recommendNext, stepHref } from "@study-shiken/roadmap/recommend";
import { articlesForDomain, pickReviewGroups, type ReviewArea } from "@study-shiken/roadmap/review";
import { NextSteps } from "@study-shiken/ui/NextSteps";
import { ReviewArticles } from "@study-shiken/ui/ReviewArticles";
import { fieldName, LECTURES, SKILLS, type FieldId } from "@study-shiken/bio-core/fields";
import type { GradedPart, GradedSet, ScoreRow } from "@study-shiken/bio-core/grading";
import { markNumbers } from "@study-shiken/bio-core/sets";
import { choiceSymbol } from "@study-shiken/bio-core/symbols";
import { markKey, type PublicQuestion } from "@study-shiken/bio-core/types";

import type { SetView } from "@/app/actions";
import { BlockView } from "@/components/BlockView";
import { LessonMovie } from "@study-shiken/ui/LessonMovie";
import { ChoicesView } from "@/components/ChoicesView";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ARTICLES } from "@/lib/articles";
import { entryLabels } from "@/lib/labels";

/** 回へのリンクに使う、回の最小限の情報（正解などは入れない） */
export type SetLink = { id: string; title: string };

/**
 * いちばん正答率が低かった章（分野）を選ぶ。
 * 全部の章が満点なら null（苦手な章はないので、案内を出さない）。同じ正答率なら、章の番号の小さい方。
 *
 * @param rows 分野別の点（採点の結果の byField）
 * @returns いちばん正答率が低かった章の番号。なければ null
 */
function weakestField(rows: ScoreRow<FieldId>[]): FieldId | null {
  const scored = rows.filter((r) => r.max > 0 && r.rate < 100);
  if (scored.length === 0) return null;
  return scored.reduce((min, r) => (r.rate < min.rate ? r : min)).key;
}

/**
 * 点のバーの並び（分野別・問う力別）。
 *
 * @param props.rows 点の並び
 * @param props.name 行の名前を作る関数
 */
function ScoreBars<K>({ rows, name }: { rows: ScoreRow<K>[]; name: (k: K) => string }) {
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={String(r.key)} className="text-sm">
          <div className="mb-1 flex flex-wrap justify-between gap-x-3">
            <span>{name(r.key)}</span>
            <span className="tabular-nums">
              <span className="font-bold">{r.rate}%</span>（{r.earned}/{r.max}点）
            </span>
          </div>
          {/* 正答率のバー（数字は上の文字で読み上げられるので、バーは読み上げない） */}
          <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
            <div className="h-full rounded-full bg-navy" style={{ width: `${r.rate}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 見出し「分類」「正解」「解説」の見た目（小さめの紺の太字。本文と区別できるように） */
const SUBHEAD = "mb-1.5 text-sm font-bold text-navy";

/**
 * 中問1つの「分類」（分野・章・レクチャー・問う力）。採点のあとの表示の先頭に出す。
 * どの章のどのレクチャーの問題だったかが分かると、教科書・授業資料のどこを復習すればよいかが分かるため。
 *
 * @param props.q 問題（正解・解説は入っていない問題文。分野・レクチャー・小問の問う力だけを使う）
 */
export function QuestionClassify({ q }: { q: PublicQuestion }) {
  // 問う力は小問ごとに付いているので、同じものを1つにまとめて出す（Set ＝ 同じ値を1つしか持たない入れ物）
  const skills = [...new Set(q.parts.map((p) => p.skill))].map((k) => SKILLS[k]);
  return (
    <section aria-labelledby={`classify-${q.id}`} data-testid="classify">
      <h3 id={`classify-${q.id}`} className={SUBHEAD}>
        分類
      </h3>
      {/* dl ＝ 「項目名と値」の組の一覧。grid-cols-[auto_1fr] ＝ 左の列は項目名の幅だけ、右の列は残りの幅（値が長いときは右の列の中で折り返す） */}
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-md border border-line p-3 text-sm">
        <dt className="text-sub">分野</dt>
        <dd className="min-w-0 break-words">
          分野{q.field}：{fieldName(q.field)}（授業の第{q.field}章）
        </dd>
        {LECTURES[q.lec] && (
          <>
            <dt className="text-sub">レクチャー</dt>
            <dd className="min-w-0 break-words">
              {q.lec}「{LECTURES[q.lec]}」
            </dd>
          </>
        )}
        <dt className="text-sub">問う力</dt>
        <dd className="min-w-0 break-words">{skills.join("・")}</dd>
      </dl>
    </section>
  );
}

/** 選択肢の番号を記号にする（未解答は「未解答」） */
const sym = (v: number | null) => (v === null ? "未解答" : choiceSymbol(v));

/**
 * 小問1つの答え合わせと解説。1問ずつの画面（src/components/single/SingleView.tsx）でも使う（2026-11-30）。
 * 並びは「問n（◯×と点）→ 問題文と選択肢 →『正解』の見出しと、解答番号ごとの正解・あなたの答え・◯× →『解説』の見出しと解説の枠」（2026-12-01）。
 *
 * @param props.part 小問（問題文）
 * @param props.graded 小問の採点の結果
 * @param props.numbers 解答番号の通し番号の一覧
 * @param props.questionId 問題の ID
 */
export function PartResult({
  part,
  graded,
  numbers,
  questionId,
}: {
  part: PublicQuestion["parts"][number];
  graded: GradedPart;
  numbers: Record<string, number>;
  questionId: string;
}) {
  // 選んでしまった誤答の「どの誤解か」を先に、それ以外の選択肢の説明をあとに出す
  const wrongPicked = graded.choiceNotes.filter((n) => graded.picked.includes(n.choice));
  const others = graded.choiceNotes.filter((n) => !graded.picked.includes(n.choice));
  return (
    <section aria-label={`問${part.no}`} className="space-y-3 border-t border-line pt-3">
      {/* 小問の名前を見出し（h3）にして、その下の「正解」「解説」（h4）がどの小問のものか、読み上げでも分かるようにする */}
      <h3 className="font-bold">
        問{part.no}{" "}
        <span className={graded.correct ? "text-ok" : graded.earned > 0 ? "text-ink" : "text-ng"}>
          {graded.correct ? "◯ 正解" : graded.earned > 0 ? "△ 一部正解" : "× 不正解"}
        </span>
        <span className="ml-2 text-sm font-normal text-sub tabular-nums">
          {graded.earned}/{graded.max}点
        </span>
      </h3>
      <BlockView blocks={part.stem} />
      <ChoicesView choices={part.choices} answer={graded.answer} picked={graded.picked} />
      <div data-testid="part-answer">
        <h4 className={SUBHEAD}>正解</h4>
        <ul className="space-y-1 text-sm">
          {graded.answer.map((a, i) => (
            <li key={i}>
              <span className="font-bold">解答番号 {numbers[markKey(questionId, part.no, i + 1)]}：</span>
              {/* 順不同の小問は、どの番号に書いても同じなので、正解は集まりとして見せる */}
              正解 {graded.scoring === "unordered" ? graded.answer.map(sym).join("・") + "（順不同）" : sym(a)}
              ／ あなたの解答 {sym(graded.picked[i])}{" "}
              {/* 色だけでなく、記号と文字でも正誤を示す */}
              <span className={`font-bold ${graded.markCorrect[i] ? "text-ok" : "text-ng"}`}>
                {graded.markCorrect[i] ? "◯" : "×"}
                <span className="sr-only">{graded.markCorrect[i] ? "正解" : "不正解"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {/*
        解説の枠。薄い青灰色（#f6f8fb）の地と左の線で、問題文・選択肢と見分けやすくする。
        min-w-0 ＝ 中の表や図が広くても、枠が画面の外へ広がらないようにする（375px の画面のため）。
        スマホ（640px 未満）では左右の余白を 8px に詰める（max-sm:px-2）。カード・この枠・下の「ほかの選択肢」の枠と、
        枠が3重に入れ子になり、390px の画面で「ほかの選択肢」の文の幅が 250px まで細くなっていたため（2026-12-12）
      */}
      <div className="min-w-0 rounded-md border-l-4 border-navy/50 bg-[#f6f8fb] p-3 max-sm:px-2" data-testid="part-explanation">
        <h4 className={SUBHEAD}>解説</h4>
        {/* tableCards ＝ 解説の表は、スマホでは行ごとのカードにする（BlockView.tsx の説明） */}
        <BlockView blocks={graded.expl} testId="explanation" tableCards />
        {(wrongPicked.length > 0 || others.length > 0) && (
          <div className="mt-3 rounded-md border border-line bg-white p-3 text-sm max-sm:p-2.5">
            <h5 className="mb-1 font-bold text-navy">ほかの選択肢</h5>
            <ul className="list-disc space-y-1 pl-5 max-sm:pl-4">
              {[...wrongPicked, ...others].map((n) => (
                <li key={n.choice}>
                  {choiceSymbol(n.choice)}
                  {graded.picked.includes(n.choice) && "（あなたの解答）"}：{n.note}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * 結果画面。
 *
 * @param props.result 採点の結果
 * @param props.set 回の情報（中問の名前を出すため）
 * @param props.questions 出題した問題（問題文と選択肢を表示するため）
 * @param props.saved この端末に記録できたか
 * @param props.onRestart 「もう一度解く」を押したとき
 * @param props.next 次の回。最後の回なら null（「次の回を解く」を出さない）
 * @param props.practiceByField 章ごとの練習の第1回（苦手な章の練習へのリンクに使う）
 */
export function ResultView({
  result,
  set,
  questions,
  saved,
  onRestart,
  next,
  practiceByField,
}: {
  result: GradedSet;
  set: SetView;
  questions: PublicQuestion[];
  saved: boolean;
  onRestart: () => void;
  next: SetLink | null;
  practiceByField: Partial<Record<number, SetLink>>;
}) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(result.items.filter((i) => i.earned < i.max).map((i) => i.id)));
  const byId = new Map(questions.map((q) => [q.id, q]));
  const labels = new Map(entryLabels(set).map((e) => [e.questionId, e.label]));
  const numbers = markNumbers(questions);
  const wrong = result.items.filter((i) => i.earned < i.max).length;
  // いちばん正答率が低かった章と、その章の練習
  const weak = weakestField(result.byField);
  const weakPractice = weak === null ? undefined : practiceByField[weak];
  /*
    この分野を記事で復習する（M-1。決め方はファイルの先頭の説明）。
    章ごとの点（byField）と、その章の記事（relatedDomains にその章を含む記事。packages/roadmap の articlesForDomain）。
    まちがえた問題の論点も章で数えるので、missed にも同じ並びを渡す（もう出した章は pickReviewGroups が外す）。
  */
  const reviewAreas: ReviewArea[] = result.byField.map((r) => ({
    key: String(r.key),
    label: `第${r.key}章 ${fieldName(r.key)}`,
    correct: r.earned,
    total: r.max,
    links: articlesForDomain(ARTICLES, r.key).map((a) => ({ href: `/articles/${a.slug}`, title: a.title })),
  }));
  const reviewGroups = pickReviewGroups({ areas: reviewAreas, missed: reviewAreas });
  const reviewHrefs = reviewGroups.flatMap((g) => g.links.map((l) => stepHref("bio", l.href)));
  // 次のステップ（G-4。決め方はファイルの先頭の説明。passed は渡さない）
  const roadmapSteps = recommendNext({
    where: "result",
    exam: "bio",
    exclude: [...[set.id, next?.id, weakPractice?.id].map((id) => (id ? stepHref("bio", `/sets/${id}`) : null)), ...reviewHrefs],
  });

  /** 中問1つの解説を開く・閉じる */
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
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className="num-display text-5xl text-navy" data-testid="score">
            {result.earned} / {result.max}点
          </span>
          <span className="text-sub" data-testid="score-rate">
            正答率 {result.rate}%（解答番号 {result.correctMarks} / {result.totalMarks} 個 正解）
          </span>
        </p>
        <p className="mt-2 text-sm text-sub">
          共通テストの平均点は年によって大きく変わるので、本番の点への換算はしていません。分野ごとの正答率を、復習の目安にしてください。
        </p>
      </Card>

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title mb-3">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {/* 次の回を、いちばん目立つ主なボタンにする（続けて解く人がいちばん多い操作なので） */}
          {next && (
            <LinkButton href={`/sets/${next.id}`} data-testid="result-next-set">
              次の回を解く（{next.title}）
            </LinkButton>
          )}
          {wrong > 0 && (
            <Button
              variant={next ? "secondary" : "primary"}
              onClick={() => document.getElementById("expl-title")?.scrollIntoView({ behavior: "smooth" })}
            >
              まちがえた問題の解説を見る
            </Button>
          )}
          <Button variant="secondary" onClick={onRestart}>
            もう一度解く
          </Button>
          <LinkButton href="/history" variant="secondary">
            この端末の記録を見る
          </LinkButton>
        </div>
        {/* いちばん正答率が低かった章の復習の案内（全部の章が満点なら出さない） */}
        {weak !== null && (
          <div className="mt-4 rounded-md bg-bg p-3 text-sm" data-testid="result-weak-field">
            <p>
              いちばん正答率が低かったのは「第{weak}章 {fieldName(weak)}」です。この章を復習してみましょう。
            </p>
            <ul className="mt-2 space-y-1">
              {weakPractice && (
                <li>
                  <Link href={`/sets/${weakPractice.id}`} className="text-navy underline underline-offset-4 hover:no-underline">
                    {weakPractice.title}を解く
                  </Link>
                </li>
              )}
              {/* 記事は下の「この分野を記事で復習する」に出す。出せる記事が1本もないときだけ、記事の一覧へ案内する */}
              {reviewGroups.length === 0 && (
                <li>
                  <Link href="/articles" className="text-navy underline underline-offset-4 hover:no-underline">
                    解説記事の一覧を見る
                  </Link>
                </li>
              )}
              <li>
                <Link href={`/words/chapter/${weak}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  第{weak}章の用語を見る
                </Link>
              </li>
            </ul>
          </div>
        )}
        {/* この分野を記事で復習する（M-1。出す記事がなければ何も出ない）。点で数えるので、単位は「点」 */}
        <ReviewArticles groups={reviewGroups} unit="点" className="mt-4" />
        <p className="mt-3 text-sm text-sub" data-testid="save-note">
          {saved
            ? "この結果は、この端末（ブラウザ）の中にだけ記録しました。サーバーには送っていません。"
            : "この端末に記録できませんでした（ブラウザの設定で、サイトのデータを保存しない形になっているかもしれません）。"}
        </p>
      </Card>

      <Card as="section" aria-labelledby="field-title">
        <h2 id="field-title" className="section-title mb-3">
          分野別の正答率
        </h2>
        <ScoreBars rows={result.byField} name={(k) => `分野${k}：${fieldName(k)}`} />
      </Card>

      <Card as="section" aria-labelledby="skill-title">
        <h2 id="skill-title" className="section-title mb-3">
          問う力ごとの正答率
        </h2>
        <ScoreBars rows={result.bySkill} name={(k) => SKILLS[k]} />
      </Card>

      <section aria-labelledby="expl-title">
        <h2 id="expl-title" className="section-title mb-3">
          解説
        </h2>
        <ol className="space-y-3">
          {result.items.map((item) => {
            const q = byId.get(item.id);
            if (!q) return null;
            const isOpen = open.has(item.id);
            return (
              <li key={item.id}>
                {/* max-sm:p-3 ＝ スマホでは内側の余白を 12px に詰める（このカードの中に解説の枠が入れ子になり、文の幅が狭くなるため。2026-12-12） */}
                <Card className="max-sm:p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold">
                      {labels.get(item.id)}{" "}
                      <span className="tabular-nums text-sub">
                        {item.earned}/{item.max}点
                      </span>
                    </p>
                    <Button variant="secondary" onClick={() => toggle(item.id)} aria-expanded={isOpen} aria-controls={`expl-${item.id}`}>
                      {isOpen ? "解説を閉じる" : "解説を見る"}
                    </Button>
                  </div>
                  <div id={`expl-${item.id}`} hidden={!isOpen} className="mt-3 space-y-4 text-sm">
                    <QuestionClassify q={q} />
                    {q.lead && <BlockView blocks={q.lead} />}
                    {q.parts.map((p) => {
                      const g = item.parts.find((x) => x.no === p.no);
                      return g ? <PartResult key={p.no} part={p} graded={g} numbers={numbers} questionId={q.id} /> : null;
                    })}
                    {/* 動画解説（ある問題だけ。小問ごとではなく、問題〈中問〉全体で1本） */}
                    <LessonMovie movie={item.movie} headingLevel={3} />
                    {/*
                      関係する用語へのリンク（2026-11-29）。問題のレクチャーの用語の一覧（章の用語のページの、そのレクチャーの見出し）へ飛ぶ。
                      まちがえた問題の用語を、すぐ覚え直せるようにするため。
                    */}
                    {LECTURES[q.lec] && (
                      <p className="rounded-md bg-bg p-3" data-testid="result-words-link">
                        <Link href={`/words/chapter/${q.field}#lec-${q.lec}`} className="text-navy underline underline-offset-4 hover:no-underline">
                          レクチャー {q.lec}「{LECTURES[q.lec]}」の用語を見る
                        </Link>
                      </p>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 次のステップ（いちばん下。すすめるものがなければ何も出ない） */}
      <NextSteps steps={roadmapSteps} currentExam="bio" />
    </div>
  );
}
