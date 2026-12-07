/*
  ================================================================
  差し込む枠（PromoSlot）の「候補を集める」「1つ選ぶ」の計算（G-5）
  ================================================================
  画面の部品（PromoSlot.tsx・PromoRotator.tsx）から、計算だけを分けたファイルです。
  React に頼らない純粋な関数なので、単体テスト（packages/ui/src/promo-slot.test.ts）で、乱数を差し替えて確かめられます。

  ■ 開くたびに変わる（開発者の指示 2026-12-06「開くたびに変わるようにして」）
    候補（そのページの試験に合うもの）は、サーバーで決めます。だれが見ても同じなので、記事の静的な HTML に入れてよい。
    その中から1つを選ぶのは、ブラウザ（PromoRotator.tsx の useEffect）で、表示のあとに乱数で行います。
    サーバーで乱数を使うと、Cache Components（Next.js 16）のプリレンダリングで build が止まり、
    キャッシュした HTML が人によって変わってしまうためです。
*/

import type { ExamId } from "@study-shiken/roadmap/nodes";
import type { Tag } from "@study-shiken/roadmap/topics";

import { NO_PROMO_EXAMS, type Promo, type PromoPlacement, type PromoRole } from "./config";

/** 候補を集めるときに知りたい、ページのこと */
export type PromoContext = {
  /** 置いた場所 */
  placement: PromoPlacement;
  /** このページの試験 */
  exam: ExamId;
  /** このページの話題（記事のタグ。G-4）。なければ話題では重みを付けない */
  tags?: readonly Tag[];
  /**
   * 結果の画面で、このサイトの合格の目安に届いたか（届いた＝true。練習の回などで判定がないときは書かない）。
   * 届いていなければテキスト、届いていれば問題集・直前対策を先に出す（promoGroups）。
   */
  passed?: boolean;
};

/**
 * そのページの候補を返す（設定に書いた順）。この中から、ブラウザで1つを選ぶ（pickIndex）。
 *
 * 決まり（開発者の指示 2026-12-06「記事の話題に合うものを先に」）：
 *   0. 場所（placement）と試験（exams）が合うものだけ。試験に合わないものは、決して入らない。
 *   1. その中に、話題（tags）が記事のタグと重なるものがあれば、それだけを候補にする（ほかは出さない）。
 *      例：支援士のネットワークの記事 → ネスペの本・かしめペンチ。基本情報のプログラミングの記事 → HTML の本。
 *   2. 話題に合うものがなければ、試験に合うもの全部（どの試験にも合う充電器・キーボードなど）を候補にする。
 * 先頭は、JavaScript が動かないときや、選ぶ前の最初の表示に出す1件でもあります（PromoRotator.tsx）。
 *
 * @param promos 設定（ふつうは PROMOS）
 * @param ctx ページのこと
 * @returns 候補の配列（なければ空）
 */
export function promoCandidates(promos: readonly Promo[], ctx: PromoContext): Promo[] {
  // 情報Ⅰ・生物（高校生が多い）には、設定に何があっても紹介を出さない（config.ts の NO_PROMO_EXAMS）
  if (NO_PROMO_EXAMS.includes(ctx.exam)) return [];
  const forExam = promos.filter((p) => p.placement.includes(ctx.placement) && p.exams.includes(ctx.exam));
  const pageTags = new Set(ctx.tags ?? []);
  const onTopic = forExam.filter((p) => (p.tags ?? []).some((t) => pageTags.has(t)));
  return onTopic.length > 0 ? onTopic : forExam;
}

/**
 * 候補の中から、乱数で1つを選ぶ（どれも同じ確率）。
 *
 * @param count 候補の数
 * @param random 0 以上 1 未満の数を返す関数（ふつうは Math.random。テストでは決まった数を返す関数に差し替える）
 * @returns 選んだ番め（0 から count - 1）。候補がなければ -1
 */
export function pickIndex(count: number, random: () => number = Math.random): number {
  if (count <= 0) return -1;
  // Math.floor ＝ 小数を切り捨てる。random() が 1 未満なので、0〜count-1 のどれかになる（念のため min で上限をおさえる）
  return Math.min(count - 1, Math.floor(random() * count));
}

