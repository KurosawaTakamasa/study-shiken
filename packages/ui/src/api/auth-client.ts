/*
  ================================================================
  ブラウザからログインのしくみ（Better Auth）を呼ぶ（Cloudflare 移行の CF-6）
  ================================================================
  今の Amplify の signIn・signUp・confirmSignUp・resetPassword・updatePassword・updateUserAttribute・signOut を置きかえる関数です。
  呼ぶ先は、いま開いているサイトの /api/auth/<入口> で、画面の Worker が API の Worker の /auth/<入口> へ取り次ぎます（proxy.ts）。
  ログインの印（cookie）は API が Set-Cookie で渡し、本番では .study-shiken.com の全部のサイトで共有されます
  （apps/api の COOKIE_DOMAIN。今の Amplify の cookie の共有 auth-cookie.ts の代わり）。

  ■ 流れ（今の Cognito と同じ形。6けたの確認コードは10分有効）
    新規登録   … signUp（メールに確認コードが届く）→ verifyEmail（コードを入れると、そのままログイン）
    ログイン   … signIn。まだメールアドレスを確かめていなければ AuthError（code: "EMAIL_NOT_VERIFIED"）。
                  そのときは sendVerificationCode で、コードを送り直して verifyEmail へ
    再設定     … requestPasswordReset（コードが届く）→ resetPassword（コードと新しいパスワード）
    変更       … changePassword（今のパスワードと新しいパスワード）・requestEmailChange → changeEmail（新しいアドレスに届くコード）
    ログアウト … signOut

  ■ ログイン・ログアウトの知らせ
    ログインやログアウトが終わると、window に "study-shiken:auth" の出来事（イベント）を流します。
    use-auth-status.ts の useAuthStatus がこれを受け取り、ヘッダーなどの表示をすぐに切り替えます
    （今の Amplify の Hub の "signedIn"・"signedOut" の代わり）。

  ■ エラーの文言
    Better Auth のエラーの文言は英語なので、符号（code）ごとに日本語の文言に直します。
    API の側で日本語の文言を返すもの（パスワードの決まりなど）は、そのまま使います。
*/

import { withBasePath } from "../base-path";

/** ログインの出来事の名前（use-auth-status.ts が受け取る） */
export const AUTH_EVENT = "study-shiken:auth";

/** ログインのしくみが返したエラー */
export class AuthError extends Error {
  /**
   * @param code Better Auth のエラーの符号（例："INVALID_EMAIL_OR_PASSWORD"）。分からなければ ""
   * @param status HTTP の状態番号
   * @param message 画面に出す日本語の文言
   */
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/** 符号 → 画面に出す文言（今の Amplify UI の日本語の文言に近づけた） */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "メールアドレスかパスワードが違います",
  EMAIL_NOT_VERIFIED: "メールアドレスの確認が済んでいません。届いた確認コードを入力してください",
  USER_ALREADY_EXISTS: "このメールアドレスは、すでに登録されています",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "このメールアドレスは、すでに登録されています",
  INVALID_OTP: "確認コードが違います",
  OTP_EXPIRED: "確認コードの有効期限が切れました。コードを送り直してください",
  TOO_MANY_ATTEMPTS: "確認コードを何回もまちがえたため、使えなくなりました。コードを送り直してください",
  INVALID_PASSWORD: "パスワードが違います",
  PASSWORD_TOO_SHORT: "パスワードは8文字以上にしてください",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "メールアドレスかパスワードが違います",
};

/** ひらがな・カタカナ・漢字が入っているか（API が日本語の文言を返したかどうか） */
const JAPANESE = /[぀-ヿ一-鿿]/;

/**
 * ログインのしくみの入口を1つ呼ぶ。
 *
 * @param path 入口（例："/sign-in/email"）
 * @param body 本文（省略なら GET）
 * @returns 結果の JSON
 * @throws AuthError エラーのとき（文言は日本語）
 */
async function authRequest<T>(path: string, body?: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    // 住所の頭（basePath。例："/clf"）を付ける（client.ts と同じ理由。base-path.ts）
    res = await fetch(withBasePath(`/api/auth${path}`), {
      method: body ? "POST" : "GET",
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
    });
  } catch {
    throw new AuthError("", 0, "通信できませんでした。インターネットの接続を確かめて、もう一度お試しください");
  }
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    // JSON でない応答
  }
  if (!res.ok) {
    const code = typeof json?.code === "string" ? json.code : "";
    const raw = typeof json?.message === "string" ? json.message : "";
    let message = MESSAGES[code] ?? (JAPANESE.test(raw) ? raw : "");
    /*
      メールアドレスの変更で、新しいアドレスがもう使われているとき、Better Auth は符号なしで「Email already in use」などの
      英語の文だけを返すことがある。英語のまま出さないよう、"already" を含む文はここで日本語に直す
    */
    if (!message && /already/i.test(raw)) message = "このメールアドレスは、すでに使われています";
    if (!message) {
      message =
        res.status === 429
          ? "続けて何回も試したため、しばらく使えません。少し時間をおいてから、もう一度お試しください"
          : "うまくいきませんでした。時間をおいてもう一度お試しください";
    }
    throw new AuthError(code, res.status, message);
  }
  return json as T;
}

