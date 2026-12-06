/*
  ================================================================
  次にすすめるものを選ぶ：recommendNext
  ================================================================
  試験の地図（nodes.ts・edges.ts・topics.ts）から、「次のステップ」を最大3つ選びます
  （docs/spec/17-growth.md 5-2・5-3。画面に置くのは G-4）。
  画面に頼らない純粋な関数（同じ入力なら、いつも同じ結果を返し、外のものを書きかえない関数）なので、
  入口・記事・結果の画面のどこからでも呼べて、単体テストで決まりを確かめられます。

  ■ 決まり（where ＝ どの画面で出すか ごと）
    result（結果の画面）
      ・passed（合格の目安に届いた）
          1. 次の試験（step-up の道を先に、そのあと related の道）
          2. 1 の最初の試験の「〜とは？」の記事
          3. 同じ試験の、話題の練習
      ・passed でない（届いていない・分からない）
          1. 同じ試験の、話題の練習（tags の順）
          2. 同じ試験の「〜とは？」の記事
          ほかの試験はすすめない（まず今の試験の苦手を練習してほしいため）。
    article（記事の最後）
          1. 同じ試験の、記事のタグに合う練習（2つまで。次の試験を出す場所を残すため）
          2. 関係する試験（記事のタグと範囲が重なる試験を先に）
          3. 同じ試験の「〜とは？」の記事
    mypage（入口のマイページ）
          1. 次の試験（解いている試験から先の道）
          2. 同じ試験の、話題の練習
  ■ どの画面でも同じ決まり
    ・最大3つ（MAX_STEPS）。
    ・予定（planned）の試験は出さない（公開の時期を約束しないため）。予定の試験への道は、はじめから外す。
    ・同じもの（同じ href）を2度出さない。今の試験そのものは「次の試験」に出さない。
    ・studied（もう勉強している試験）は、「次の試験」としては後ろへ回す（出さないのではなく、ほかが足りないときに出す）。
    ・tags を渡さないときは、その試験の tags（nodes.ts）を使う。
    ・今の試験が公開中でない（予定・知らない id）ときは、何も返さない。
    ・exclude に渡した href は出さない（G-4。2026-12-06）。画面にもう同じリンクがあるもの（今読んでいる記事・今解いた回・
      「次の回を解く」・苦手な分野の練習）を2度出さないためです。外したぶんは、下の候補から繰り上げて3つまで埋めます。
*/

import { EDGES, type Edge } from "./edges";
import { getNode, isLive, type ExamId, type LiveExamNode } from "./nodes";
import { OVERVIEW_ARTICLES, TOPIC_LINKS, tagLabel, type Tag, type TopicLink } from "./topics";

/** 一度にすすめる数の上限（画面で3つより多いと、選ぶのが大変になるため） */
export const MAX_STEPS = 3;

/** どの画面で出すか */
export type Where = "article" | "result" | "mypage";

/** recommendNext に渡す、今の状況 */
export type RecommendContext = {
  where: Where;
  /** 今いる試験（記事・結果の試験。マイページでは、いちばん最近解いた試験） */
  exam: ExamId;
  /** 話題（記事のタグ・結果で苦手だった分野の話題）。なければ試験の tags を使う */
  tags?: readonly Tag[];
  /** 結果の画面で、合格の目安に届いたか */
  passed?: boolean;
  /** もう勉強している試験（ログイン中は API の overview、共通テストは localStorage から） */
  studied?: readonly ExamId[];
  /**
   * 出さないリンク（完全な URL。stepHref で作る）。画面の中に同じ行き先のリンクがもうあるときに渡す
   * （例：記事のページでは、その記事そのもの。結果の画面では、今解いた回と「次の回を解く」の回）。
   * null は無視する（stepHref の返り値や「次の回がないとき」を、そのまま並べて渡せるように）。
   */
  exclude?: readonly (string | null | undefined)[];
};

/**
 * 試験のアプリの中のページの、完全な URL を作る（exclude に渡す値を、recommendNext の href と同じ形にするため）。
 *
 * @param exam 試験
 * @param path アプリの中の道（"/sets/clf-p1-01" のように / から）
 * @returns 完全な URL。公開中でない試験なら null
 */
