/*
  ================================================================
  入口のホームの「いま取り組んでいる試験」の並べ方（2026-12-14 開発者の依頼）
  ================================================================
  開発者の依頼：「そこに表示するものを選べるようにしたい。配置もカードを動かすように変えたい」
  決めたこと（2026-12-14 開発者の回答）：
    - 選べるのは「試験ごと」（どの試験を出すか）
    - 選んだ内容と並び順は「アカウントに」覚える（どの端末で開いても同じ並びになる）
    - 動かし方は、自作のつかんで動かす部品＋「上へ・下へ」のボタン（ライブラリは足さない）

  ■ 覚える形（PortalHomeLayout）
    order  … 試験の並び順（上から）
    hidden … 出さない試験
    「出す試験の一覧」だけを覚えると、あとで新しく解き始めた試験が、一覧にないので出なくなってしまいます。
    そこで「並び順」と「出さない試験」を分けて覚え、どちらにもない試験（あとで始めた試験）は、いちばん下に出します。

  ■ 置き場所
    API（apps/api/src/routes/portal.ts）と画面（apps/portal）の両方が使うので、ここ（shared）に置きます。
    どれも純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）なので、単体テストで確かめられます。
*/

import type { PortalExamId } from "./portal-overview";

/**
 * 記録が残る試験の ID の一覧（並び順の値を確かめるのに使う。pyj ＝ Python 3 実践試験は 2026-12-15 の PY-4 に足した。
 * dva ＝ AWS デベロッパー アソシエイトは 2026-12-21 に足した）
 */
export const PORTAL_EXAM_IDS: readonly PortalExamId[] = ["fe", "aif", "clf", "saa", "aib", "sc", "gk", "pyj", "dva"];

/** 入口のホームの「いま取り組んでいる試験」の並べ方 */
export type PortalHomeLayout = {
  /** 試験の並び順（上から） */
  order: PortalExamId[];
  /** 出さない試験 */
  hidden: PortalExamId[];
};

/**
 * 値が試験の ID か。
 *
 * @param v 確かめる値
 */
function isExamId(v: unknown): v is PortalExamId {
  return typeof v === "string" && (PORTAL_EXAM_IDS as readonly string[]).includes(v);
}

/**
 * 試験の ID の配列を確かめる（知らない ID・重なり・多すぎる数は断る）。
 *
 * @param v 確かめる値
 * @param name エラーの文に入れる項目の名前
 * @returns 確かめた配列
 * @throws Error 形が違うとき（message は画面に出してよい日本語の文）
 */
function parseIdList(v: unknown, name: string): PortalExamId[] {
  if (!Array.isArray(v)) throw new Error(`${name}は配列で送ってください。`);
  if (v.length > PORTAL_EXAM_IDS.length) throw new Error(`${name}の数が多すぎます。`);
  if (!v.every(isExamId)) throw new Error(`${name}に、知らない試験が入っています。`);
  if (new Set(v).size !== v.length) throw new Error(`${name}に、同じ試験が2回入っています。`);
  return [...v];
}

/**
 * 画面から届いた並べ方を確かめる（API で、保存する前に必ず呼ぶ。API は画面を通さずに呼ぶこともできるため）。
 *
 * @param v 届いた値（{ order, hidden }）
 * @returns 確かめた並べ方
 * @throws Error 形が違うとき（message は画面に出してよい日本語の文）
 */
export function parsePortalHomeLayout(v: unknown): PortalHomeLayout {
  if (typeof v !== "object" || v === null) throw new Error("並べ方の形が違います。");
  const o = v as Record<string, unknown>;
  return { order: parseIdList(o.order, "並び順"), hidden: parseIdList(o.hidden, "出さない試験") };
}

/**
 * 表に保存した文字（JSON）を並べ方に戻す。壊れていたら null（＝並べ方を決めていない。既定の並びで出す）。
 *
 * @param text 表の列の値（なければ null）
 */
export function readPortalHomeLayout(text: string | null | undefined): PortalHomeLayout | null {
  if (!text) return null;
  try {
    return parsePortalHomeLayout(JSON.parse(text));
  } catch {
    return null;
  }
}

/**
 * 並べ方に合わせて、出す試験を選んで並べる。
 *   並べ方がない（null） … 渡された順（ふつうは最近解いた順）のまま
 *   並べ方がある         … order の順。order にない試験（あとで始めた試験）は、渡された順でいちばん下へ。hidden の試験は外す
 * 元の配列は変えず、新しい配列を返します。
 *
 * @param items 試験ごとの何か（exam を持つもの）
 * @param layout 並べ方（なければ null）
 * @returns 出す試験だけを並べた新しい配列
 */
export function arrangeByLayout<T extends { exam: PortalExamId }>(items: readonly T[], layout: PortalHomeLayout | null): T[] {
  if (!layout) return [...items];
  const rank = (exam: PortalExamId) => {
    const i = layout.order.indexOf(exam);
    return i === -1 ? layout.order.length : i; // order にない試験は、いちばん下
  };
  // Array の sort は安定（同じ順位のものは元の並びのまま）なので、order にない試験どうしは渡された順に並ぶ
  return items.filter((item) => !layout.hidden.includes(item.exam)).sort((a, b) => rank(a.exam) - rank(b.exam));
}
