/*
  ================================================================
  サイトとアプリの名前（AWS AI プラクティショナー）
  ================================================================
  サイトの名前「スタディしけん」は、基本情報のアプリ（apps/fe/shared/brand.ts の SITE_NAME）と同じです。
  アプリの名前は仮置き（docs/spec/10-multi-exam.md 9章の要確認事項1。開発者が決めたら直す）。
  名前を1か所にまとめているのは、変えるときにここだけを直せば済むようにするためです。
*/

/** サイトの名前（すべての試験で共通） */
export const SITE_NAME = "スタディしけん";
/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に aif.study-shiken.com から study-shiken.com/aif/ へ移した（docs/spec/23-path-migration.md の PM-3）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。
 */
export const BASE_PATH = "/aif";
/** このサイトの正規の URL（頭まで含める。2026-11-29 に公開。正規の URL・sitemap・robots.txt に使う） */
export const SITE_ORIGIN = `https://study-shiken.com${BASE_PATH}`;
/** このアプリの名前（仮） */
export const APP_NAME = "AWS AI プラクティショナー模試";

/**
 * スマホの幅のヘッダーでだけ使う、短い表示名（2026-12-06 開発者の決定「スマホのヘッダーの長い試験名は短い表示名にしてよい」）。
 * APP_NAME のままだと、ロゴのシンボルと「メニュー」ボタンに挟まれて2〜3行に折れるため。
 * PC のヘッダー・ページの見出し・題名（title）・検索向けの名前は APP_NAME のまま変えない。
 */
export const HEADER_SHORT_NAME = "AI プラクティショナー/模試";
/**
 * ホーム画面のアイコンの下に出る短い名前（PWA の manifest の short_name。2026-11-29）。
 * APP_NAME はアイコンの下に入りきらず「…」で切れるので、短くしたもの。
 */
export const SHORT_NAME = "AWS AI 模試";
/** このアプリの説明（検索結果の説明〈layout.tsx の description〉と、PWA の manifest の説明に使う） */
export const APP_DESCRIPTION =
  "AWS 認定 AI プラクティショナー（AIF-C01）の無料の模擬試験（本番と同じ65問・90分）と、分野別の練習・1問ずつのモード。全問に解説つき。";
/**
 * SNS のカードの画像（src/app/opengraph-image.tsx）の代わりの文（og:image:alt。画像が見えない人や、読み上げソフトのため）。
 * 画像を作るファイル（src/lib/og-image.tsx）と、ページごとの metadata（src/lib/seo.ts の pageMetadata）の両方で使うので、ここに置く
 * （og-image.tsx はフォントのファイルを読み込むので、metadata のためだけに読み込まないようにするため）。
 */
export const OG_IMAGE_ALT = `${APP_NAME}｜${SITE_NAME}。AWS 認定 AI プラクティショナーの模擬試験（65問・90分）と分野別の練習。全問無料。`;
/**
 * AWS とは関係がないことの表記（フッターに出す）。
 * AWS の名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、Amazon Web Services（AWS）とは関係のない非公式の学習サイトです。AWS および AWS 認定の名称は、Amazon.com, Inc. またはその関連会社の商標です。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/**
 * 記事の書き手・運営者の肩書き（2026-11-23 開発者の決定：名前は出さず、肩書きだけを出す）。
 * 基本情報のアプリ（apps/fe/shared/brand.ts）・入口（apps/portal/src/lib/brand.ts）の AUTHOR_TITLE と同じ文。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/** 入口のサイト（試験を選ぶページ。2026-11-29。フッターからリンクする） */
/*
  dev のサイト（Amplify Hosting の dev ブランチ）では、dev の入口（dev.study-shiken.com）へリンクする（2026-11-29 開発者の決定）。
  dev のアカウントは本番とは別なので、本番の入口へ移るとログインし直しになるため。
  NEXT_PUBLIC_PORTAL_ORIGIN は next.config.ts が、ビルドのときのブランチ（AWS_BRANCH）が dev のときだけ入れる。
  NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれる（画面でも読める）。秘密の値ではない。
  手元・本番・Lambda では入らないので、本番の入口になる。
*/
export const PORTAL_ORIGIN = process.env.NEXT_PUBLIC_PORTAL_ORIGIN || "https://study-shiken.com";

/*
  利用規約とプライバシーポリシーのページ。スタディしけんのすべてのサイトで共通の文書で、入口のサイトに1か所だけ置いています
  （2026-11-29 開発者の指示。文書の「本サービス」には、この AWS AI のアプリも含まれる。apps/portal/src/lib/brand.ts の LEGAL_SCOPE）。
*/
export const TERMS_URL = `${PORTAL_ORIGIN}/legal/terms`;
export const PRIVACY_URL = `${PORTAL_ORIGIN}/legal/privacy`;
