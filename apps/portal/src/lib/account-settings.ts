/*
  ================================================================
  アカウントの設定（パスワード・メールアドレスの変更）で使う「純粋な」関数（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  画面（src/components/account/）から使います。画面の部品と分けているのは、
  ブラウザや Cognito がなくても単体テスト（account-settings.test.ts）で確かめられるようにするためです。
  「純粋な関数」＝ 同じ値を渡せばいつも同じ結果を返し、外の世界（通信・画面・保存）に触れない関数。

  ここにあるもの：
    - パスワードの決まり（長さ・文字の種類）を、画面に出す文と、入力のチェックに直す
    - Cognito から返ってきたエラーを、やさしい日本語の文に直す
    - メールアドレスの形のかんたんなチェック

  ■ パスワードの決まりは、どこで決まっているか
    Cognito のユーザープールの設定です（apps/fe/amplify/auth/resource.ts の defineAuth は既定の決まりのまま：
    8文字以上・大文字・小文字・数字・記号を1つ以上）。その値は amplify_outputs.json の auth.password_policy にも書き出されるので、
    画面ではそれを読んで示します（設定を変えたときに、画面の説明だけが古いまま残らないように）。
    ここでのチェックは「送る前に分かるまちがいを早めに知らせる」ための親切で、本当に決まりを守らせているのは Cognito です
    （開発者ツールでこのチェックを外しても、Cognito が断る）。

  ■ セキュリティ
    パスワードや確認コードは、ここでは中身を調べるだけで、どこにも保存・表示・記録（console.log など）しません。
    エラーの文にも、入力された値は入れません。
*/

/** パスワードの決まり（amplify_outputs.json の auth.password_policy と同じ形） */
export type PasswordPolicy = {
  min_length?: number;
  require_lowercase?: boolean;
  require_uppercase?: boolean;
  require_numbers?: boolean;
  require_symbols?: boolean;
};

/** パスワードの決まりの1項目（画面に出す文と、満たしているかの判定） */
type PasswordRule = { label: string; test: (password: string) => boolean };

/*
  Cognito が「記号」として数える文字（AWS のドキュメント「User pool password requirements」の一覧）。
  ここにない文字（全角の記号など）は、Cognito では記号として数えられないので、画面のチェックも同じにします。
*/
const COGNITO_SYMBOLS = "^$*.[]{}()?\"!@#%&/\\,><':;|_~`=+-";

/**
 * パスワードの決まりを、項目の一覧に直す。
 *
 * @param policy パスワードの決まり（amplify_outputs.json の auth.password_policy）
 * @returns 決まりの項目（画面に出す順）
 */
function passwordRules(policy: PasswordPolicy): PasswordRule[] {
  const min = policy.min_length ?? 8;
  const rules: PasswordRule[] = [{ label: `${min}文字以上`, test: (p) => p.length >= min }];
  if (policy.require_uppercase) rules.push({ label: "英語の大文字（A〜Z）", test: (p) => /[A-Z]/.test(p) });
  if (policy.require_lowercase) rules.push({ label: "英語の小文字（a〜z）", test: (p) => /[a-z]/.test(p) });
  if (policy.require_numbers) rules.push({ label: "数字（0〜9）", test: (p) => /[0-9]/.test(p) });
  if (policy.require_symbols) {
    rules.push({ label: "記号（! @ # $ % など）", test: (p) => [...p].some((c) => COGNITO_SYMBOLS.includes(c)) });
  }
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
 * きびしく調べすぎると、正しいアドレスを断ってしまうことがあるので、ゆるく調べて、最後は Cognito と確認コードにまかせます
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

/**
 * Cognito（Amplify）から返ってきたエラーを、やさしい日本語の文に直す。
 * Amplify のエラーは name に Cognito のエラーの種類（NotAuthorizedException など）が入っているので、それで分けます。
 * 英語のエラーの文（message）は、そのまま画面に出しません（分かりにくく、内部の情報が入ることもあるため）。
 *
 * @param action 何をしていたか（password：パスワードの変更／email：メールアドレスの変更の申し込み／code：確認コードの入力）
 * @param error 受け取ったエラー
 * @returns 画面に出す文
 */
export function accountErrorMessage(action: AccountAction, error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAuthorizedException":
      // パスワードの変更では「今のパスワードが違う」。ほかの操作では、ログインの期限切れのことが多い
      return action === "password"
        ? "今のパスワードが違うようです。もう一度入力してください。"
        : "ログインの期限が切れたようです。いったんログアウトして、ログインし直してからお試しください。";
    case "InvalidPasswordException":
      return "新しいパスワードが、パスワードの決まりを満たしていません。上の決まりを確かめてください。";
    case "LimitExceededException":
    case "TooManyRequestsException":
      return "短い時間に何度も試したため、一時的に受け付けを止めています。しばらく時間をおいてから、もう一度お試しください。";
    case "AliasExistsException":
      return "このメールアドレスは、別のアカウントですでに使われています。別のアドレスを入力してください。";
    case "CodeMismatchException":
      return "確認コードが違うようです。メールに書かれた6けたの数字を、もう一度入力してください。";
    case "ExpiredCodeException":
      return "確認コードの有効期限が切れています。「確認コードをもう一度送る」から、新しいコードを受け取ってください。";
    case "CodeDeliveryFailureException":
      return "確認コードのメールを送れませんでした。メールアドレスにまちがいがないか確かめてください。";
    case "InvalidParameterException":
      return action === "email"
        ? "メールアドレスの形が正しくないようです。もう一度確かめてください。"
        : "入力の内容を受け付けられませんでした。もう一度確かめてください。";
    case "UserUnAuthenticatedException":
      return "ログインが確かめられませんでした。ログインし直してからお試しください。";
    default:
      return "うまく処理できませんでした。通信の状態を確かめて、しばらくしてからもう一度お試しください。";
  }
}
