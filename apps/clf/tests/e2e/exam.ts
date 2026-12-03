/*
  E2E で使う、このサイトの試験の値（CLF）。SAA のアプリの tests/e2e/exam.ts と、ここだけが違う
  （テストの中身は2つのサイトで同じ。画面の部品を packages/cert-ui で共有しているため）。
*/

/** 試験の ID（回の ID の頭） */
export const EXAM = "clf";
/** 模擬試験の時間（分） */
export const MOCK_MINUTES = 90;
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "AWS クラウドプラクティショナー模試";
