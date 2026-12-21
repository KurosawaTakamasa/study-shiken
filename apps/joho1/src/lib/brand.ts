/*
  ================================================================
  サイトとアプリの名前（共通テスト「情報Ⅰ」）と、公開のスイッチ
  ================================================================
  サイトの名前「スタディしけん」は、ほかのアプリ（基本情報・AWS AI・入口）と同じです。
  アプリの名前とサブドメインは、2026-11-29 に開発者が決めました（docs/spec/12-joho1.md 0章）。
  名前を1か所にまとめているのは、変えるときにここだけを直せば済むようにするためです。
*/

/**
 * 公開のスイッチ（2026-11-29 の時点では false ＝ 公開の前）。
 *
 * false のあいだ：
 *   - サイト全体を検索に載せない（すべてのページに noindex。src/app/layout.tsx）
 *   - 確認の済んでいない問題で組んだ「見本の回」も画面に出す（形を確かめるため。src/lib/questions.server.ts）
 * true にすると（公開のとき。docs/spec/12-joho1.md の J1-7）：
 *   - 公開のページ（トップ・回の一覧・回のページ）を検索に載せる（オフラインの案内など、もともと載せないページは載せないまま）
 *   - 見本の回は出さない。本番に出してよいのは reviewed・published の問題だけだからです（CLAUDE.md の「絶対に守るルール」6）
 *     単体テスト（src/lib/questions.server.test.ts）が、公開のときに見本の回が残っていないことを確かめます。
 *
 * 環境変数ではなくコードに書いているのは、公開したかどうかを Git の記録に残し、ビルドの設定の書き忘れで
 * 公開前のサイトが検索に載ってしまうことを防ぐためです。
 */
export const SITE_PUBLIC = true; // 2026-11-29 公開（開発者の指示）

/** サイトの名前（すべての試験で共通） */
export const SITE_NAME = "スタディしけん";
/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に joho1.study-shiken.com から study-shiken.com/joho1/ へ移した（docs/spec/23-path-migration.md の PM-4）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。ゲストの記録（localStorage）は、
 * 新しい住所を初めて開いたときに、古い住所から写す（packages/ui/src/GuestDataMigration.tsx。layout.tsx に置いている）。
 */
export const BASE_PATH = "/joho1";
/** このサイトの正規の URL（頭まで含める。正規の URL・sitemap・robots.txt に使う） */
export const SITE_ORIGIN = `https://study-shiken.com${BASE_PATH}`;
/** このアプリの名前（2026-11-29 開発者の決定） */
export const APP_NAME = "共通テスト 情報Ⅰ 模試";
/**
 * ホーム画面のアイコンの下に出る短い名前（PWA の manifest の short_name）。
 * APP_NAME はアイコンの下に入りきらず「…」で切れるので、短くしたもの。
 */
export const SHORT_NAME = "情報Ⅰ模試";
/** このアプリの説明（検索結果の説明〈layout.tsx の description〉と、PWA の manifest の説明に使う） */
export const APP_DESCRIPTION =
  "大学入学共通テスト「情報Ⅰ」の無料の模擬試験（60分・100点）と、論点ごとの練習。登録なしで解けて、空欄ごとに解説つき。";
/**
 * 大学入試センターとは関係がないことの表記（フッターに出す）。
 * 共通テストの名前を使う非公式の学習サイトなので、公式のものと誤解されないようにするためです（docs/spec/12-joho1.md 9章）。
 */
export const DISCLAIMER =
  "このサイトは、独立行政法人 大学入試センターとは関係のない非公式の学習サイトです。問題はこのサイトのオリジナルで、実際の試験問題ではありません。";

/**
 * 記事の書き手・運営者の肩書き（2026-11-23 開発者の決定：名前は出さず、肩書きだけを出す）。
 * ほかのアプリの AUTHOR_TITLE と同じ文。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/*
  入口のサイト（試験を選ぶページ。フッターからリンクする）。
  dev の Worker（Cloudflare 移行の CF-8）では、dev の入口（https://study-shiken-portal-dev.〈アカウントの workers.dev の名前〉）へリンクする。
  NEXT_PUBLIC_PORTAL_ORIGIN は package.json の deploy:dev が、ビルドのときにだけ入れる（入口・AWS AI のアプリと同じ）。
  NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれる（画面でも読める）。秘密の値ではない。
  手元・本番では入らないので、本番の入口になる。
*/
export const PORTAL_ORIGIN = process.env.NEXT_PUBLIC_PORTAL_ORIGIN || "https://study-shiken.com";

/*
  利用規約とプライバシーポリシーのページ。スタディしけんのすべてのサイトで共通の文書で、入口のサイトに1か所だけ置いています
  （docs/spec/12-joho1.md 2章。公開のときに、入口の文書の「本サービス」に情報Ⅰのアプリが入っているかを確かめる）。
*/
export const TERMS_URL = `${PORTAL_ORIGIN}/legal/terms`;
export const PRIVACY_URL = `${PORTAL_ORIGIN}/legal/privacy`;