export function stepHref(exam: ExamId, path: string): string | null {
  const node = getNode(exam);
  return node && isLive(node) ? `${node.url}${path}` : null;
}

/** すすめるもの1つ */
export type NextStep = {
  /** 種類：ほかの試験・練習の回・記事 */
  kind: "exam" | "practice" | "article";
  /** リンク先（アプリの URL から始まる、完全な URL） */
  href: string;
  /** 画面に出す題 */
  title: string;
  /** すすめる理由（1文） */
  reason: string;
  /** どの試験のものか（画面で試験の絵柄〈ExamArt〉を出すのに使う） */
  examId: ExamId;
};

/* ---------------------------------------------------------------- 部品の関数 */

/**
 * 今の試験から進める「次の試験」を、すすめる順に並べる。
 *   step-up の道（from が今の試験）を先に、related の道（向きを問わない）をあとに。どちらも EDGES に書いた順。
 *   予定の試験・今の試験そのもの・2度目に出てきた試験は外す。最後に studied の試験を後ろへ回す。
 *
 * @param exam 今の試験
 * @param studied もう勉強している試験
 * @returns 試験と、その試験へ進む道の組の配列
 */
export function nextExams(exam: ExamId, studied: readonly ExamId[] = []): { node: LiveExamNode; edge: Edge }[] {
  const stepUps = EDGES.filter((e) => e.kind === "step-up" && e.from === exam).map((edge) => ({ id: edge.to, edge }));
  const related = EDGES.filter((e) => e.kind === "related" && (e.from === exam || e.to === exam)).map((edge) => ({
    // related は向きがないので、今の試験でないほうの端が「となりの試験」
    id: edge.from === exam ? edge.to : edge.from,
    edge,
  }));

  const seen = new Set<ExamId>([exam]);
  const result: { node: LiveExamNode; edge: Edge }[] = [];
  for (const { id, edge } of [...stepUps, ...related]) {
    const node = getNode(id);
    if (seen.has(id) || !node || !isLive(node)) continue;
    seen.add(id);
    result.push({ node, edge });
  }
  return moveStudiedToEnd(result, studied);
}

/**
 * studied にある試験を後ろへ回す。それ以外の並びは変えない（安定な並べかえ）。
 *
 * @param items 試験を含むものの配列
 * @param studied もう勉強している試験
 * @returns 並べかえた新しい配列（元の配列は変えない）
 */
function moveStudiedToEnd<T extends { node: LiveExamNode }>(items: T[], studied: readonly ExamId[]): T[] {
  const set = new Set(studied);
  return [...items.filter((x) => !set.has(x.node.id)), ...items.filter((x) => set.has(x.node.id))];
}

/**
 * 同じ試験の中で、話題に合う練習の回を選ぶ。tags の順に、各タグの TOPIC_LINKS を書いた順で並べ、同じ回は1度だけ。
 *
 * @param exam 試験
 * @param tags 話題
 * @returns 練習の回のつながりの配列
 */
export function practicesFor(exam: ExamId, tags: readonly Tag[]): TopicLink[] {
  const seen = new Set<string>();
  const result: TopicLink[] = [];
  for (const tag of tags) {
    for (const link of TOPIC_LINKS) {
      if (link.exam !== exam || link.tag !== tag || seen.has(link.practice.setId)) continue;
      seen.add(link.practice.setId);
      result.push(link);
    }
  }
  return result;
}

/** 「次の試験」の1つを、画面に出す形にする */
function examStep(node: LiveExamNode, edge: Edge): NextStep {
  return { kind: "exam", href: node.url, title: node.name, reason: edge.reason, examId: node.id };
}

/** 練習の回の1つを、画面に出す形にする。理由の文は、どの画面で出すかで変える */
function practiceStep(node: LiveExamNode, link: TopicLink, where: Where): NextStep {
  const label = tagLabel(link.tag);
  const reason =
    where === "article"
      ? `この記事の話題「${label}」を、問題で確かめられます。`
      : where === "result"
        ? `「${label}」の問題を、もう一度練習できます。`
        : `「${label}」の問題を練習できます。`;
  return {
    kind: "practice",
    href: `${node.url}/sets/${link.practice.setId}`,
    title: link.practice.label,
    reason,
    examId: node.id,
  };
}

