/*
  ================================================================
  サイトとアプリの名前（M5。docs/spec/00-overview.md の Q1 で決定）
  ================================================================
  名前はここにだけ書き、画面・ページの題名・メールの文面などは、ここから読みます。
  画面（src/）と Lambda（メールの文面。shared/pass-notice.ts）の両方で使うので、shared/ に置いています。
  画面からは、これまでどおり "@/lib/brand" で読めます（src/lib/brand.ts が、ここをそのまま渡しているため）。
  名前を変えたくなったとき、1か所を直せば全部に反映されるようにするためです。
*/

/** サイト全体の名前（ほかの試験にも広げる予定の、ブランドの名前） */
/*
  2026-11-10 に「しけんスタディ」から変更（開発者の判断）。ドメイン study-shiken.com と同じ並びにするため。
*/
export const SITE_NAME = "スタディしけん";

/** このアプリ（基本情報技術者試験 科目B の模試）の名前 */
/*
  2026-11-10 に「基本情報技術者試験科目B模試」から変更（開発者の判断）。
  検索する人は「基本情報技術者試験」という言葉で探すことが多く、名前だけで何の模試か分かるようにするため。
*/
export const APP_NAME = "基本情報技術者試験科目B模試";

/**
 * スマホの幅のヘッダーでだけ使う、短い表示名（2026-12-06 開発者の決定「スマホのヘッダーの長い試験名は短い表示名にしてよい」）。
 * APP_NAME のままだと、ロゴのシンボルと「メニュー」ボタンに挟まれて2〜3行に折れるため。
 * PC のヘッダー・ページの見出し・題名（title）・検索向けの名前は APP_NAME のまま変えない。
 */
export const HEADER_SHORT_NAME = "基本情報/科目B模試";

/** 並べて表示するときの名前（ページの題名・ヘッダーなど） */
export const FULL_NAME = `${SITE_NAME}｜${APP_NAME}`;

/**
 * ホーム画面のアイコンの下に出る短い名前（PWA の manifest の short_name。2026-11-29）。
 * APP_NAME はアイコンの下に入りきらず「…」で切れるので、短くしたもの。
 */
export const SHORT_NAME = "科目B模試";

/**
 * SNS でシェアされたときのカード（OGP・X の Twitter Card）の題名（2026-11-14 開発者が決定）。
 * カードは小さく表示されるので、読みやすいように「基本情報技術者試験」と「科目B模試」の間に空白を入れています
 * （ページの題名〈FULL_NAME〉は空白なしのまま）。
 */
export const OG_TITLE = `${SITE_NAME}｜基本情報技術者試験 科目B模試`;

/*
  検索結果に出す題名と説明（SEO。2026-11-14 開発者が了承）。
  検索する人は「基本情報」「科目B」「無料」「模試」などの言葉で探すので、題名ではそれを前に出し、
  サイトの名前は後ろに回します。ブラウザのタブにもこの題名が出ます。
  ヘッダーの表示やメールの文面は、これまでどおり FULL_NAME を使います。
*/
/** トップページの題名 */
export const SEO_HOME_TITLE = `基本情報技術者試験 科目Bの無料模試｜本番CBT形式で練習｜${SITE_NAME}`;
/** ほかのページの題名の後ろに付ける文字（例：「利用規約｜基本情報技術者試験｜スタディしけん」） */
export const SEO_TITLE_SUFFIX = `基本情報技術者試験｜${SITE_NAME}`;
/**
 * トップページの説明（検索結果の題名の下に出る。120文字くらいまでが表示されやすい）。
 * 2026-11-29 SEO の点検で、186字から120字以内に縮めた（後ろの「トレース表」「擬似言語を動かせるページ」の文は、
 * 検索結果では切れて読まれていなかったため。どちらもトップページの本文と FAQ には書いてある）。
 */
export const SEO_HOME_DESCRIPTION =
  "基本情報技術者試験（FE）科目Bの無料模試。本番のCBTに近い画面で、アルゴリズム（擬似言語）と情報セキュリティの問題を模擬試験・練習・1問ずつの3つのモードで解けます。全問解説つき。模試の第1〜3回と練習の第1〜5回は登録なしで解けます。";

/** 一言の説明（トップページの見出しの下・SNS のカードの説明に使う） */
export const TAGLINE = "基本情報技術者試験 科目B を、本番の CBT に近い画面で練習できる模試サイトです。";

