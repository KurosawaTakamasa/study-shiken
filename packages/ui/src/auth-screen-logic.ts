/*
  ================================================================
  ログイン画面の「入力の確かめ」（Cloudflare 移行の CF-6。AuthScreen.tsx から使う）
  ================================================================
  共通のログイン画面（AuthScreen.tsx）が、送る前に入力を確かめるための、純粋な関数を集めたファイルです。
  純粋な関数 ＝ 同じ入力なら必ず同じ答えを返し、画面や通信にさわらない関数。
  画面の部品から切り分けておくと、ブラウザを動かさずに単体テスト（auth-screen-logic.test.ts）で確かめられます。

  ■ ここで確かめるのは「使いやすさ」のため
    パスワードの決まり・確認コードの形などは、API（apps/api の auth/password-policy.ts など）の側でも必ず確かめます。
    画面の確かめは、送る前に「どこを直せばよいか」をすぐ伝えるための補助です
    （画面の確かめは、開発者ツールなどで簡単に飛ばせるため、これだけを頼りにしてはいけない。CLAUDE.md のルール2）。

  ■ 戻り先（next=）の確かめ
    ログインのあとに戻る画面（?next=…）は、このサイトの中の画面だけを受け付けます（safeNextPath）。
    外のサイトの URL を受け付けると、ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）ができてしまうためです。
*/

/** ログイン画面の今の段階（どの入力欄を出しているか） */
export type AuthStep =
  | "signIn" //          ログイン（タブ）
  | "signUp" //          新規登録（タブ）
  | "confirmSignUp" //   メールアドレスの確認コードを入れる
  | "forgotPassword" //  パスワードを忘れたとき：メールアドレスを入れる
  | "resetPassword"; //  パスワードを忘れたとき：確認コードと新しいパスワードを入れる

/** パスワードの決まり1つ分 */
export type PasswordRule = {
  /** 決まりの目印（テストや画面の key に使う） */
  id: "length" | "upper" | "lower" | "digit" | "symbol";
  /** 画面に出す説明 */
  label: string;
  /** 決まりに合っているか */
  test: (password: string) => boolean;
};

