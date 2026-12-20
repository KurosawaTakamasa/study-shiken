/*
  ================================================================
  このサイトの設定（G検定 模試。gkentei.study-shiken.com）
  ================================================================
  画面の部品とページの中身は、AWS 認定（CLF・SAA・AIB）と情報処理安全確保支援士（SC）のサイトと共有しています（packages/cert-ui）。
  G検定は「4択・1つ選ぶ・分野ごと」の試験で、今の「回を組んで解く」形とそのまま重なるので、試した部品を使い回します
  （docs/spec/21-g-kentei.md 4章。GK-4〈2026-12-13〉で作った）。
  このサイトだけの値（名前・URL・説明・JDLA の試験の説明）は、ここ1か所にまとめます。
  試験の値（10分野・145問・100分・合格の目安 70%・記号 A〜D）は、packages/cert-core/src/exam-spec.ts の GK の設定にあります。

  ■ 開発者の決定（2026-12-12。21-g-kentei.md 8章の Q1〜Q8 を「おすすめで」）
    Q1 住所と名前 … gkentei.study-shiken.com・「G検定 模試」（試験の ID は短い gk。住所だけ gkentei）
    Q2 非公式の表示 … 「このサイトは JDLA とは関係のない、個人の非公式な演習サイトです」を、トップとフッターに出す（下の disclaimer・examFormat）
    Q4 模擬試験の時間 … 100分（オンライン試験に合わせる）

  ■ 画面に出す試験の事実
    21-g-kentei.md 1章（2026-12-12 に JDLA の公式で確かめたこと）にあることだけを書きます。
    配点・合格基準は公開されていないので、「本番の配点どおり」「合格点」のようには書きません（下の domainWeights・mockBasis）。

  この設定は、ブラウザの部品にも渡します（正解・解説などの秘密の値は入れない）。
*/

import { portalOriginFrom, type CertSite } from "@study-shiken/cert-ui/site";

/**
 * 非公式の表示の文（開発者の決定 Q2 の文のまま）。トップ（下の examFormat の note）とフッター（disclaimer）の両方で使うので、1か所に置く。
 * 「G検定」は JDLA（一般社団法人日本ディープラーニング協会）の試験の名前なので、公式・提携のサイトと誤解されないようにするためです。
 */
export const UNOFFICIAL_NOTE = "このサイトは JDLA とは関係のない、個人の非公式な演習サイトです。";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に gkentei.study-shiken.com から study-shiken.com/gkentei/ へ移した（docs/spec/23-path-migration.md の PM-3）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。
 */
export const BASE_PATH = "/gkentei";

