/*
  E2E で使う、このサイトの試験の値（DVA。2026-12-21 に SAA のアプリの tests/e2e/exam.ts を写して作った）。
  テストの中身は CLF・SAA と同じです（画面の部品を packages/cert-ui で共有しているため）。
*/

import setsJson from "../../content/sets/sets.json";

/** 試験の ID（回の ID の頭） */
export const EXAM = "dva";
/** 模擬試験の時間（分） */
export const MOCK_MINUTES = 130;
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "AWS デベロッパー アソシエイト模試";
/**
 * 検索に載せる設定か（src/lib/site.ts の indexable と同じ値にする）。2026-12-21 に公開したので true。
 * 公開すると、ページの noindex の印と robots.txt の中身が変わるので、テストの確かめ方もこの値で変える。
 */
export const INDEXABLE = true;
/**
 * 回がもうあるか（content/sets/sets.json の回の数で決める）。
 * 2026-12-21 にサイトを作ったときは、問題がまだない（別の担当が変換する）ので、回は0です。
 * 回がないと、回を開いて解くテストは確かめようがないので飛ばします（test.skip）。
 * 問題が reviewed になり、回を組み直す（npm run content:build-sets -w dva）と、自動でそれらのテストも動くようになります。
 */
export const HAS_SETS = (setsJson as { sets: unknown[] }).sets.length > 0;