/*
  パスワードの決まり（今の Cognito と、新しい API の password-policy.ts と同じ）。
  記号は「英数字と空白以外の、目に見える ASCII の文字」です。
  [!-/:-@[-`{-~] ＝ 文字コードの範囲で、! から / まで・: から @ まで・[ から ` まで・{ から ~ まで、のどれか1文字（正規表現）。
*/
export const PASSWORD_RULES: readonly PasswordRule[] = [
  { id: "length", label: "8文字以上", test: (p) => p.length >= 8 },
  { id: "upper", label: "英大文字（A〜Z）", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "英小文字（a〜z）", test: (p) => /[a-z]/.test(p) },
  { id: "digit", label: "数字（0〜9）", test: (p) => /[0-9]/.test(p) },
  { id: "symbol", label: "記号（! # % など）", test: (p) => /[!-/:-@[-`{-~]/.test(p) },
];

/** パスワードの長さの上限（API と同じ。とても長い文字列を送られて重くならないように） */
export const PASSWORD_MAX_LENGTH = 128;

/** パスワードの決まりの、ひとことの説明（入力欄の近くに出す） */
export const PASSWORD_RULE_SUMMARY = "8文字以上で、英大文字・英小文字・数字・記号をそれぞれ1つ以上入れてください";

/** 同意のチェックを入れずに進もうとしたときの文（今の SignUpConsent.tsx と同じ文） */
export const CONSENT_ERROR = "利用規約とプライバシーポリシーへの同意が必要です";

/** パスワードを決め直したあとに出す文 */
export const RESET_DONE_MESSAGE = "パスワードを変えました。新しいパスワードでログインしてください";

/**
 * パスワードが、決まりの1つ1つに合っているかを返す（入力欄の下の一覧に、合っているものから印を付けるため）。
 *
 * @param password 入力中のパスワード
 * @returns 決まりごとの { id, label, ok }
 */
export function passwordRuleResults(password: string): { id: PasswordRule["id"]; label: string; ok: boolean }[] {
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, ok: rule.test(password) }));
}

/**
 * パスワードが決まりにすべて合っているか。
 *
 * @param password パスワード
 * @returns 合っていれば true
 */
export function passwordMeetsRules(password: string): boolean {
  return password.length <= PASSWORD_MAX_LENGTH && PASSWORD_RULES.every((rule) => rule.test(password));
}

/**
 * メールアドレスの前後の空白を取る（コピーして貼り付けたときに付きがちなため）。
 *
 * @param email 入力されたメールアドレス
 * @returns 前後の空白を取ったもの
 */
export function normalizeEmail(email: string): string {
  return email.trim();
}

/**
 * メールアドレスの形が、おおまかに合っているか（「@」の前後に文字があり、空白がない）。
 * 細かい形は API が確かめます。ここでは「@ を入れ忘れた」などの、よくある打ちまちがいだけを見つけます。
 *
 * @param email 前後の空白を取ったメールアドレス
 */
export function looksLikeEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+$/.test(email);
}

/**
 * 確認コードを、送る形にそろえる。
 * 全角の数字（１２３）は半角（123）に直し、空白とハイフンは取り除きます。
 * 日本語入力のまま打った人や、メールから「123 456」のように貼り付けた人でも通るようにするためです。
 *
 * @param code 入力された確認コード
 * @returns そろえた確認コード
 */
export function normalizeOtp(code: string): string {
  return code
    // ０〜９（全角）の文字コードから、0〜9（半角）との差を引いて、半角の数字にする
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s\-ー－]/g, "");
}

/**
 * 確認コードが6けたの数字か。
 *
 * @param code normalizeOtp でそろえた確認コード
 */
export function isOtpFormat(code: string): boolean {
  return /^[0-9]{6}$/.test(code);
}

/**
 * メールアドレスを確かめる（ログイン・新規登録・パスワードを忘れたときに共通）。
 *
 * @param email 前後の空白を取ったメールアドレス
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateEmail(email: string): string | null {
  if (!email) return "メールアドレスを入力してください";
  if (!looksLikeEmail(email)) return "メールアドレスの形が正しくありません。「@」の前後を確かめてください";
  return null;
}

/**
 * 新しく決めるパスワードと、確認のためにもう一度入れたパスワードを確かめる（新規登録・再設定で共通）。
 *
 * @param password パスワード
 * @param confirm もう一度入れたパスワード
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (!passwordMeetsRules(password)) return `パスワードは${PASSWORD_RULE_SUMMARY}`;
  if (password !== confirm) return "2つのパスワードが合っていません。同じパスワードを入れてください";
  return null;
}

/**
 * ログインの入力を確かめる。
 * パスワードの決まりは確かめません（決まりができる前の古いパスワードの人もログインできるように、API に任せる）。
 *
 * @param input.email 前後の空白を取ったメールアドレス
 * @param input.password パスワード
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateSignIn(input: { email: string; password: string }): string | null {
  return validateEmail(input.email) ?? (input.password ? null : "パスワードを入力してください");
}

/**
 * 新規登録の入力を確かめる。
 *
 * @param input.email 前後の空白を取ったメールアドレス
 * @param input.password パスワード
 * @param input.confirm パスワード（確認）
 * @param input.consent 利用規約とプライバシーポリシーに同意のチェックを入れたか
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateSignUp(input: {
  email: string;
  password: string;
  confirm: string;
  consent: boolean;
}): string | null {
  return (
    validateEmail(input.email) ??
    validateNewPassword(input.password, input.confirm) ??
    // ボタンはチェックがないと押せないが、念のためここでも確かめる
    (input.consent ? null : CONSENT_ERROR)
  );
}

/**
 * 確認コードを確かめる。
 *
 * @param otp normalizeOtp でそろえた確認コード
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateOtp(otp: string): string | null {
  if (!otp) return "確認コードを入力してください";
  if (!isOtpFormat(otp)) return "確認コードは、メールに書かれた6けたの数字です";
  return null;
}

/**
 * パスワードの再設定（確認コードと新しいパスワード）の入力を確かめる。
 *
 * @param input.otp normalizeOtp でそろえた確認コード
 * @param input.password 新しいパスワード
 * @param input.confirm 新しいパスワード（確認）
 * @returns 問題があれば画面に出す文。なければ null
 */
export function validateResetPassword(input: { otp: string; password: string; confirm: string }): string | null {
  return validateOtp(input.otp) ?? validateNewPassword(input.password, input.confirm);
}

/**
 * ログインのあとに戻る画面として、使ってよい値かを確かめる。
 * このサイトの中の画面（"/" で始まり、"//" や "/\" で始まらないもの）だけを受け付けます。
 *   "//evil.example" は「別のサイト」を表す書き方（プロトコル相対 URL）です。
 *   "/\evil.example" も、ブラウザが "\" を "/" と読みかえるため、同じく別のサイトになります。
 *   "/<タブ>/evil.example" のように、タブ・改行などの制御文字（目に見えない文字）が入っていると、
 *   ブラウザは URL を読むときにそれを取り除くので、"//evil.example"（別のサイト）になってしまいます。
 *   そこで、制御文字と "\" は、どこにあっても受け付けません（ふつうの画面のパスには出てこない文字のため）。
 *
 * @param next ?next= の値（なければ null）
 * @param fallback 使えないときの戻り先（例："/mock"）
 * @returns 戻り先の画面のパス
 */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/")) return fallback;
  if (next.startsWith("//")) return fallback;
  // [\u0000-\u001f\u007f] ＝ 制御文字（タブ・改行など）。\\ ＝ "\" の1文字（正規表現）
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return fallback;
  return next;
}
