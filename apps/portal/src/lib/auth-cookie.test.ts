/*
  ログインの cookie を共有するかどうかの判定（packages/ui/src/auth-cookie.ts の sharedCookieDomain）の単体テスト（2026-11-29）。
  packages/ui にはテストの設定がないので、入口のアプリのテストとして置いています。
*/
import { describe, expect, it } from "vitest";

import { sharedCookieDomain } from "@study-shiken/ui/auth-cookie";

describe("sharedCookieDomain", () => {
  it("study-shiken.com とそのサブドメインでは、.study-shiken.com で共有する", () => {
    for (const h of ["study-shiken.com", "fe.study-shiken.com", "aif.study-shiken.com", "dev-fe.study-shiken.com", "WWW.Study-Shiken.com"]) {
      expect(sharedCookieDomain(h)).toBe(".study-shiken.com");
    }
  });

  it("dev（amplifyapp.com）・手元・よく似た別のドメインでは共有しない", () => {
    for (const h of ["dev.d2qyfr6ai85ouq.amplifyapp.com", "localhost", "127.0.0.1", "study-shiken.com.evil.example", "notstudy-shiken.com"]) {
      expect(sharedCookieDomain(h)).toBeNull();
    }
  });
});
