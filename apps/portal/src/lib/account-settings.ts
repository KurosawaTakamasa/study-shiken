/*
  ================================================================
  アカウントの設定（パスワード・メールアドレスの変更）で使う「純粋な」関数（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  画面（src/components/account/）から使います。画面の部品と分けているのは、
  ブラウザや API がなくても単体テスト（account-settings.test.ts）で確かめられるようにするためです。
  「純粋な関数」＝ 同じ値を渡せばいつも同じ結果を返し、外の世界（通信・画面・保存）に触れない関数。

  ここにあるもの：
    - パスワードの決まり（長さ・文字の種類）を、画面に出す文と、入力のチェックに直す
    - ログインのしくみ（API）から返ってきたエラーを、やさしい日本語の文に直す
    - メールアドレスの形のかんたんなチェック

  ■ パスワードの決まりは、どこで決まっているか（Cloudflare 移行の CF-6 で変えたこと）
    以前は Cognito のユーザープールの設定で、その値を Amplify が書き出す設定のファイルから読んでいました。
    今は API の Worker（apps/api/src/auth/password-policy.ts）が決まりを確かめます。中身は以前の Cognito と同じ
    （8文字以上・英大文字・英小文字・数字・記号を1つ以上）なので、ここでは同じ決まりを PASSWORD_POLICY に書いています。
    ここでのチェックは「送る前に分かるまちがいを早めに知らせる」ための親切で、本当に決まりを守らせているのは API です
    （開発者ツールでこのチェックを外しても、API が断る。CLAUDE.md のルール2）。
    決まりが共通の部品（packages/ui/src/auth-screen-logic.ts。ログイン画面が使う）と食い違っていないかは、単体テストで確かめています。

  ■ セキュリティ
    パスワードや確認コードは、ここでは中身を調べるだけで、どこにも保存・表示・記録（console.log など）しません。
    エラーの文にも、入力された値は入れません。
*/

import { AuthError } from "@study-shiken/ui/api/auth-client";

/** パスワードの決まりの形（以前、Amplify の設定のファイルから読んでいたときと同じ形のまま使っている） */
export type PasswordPolicy = {
  min_length?: number;
  require_lowercase?: boolean;
  require_uppercase?: boolean;
  require_numbers?: boolean;
  require_symbols?: boolean;
};

/** 今のパスワードの決まり（API の password-policy.ts と同じ。以前の Cognito とも同じ） */
export const PASSWORD_POLICY: PasswordPolicy = {
  min_length: 8,
  require_lowercase: true,
  require_uppercase: true,
  require_numbers: true,
  require_symbols: true,
};

/** パスワードの決まりの1項目（画面に出す文と、満たしているかの判定） */
type PasswordRule = { label: string; test: (password: string) => boolean };

