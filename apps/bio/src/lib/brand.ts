/*
  ================================================================
  サイトとアプリの名前（高校生物 演習）と、公開のスイッチ
  ================================================================
  サイトの名前「スタディしけん」は、ほかの試験のアプリと同じです。
  アプリの名前は 2026-11-29 の開発者の決定（bio.study-shiken.com「高校生物 演習」。docs/spec/11-biology.md 0章）。
  名前を1か所にまとめているのは、変えるときにここだけを直せば済むようにするためです。
*/

/**
 * 公開のスイッチ（検索に載せるか）。
 *
 * false（今）… サイト全体を検索に載せない（noindex）。下書きの問題で組んだ「見本の回」も出す。
 * true      … 検索に載せる。見本の回（下書きを含む回）は出さない（packages/bio-core/src/sets.ts の visibleSets）。
 *
 * 問題の確認（reviewed）が済み、開発者が公開を決めたとき（BIO-7）に true にします。
 * 1つのスイッチで「検索」と「下書きを出すか」の両方を切り替えるのは、
 * 公開したのに下書きの問題が出ている、という食い違いを起こさないためです（CLAUDE.md の「絶対に守るルール」6）。
 */
export const INDEXABLE = true; // 2026-11-29 公開（開発者の指示）

/** サイトの名前（すべての試験で共通） */
export const SITE_NAME = "スタディしけん";
/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に bio.study-shiken.com から study-shiken.com/bio/ へ移した（docs/spec/23-path-migration.md の PM-4）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。ゲストの記録（localStorage）は、
 * 新しい住所を初めて開いたときに、古い住所から写す（packages/ui/src/GuestDataMigration.tsx。layout.tsx に置いている）。
 */
export const BASE_PATH = "/bio";
/** このサイトの正規の URL（頭まで含める。正規の URL・sitemap・構造化データに使う） */
export const SITE_ORIGIN = `https://study-shiken.com${BASE_PATH}`;
/** このアプリの名前 */
export const APP_NAME = "高校生物 演習";
/** ホーム画面のアイコンの下に出る短い名前（PWA の manifest の short_name） */
export const SHORT_NAME = "高校生物 演習";
/** このアプリの説明（検索結果の説明と、PWA の manifest の説明に使う） */
export const APP_DESCRIPTION =
  "高校生物（生物基礎）の無料の演習サイト。共通テストの形の模擬試験（50点）と、授業の章ごとの練習。登録なしで解けて、全問に解説つき。";
/**
 * 大学入試センターとは関係がないことの表記（フッターに出す）。
 * 共通テストの形をまねた非公式の学習サイトなので、公式のものと誤解されないようにするためです。
 */
export const DISCLAIMER =
  "このサイトは、大学入試センター・文部科学省とは関係のない非公式の学習サイトです。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/**
 * 運営者の肩書き（生物のサイト用）。
 * 名前は出さず、肩書きだけを出す決まり（2026-11-23 開発者の決定）はそのままです。
 * 文は 2026-11-29 の開発者の決定で、生物のサイトだけ「生物を専攻した教員」であることを伝える文にしました
 * （入口・基本情報・AWS AI の AUTHOR_TITLE「専門学校で情報処理技術者試験の授業を担当する教員」とは別の文）。
 * 生物の記事を読む人にとって「だれが書いたか（生物の専門の学びがあるか）」が記事を信頼する手がかりになるためです。
 * 使うところ：記事の「この記事を書いた人」と、構造化データの著者（src/lib/seo.ts の AUTHOR）。
 * 2か所が同じ定数を読むので、画面と構造化データが食い違いません。
 */
export const BIO_AUTHOR_TITLE = "大学・大学院で生物を専攻した専門学校の教員";

/** 入口のサイト（試験を選ぶページ。フッターからリンクする） */
/*
  dev（確かめ用）の Worker では、dev の入口へリンクする（AWS AI のアプリ〈apps/aif/src/lib/brand.ts〉と同じ考え方）。
  dev で画面を確かめている途中で、フッターから本番の入口へ飛んでしまわないようにするためです。
  NEXT_PUBLIC_PORTAL_ORIGIN は package.json の deploy:dev が、dev へ出すビルドのときだけ入れる。
  NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれる（画面でも読める）。秘密の値ではない。
  手元・本番では入らないので、本番の入口になる。
*/
export const PORTAL_ORIGIN = process.env.NEXT_PUBLIC_PORTAL_ORIGIN || "https://study-shiken.com";

/*
  利用規約とプライバシーポリシーのページ。スタディしけんのすべてのサイトで共通の文書で、入口のサイトに1か所だけ置いています。
  （未成年の利用者についての節は、専門家の確認のあとに足す予定。11-biology.md 7章）
*/
export const TERMS_URL = `${PORTAL_ORIGIN}/legal/terms`;
export const PRIVACY_URL = `${PORTAL_ORIGIN}/legal/privacy`;
