/*
  account-settings.ts の単体テスト（パスワードの決まりの文とチェック・メールアドレスの形・エラーの文）。
*/
import { describe, expect, it } from "vitest";

import outputs from "../../amplify_outputs.json";

import { accountErrorMessage, looksLikeEmail, passwordRuleText, unmetPasswordRules, type PasswordPolicy } from "./account-settings";

/** 今の Cognito の設定と同じ決まり（8文字以上・大文字・小文字・数字・記号） */
const POLICY: PasswordPolicy = {
  min_length: 8,
  require_lowercase: true,
  require_uppercase: true,
  require_numbers: true,
  require_symbols: true,
};

/** 名前つきのエラーを作る（Amplify のエラーと同じく name に種類が入る） */
function named(name: string): Error {
  const e = new Error("english message");
  e.name = name;
  return e;
}

describe("passwordRuleText", () => {
  it("決まりを1つの文にする", () => {
    expect(passwordRuleText(POLICY)).toBe(
      "8文字以上で、英語の大文字（A〜Z）・英語の小文字（a〜z）・数字（0〜9）・記号（! @ # $ % など）を1つずつ以上ふくむ決まりです。",
    );
  });
  it("文字の種類の決まりがなければ、長さだけ", () => {
    expect(passwordRuleText({ min_length: 12 })).toBe("12文字以上にする決まりです。");
  });
  it("amplify_outputs.json の決まり（画面が読む値）と、ここで使う決まりが同じ", () => {
    expect(outputs.auth.password_policy).toEqual(POLICY);
  });
});

describe("unmetPasswordRules", () => {
  it("すべて満たしていれば空", () => {
    expect(unmetPasswordRules("Abcdef1!", POLICY)).toEqual([]);
  });
  it("足りない項目を返す", () => {
    expect(unmetPasswordRules("abc", POLICY)).toEqual(["8文字以上", "英語の大文字（A〜Z）", "数字（0〜9）", "記号（! @ # $ % など）"]);
  });
  it("Cognito が記号と数えない全角の記号は、記号として数えない", () => {
    expect(unmetPasswordRules("Abcdef1！", POLICY)).toEqual(["記号（! @ # $ % など）"]);
  });
});

describe("looksLikeEmail", () => {
  it.each([
    ["a@example.com", true],
    ["a.b+c@sub.example.jp", true],
    ["a@example", false],
    ["@example.com", false],
    ["a b@example.com", false],
    ["", false],
  ])("%s → %s", (value, ok) => {
    expect(looksLikeEmail(value)).toBe(ok);
  });
});

describe("accountErrorMessage", () => {
  it("パスワードの変更で NotAuthorizedException なら「今のパスワードが違う」", () => {
    expect(accountErrorMessage("password", named("NotAuthorizedException"))).toContain("今のパスワードが違う");
  });
  it("ほかの操作で NotAuthorizedException なら、ログインし直しの案内", () => {
    expect(accountErrorMessage("email", named("NotAuthorizedException"))).toContain("ログインし直して");
  });
  it("回数の制限", () => {
    expect(accountErrorMessage("password", named("LimitExceededException"))).toContain("しばらく時間をおいて");
    expect(accountErrorMessage("code", named("TooManyRequestsException"))).toContain("しばらく時間をおいて");
  });
  it("確認コードのまちがい・期限切れ・使われているアドレス", () => {
    expect(accountErrorMessage("code", named("CodeMismatchException"))).toContain("確認コードが違う");
    expect(accountErrorMessage("code", named("ExpiredCodeException"))).toContain("有効期限");
    expect(accountErrorMessage("email", named("AliasExistsException"))).toContain("別のアカウント");
  });
  it("知らないエラーでも英語の文は出さない", () => {
    const text = accountErrorMessage("email", named("SomethingElse"));
    expect(text).not.toContain("english");
    expect(accountErrorMessage("password", "not an error")).toBe(text);
  });
});