/*
  「記号」として数える文字：英数字と空白以外の、目に見える ASCII の文字（! " # … / : … @ [ … ` { … ~）。
  API の password-policy.ts と同じ正規表現です。全角の記号などは、記号として数えません（API も数えないため）。
  [!-/] のように書くと「! から / までの文字のどれか」という意味になります。
*/
const SYMBOL = /[!-/:-@[-`{-~]/;

/**
 * パスワードの決まりを、項目の一覧に直す。
 *
 * @param policy パスワードの決まり
 * @returns 決まりの項目（画面に出す順）
 */
function passwordRules(policy: PasswordPolicy): PasswordRule[] {
  const min = policy.min_length ?? 8;
  const rules: PasswordRule[] = [{ label: `${min}文字以上`, test: (p) => p.length >= min }];
  if (policy.require_uppercase) rules.push({ label: "英語の大文字（A〜Z）", test: (p) => /[A-Z]/.test(p) });
  if (policy.require_lowercase) rules.push({ label: "英語の小文字（a〜z）", test: (p) => /[a-z]/.test(p) });
  if (policy.require_numbers) rules.push({ label: "数字（0〜9）", test: (p) => /[0-9]/.test(p) });
  if (policy.require_symbols) rules.push({ label: "記号（! @ # $ % など）", test: (p) => SYMBOL.test(p) });
  return rules;
}

/**
 * パスワードの決まりを、画面に出す1つの文にする。
 *
 * @param policy パスワードの決まり
 * @returns 例：「8文字以上で、英語の大文字（A〜Z）・英語の小文字（a〜z）・数字（0〜9）・記号（! @ # $ % など）を1つずつ以上ふくむ決まりです。」
 */
export function passwordRuleText(policy: PasswordPolicy): string {
  const [length, ...kinds] = passwordRules(policy).map((r) => r.label);
  if (kinds.length === 0) return `${length}にする決まりです。`;
  return `${length}で、${kinds.join("・")}を1つずつ以上ふくむ決まりです。`;
}

/**
 * パスワードが決まりを満たしているかを調べる。
 *
 * @param password 調べるパスワード（どこにも保存しない）
 * @param policy パスワードの決まり
 * @returns 満たしていない項目の文の一覧（すべて満たしていれば空の配列）
 */
export function unmetPasswordRules(password: string, policy: PasswordPolicy): string[] {
  return passwordRules(policy)
    .filter((r) => !r.test(password))
    .map((r) => r.label);
}

/**
 * メールアドレスの形をかんたんに調べる（「@ の前後に文字があり、@ のあとに . がある」くらい）。
 * きびしく調べすぎると、正しいアドレスを断ってしまうことがあるので、ゆるく調べて、最後は API と確認コードにまかせます
 * （本当にそのアドレスの持ち主かは、届いた確認コードを入力できるかで分かる）。
 *
 * @param value 入力された値（前後の空白は取り除いてから渡す）
 * @returns メールアドレスの形なら true
 */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** エラーの文を選ぶときの「何をしていたか」 */
export type AccountAction = "password" | "email" | "code";

/** 思いがけないエラー（通信の失敗など）のときの文 */
const UNEXPECTED = "うまく処理できませんでした。通信の状態を確かめて、しばらくしてからもう一度お試しください。";

/**
 * ログインのしくみ（API の /auth/*）から返ってきたエラーを、やさしい日本語の文に直す。
 * 共通の部品 auth-client.ts が投げる AuthError には、エラーの符号（code。Better Auth が付けるもの）と
 * HTTP の状態番号（status）が入っているので、それで分けます。
 * auth-client.ts の文（message）よりも、この画面で「次に何をすればよいか」が分かる文にしたいので、ここで選び直します。
 * 英語の文は、そのまま画面に出しません（分かりにくく、内部の情報が入ることもあるため）。
 *
 * @param action 何をしていたか（password：パスワードの変更／email：メールアドレスの変更の申し込み／code：確認コードの入力）
 * @param error 受け取ったエラー
 * @returns 画面に出す文
 */
export function accountErrorMessage(action: AccountAction, error: unknown): string {
  if (!(error instanceof AuthError)) return UNEXPECTED;
  // 回数の制限（API が 429 を返す。確認コードの送信は1分に3回まで など）
  if (error.status === 429) {
    return "短い時間に何度も試したため、一時的に受け付けを止めています。しばらく時間をおいてから、もう一度お試しください。";
  }
  // ログインの印（cookie）がない・期限が切れた
  if (error.status === 401 || error.code === "UNAUTHORIZED") {
    return "ログインの期限が切れたようです。いったんログアウトして、ログインし直してからお試しください。";
  }
  switch (error.code) {
    case "INVALID_PASSWORD":
      // パスワードの変更で、今のパスワードが違う
      return "今のパスワードが違うようです。もう一度入力してください。";
    case "INVALID_OTP":
      return "確認コードが違うようです。メールに書かれた6けたの数字を、もう一度入力してください。";
    case "OTP_EXPIRED":
      return "確認コードの有効期限が切れています。「確認コードをもう一度送る」から、新しいコードを受け取ってください。";
    case "TOO_MANY_ATTEMPTS":
      return "確認コードを何回もまちがえたため、このコードは使えなくなりました。「確認コードをもう一度送る」から、新しいコードを受け取ってください。";
    case "INVALID_EMAIL":
      return "メールアドレスの形が正しくないようです。もう一度確かめてください。";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
    case "EMAIL_ALREADY_IN_USE":
      return "このメールアドレスは、別のアカウントですでに使われています。別のアドレスを入力してください。";
  }
  /*
    符号のない 400 のエラー。何をしていたかで、いちばんありそうな理由を伝えます。
      password … API がパスワードの決まりで断った（password-policy.ts。符号を付けずに日本語の文を返す）
      code     … 新しいアドレスが、確認コードを送ったあとに別のアカウントで使われた（Better Auth の "Email already in use"）
                 Better Auth は、申し込みの時点では、そのアドレスが使われているかを教えません（登録の有無を知られないため）
  */
  if (error.status === 400 && error.code === "") {
    if (action === "password") return "新しいパスワードが、パスワードの決まりを満たしていません。上の決まりを確かめてください。";
    if (action === "code") {
      return "このメールアドレスには変えられませんでした。別のアカウントですでに使われているかもしれません。別のアドレスでお試しください。";
    }
    return "入力の内容を受け付けられませんでした。もう一度確かめてください。";
  }
  return UNEXPECTED;
}
