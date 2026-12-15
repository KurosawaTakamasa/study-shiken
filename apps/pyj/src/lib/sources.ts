/*
  ================================================================
  解説記事の出典（協会の公式のページ・Python の公式ドキュメント・PEP）── Python 3 エンジニア認定実践試験
  ================================================================
  解説記事（src/app/articles/<名前>/page.tsx）の末尾に並べる出典を、ここにまとめています。
  記事ごとに URL を書くと、ページが移ったときに直し忘れるためです（G検定のアプリの src/lib/sources.ts と同じ考え方）。

  ■ 出典にしてよいもの（docs/spec/22-python-jissen.md 3-2・PY-5 の指示）
    - 試験の制度・数字 … 一般社団法人Pythonエンジニア育成推進協会の公式のページ（pythonic-exam.com）だけ
    - Python の言語と標準ライブラリ … Python の公式ドキュメント（docs.python.org）と PEP（peps.python.org）だけ
    - 「Python」の名前の使い方 … Python Software Foundation のページ（python.org）だけ
    まとめ記事・市販の問題集・他社のサイトは、出典にしません。
    主教材（市販の本）は、書名を名前で示すだけにして、中身（文・例・コード）は写しません（出版社のページも出典にしない）。

  ■ いつ、何を確かめたか（2026-12-15。PY-5）
    - 協会の実践試験のページを開き、記事に書いた数字（75分・40問・すべて選択問題・合格ライン 正答率 70%〈700点〉・通年・
      受験料 一般 12,000円／学割 6,000円〈税別〉・申込はオデッセイコミュニケーションズ・全国の CBT テストセンター・
      筆記用具とメモ帳の持ち込み禁止・2026年12月1日から主教材が改訂新版に変わり出題も合わせる・章ごとの問題数と「除く」の節・
      900点以上は「Python Super Engineer」）を確かめた。合格率・受験者数の数字、再受験の決まり、結果がいつ分かるかは書かれていない。
      対象の Python の版も、試験のページには書かれていない。
    - 協会の基礎試験のページ（60分・40問・すべて選択問題・合格ライン 正答率 70%・通年・一般 10,000円／学割 5,000円〈税別〉・
      主教材『Pythonチュートリアル』〈オライリー・ジャパン、第4版に対応〉・章ごとの問題数）と、試験の一覧・スキルマップのページ
      （職種ごとの受験ステップの例「基礎試験⇒実践試験」。「あくまで例」と書かれていて、基礎試験の合格が実践試験の条件かは書かれていない）。
    - 協会の教材のページ（実践試験の主教材は技術評論社「Python実践レシピ」）。
    - 協会のお知らせ（2026-11-27）：入門試験が 2026年12月8日から始まった（60分・40問）。
    - Python 3.14 の「What's new」（3.14.11 のドキュメント）と PEP 750・649・749・758・765。
      記事のコードは、uv で入れた Python 3.14.10 で動かして（`uv run --python 3.14 python -I`）出力を確かめた。
    - 協会の運営規約と PSF の Trademark Usage Policy（読んだ結果は docs/research/python-jissen/trademark-terms.md。記事の出典にはしない）。

  ■ 記事を足すとき
    使う一次資料をここに1件ずつ足し、記事から SRC.<名前> で選びます。
*/

/** 出典1件（資料の名前と URL。src/components/article/ArticlePage.tsx の Source と同じ形） */
type Src = { label: string; url: string };

/** 記事の出典を確かめた日（記事の末尾に出す） */
export const SOURCES_CHECKED = "2026年12月15日";

/** 出典の一覧（記事から SRC.examJissen のように選んで使う） */
export const SRC = {
  // ---- 協会の公式のページ（試験の制度・数字） ----
  examJissen: {
    label: "Python 3 エンジニア認定実践試験（Pythonエンジニア育成推進協会の公式ページ。試験の概要・出題範囲）",
    url: "https://www.pythonic-exam.com/exam/jissen",
  },
  examBasic: {
    label: "Python 3 エンジニア認定基礎試験（Pythonエンジニア育成推進協会の公式ページ）",
    url: "https://pythonic-exam.com/exam/basic",
  },
  examList: {
    label: "試験一覧（Pythonエンジニア育成推進協会の公式ページ）",
    url: "https://pythonic-exam.com/exam",
  },
  skillMap: {
    label: "スキルマップ／受験ステップ（Pythonエンジニア育成推進協会の公式ページ）",
    url: "https://pythonic-exam.com/skillmap",
  },
  newsEntry: {
    label: "Python 3 エンジニア認定入門試験12月8日から本試験開始（Pythonエンジニア育成推進協会のお知らせ。2026-11-27）",
    url: "https://pythonic-exam.com/archives/news/cbe",
  },
  material: {
    label: "認定教材（Pythonエンジニア育成推進協会の公式ページ）",
    url: "https://pythonic-exam.com/material",
  },

  // ---- Python の公式ドキュメント（3.14） ----
  whatsNew314: {
    label: "What's new in Python 3.14（Python の公式ドキュメント）",
    url: "https://docs.python.org/3.14/whatsnew/3.14.html",
  },
  docsTemplatelib: {
    label: "string.templatelib — Support for template string literals（Python 3.14 の公式ドキュメント）",
    url: "https://docs.python.org/3.14/library/string.templatelib.html",
  },
  docsAnnotationlib: {
    label: "annotationlib — Functionality for introspecting annotations（Python 3.14 の公式ドキュメント）",
    url: "https://docs.python.org/3.14/library/annotationlib.html",
  },
  docsTutorial: {
    label: "Python チュートリアル（Python 3.14 の公式ドキュメント・日本語）",
    url: "https://docs.python.org/ja/3.14/tutorial/index.html",
  },
  docsLibrary: {
    label: "Python 標準ライブラリ（Python 3.14 の公式ドキュメント・日本語）",
    url: "https://docs.python.org/ja/3.14/library/index.html",
  },

  // ---- PEP（Python の改良の提案。どれも 3.14 で入ったもの、または PEP 8） ----
  pep8: {
    label: "PEP 8 – Style Guide for Python Code",
    url: "https://peps.python.org/pep-0008/",
  },
  pep750: {
    label: "PEP 750 – Template Strings",
    url: "https://peps.python.org/pep-0750/",
  },
  pep649: {
    label: "PEP 649 – Deferred Evaluation Of Annotations Using Descriptors",
    url: "https://peps.python.org/pep-0649/",
  },
  pep749: {
    label: "PEP 749 – Implementing PEP 649",
    url: "https://peps.python.org/pep-0749/",
  },
  pep758: {
    label: "PEP 758 – Allow except and except* expressions without parentheses",
    url: "https://peps.python.org/pep-0758/",
  },
  pep765: {
    label: "PEP 765 – Disallow return/break/continue that exit a finally block",
    url: "https://peps.python.org/pep-0765/",
  },
} satisfies Record<string, Src>;
