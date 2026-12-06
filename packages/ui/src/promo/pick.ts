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

import { NO_PROMO_EXAMS, type Promo, type PromoPlacement } from "./config";

/** 候補を集めるときに知りたい、ページのこと */
export type PromoContext = {
  /** 置いた場所 */
  placement: PromoPlacement;
  /** このページの試験 */
  exam: ExamId;
  /** このページの話題（記事のタグ。G-4）。なければ話題では重みを付けない */
  tags?: readonly Tag[];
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
