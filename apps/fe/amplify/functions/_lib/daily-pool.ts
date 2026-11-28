/*
  ================================================================
  今日のおすすめ問題の「範囲の問題」を DB から読む（Lambda で共通）
  ================================================================
  範囲＝ゲストが解ける模擬試験の回（今は第1〜3回。shared/daily-question.ts の dailyPoolSetIds）に入っている問題。
  getDailyQuestion（問題を選ぶ）と submitDailyQuestion（ゲストの採点で、今日の問題かを確かめる）の両方が、
  同じ範囲を使う必要があるので、読み方をここにまとめています（2か所で書くと、片方だけ直して食い違うおそれがあるため）。
*/

import { dailyPool, dailyPoolSetIds } from "../../../shared/daily-question";
import { getExamSet } from "./db";

/**
 * 範囲の問題IDの一覧を読む（ID の順。重なりなし）。
 * セットが DB にない（投入前など）ときは、そのセットを飛ばす。
 *
 * @returns 問題IDの一覧
 */
export async function loadDailyPool(): Promise<string[]> {
  // Promise.all ＝ いくつかの読み込みを同時に始めて、全部が終わるのを待つ（1つずつ待つより速い）
  const sets = await Promise.all(dailyPoolSetIds().map((id) => getExamSet(id)));
  return dailyPool(sets.filter((s) => s !== undefined));
}