/**
 * 枠に並べる「まとまり」1つ。まとまりごとに、ブラウザで1件を選んで見せる（PromoRotator.tsx）。
 *   text・drill・cram … その使い方の種類の本（config.ts の PromoRole）
 *   course            … 講座
 *   goods             … 記事の話題に合う勉強の道具（支援士のネットワークの記事のかしめペンチなど）
 *   single            … 本も講座もないとき（勉強の道具など）。今までどおり、全部の中から1件だけ
 */
export type PromoGroup = { key: PromoRole | "course" | "goods" | "single"; items: Promo[] };

/** 場所ごとの、並べるまとまりの数の上限（記事の最後は3つ、結果の画面は、勉強のじゃまをしないよう2つまで） */
const MAX_GROUPS: Record<PromoPlacement, number> = { "article-end": 3, "result-below": 2, "mypage-bottom": 1 };

/**
 * 本の種類を並べる順番。
 *   記事の最後 … テキスト → 問題集 → 直前対策（読む順。勉強を始める人が多いので、テキストを先に）
 *   結果の画面 … 目安に届いていなければ テキスト → 問題集（基礎を固める）、
 *                届いていれば 問題集 → 直前対策 → テキスト（演習を増やして仕上げる）
 *
 * @param ctx ページのこと
 * @returns 種類の順番
 */
export function roleOrder(ctx: PromoContext): PromoRole[] {
  if (ctx.placement === "result-below") return ctx.passed ? ["drill", "cram", "text"] : ["text", "drill", "cram"];
  return ["text", "drill", "cram"];
}

/**
 * そのページに並べる「まとまり」を返す（2026-12-07。開発者の依頼「より効果的なアフィリエイト広告の出し方」）。
 *
 * 前は候補の全部から1件だけを出していましたが、1冊だけだと「自分に合う本か」が分かりにくいので、
 * 本は使い方の種類（テキスト・問題集・直前対策）ごとに1冊ずつ、比べられるように並べます。
 * 結果の画面では、点数（目安に届いたか）に合う種類を先に出します。
 *
 * 決まり：
 *   0. 候補は promoCandidates と同じ（試験・場所・話題で絞る。情報Ⅰ・生物は空）。
 *   1. 候補に本か講座があれば、本を種類ごとのまとまりにして roleOrder の順に並べ、講座があれば最後に1つのまとまりで足す。
 *      まとまりの数は MAX_GROUPS まで（講座があるときは、講座の分を1つ空ける）。
 *      勉強の道具は、記事の話題に合うもの（話題で選ばれたもの）だけを、枠が余っていれば最後に1つのまとまりで足す
 *      （どの記事にも合う充電器・キーボードは、本のほうが勉強に直接役立つので、本があるときは出さない）。
 *   2. 本も講座もなければ、候補全部を1つのまとまり（single）にする（今までと同じ。1件だけを出す）。
 *
 * @param promos 設定（ふつうは PROMOS）
 * @param ctx ページのこと
 * @returns まとまりの配列（なければ空）
 */
export function promoGroups(promos: readonly Promo[], ctx: PromoContext): PromoGroup[] {
  const base = promoCandidates(promos, ctx);
  const books = base.filter((p) => p.kind === "book");
  const courses = base.filter((p) => p.kind === "course");
  if (books.length === 0 && courses.length === 0) return base.length > 0 ? [{ key: "single", items: base }] : [];

  const max = MAX_GROUPS[ctx.placement];
  const bookGroups: PromoGroup[] = roleOrder(ctx)
    .map((role) => ({ key: role, items: books.filter((b) => (b.role ?? "text") === role) }))
    .filter((g) => g.items.length > 0);
  const groups: PromoGroup[] =
    courses.length === 0 ? bookGroups.slice(0, max) : [...bookGroups.slice(0, Math.max(0, max - 1)), { key: "course", items: courses }];
  const pageTags = new Set(ctx.tags ?? []);
  const onTopicGoods = base.filter((p) => p.kind === "goods" && (p.tags ?? []).some((t) => pageTags.has(t)));
  if (onTopicGoods.length > 0 && groups.length < max) groups.push({ key: "goods", items: onTopicGoods });
  return groups;
}
