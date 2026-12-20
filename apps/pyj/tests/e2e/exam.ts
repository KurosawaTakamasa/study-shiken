/*
  E2E で使う、このサイトの試験の値（Python 3 実践試験）。G検定・AIB・CLF・SAA のアプリの tests/e2e/exam.ts と、ここが違う
  （テストの中身はほぼ同じ。画面の部品を packages/cert-ui で共有しているため）。
  Python 3 実践試験は「模擬試験が2回（第1弾。第3回・第4回は PY-7 で足す）」「分野が15」「第2回がある分野が1つだけ」
  「選択肢がコードの問題がある」ので、その違いも、ここの値で表します。
*/

/** 試験の ID（回の ID の頭） */
export const EXAM = "pyj";
/** 本番のサイトの住所（試験の ID の pyj ではなく python-jissen。docs/spec/22-python-jissen.md の冒頭の決定 Q1） */
export const SITE_HOST = "study-shiken.com/python-jissen"; // 2026-12-21 に python-jissen.study-shiken.com から移した（PM-3）
/** 今ある模擬試験の回の数（第1弾は2回。2026-12-20 の第2弾〈PY-7〉で上限の4回。content/sets/sets.json） */
export const MOCK_SETS = 4;
/** 模擬試験の問題の数（本番と同じ40問） */
export const MOCK_TOTAL = 40;
/** 模擬試験の時間（分。本番と同じ75分） */
export const MOCK_MINUTES = 75;
/** 分野の数（主教材の章のうち、問題の出る15章） */
export const DOMAIN_COUNT = 15;
/**
 * ゲストでは解けない回（ログインして解く回に使う）。
 * 練習の第2回は、問題の多い分野3にだけある（npm run sets:build の結果。2026-12-15）。
 * 「続きから再開」の確かめには、もう1つのログインが要る回として、模擬試験の第2回を使う（40問・75分）。
 */
export const SECOND_PRACTICE = { id: "pyj-p3-02", title: "分野3の練習 第2回", domain: 3 };
/** ゲストでは解けない模擬試験の回（模擬試験の第2回） */
export const SECOND_MOCK = { id: "pyj-mock-02", title: "模擬試験 第2回" };
/** アプリの名前（ヘッダー・トップの見出し） */
export const APP_NAME = "Python 3 実践試験 模試";
/** 解説記事の名前（src/lib/articles.ts の ARTICLES と同じ順。PY-5 の5本） */
export const ARTICLE_SLUGS = ["pyj-overview", "pyj-chapters", "pyj-study-method", "pyj-python314", "pyj-vs-kiso"] as const;
/** 非公式の表示（開発者の決定 Q2。src/lib/site.ts の UNOFFICIAL_NOTE と同じ文） */
export const UNOFFICIAL_NOTE = "このサイトは Pythonエンジニア育成推進協会・Python Software Foundation（PSF）とは関係のない、個人の非公式な演習サイトです。";
/** 公式のページ（src/lib/site.ts の officialUrl と同じ） */
export const OFFICIAL_URL = "https://www.pythonic-exam.com/exam/jissen";
/**
 * 検索に載せる設定か（src/lib/site.ts の indexable と同じ値にする）。2026-12-15 の PY-6 で true にした。
 * 公開すると、ページの noindex の印と robots.txt の中身が変わるので、テストの確かめ方もこの値で変える。
 */
export const INDEXABLE = true;