/**
 * 問い合わせ用のメールアドレス（法務ページ・フッターなどに表示する。2026-11-10 開発者が決定）。
 * 受信には、独自ドメインのメールの受信（転送）の設定が必要（M7。docs/spec/05-operations.md）。
 */
export const CONTACT_EMAIL = "support@study-shiken.com";

/**
 * 利用者に送るメールの送信元（返信を受けないアドレス。SES で独自ドメインを検証済み。docs/spec/05-operations.md 3-1）。
 * Cognito の確認コードのメール（amplify/auth/resource.ts）で使う。
 * 誤り報告・自動投稿の通知メールの送信元は、環境ごとに secret（NOTICE_FROM_EMAIL）で受け取る。
 */
export const NOREPLY_EMAIL = "noreply@study-shiken.com";

/**
 * このサイトの住所の頭（Next.js の basePath。next.config.ts が読む）。
 * 2026-12-21 に fe.study-shiken.com から study-shiken.com/fe/ へ移した（docs/spec/23-path-migration.md の PM-4）。
 * 古い住所は、転送用の Worker（apps/redirect）が 301 で新しい住所へ送る。ゲストの記録（localStorage の "kamokub:…"）は、
 * 新しい住所を初めて開いたときに、古い住所から写す（packages/ui/src/GuestDataMigration.tsx。src/app/layout.tsx に置いている）。
 */
export const BASE_PATH = "/fe";

/**
 * 本番のサイトの URL（M7。2026-11-10 開発者が決定）。
 * 2026-12-21 から、住所の頭まで含めた https://study-shiken.com/fe（最後に / を付けない。docs/spec/23-path-migration.md の PM-4）。
 * ほかの試験のアプリも同じドメインに載せる予定なので、試験ごとにサブドメインを分ける（基本情報技術者試験＝fe）。
 * ルートの study-shiken.com は、将来の試験の一覧のページのために空けている。
 * 使う場所：管理者へのメールや X の投稿に書くリンク（amplify/backend.ts の APP_ORIGINS）、sitemap.xml など。
 */
export const SITE_ORIGIN = "https://study-shiken.com/fe";

/** 入口のサイト（試験を選ぶページ。2026-11-29。各試験のアプリのフッターからリンクする） */
/*
  dev のサイト（Amplify Hosting の dev ブランチ）では、dev の入口（dev.study-shiken.com）へリンクする（2026-11-29 開発者の決定）。
  dev のアカウントは本番とは別なので、本番の入口へ移るとログインし直しになるため。
  NEXT_PUBLIC_PORTAL_ORIGIN は next.config.ts が、ビルドのときのブランチ（AWS_BRANCH）が dev のときだけ入れる。
  NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれる（画面でも読める）。秘密の値ではない。
  手元・本番・Lambda では入らないので、本番の入口になる。
*/
export const PORTAL_ORIGIN = process.env.NEXT_PUBLIC_PORTAL_ORIGIN || "https://study-shiken.com";

/*
  利用規約・プライバシーポリシー。2026-11-29 から、すべてのサイトで共通の文書として、入口のサイト（apps/portal）で管理しています
  （開発者の指示。それまでは、このアプリの /legal/ にあった）。
  このアプリの /legal/terms・/legal/privacy は、next.config.ts で入口のページへ転送しています（今までのリンクが切れないように）。
  制定日・改定日・運営者の氏名などの値は、apps/portal/src/lib/brand.ts にあります。
*/
export const TERMS_URL = `${PORTAL_ORIGIN}/legal/terms`;
export const PRIVACY_URL = `${PORTAL_ORIGIN}/legal/privacy`;

/**
 * 記事の書き手・運営者の肩書き（2026-11-23 開発者の決定）。
 * 記事と運営者のページ（/about）には、名前は出さずに、この肩書きだけを出す。
 * 検索エンジン（Google）は、書いた人の経験や専門性を、ページの信頼性を判断する材料の1つにしているため。
 */
export const AUTHOR_TITLE = "専門学校で情報処理技術者試験の授業を担当する教員";

/**
 * 運営者（運営責任者）の氏名。このアプリの画面には出さない（規約・ポリシーは入口のサイトにある）。
 * 記事などに名前が出ていないことを確かめるテスト（tests/e2e/articles.spec.ts）で使う。
 */
export const OPERATOR_NAME = "黒澤崇将";
