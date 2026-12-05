/*
  E2E で使う、このサイトの試験の値（情報処理安全確保支援士 科目A-2。exam は "sc"）。AWS 認定のアプリの tests/e2e/exam.ts と、ここだけが違う
  （テストの中身は AWS 認定のサイトと同じ。画面の部品を packages/cert-ui で共有しているため）。
  2026-12-05 の時点では回のファイルが空（問題がそろってから組む）なので、回を解くテストは、回ができてから流す。
*/

/** 試験の ID（回の ID の頭） */
export const EXAM = "sc";
/** 模擬試験の回の数（SC は4回。packages/cert-core の試験の設定 mock.maxSets） */
export const MOCK_SETS = 4;
/** 模擬試験の問題数（新制度の科目A-2） */
export const MOCK_TOTAL = 25;
/** 模擬試験の時間（分。新制度の科目A-2） */
export const MOCK_MINUTES = 35;
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "情報処理安全確保支援士 模試";
/** 選択肢の記号（SC は ア〜エ。AWS 認定は A〜E） */
export const LABELS = ["ア", "イ", "ウ", "エ"] as const;
/**
 * 検索に載せる設定か（src/lib/site.ts の indexable と同じ値にする）。
 * 公開すると、ページの noindex の印と robots.txt の中身が変わるので、テストの確かめ方もこの値で変える。
 */
export const INDEXABLE = true;
