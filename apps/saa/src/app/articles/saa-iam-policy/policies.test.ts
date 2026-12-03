/*
  記事「SAA の IAM ポリシーの読み方」の例のポリシー（policies.ts）の単体テスト（2026-12-03）。
  画面に出す JSON の文字が正しい JSON として読めること、IAM のポリシーとして必要な要素がそろっていることを確かめます。
*/
import { describe, expect, it } from "vitest";

import { ALL_POLICIES, POLICY_CROSS_ACCOUNT, POLICY_DENY_HTTP, policyJson } from "./policies";

describe("記事の例のポリシー", () => {
  it("画面に出す文字は JSON.parse で読めて、元のポリシーと同じ中身になる", () => {
    for (const p of ALL_POLICIES) expect(JSON.parse(policyJson(p))).toEqual(p);
  });

  it("Version は 2012-10-17 で、どの文にも Effect・Action・Resource がある", () => {
    for (const p of ALL_POLICIES) {
      expect(p.Version).toBe("2012-10-17");
      for (const s of p.Statement) {
        expect(["Allow", "Deny"]).toContain(s.Effect);
        expect(s.Action).toBeTruthy();
        expect(s.Resource).toBeTruthy();
      }
    }
  });

  it("Principal があるのはバケットポリシー（リソースベースのポリシー）の例だけ", () => {
    const withPrincipal = ALL_POLICIES.filter((p) => p.Statement.some((s) => s.Principal !== undefined));
    expect(withPrincipal).toEqual([POLICY_DENY_HTTP, POLICY_CROSS_ACCOUNT]);
  });

  it("アカウント ID は例示用の値だけ", () => {
    for (const p of ALL_POLICIES) {
      const ids = policyJson(p).match(/\d{12}/g) ?? [];
      for (const id of ids) expect(["111122223333", "444455556666"]).toContain(id);
    }
  });
});
