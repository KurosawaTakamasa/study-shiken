/*
  ================================================================
  このサイトの設定（Python 3 実践試験 模試。python-jissen.study-shiken.com）
  ================================================================
  画面の部品とページの中身は、AWS 認定（CLF・SAA・AIB）・情報処理安全確保支援士（SC）・G検定のサイトと共有しています（packages/cert-ui）。
  Python 3 エンジニア認定実践試験は「4択・1つ選ぶ・章ごと」の試験で、今の「回を組んで解く」形とそのまま重なるので、
  G検定のアプリ（apps/gk）をもとに作りました（docs/spec/22-python-jissen.md 4章。PY-4〈2026-12-15〉で作った）。
  このサイトだけの値（名前・URL・説明・試験の説明）は、ここ1か所にまとめます。
  試験の値（15分野・40問・75分・合格 70%・記号 A〜D）は、packages/cert-core/src/exam-spec.ts の PYJ の設定にあります。

  ■ 開発者の決定（2026-12-15。22-python-jissen.md 8章の Q1〜Q8 を「おすすめで」）
    Q1 住所と名前 … python-jissen.study-shiken.com・「Python 3 実践試験 模試」（試験の ID は短い pyj。住所だけ python-jissen）
    Q2 非公式の表示 … 「このサイトは Pythonエンジニア育成推進協会とは関係のない、個人の非公式な演習サイトです」を、トップとフッターに出す
                      （下の disclaimer・examFormat）。「Python」は Python Software Foundation（PSF）の商標なので、ロゴは使わない
    Q6 CBT の道具 … 解答画面にマーカー・メモ・画面の色を出す（packages/cert-ui の ExamRunner の CBT_TOOL_EXAMS）

  ■ 画面に出す試験の事実
    docs/research/python-jissen/official-facts.md（2026-12-15 に協会の試験のページで確かめたこと）にあることだけを書きます。
    この試験は、章ごとの問題数と合格ライン（正答率 70%）が公式に公開されているので、AWS と同じく「本番と同じ」と書けます。
    ただし、分野の割合は「配点」ではなく「章ごとの問題数」なので、言い方を「出題の割合」にします（下の domainWeights）。

  この設定は、ブラウザの部品にも渡します（正解・解説などの秘密の値は入れない）。
*/

import { portalOriginFrom, type CertSite } from "@study-shiken/cert-ui/site";

/**
 * 非公式の表示の文（開発者の決定 Q2）。トップ（下の examFormat の note）とフッター（disclaimer）の両方で使うので、1か所に置く。
 * 「Python 3 エンジニア認定実践試験」は一般社団法人Pythonエンジニア育成推進協会の試験なので、公式・提携のサイトと誤解されないようにするためです。
 * 言い回しは、ほかのサイト（G検定の「このサイトは JDLA とは関係のない、個人の非公式な演習サイトです。」）に合わせた。
 */
export const UNOFFICIAL_NOTE = "このサイトは Pythonエンジニア育成推進協会・Python Software Foundation（PSF）とは関係のない、個人の非公式な演習サイトです。";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に python-jissen.study-shiken.com から study-shiken.com/python-jissen/ へ移した（docs/spec/23-path-migration.md の PM-3）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。
 */
export const BASE_PATH = "/python-jissen";

