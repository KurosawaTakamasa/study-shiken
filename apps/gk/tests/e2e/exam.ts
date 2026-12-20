/*
  E2E で使う、このサイトの試験の値（G検定）。AIB・CLF・SAA のアプリの tests/e2e/exam.ts と、ここが違う
  （テストの中身はほぼ同じ。画面の部品を packages/cert-ui で共有しているため）。
  G検定は、AWS の試験と比べて「模擬試験が1回だけ（第1弾。第2回は GK-7 で足す）」「分野が10」「第2回がある分野が一部だけ」なので、
  その違いも、ここの値で表します。
*/

/** 試験の ID（回の ID の頭） */
export const EXAM = "gk";
/** 本番のサイトの住所（試験の ID の gk ではなく gkentei。docs/spec/21-g-kentei.md 1章の決定 Q1） */
export const SITE_HOST = "study-shiken.com/gkentei"; // 2026-12-21 に gkentei.study-shiken.com から移した（PM-3）
/** 今ある模擬試験の回の数（第1弾は1回。2026-12-20 の第2弾〈GK-7〉で上限の2回。content/sets/sets.json） */
export const MOCK_SETS = 2;
/** 模擬試験の問題の数（オンライン試験と同じ145問） */
export const MOCK_TOTAL = 145;
/** 模擬試験の時間（分。オンライン試験と同じ100分） */
export const MOCK_MINUTES = 100;
/** 分野の数（シラバスの10の大項目） */
export const DOMAIN_COUNT = 10;
/**
 * 第2回がある練習の回（ゲストでは解けない回・ログインして解く回に使う）。
 * 問題の多い分野（3・5・6・10）にだけ第2回がある（npm run sets:build の結果。2026-12-13）。
 */
export const SECOND_PRACTICE = { a: { id: "gk-p3-02", title: "分野3の練習 第2回", domain: 3 }, b: { id: "gk-p5-02", title: "分野5の練習 第2回", domain: 5 } };
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "G検定 模試";
/** 解説記事の名前（src/lib/articles.ts の ARTICLES と同じ順。GK-5 の6本） */
export const ARTICLE_SLUGS = ["gk-overview", "gk-syllabus", "gk-study-method", "gk-math", "gk-law-ethics", "gk-vs-aif"] as const;
/** 非公式の表示（開発者の決定 Q2。src/lib/site.ts の UNOFFICIAL_NOTE と同じ文） */
export const UNOFFICIAL_NOTE = "このサイトは JDLA とは関係のない、個人の非公式な演習サイトです。";
/**
 * 検索に載せる設定か（src/lib/site.ts の indexable と同じ値にする）。2026-12-13 の公開（GK-6）で true にした。
 * 公開すると、ページの noindex の印と robots.txt の中身が変わるので、テストの確かめ方もこの値で変える。
 */
export const INDEXABLE = true;