/** ログイン・ログアウトしたことを、表示している部品に知らせる */
function notify(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
}

/** ログインしている利用者（画面で使う分だけ） */
export type SessionUser = { id: string; email: string; isAdmin: boolean };

/**
 * 今ログインしている人を返す。ゲストなら null。
 * 画面の出し分け（管理者のメニューを出すかなど）のためだけに使います。
 * 本当に使ってよいかは、API の側が毎回確かめます（CLAUDE.md のルール2）。
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const r = await authRequest<{ user?: { id: string; email: string; role?: string | null } } | null>("/get-session");
  if (!r?.user) return null;
  return { id: r.user.id, email: r.user.email, isAdmin: r.user.role === "admin" };
}

/**
 * 新規登録する。メールに6けたの確認コードが届く（まだログインはしない）。
 *
 * @param email メールアドレス
 * @param password パスワード（8文字以上・英大文字・英小文字・数字・記号。API の側で確かめる）
 */
export async function signUp(email: string, password: string): Promise<void> {
  // name は Better Auth が求める項目。このアプリでは名前を使わないので空にする
  await authRequest("/sign-up/email", { email, password, name: "" });
}

/**
 * 届いた確認コードで、メールアドレスを確かめる。確かめたら、そのままログインした状態になる。
 *
 * @param email メールアドレス
 * @param otp 6けたの確認コード
 */
export async function verifyEmail(email: string, otp: string): Promise<void> {
  await authRequest("/email-otp/verify-email", { email, otp });
  notify();
}

/**
 * メールアドレスの確認コードを、もう一度送る。
 *
 * @param email メールアドレス
 */
export async function sendVerificationCode(email: string): Promise<void> {
  await authRequest("/email-otp/send-verification-otp", { email, type: "email-verification" });
}

/**
 * ログインする。今の Cognito の利用者は、最初のログインのときに API の側で移される（apps/api の legacy-migration.ts）。
 *
 * @param email メールアドレス
 * @param password パスワード
 * @throws AuthError code が "EMAIL_NOT_VERIFIED" なら、確認コードの入力へ進める
 */
export async function signIn(email: string, password: string): Promise<void> {
  await authRequest("/sign-in/email", { email, password, rememberMe: true });
  notify();
}

/** ログアウトする（失敗しても例外は投げない。表示はゲストに切り替える） */
export async function signOut(): Promise<void> {
  try {
    await authRequest("/sign-out", {});
  } catch {
    // 通信の失敗など。cookie が残っていても、次に確かめたときに正しい状態に戻る
  }
  notify();
}

/**
 * パスワードの再設定の確認コードを送る。
 * 登録されていないメールアドレスでも、同じように「送りました」と答える（API の側の動き。登録の有無を知られないため）。
 *
 * @param email メールアドレス
 */
export async function requestPasswordReset(email: string): Promise<void> {
  await authRequest("/email-otp/request-password-reset", { email });
}

/**
 * 確認コードで、パスワードを決め直す。ほかの端末のログインは切れる。終わったあとは、ログインし直す。
 *
 * @param email メールアドレス
 * @param otp 6けたの確認コード
 * @param password 新しいパスワード
 */
export async function resetPassword(email: string, otp: string, password: string): Promise<void> {
  await authRequest("/email-otp/reset-password", { email, otp, password });
}

/**
 * ログインしたまま、パスワードを変える。
 *
 * @param currentPassword 今のパスワード
 * @param newPassword 新しいパスワード
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await authRequest("/change-password", { currentPassword, newPassword, revokeOtherSessions: true });
}

/**
 * メールアドレスの変更を始める。新しいアドレスに確認コードが届く（まだ変わらない）。
 *
 * @param newEmail 新しいメールアドレス
 */
export async function requestEmailChange(newEmail: string): Promise<void> {
  await authRequest("/email-otp/request-email-change", { newEmail });
}

/**
 * 新しいアドレスに届いた確認コードで、メールアドレスを変える。
 *
 * @param newEmail 新しいメールアドレス
 * @param otp 6けたの確認コード
 */
export async function changeEmail(newEmail: string, otp: string): Promise<void> {
  await authRequest("/email-otp/change-email", { newEmail, otp });
  notify();
}