/** このサイトの設定 */
export const SITE: CertSite = {
  exam: "pyj",
  // サイトの住所（頭まで含める）。canonical・sitemap・構造化データの URL は、ここに道をつないで作る
  siteOrigin: `https://study-shiken.com${BASE_PATH}`,
  appName: "Python 3 実践試験 模試",
  // ホーム画面のアイコンの下に出る短い名前（長いと「…」で切れるので短くした）
  shortName: "Python実践 模試",
  // スマホのヘッダーでだけ使う短い表示名（「/」は、スマホで2行になるときに折り返してよい位置。packages/ui/src/Logo.tsx の shortNameParts）
  headerShortName: "Python 3 実践試験/模試",
  // 共有の部品は「examLabel（試験の設定の code）」の形で出す。code が「Python 3 実践試験」なので、ここは正式の名前にする
  examLabel: "Python 3 エンジニア認定実践試験",
  description:
    "Python 3 エンジニア認定実践試験の無料の模擬試験（本番と同じ40問・75分）と、15分野の練習・1問ずつのモード。全問に解説つき。コードは Python 3.14 で動かして確かめています。",
  ogImageAlt: "Python 3 実践試験 模試｜スタディしけん。Python 3 エンジニア認定実践試験の模擬試験（40問・75分）と分野別の練習。全問無料。",
  officialUrl: "https://www.pythonic-exam.com/exam/jissen",
  /*
    入口のサイトの URL。dev に出すときだけ、package.json の deploy:dev が dev の入口の URL を入れる。
    process.env.NEXT_PUBLIC_… は、ビルドのときに値がプログラムに書き込まれる（この形のまま書く必要がある）。
  */
  portalOrigin: portalOriginFrom(process.env.NEXT_PUBLIC_PORTAL_ORIGIN),
  /*
    検索に載せてよいか。false の間は、すべてのページに noindex が付き、sitemap も知らせない。
    2026-12-15 に開発者が「検索・入口のカードも出して」と決めたので true にした（22-python-jissen.md の PY-6）。
  */
  indexable: true,
  /*
    フッターの表記（決定 Q2）。「本番の問題ではない」ことも、はっきり書く（SC・G検定と同じ考え）。
    「Python」は PSF の商標なので、そのことも書く（official-facts.md の「名前の使い方」）。
  */
  disclaimer: `${UNOFFICIAL_NOTE}問題はこのサイトのオリジナルで、実際の試験問題ではありません。「Python」は Python Software Foundation の商標です。`,
  /*
    トップの「試験のかたち」の欄（AWS の試験ガイドの説明の代わり）。official-facts.md の表にあることだけを書く。
    非公式の表示（決定 Q2）は、トップでは、この欄の説明（note）の頭に出す。
  */
  examFormat: {
    heading: "試験のかたち（Pythonエンジニア育成推進協会の公式の発表より）",
    items: [
      "問題数は40問、時間は75分です。すべて選択問題です。",
      "テストセンターのパソコンで受ける試験（CBT）で、通年で受けられます。",
      "合格ラインは正答率 70%（1000点中 700点）です。",
      "出題の範囲と章ごとの問題数は、主教材『改訂新版 Python実践レシピ』の章ごとに決まっています（2026年12月1日から）。",
    ],
    note: `${UNOFFICIAL_NOTE}このサイトの模擬試験は、本番と同じ40問・75分で、章ごとの問題数も公式の数どおりです。問題のコードは Python 3.14 で動かして確かめています。`,
    officialLinkLabel: "Pythonエンジニア育成推進協会の公式ページ（実践試験）",
  },
  /*
    分野の割合は、公式の「章ごとの問題数」（40問中）から出したもの。配点ではないので、「配点」と書かずに「出題の割合」と書く（cert-ui の weightWord）。
    分野の番号は、問題のない章（7・12・15・19章）を除いて数えているので、主教材の章の番号と 7章から後でずれる（exam-spec.ts の PYJ の説明）。
  */
  domainWeights: {
    heading: "15の分野と出題の割合（公式の章ごとの問題数より）",
    mockText: "本番と同じ40問・75分で、15の分野から、公式の章ごとの問題数どおりに出題します。第1回はログインしなくても解けます。",
    note: "割合は、試験のページに公開されている章ごとの問題数（40問中）から出したものです。分野の番号は、問題の出ない章（7・12・15・19章）を除いて数えているため、主教材の章の番号とは 7章から後でずれます。",
  },
  /*
    SNS のカードの画像の、試験の名前の上の小さな見出し（AWS 認定のサイトは「AWS 認定」）。
    画像のフォントには、よく使う漢字（JIS 第1水準）とかなと英数字しか入っていないので、その字だけにした。
  */
  ogBrand: "Python 3 エンジニア認定",
};

/**
 * 題名の頭に付ける短い試験の名前（検索結果の題名に使う。例：「Python 3 実践試験 模擬試験 第1回」）。
 * 正式な名前（Python 3 エンジニア認定実践試験）は長く、検索結果の題名が切れる（全角で約30字まで）ので、短い呼び方にした。
 */
export const SHORT_EXAM_NAME = "Python 3 実践試験 ";

/** 検索結果に出すトップの題名（試験の名前・無料・模試を前に置く） */
export const HOME_TITLE = "Python 3 実践試験 無料模試（40問・75分）と分野別の練習";

/**
 * SNS のカードの画像に出す試験の名前（2行。左の欄に収まるよう、行ごとに字の大きさが変わる。cert-ui の og-image.tsx）。
 * 画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、それ以外の字は使わない（「実」「践」「試」「験」「模」「擬」は第1水準）。
 */
export const OG_TITLE_LINES = ["Python 3 実践試験", "模擬試験"] as const;
