/*
  E2E で使う、このサイトの試験の値（AIB）。CLF・SAA のアプリの tests/e2e/exam.ts と、ここだけが違う
  （テストの中身は3つのサイトで同じ。画面の部品を packages/cert-ui で共有しているため）。
*/

/** 試験の ID（回の ID の頭） */
export const EXAM = "aib";
/** 模擬試験の回の数（AIB は2回。packages/cert-core の試験の設定 mock.maxSets。CLF・SAA は3回） */
export const MOCK_SETS = 2;
/** 模擬試験の時間（分） */
export const MOCK_MINUTES = 170;
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "AWS AI ビジネスストラテジスト模試";
/**
 * 検索に載せる設定か（src/lib/site.ts の indexable と同じ値にする）。2026-12-03 に公開する（CLF・SAA と同じ）。
 * 公開すると、ページの noindex の印と robots.txt の中身が変わるので、テストの確かめ方もこの値で変える。
 */
export const INDEXABLE = true;
