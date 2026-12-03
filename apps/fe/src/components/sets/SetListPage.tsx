/*
  ================================================================
  SetListPage：モードごとのセット一覧のページの中身（/mock と /practice で共通）
  ================================================================
  見出し・説明・ほかのモードへのリンク、無料で解けることの案内、セット一覧（SetList）を並べます。
  サーバー側の部品なので、sets.json をここで読み、表示に使う項目だけを SetList に渡します
  （questionIds などの使わない項目をブラウザに送らないため）。

  このページはだれが見ても同じ（静的なページ）なので、案内の文は、ログインしているかどうかで変えません。
  利用者ごとに違う「前回の得点」だけを、ブラウザ側の SetList が読みます。

  ページの最後（フッターの手前）には、解く前に読むと役に立つ解説記事へのリンクを置きます
  （RelatedArticles。2026-11-21 の SEO の更新。個々の記事へ直接リンクする理由は、その部品の先頭のコメント）。

  ■ 一覧のページに中身を集める（2026-11-21 の SEO の更新。開発者の決定）
    セットの開始画面（/sets/…）は、回ごとに違うのが「分野と難易度の内訳」だけで、互いによく似たページでした。
    そこで開始画面は検索に出さない（noindex, follow）ことにして、かわりにこの一覧のページを厚くし、検索にはこちらを出します。
    - 各回のカードに、その回の内訳を短い文で出す（src/lib/set-summary.ts の setFeatureText。開始画面の説明文と同じ関数）
    - 一覧の下に「選び方」（どの回から始めるか、模擬試験と練習の違い、試験時間）を出す（SetGuide）
    どちらも問題数・時間などの数字だけで、問題のテーマ名・本文は出しません（解く前に中身が分かってしまうため）。
    数字は sets.json・採点の決まり（shared/grading.ts）・選べる時間（shared/exam-session.ts）から読むので、
    回を足したり決まりを変えたりしても、ここを直さずに合います。
*/

import Link from "next/link";

import { RelatedArticles } from "@/components/article/RelatedArticles";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Card, Notice, PageHeader } from "@/components/ui/Card";
import { ExamHeading } from "@/components/ExamHeading";
import { SetList } from "@/components/sets/SetList";
import { featureSubCategoryLimit, setFeatureText } from "@/lib/set-summary";
import { countByCategory, getSetsByMode, getSetSummary, minutesLabel, MODE_PAGES } from "@/lib/sets";
import { CATEGORY_LABELS } from "@/types/question";

import { TIME_OPTIONS } from "../../../shared/exam-session";
import { SCORING_RULES, type ExamMode } from "../../../shared/grading";
import { GUEST_SET_LIMIT, isGuestSet } from "../../../shared/guest-access";

/*
  モードごとに、ページの最後に並べる解説記事（記事の名前は src/lib/articles.ts の ARTICLES の slug）。
  模擬試験は「本番と同じ形で解く」ので、時間配分・合格点・試験の全体の話を。
  練習は「分野ごとに力をつける」ので、勉強法・トレース・擬似言語の読み方を並べます。
  Record<ExamMode, ...> と型を付けているので、モードを増やしたのにここを書き忘れると、型チェックで気づけます。
*/
const ARTICLES_BY_MODE: Record<ExamMode, readonly string[]> = {
  mock: ["kamoku-b-time-management", "kamoku-b-passing-score", "kamoku-b-overview"],
  practice: ["kamoku-b-study-method", "kamoku-b-trace", "kamoku-b-pseudocode"],
};

/**
 * セット一覧のページ。
 *
 * @param props.mode "mock"（模擬試験）か "practice"（練習）
 */
