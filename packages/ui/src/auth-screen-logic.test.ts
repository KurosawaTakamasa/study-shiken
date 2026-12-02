/*
  ログイン画面の入力の確かめ（auth-screen-logic.ts）の単体テスト。
  パスワードの決まり・確認コードの形・2つのパスワードの一致・同意のチェック・戻り先（next=）の確かめが、
  決まりどおりに動くかを確かめます。
  リポジトリのいちばん上で npx vitest run packages/ui、または apps/aif の npm run test から動きます。
*/
import { describe, expect, it } from "vitest";

import {
  CONSENT_ERROR,
  isOtpFormat,
  looksLikeEmail,
  normalizeEmail,
  normalizeOtp,
  passwordMeetsRules,
  passwordRuleResults,
  safeNextPath,
  validateEmail,
  validateNewPassword,
  validateOtp,
  validateResetPassword,
  validateSignIn,
  validateSignUp,
} from "./auth-screen-logic";

/** 決まりにすべて合うパスワード */
const GOOD = "Abcdef1!";

describe("パスワードの決まり（API の password-policy.ts と同じ）", () => {
  it("決まりにすべて合うパスワードは通る", () => {
    expect(passwordMeetsRules(GOOD)).toBe(true);
    expect(passwordMeetsRules("Kamoku_B2026")).toBe(true);
  });

  it("どれか1つでも欠けると通らない", () => {
    expect(passwordMeetsRules("Abcde1!")).toBe(false); // 7文字
    expect(passwordMeetsRules("abcdef1!")).toBe(false); // 英大文字なし
    expect(passwordMeetsRules("ABCDEF1!")).toBe(false); // 英小文字なし
    expect(passwordMeetsRules("Abcdefg!")).toBe(false); // 数字なし
    expect(passwordMeetsRules("Abcdefg1")).toBe(false); // 記号なし
    expect(passwordMeetsRules("Abcdef1 ")).toBe(false); // 空白は記号に入らない
    expect(passwordMeetsRules("Abcdef1あ")).toBe(false); // 全角の文字も記号に入らない
  });

  it("128文字を超えると通らない", () => {
    expect(passwordMeetsRules(GOOD + "a".repeat(120))).toBe(true); // 128文字
    expect(passwordMeetsRules(GOOD + "a".repeat(121))).toBe(false); // 129文字
  });

  it("決まりごとに、合っているかどうかを返す", () => {
    const results = passwordRuleResults("abc1");
    expect(results.map((r) => [r.id, r.ok])).toEqual([
      ["length", false],
      ["upper", false],
      ["lower", true],
      ["digit", true],
      ["symbol", false],
    ]);
  });

  it("記号は ASCII の記号の範囲をすべて受け付ける", () => {
    for (const s of "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~") {
      expect(passwordMeetsRules(`Abcdef1${s}`)).toBe(true);
    }
  });
});

describe("メールアドレス", () => {
  it("前後の空白を取る", () => {
    expect(normalizeEmail("  taro@example.com \n")).toBe("taro@example.com");
  });

  it("「@」の前後に文字があれば、おおまかに正しいとみなす", () => {
    expect(looksLikeEmail("taro@example.com")).toBe(true);
    expect(looksLikeEmail("taroexample.com")).toBe(false);
    expect(looksLikeEmail("@example.com")).toBe(false);
    expect(looksLikeEmail("taro@")).toBe(false);
    expect(looksLikeEmail("ta ro@example.com")).toBe(false);
  });

  it("空・形の誤りのときは、それぞれの文を返す", () => {
    expect(validateEmail("")).toBe("メールアドレスを入力してください");
    expect(validateEmail("taro")).toContain("「@」");
    expect(validateEmail("taro@example.com")).toBeNull();
  });
});

