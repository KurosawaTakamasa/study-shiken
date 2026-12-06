/*
  ================================================================
  結果の画面からの逆引き：「この分野を記事で復習する」に出す記事を選ぶ（M-1。docs/spec/19-mini-quiz-backlinks.md）
  ================================================================
  模擬試験・練習の結果から、苦手なところの解説記事へ移れるようにします。決まりは次のとおりです
  （計画書 19 の 1章 #4。開発者が 2026-12-06 に「全部おすすめで進めて」と承認）。

    1. 正答率が 60%未満（WEAK_RATE_THRESHOLD）の分野を、正答率の低い順にすべて出す（最大 MAX_REVIEW_GROUPS ＝ 3つ）。
       60%未満の分野が1つもないときは、満点でなかった分野のうち、いちばん正答率の低い分野を1つ出す
       （2026-12-01 から各アプリの結果の画面がしていた「いちばん低い分野1つ」と同じ動き）。
    2. 枠が残っていれば、まちがえた問題の分野・論点（missed）からも、正答率の低い順に足す。
    3. 分野ごとの記事は MAX_LINKS_PER_GROUP 本まで。同じ記事（同じ href）は、画面の中で1回だけ出す
       （上の分野で出した記事は、下の分野では外す。記事がなくなった分野は、見出しごと出さない）。

  「分野」と「論点」のくくり方は試験ごとに違います（基本情報は細かい分野 subCategory、AWS・支援士は分野 domain、
  情報Ⅰは分野と論点 ID、生物基礎は章）。そこで、この関数は「キー・名前・正解数・問題数・記事のリンク」だけを受け取り、
  どの記事を出すかは、各アプリが自分の記事の一覧（src/lib/articles.ts）から引いて渡します（同じことを2か所に書かないため）。

  画面や日付に関係しない「純粋な関数」（同じ引数なら必ず同じ結果を返す関数）なので、単体テスト（review.test.ts）で確かめられます。
  正解・解説は受け取りません（採点の結果の「何問中何問正解か」だけを使う）。
*/

/**
 * 「苦手な分野」とみなす正答率のしきい値（これより低い分野を出す）。
 * 出どころ：計画書 docs/spec/19-mini-quiz-backlinks.md の 1章 #4「正答率 60%未満の分野をすべて（最大3つ）」
 * （開発者の依頼 2026-12-06）。基本情報の科目B の合格基準（1,000点中600点）と同じ割合でもあります。
 */
export const WEAK_RATE_THRESHOLD = 0.6;

/** 出す分野の数の上限（同じく計画書 19 の 1章 #4「最大3つ」。多すぎると、どれから読めばよいか迷うため） */
export const MAX_REVIEW_GROUPS = 3;

/** 1つの分野に出す記事の数の上限（3分野 × 2本 ＝ 最大6本。スマホでも1画面に収まる長さにするため） */
export const MAX_LINKS_PER_GROUP = 2;

/** 記事へのリンク1つ（href はサイトの中の道。例："/articles/kamoku-b-array"） */
export type ReviewLink = { href: string; title: string };

/** 分野（または論点）1つ分の材料。各アプリが採点の結果と記事の一覧から作って渡す */
export type ReviewArea = {
  /** 分野・論点のキー（同じキーは1回だけ出す。分野と論点でくくり方が違う試験は、キーが重ならないようにする） */
  key: string;
  /** 画面に出す名前（例：「配列」「分野2：生成 AI の基礎」） */
  label: string;
  /** 正解した数（点で数える試験は、取った点） */
  correct: number;
  /** 問題の数（点で数える試験は、満点） */
  total: number;
  /** この分野の解説記事（向いている順）。ない分野は空の配列 */
  links: readonly ReviewLink[];
};

/** なぜその分野を出したか（画面の説明の文に使う） */
export type ReviewReason = "weak" | "lowest" | "missed";

/** 画面に出す分野1つ分 */
export type ReviewGroup = {
  key: string;
  label: string;
  /** 正答率（0〜100 の整数。画面に「40%」のように出す） */
  ratePercent: number;
  correct: number;
  total: number;
  reason: ReviewReason;
  /** 出す記事（1本以上、MAX_LINKS_PER_GROUP 本以下。ほかの分野と重ならない） */
  links: ReviewLink[];
};

/**
 * 正答率（0〜1）。問題が0問の分野は 1（満点）とみなす（苦手とは言えないため）。
 *
 * @param a 分野
 * @returns 正答率
 */
function rateOf(a: { correct: number; total: number }): number {
  return a.total > 0 ? a.correct / a.total : 1;
}

/**
 * 正答率の低い順に並べかえる（同じ正答率なら、問題の多い〈落とした数の多い〉分野を先に。それも同じなら元の順のまま）。
 * toSorted ＝ 元の配列を変えずに、並べかえた新しい配列を返す関数。
 *
 * @param areas 分野の並び
 * @returns 並べかえた新しい配列
 */