export function SetListPage({ mode }: { mode: ExamMode }) {
  const page = MODE_PAGES[mode];
  const sets = getSetsByMode(mode).map((s) => ({
    id: s.id,
    title: s.title,
    questionCount: s.questionIds.length,
    minutes: s.minutes,
    guestOk: isGuestSet(s),
    // この回の内訳（分野と難易度ごとの問題数）を短い文にする。書く分野の数は、開始画面の説明文と同じ上限（模擬試験4・練習5）
    feature: setFeatureText(getSetSummary(s), featureSubCategoryLimit(mode)),
  }));
  // ログインしなくても解ける回の数（模擬試験 3・練習 5）。案内の文に使う
  const guestLimit = GUEST_SET_LIMIT[mode];
  const other = MODE_PAGES[mode === "mock" ? "practice" : "mock"];

  const rule = SCORING_RULES[mode];

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: page.title, href: page.href },
        ]}
      />
      {/* 見出しに試験の名前を小さく添える（2026-12-01。ExamHeading の説明） */}
      <PageHeader title={<ExamHeading>{page.title}</ExamHeading>} description={page.description}>
        <p className="text-sm">
          ほかの解き方：
          <Link href={other.href} className="text-navy underline">
            {other.title}
          </Link>
          ・
          <Link href="/single" className="text-navy underline">
            1問ずつ
          </Link>
        </p>
      </PageHeader>

      {/*
        すべてのセットが無料で解けることと、ログインしなくても解ける範囲の案内
        （2026-11-16 に有料プランをやめた。ゲストの範囲は shared/guest-access.ts）
      */}
      <Notice kind="info" title="すべて無料で解けます" className="mb-8">
        <p>
          第1〜{guestLimit}回は、ログインしなくても解けます。第{guestLimit + 1}回からは、無料のアカウントを作ってログインすると解けます。
          ログインすると、結果が記録に残ります。
        </p>
        {rule.kind === "points" && (
          <p className="mt-1 text-sm text-sub">
            {rule.maxScore}点満点で、{rule.passLine}点以上の回には「◯ 合格ライン到達」の印が付きます。
          </p>
        )}
      </Notice>

      {/* section には見出しを付け、aria-labelledby で結ぶ（読み上げソフトで「どのまとまりか」が伝わるように） */}
      <section aria-labelledby="set-list-heading">
        <h2 id="set-list-heading" className="mb-3 text-lg font-bold text-navy">
          セットを選ぶ
        </h2>
        <SetList sets={sets} />
      </section>

      {/* 選び方（どの回から・模擬試験と練習の違い・時間）。セットを選ぶ流れのじゃまにならないよう、一覧の下に置く */}
      <SetGuide mode={mode} />

      {/* 解く前に読む記事（ページの最後。セットを選ぶ流れのじゃまにならないように、一覧より下に置く） */}
      <RelatedArticles
        heading="解く前に読む記事"
        lead="はじめて解くときは、先に読んでおくと進めやすくなります。"
        slugs={ARTICLES_BY_MODE[mode]}
      />
    </main>
  );
}

/**
 * モード1つ分の「形」（1回の問題数・構成・標準の時間・採点）。選び方の表（SetGuide）の1行に使う。
 * 数字は、そのモードの第1回のセット（sets.json）と採点の決まり（SCORING_RULES）から読みます。
 * どの回も同じ形で作っている（shared/set-builder.ts）ので、第1回を代表にしています。
 *
 * @param mode "mock" か "practice"
 * @returns 表に出す文字。セットが1つもないときは undefined
 */
function modeShape(mode: ExamMode) {
  const first = getSetsByMode(mode)[0];
  if (!first) return undefined;
  const counts = countByCategory(first);
  const composition = (Object.keys(counts) as (keyof typeof counts)[])
    .filter((c) => counts[c] > 0)
    .map((c) => `${CATEGORY_LABELS[c]}${counts[c]}問`)
    .join("・");
  const rule = SCORING_RULES[mode];
  return {
    title: MODE_PAGES[mode].title,
    href: MODE_PAGES[mode].href,
    count: first.questionIds.length, // 1回の問題数（例：20）
    questions: `${first.questionIds.length}問（${composition}）`,
    minutes: minutesLabel(first.minutes),
    scoring: rule.kind === "points" ? `${rule.maxScore}点満点（${rule.passLine}点で合格ライン）` : "正解数",
    rounds: getSetsByMode(mode).length,
  };
}

/** modeShape の結果の型（ReturnType ＝ 関数が返す値の型。NonNullable ＝ そこから undefined を除いた型） */
type ModeShape = NonNullable<ReturnType<typeof modeShape>>;

/** 「模擬試験と練習の違い」の表の行（見出しと、モードの形から値を取り出す関数） */
const GUIDE_ROWS: { label: string; value: (s: ModeShape) => string }[] = [
  { label: "回数", value: (s) => `全${s.rounds}回` },
  { label: "1回の問題数", value: (s) => s.questions },
  { label: "標準の試験時間", value: (s) => s.minutes },
  { label: "採点", value: (s) => s.scoring },
];

