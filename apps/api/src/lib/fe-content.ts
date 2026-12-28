/*
  ================================================================
  基本情報の問題・正解・セットを読む（Cloudflare 移行の CF-4）
  ================================================================
  今の Lambda の部品 apps/fe/amplify/functions/_lib/db.ts のうち、Question・QuestionKey・ExamSet の表を読む関数を、
  API の Worker に同梱したファイル（src/content/fe-pool.json）から読む形に書き直したものです。
  関数の名前と返す形は、今の Lambda と同じにしています（移し替えた操作を、今の処理と見比べやすくするため）。
  DB に問い合わせないので、どれも async ではなく、すぐに値を返します。

  ■ 同梱したファイル
    scripts/build-fe-pool.ts が、本番に出してよい問題（reviewed・published）だけで作ります（CLAUDE.md ルール6）。
    Worker を組み立てるとき（Vite）に、JSON の中身がプログラムに取り込まれます。

  ■ 正解を先に送らない（CLAUDE.md ルール1）
    getKeys（正解・解説）を呼んでよいのは、採点が終わって「見てよい」と分かったあとだけです。
    getBodies が返す本文には、正解は入っていません（本文と正解は、もとのファイルから別々です）。
*/

import type { HistoryRow, QuestionMeta } from "../../../fe/shared/single-mode";
import type { BuiltSet } from "../../../fe/shared/set-builder";
import type { QuestionBody, QuestionKey } from "../../../fe/shared/types/question";
import poolJson from "../content/fe-pool.json";
import { withLessonMovie } from "./lesson-movies";

/** セット（今の ExamSet の項目と同じ形） */
export type ExamSetItem = BuiltSet;

export type { HistoryRow, QuestionMeta };

/** 同梱したファイルの中身（型を付け直す。JSON の読み込みは、"mock" などを string としか見ないため） */
const pool = poolJson as unknown as {
  sets: ExamSetItem[];
  bodies: Record<string, QuestionBody>;
  keys: Record<string, QuestionKey>;
};

/**
 * Object.hasOwn で「そのファイルに、その ID の問題があるか」を確かめる。
 * pool.bodies[id] とだけ書くと、id が "constructor" や "__proto__" のときに、
 * オブジェクトがもともと持っているもの（問題ではないもの）が返ってしまうためです（画面から届いた値で引くときの用心）。
 */
function own<T>(record: Record<string, T>, id: string): T | undefined {
  return Object.hasOwn(record, id) ? record[id] : undefined;
}

/**
 * セットを1件探す。なければ undefined。
 *
 * @param setId セットの ID（画面から届いた値。文字列でなければ見つからない扱い）
 */
export function getExamSet(setId: unknown): ExamSetItem | undefined {
  if (typeof setId !== "string") return undefined;
  return pool.sets.find((s) => s.id === setId);
}

/** すべてのセット（ファイルの順） */
export function allExamSets(): ExamSetItem[] {
  return pool.sets;
}

/**
 * 模擬試験の回の ID と名前だけを、第1回から順に返す（入口のマイページの「次にやること」で使う）。
 */
export function listMockSetRefs(): { id: string; title: string }[] {
  return pool.sets
    .filter((s) => s.mode === "mock")
    .sort((a, b) => a.number - b.number)
    .map((s) => ({ id: s.id, title: s.title }));
}

/**
 * 問題の本文を、渡した順に返す（正解・解説は入っていない）。
 *
 * @param ids 問題 ID の一覧（この順で返す）
 * @param allowMissing true なら、見つからない問題は飛ばす（解き直しの対象が、プールから外した問題だった場合など）。
 *                     false（省略時）なら、1つでも見つからなければエラー（セットとファイルの食い違い＝データの誤り）
 */
export function getBodies(ids: readonly string[], allowMissing = false): QuestionBody[] {
  return ids.flatMap((id) => {
    const body = own(pool.bodies, id);
    if (body) return [body];
    if (allowMissing) return [];
    throw new Error(`問題 ${id} が見つかりません`);
  });
}

/**
 * 正解・解説を、渡した順に返す。動画解説のある問題には、動画の情報（movie）も足す（lib/lesson-movies.ts）。
 * これを呼んでよいのは「採点が終わって、見てよいと分かったあと」だけです（CLAUDE.md の「絶対に守るルール」1）。
 *
 * @throws 1つでも見つからないとき（データの誤り）
 */
export function getKeys(ids: readonly string[]): QuestionKey[] {
  return ids.map((id) => {
    const key = own(pool.keys, id);
    if (!key) throw new Error(`問題 ${id} の正解が見つかりません`);
    return withLessonMovie("fe", key);
  });
}

/** すべての問題の「分類」だけを、ID の順に返す（1問ずつモードの絞り込みに使う） */
export function listQuestionMetas(): QuestionMeta[] {
  return Object.values(pool.bodies)
    .map((b) => ({ id: b.id, category: b.category, subCategory: b.subCategory, difficulty: b.difficulty }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 問題がプールにあるかを確かめる（誤り報告・評価で、ありもしない問題 ID の記録を作らないため）。
 *
 * @param questionId 問題 ID（画面から届いた値）
 */
export function questionExists(questionId: unknown): boolean {
  return typeof questionId === "string" && own(pool.bodies, questionId) !== undefined;
}
