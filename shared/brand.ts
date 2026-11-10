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

/** 並べて表示するときの名前（ページの題名・ヘッダーなど） */
export const FULL_NAME = `${SITE_NAME}｜${APP_NAME}`;

/** 一言の説明（トップページ・検索結果の説明文に使う） */
export const TAGLINE = "基本情報技術者試験 科目B を、本番の CBT に近い画面で練習できる模試サイトです。";

/**
 * 問い合わせ用のメールアドレス（法務ページ・フッターなどに表示する。2026-11-10 開発者が決定）。
 * 受信には、独自ドメインのメールの受信（転送）の設定が必要（M7。docs/spec/05-operations.md）。
 */
export const CONTACT_EMAIL = "support@study-shiken.com";

/**
 * 利用者に送るメールの送信元（返信を受けないアドレス。SES で独自ドメインを検証済み。docs/spec/05-operations.md 3-1）。
 * Cognito の確認コードのメール（amplify/auth/resource.ts）で使う。
 * 3か月パックのお知らせは、環境ごとに secret（NOTICE_FROM_EMAIL）で受け取る。
 */
export const NOREPLY_EMAIL = "noreply@study-shiken.com";

/**
 * 本番のサイトの URL（M7。2026-11-10 開発者が決定）。
 * ほかの試験のアプリも同じドメインに載せる予定なので、試験ごとにサブドメインを分ける（基本情報技術者試験＝fe）。
 * ルートの study-shiken.com は、将来の試験の一覧のページのために空けている。
 * 使う場所：支払いのあとの戻り先の許可（amplify/backend.ts の APP_ORIGINS）など。
 */
export const SITE_ORIGIN = "https://fe.study-shiken.com";

/** 法務ページ（特定商取引法の表記・利用規約・プライバシーポリシー）の制定日 */
export const LEGAL_ESTABLISHED = "2026年11月10日";

/** 運営者（販売事業者・運営責任者）の氏名。特定商取引法の表記では、個人は本名を書く必要がある */
export const OPERATOR_NAME = "黒澤崇将";