/** 試験の「〜とは？」の記事を、画面に出す形にする。記事がない試験なら null */
function overviewStep(node: LiveExamNode, isNextExam: boolean): NextStep | null {
  const article = OVERVIEW_ARTICLES[node.id];
  if (!article) return null;
  return {
    kind: "article",
    href: `${node.url}/articles/${article.slug}`,
    title: article.title,
    reason: isNextExam
      ? "次の試験の形式と出題範囲を、記事で確かめられます。"
      : "試験の形式と出題範囲を、記事で確かめられます。",
    examId: node.id,
  };
}

/**
 * 候補を上から順に見て、同じ href と exclude の href を外し、最大 MAX_STEPS 個にする。
 *
 * @param candidates すすめる順に並べた候補（null は「その候補はない」）
 * @param exclude 出さない href（はじめから「もう出した」ことにして外す）
 * @returns 画面に出すもの
 */
function takeUnique(candidates: (NextStep | null)[], exclude: readonly string[] = []): NextStep[] {
  const seen = new Set<string>(exclude);
  const result: NextStep[] = [];
  for (const step of candidates) {
    if (!step || seen.has(step.href)) continue;
    seen.add(step.href);
    result.push(step);
    if (result.length === MAX_STEPS) break;
  }
  return result;
}

/* ---------------------------------------------------------------- 本体 */

/**
 * 次にすすめるものを、最大3つ選ぶ（決まりはファイルの先頭の説明）。
 *
 * @param ctx 今の状況（どの画面か・今の試験・話題・合格の目安に届いたか・もう勉強している試験）
 * @returns すすめる順に並べた NextStep の配列（0〜3個）
 */
export function recommendNext(ctx: RecommendContext): NextStep[] {
  const current = getNode(ctx.exam);
  if (!current || !isLive(current)) return [];

  const tags = ctx.tags && ctx.tags.length > 0 ? ctx.tags : current.tags;
  // null・undefined を除いた、出さない href の並び（型ガード〈h is string〉で、ここから下は string の配列として扱える）
  const exclude = (ctx.exclude ?? []).filter((h): h is string => typeof h === "string");
  // 練習は、exclude を先に外しておく（記事では「練習は2つまで」と数えるので、外す前に数えると1つ足りなくなるため）
  const practices = practicesFor(current.id, tags)
    .map((link) => practiceStep(current, link, ctx.where))
    .filter((step) => !exclude.includes(step.href));
  const exams = nextExams(current.id, ctx.studied);

  switch (ctx.where) {
    case "result": {
      if (!ctx.passed) {
        return takeUnique([...practices, overviewStep(current, false)], exclude);
      }
      const first = exams[0];
      return takeUnique([
        ...exams.map(({ node, edge }) => examStep(node, edge)),
        first ? overviewStep(first.node, true) : null,
        ...practices,
      ], exclude);
    }
    case "article": {
      // 記事のタグと範囲が重なる試験を先に（studied を後ろへ回した並びは、重なりが同じものの中で保つ）
      const tagSet = new Set(tags);
      const overlaps = (node: LiveExamNode) => node.tags.some((t) => tagSet.has(t));
      const sorted = [...exams.filter((x) => overlaps(x.node)), ...exams.filter((x) => !overlaps(x.node))];
      const studied = new Set(ctx.studied ?? []);
      const ordered = [...sorted.filter((x) => !studied.has(x.node.id)), ...sorted.filter((x) => studied.has(x.node.id))];
      return takeUnique([
        ...practices.slice(0, 2),
        ...ordered.map(({ node, edge }) => examStep(node, edge)),
        overviewStep(current, false),
        ...practices.slice(2),
      ], exclude);
    }
    case "mypage":
      return takeUnique([...exams.map(({ node, edge }) => examStep(node, edge)), ...practices], exclude);
  }
}
