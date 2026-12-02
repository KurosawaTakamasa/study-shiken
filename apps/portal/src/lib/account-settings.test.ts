/*
  account-settings.ts の単体テスト（パスワードの決まりの文とチェック・メールアドレスの形・エラーの文）。
*/
import { describe, expect, it } from "vitest";

import { AuthError } from "@study-shiken/ui/api/auth-client";
import { passwordMeetsRules } from "@study-shiken/ui/auth-screen-logic";

import {
  PASSWORD_POLICY,
  accountErrorMessage,
  looksLikeEmail,
  passwordRuleText,
  unmetPasswordRules,
} from "./account-settings";

/**
 * ログインのしくみのエラーを作る（auth-client.ts が投げるものと同じ形）。
 *
 * @param code Better Auth のエラーの符号（なければ ""）
 * @param status HTTP の状態番号
 */
function authError(code: string, status = 400): AuthError {
  return new AuthError(code, status, "auth-client の文");
}

describe("passwordRuleText", () => {
  it("決まりを1つの文にする", () => {
    expect(passwordRuleText(PASSWORD_POLICY)).toBe(
      "8文字以上で、英語の大文字（A〜Z）・英語の小文字（a〜z）・数字（0〜9）・記号（! @ # $ % など）を1つずつ以上ふくむ決まりです。",
    );
  });
  it("文字の種類の決まりがなければ、長さだけ", () => {
    expect(passwordRuleText({ min_length: 12 })).toBe("12文字以上にする決まりです。");
  });
});

describe("unmetPasswordRules", () => {
  it("すべて満たしていれば空", () => {
    expect(unmetPasswordRules("Abcdef1!", PASSWORD_POLICY)).toEqual([]);
  });
  it("足りない項目を返す", () => {
    expect(unmetPasswordRules("abc", PASSWORD_POLICY)).toEqual(["8文字以上", "英語の大文字（A〜Z）", "数字（0〜9）", "記号（! @ # $ % など）"]);
  });
  it("API が記号と数えない全角の記号は、記号として数えない", () => {
    expect(unmetPasswordRules("Abcdef1！", PASSWORD_POLICY)).toEqual(["記号（! @ # $ % など）"]);
  });
  it("ログイン画面の共通の決まり（auth-screen-logic.ts）と、同じ答えになる", () => {
    for (const p of ["Abcdef1!", "abc", "Abcdef1！", "ABCDEFG1!", "abcdefg1!", "Abcdefg!", "Abcdefg1", "Ab1~xxxx", "Ab1 xxxx", "Ab1{xxxx"]) {
      expect(unmetPasswordRules(p, PASSWORD_POLICY).length === 0, p).toBe(passwordMeetsRules(p));
    }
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
  it("パスワードの変更で INVALID_PASSWORD なら「今のパスワードが違う」", () => {
    expect(accountErrorMessage("password", authError("INVALID_PASSWORD"))).toContain("今のパスワードが違う");
  });
  it("401（ログインが切れた）なら、ログインし直しの案内", () => {
    expect(accountErrorMessage("email", authError("", 401))).toContain("ログインし直して");
    expect(accountErrorMessage("password", authError("UNAUTHORIZED", 401))).toContain("ログインし直して");
  });
  it("回数の制限（429）", () => {
    expect(accountErrorMessage("password", authError("", 429))).toContain("しばらく時間をおいて");
    expect(accountErrorMessage("email", authError("TOO_MANY_REQUESTS", 429))).toContain("しばらく時間をおいて");
  });
  it("確認コードのまちがい・期限切れ・まちがえすぎ", () => {
    expect(accountErrorMessage("code", authError("INVALID_OTP"))).toContain("確認コードが違う");
    expect(accountErrorMessage("code", authError("OTP_EXPIRED"))).toContain("有効期限");
    expect(accountErrorMessage("code", authError("TOO_MANY_ATTEMPTS", 403))).toContain("何回もまちがえた");
  });
  it("メールアドレスの形・使われているアドレス", () => {
    expect(accountErrorMessage("email", authError("INVALID_EMAIL"))).toContain("形が正しくない");
    expect(accountErrorMessage("code", authError("USER_ALREADY_EXISTS"))).toContain("別のアカウント");
  });
  it("符号のない 400：パスワードの変更なら決まり、確認コードなら使われているアドレスの案内", () => {
    expect(accountErrorMessage("password", authError(""))).toContain("パスワードの決まり");
    expect(accountErrorMessage("code", authError(""))).toContain("別のアカウント");
    expect(accountErrorMessage("email", authError(""))).toContain("受け付けられませんでした");
  });
  it("知らないエラー・AuthError でないものは、決まった文（英語の文は出さない）", () => {
    const text = accountErrorMessage("email", authError("SOMETHING_ELSE", 500));
    expect(text).toContain("うまく処理できませんでした");
    expect(accountErrorMessage("password", new Error("english message"))).toBe(text);
    expect(accountErrorMessage("password", "not an error")).toBe(text);
  });
});