/**
 * 一覧の下に出す「選び方」：どの回から始めるとよいか、模擬試験と練習の違い、試験時間。
 * サーバー側で作る（だれが見ても同じ）ので、検索エンジンも読めます。
 * 書いているのは、今の画面と仕様にあること（問題数・時間・採点・ログインの範囲・選べる時間）だけです。
 *
 * @param props.mode 今のページのモード（"mock" か "practice"）
 */
function SetGuide({ mode }: { mode: ExamMode }) {
  const shapes = (["mock", "practice"] as const).flatMap((m) => {
    const shape = modeShape(m);
    return shape ? [{ mode: m, ...shape }] : [];
  });
  // 開始画面で選べる時間（例：15分・25分・…・制限なし）。shared/exam-session.ts の TIME_OPTIONS から作る
  const timeChoices = TIME_OPTIONS.map((m) => minutesLabel(m)).join("・");
  const guestLimit = GUEST_SET_LIMIT[mode];
  const mock = modeShape("mock");
  const practice = modeShape("practice");

  return (
    <Card as="section" aria-labelledby="set-guide-heading" className="mt-8" data-testid="set-guide">
      <h2 id="set-guide-heading" className="mb-3 text-lg font-bold text-navy">
        選び方
      </h2>

      <h3 className="mb-1 font-bold">どの回から始めるとよいか</h3>
      <ul className="mb-4 list-disc space-y-1 pl-6">
        <li>はじめての人は、ログインしなくても解ける第1〜{guestLimit}回から、順に解くのがおすすめです。</li>
        <li>
          回ごとに、出る分野と難易度の数が違います。苦手な分野を多く解きたいときは、上の各回の内訳を見て、その分野が多い回を選べます。
        </li>
        {mock && practice && (
          <li>
            まだ慣れていないうちは、{practice.count}問の練習で問題の形に慣れ、仕上げに
            {mock.count}問・{mock.minutes}の模擬試験を通して解く順番がおすすめです。
          </li>
        )}
      </ul>

      <h3 className="mb-2 font-bold">模擬試験と練習の違い</h3>
      {/*
        table ＝ 行と列のある表。scope="col"・scope="row" を付けると、読み上げソフトが
        「どの見出しの値か」を伝えられます。スマホ幅（375px）で横にはみ出さないよう、外側を横にスクロールできる箱にしています。
      */}
      <div className="mb-4 overflow-x-auto">
        <table className="w-full min-w-[20rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              {/* 左上の角の見出し。空のままだと読み上げソフトで意味が伝わらないので、画面には出さない文字（sr-only）を入れる */}
              <th scope="col" className="py-1.5 pr-3">
                <span className="sr-only">項目</span>
              </th>
              {shapes.map((s) => (
                <th key={s.mode} scope="col" className="py-1.5 pr-3 font-bold">
                  {s.mode === mode ? (
                    s.title
                  ) : (
                    <Link href={s.href} className="text-navy underline">
                      {s.title}
                    </Link>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GUIDE_ROWS.map((row) => (
              <tr key={row.label} className="border-b border-line align-top">
                {/* 行の名前（「標準の試験時間」など）は、言葉の途中で折れないように折り返さない（2026-12-03） */}
                <th scope="row" className="py-1.5 pr-3 text-left font-normal whitespace-nowrap text-sub">
                  {row.label}
                </th>
                {shapes.map((s) => (
                  <td key={s.mode} className="py-1.5 pr-3">
                    {row.value(s)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="mb-1 font-bold">試験時間</h3>
      <ul className="list-disc space-y-1 pl-6">
        {mock && (
          <li>
            模擬試験は、本番（20問・100分）と同じく、{mock.count}問・標準{mock.minutes}で作っています。
          </li>
        )}
        <li>回を選んだあとの開始画面で、時間を選び直せます（標準のほか、{timeChoices}）。</li>
        <li>時間を決めて始めると、画面を閉じている間も時間は進みます。時間になると、それまでの解答で自動的に提出されます。</li>
      </ul>
    </Card>
  );
}