function byWeakness<T extends { correct: number; total: number }>(areas: readonly T[]): T[] {
  return areas.toSorted((a, b) => rateOf(a) - rateOf(b) || b.total - a.total);
}

/**
 * 結果の画面の「この分野を記事で復習する」に出す分野と記事を選ぶ（決まりはファイルの先頭）。
 *
 * @param input.areas 分野ごとの成績と記事（採点の結果の「分野別」。問題が0問の分野は無視する）
 * @param input.missed まちがえた問題の分野・論点ごとの成績と記事（満点でないものだけを使う）。
 *                     分野と同じくくり方の試験は、areas と同じものを渡してよい（もう出した分野は外す）
 * @param input.exclude 出さない記事の href（画面のほかの場所に、もう同じリンクがあるもの）
 * @returns 出す分野の並び（0〜MAX_REVIEW_GROUPS 個）。全問正解・記事が1本もないときは空
 */
export function pickReviewGroups(input: {
  areas: readonly ReviewArea[];
  missed?: readonly ReviewArea[];
  exclude?: readonly (string | null | undefined)[];
}): ReviewGroup[] {
  const scored = input.areas.filter((a) => a.total > 0);
  const weak = byWeakness(scored.filter((a) => rateOf(a) < WEAK_RATE_THRESHOLD));

  // 1. 60%未満の分野（なければ、満点でない分野のうち、いちばん低い分野を1つ）
  const candidates: { area: ReviewArea; reason: ReviewReason }[] =
    weak.length > 0
      ? weak.map((area) => ({ area, reason: "weak" as const }))
      : byWeakness(scored.filter((a) => a.correct < a.total))
          .slice(0, 1)
          .map((area) => ({ area, reason: "lowest" as const }));
  // 2. まちがえた問題の分野・論点（満点でないもの）を、正答率の低い順に後ろへ
  for (const area of byWeakness((input.missed ?? []).filter((a) => a.total > 0 && a.correct < a.total))) {
    candidates.push({ area, reason: "missed" });
  }

  // 3. 上から順に、記事の重なりを外しながら、MAX_REVIEW_GROUPS 個まで取る
  const seenKeys = new Set<string>();
  const seenHrefs = new Set((input.exclude ?? []).filter((h): h is string => typeof h === "string"));
  const groups: ReviewGroup[] = [];
  for (const { area, reason } of candidates) {
    if (groups.length >= MAX_REVIEW_GROUPS) break;
    if (seenKeys.has(area.key)) continue; // 同じ分野を2度出さない（areas と missed の両方にあるとき）
    seenKeys.add(area.key);
    const links = area.links.filter((l) => !seenHrefs.has(l.href)).slice(0, MAX_LINKS_PER_GROUP);
    // 記事が1本も残らない分野は出さない（見出しだけ出しても、押すものがないため）。枠も使わない
    if (links.length === 0) continue;
    for (const l of links) seenHrefs.add(l.href);
    groups.push({
      key: area.key,
      label: area.label,
      ratePercent: Math.round(rateOf(area) * 100),
      correct: area.correct,
      total: area.total,
      reason,
      links,
    });
  }
  return groups;
}

/**
 * 分野ごとの成績を、まちがえた問題のキーごとにまとめる（「問題1つ → 分野1つ」の試験で、missed を作るのに使う）。
 *
 * @param items 問題ごとの「分野・論点のキー」と「正解の点・満点」（正誤だけの試験は 1 か 0 と 1）
 * @returns キー → 正解の数（点）と問題の数（満点）。キーの初めて出た順
 */
export function tallyByKey(items: readonly { key: string; correct: number; total: number }[]): Map<string, { correct: number; total: number }> {
  const map = new Map<string, { correct: number; total: number }>();
  for (const i of items) {
    const cur = map.get(i.key) ?? { correct: 0, total: 0 };
    map.set(i.key, { correct: cur.correct + i.correct, total: cur.total + i.total });
  }
  return map;
}

/**
 * 記事の一覧から、分野の番号（relatedDomains）に合う記事を選ぶ（支援士・AWS・生物基礎の記事の一覧に使う）。
 * 分野の数が少ない記事（その分野だけを深く説明する記事）を先にし、同じなら一覧の順（読む順）のままにします
 * （「出題範囲の全体」の記事のように、全部の分野を持つ記事が、どの分野でも先頭に来ないように。
 * 基本情報の pickArticlesForSubCategory と同じ考え方）。
 *
 * @param articles 記事の一覧（各アプリの src/lib/articles.ts の ARTICLES）
 * @param domain 分野の番号
 * @returns 合う記事（slug と題名だけ。ない分野は空の配列）
 */
export function articlesForDomain(
  articles: readonly { slug: string; title: string; relatedDomains?: readonly number[] }[],
  domain: number,
): { slug: string; title: string }[] {
  return articles
    .filter((a) => a.relatedDomains?.includes(domain))
    .toSorted((a, b) => (a.relatedDomains?.length ?? 0) - (b.relatedDomains?.length ?? 0))
    .map((a) => ({ slug: a.slug, title: a.title }));
}