describe("確認コード", () => {
  it("全角の数字・空白・ハイフンをそろえる", () => {
    expect(normalizeOtp("１２３４５６")).toBe("123456");
    expect(normalizeOtp(" 123 456 ")).toBe("123456");
    expect(normalizeOtp("123-456")).toBe("123456");
    expect(normalizeOtp("１２３　４５６")).toBe("123456"); // 全角の空白
  });

  it("6けたの数字だけを受け付ける", () => {
    expect(isOtpFormat("123456")).toBe(true);
    expect(isOtpFormat("12345")).toBe(false);
    expect(isOtpFormat("1234567")).toBe(false);
    expect(isOtpFormat("12345a")).toBe(false);
  });

  it("空・形の誤りのときは、それぞれの文を返す", () => {
    expect(validateOtp("")).toBe("確認コードを入力してください");
    expect(validateOtp("123")).toContain("6けた");
    expect(validateOtp("123456")).toBeNull();
  });
});

describe("新しいパスワードと、パスワード（確認）", () => {
  it("決まりに合わないときは、決まりの説明を返す", () => {
    expect(validateNewPassword("abc", "abc")).toContain("8文字以上");
  });

  it("2つが合わないときは、送る前に知らせる", () => {
    expect(validateNewPassword(GOOD, "Abcdef1?")).toContain("合っていません");
  });

  it("決まりに合い、2つが同じなら通る", () => {
    expect(validateNewPassword(GOOD, GOOD)).toBeNull();
  });
});

describe("ログインの入力", () => {
  it("メールアドレスとパスワードがあれば通る（パスワードの決まりは API に任せる）", () => {
    expect(validateSignIn({ email: "taro@example.com", password: "old" })).toBeNull();
  });

  it("パスワードが空なら知らせる", () => {
    expect(validateSignIn({ email: "taro@example.com", password: "" })).toBe("パスワードを入力してください");
  });

  it("メールアドレスの誤りを先に知らせる", () => {
    expect(validateSignIn({ email: "", password: "" })).toBe("メールアドレスを入力してください");
  });
});

describe("新規登録の入力", () => {
  const base = { email: "taro@example.com", password: GOOD, confirm: GOOD, consent: true };

  it("すべてそろえば通る", () => {
    expect(validateSignUp(base)).toBeNull();
  });

  it("同意のチェックがなければ通らない", () => {
    expect(validateSignUp({ ...base, consent: false })).toBe(CONSENT_ERROR);
  });

  it("2つのパスワードが合わなければ通らない", () => {
    expect(validateSignUp({ ...base, confirm: "Other1!x" })).toContain("合っていません");
  });

  it("メールアドレスの誤りを先に知らせる", () => {
    expect(validateSignUp({ ...base, email: "x" })).toContain("「@」");
  });
});

describe("パスワードの再設定の入力", () => {
  it("確認コードと新しいパスワードがそろえば通る", () => {
    expect(validateResetPassword({ otp: "123456", password: GOOD, confirm: GOOD })).toBeNull();
  });

  it("確認コードの誤りを先に知らせる", () => {
    expect(validateResetPassword({ otp: "12", password: "x", confirm: "y" })).toContain("6けた");
  });

  it("新しいパスワードが合わなければ通らない", () => {
    expect(validateResetPassword({ otp: "123456", password: GOOD, confirm: "x" })).toContain("合っていません");
  });
});

describe("戻り先（next=）の確かめ（オープンリダイレクトを防ぐ）", () => {
  it("このサイトの中の画面は、そのまま使う", () => {
    expect(safeNextPath("/mypage", "/mock")).toBe("/mypage");
    expect(safeNextPath("/exam/2?x=1#a", "/mock")).toBe("/exam/2?x=1#a");
  });

  it("ないとき・外のサイトのときは、決まった戻り先にする", () => {
    expect(safeNextPath(null, "/mock")).toBe("/mock");
    expect(safeNextPath("", "/mock")).toBe("/mock");
    expect(safeNextPath("https://evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("//evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("/\\evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("javascript:alert(1)", "/mock")).toBe("/mock");
  });

  it("タブ・改行・\\ が入っているときも断る（ブラウザが取り除いて、別のサイトの書き方 // になるため）", () => {
    expect(safeNextPath("/\t/evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("/\n/evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("/\r\\evil.example/", "/mock")).toBe("/mock");
    expect(safeNextPath("/mypage\\x", "/mock")).toBe("/mock");
  });
});