/** このサイトの設定 */
export const SITE: CertSite = {
  exam: "gk",
  // サイトの住所（頭まで含める）。canonical・sitemap・構造化データの URL は、ここに道をつないで作る
  siteOrigin: `https://study-shiken.com${BASE_PATH}`,
  appName: "G検定 模試",
  // ホーム画面のアイコンの下に出る短い名前（もともと短いので、正式の名前と同じ）
  shortName: "G検定 模試",
  // スマホのヘッダーでだけ使う短い表示名（短いので、正式の名前と同じ。「/」は付けない＝途中で折り返さない）
  headerShortName: "G検定 模試",
  // 共有の部品は「examLabel（試験の設定の code）」の形で出す。code が「G検定」なので、ここは正式の英語の名前にする（「G検定（G検定）」と重ならないように）
  examLabel: "JDLA Deep Learning for GENERAL",
  description:
    "G検定（JDLA Deep Learning for GENERAL）の無料の模擬試験（オンライン試験と同じ145問・100分）と、10分野の練習・1問ずつのモード。全問に解説つき。",
  ogImageAlt: "G検定 模試｜スタディしけん。G検定の模擬試験（145問・100分）と分野別の練習。全問無料。",
  officialUrl: "https://www.jdla.org/certificate/general/",
  /*
    入口のサイトの URL。dev に出すときだけ、package.json の deploy:dev が dev の入口の URL を入れる。
    process.env.NEXT_PUBLIC_… は、ビルドのときに値がプログラムに書き込まれる（この形のまま書く必要がある）。
  */
  portalOrigin: portalOriginFrom(process.env.NEXT_PUBLIC_PORTAL_ORIGIN),
  /*
    検索に載せてよいか。2026-12-13 に開発者の「これを進めて」（検索よけを外す・入口にカードを出す）で true にした（GK-6）。
    false にすると、すべてのページに noindex が付き、sitemap も知らせない。
  */
  indexable: true,
  /*
    フッターの表記（決定 Q2）。「本番の問題ではない」ことも、はっきり書く（SC と同じ考え）。
  */
  disclaimer: `${UNOFFICIAL_NOTE}問題はこのサイトのオリジナルで、実際の試験問題ではありません。「G検定」「JDLA」は、一般社団法人日本ディープラーニング協会の名称です。`,
  /*
    トップの「試験のかたち」の欄（AWS の試験ガイドの説明の代わり）。21-g-kentei.md 1章の表にあることだけを書く。
    非公式の表示（決定 Q2）は、トップでは、この欄の説明（note）の頭に出す。
  */
  examFormat: {
    heading: "試験のかたち（JDLA の公式の発表より）",
    items: [
      "オンライン（自宅）で受ける試験は、145問程度・100分です。会場で受ける試験は、145問程度・120分です。",
      "問題は、選択肢から1つを選ぶ形（多肢選択式）です。",
      "範囲は、シラバスの10の大項目（人工知能とは〜AI倫理・AIガバナンス）です。",
      "分野ごとの配点と、合格基準は公開されていません。",
    ],
    note: `${UNOFFICIAL_NOTE}このサイトの模擬試験は、オンライン試験と同じ145問・100分です。正答率 70% を、このサイトの目安にしています（本番の合格基準ではありません）。`,
    officialLinkLabel: "JDLA の公式ページ（G検定）",
  },
  /*
    分野の割合は JDLA の公式の配点ではなく、このサイトが決めた目安（21-g-kentei.md 3-1）。
    「本番の配点どおり」と書くと事実と違うので、言い方を変える（cert-ui の weightWord）。
  */
  domainWeights: {
    heading: "10の分野と出題の割合（このサイトの目安）",
    mockText: "オンライン試験と同じ145問・100分で、10の分野から出題します。第1回はログインしなくても解けます。",
    note: "分野の割合は、公開されている例題とシラバスの量をもとに、このサイトが決めた目安です。JDLA の公式の配点ではありません。",
  },
  // 145問・100分は、オンライン試験の値（会場の試験は120分）なので、「本番と同じ」ではなく「オンライン試験と同じ」と書く
  mockBasis: "オンライン試験",
  /*
    SNS のカードの画像の、試験の名前の上の小さな見出し（AWS 認定のサイトは「AWS 認定」）。
    画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、カタカナだけの言葉にした。
  */
  ogBrand: "ディープラーニング",
};

/**
 * 題名の頭に付ける短い試験の名前（検索結果の題名に使う。例：「G検定 模擬試験 第1回」）。
 * 正式な名前（JDLA Deep Learning for GENERAL）は長く、検索結果の題名が切れる（全角で約30字まで）ので、ふつうの呼び方「G検定」にした。
 */
export const SHORT_EXAM_NAME = "G検定 ";

/** 検索結果に出すトップの題名（試験の名前・無料・模試を前に置く） */
export const HOME_TITLE = "G検定 無料模試（145問・100分）と分野別の練習";

/**
 * SNS のカードの画像に出す試験の名前（2行。左の欄に収まるよう、行ごとに字の大きさが変わる。cert-ui の og-image.tsx）。
 * 画像のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていないので、それ以外の字は使わない（「検」「定」「模」「擬」「試」「験」は第1水準）。
 */
export const OG_TITLE_LINES = ["G検定", "模擬試験"] as const;
