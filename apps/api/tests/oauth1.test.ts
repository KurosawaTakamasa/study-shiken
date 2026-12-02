/*
  amplify/functions/_lib/oauth1.ts（OAuth 1.0a の署名）の単体テスト。
  X（旧 Twitter）の公式ドキュメント「Creating a signature」に載っている例と同じ入力を渡して、
  同じ署名になることを確かめます。例の鍵は、ドキュメントに公開されている見本の値で、本物の鍵ではありません。
*/

import { describe, expect, it } from "vitest";

import { oauth1Header, percentEncode } from "../src/lib/oauth1";

describe("percentEncode（URL 用の書き換え）", () => {
  it("空白・記号・日本語を、決まりどおりに書き換える", () => {
    expect(percentEncode("Ladies + Gentlemen")).toBe("Ladies%20%2B%20Gentlemen");
    expect(percentEncode("An encoded string!")).toBe("An%20encoded%20string%21");
    expect(percentEncode("Dogs, Cats & Mice")).toBe("Dogs%2C%20Cats%20%26%20Mice");
    expect(percentEncode("☃")).toBe("%E2%98%83");
  });

  it("英数字と - . _ ~ は書き換えない", () => {
    expect(percentEncode("aZ09-._~")).toBe("aZ09-._~");
  });
});

describe("oauth1Header（署名つきのヘッダー）", () => {
  // 公式ドキュメントの例の値
  const credentials = {
    apiKey: "xvz1evFS4wEEPTGEFPHBog",
    apiSecret: "kAcSOqF21Fu85e7zjz7ZN2U4ZRhfV3WpwPAoE3Z7kBw",
    accessToken: "370773112-GmHxMAgYyLbNEtIKZeRNFsMKPR9EyMZeS9weJAEb",
    accessTokenSecret: "LswwdoUaIvS8ltyTt5jkRh4J50vUPVVHtR2YPi5kE",
  };
  const fixed = { nonce: "kYjzVBB8Y0ZFabxSWbWovY3uYSQ2pTgmZeNu2VS4cg", timestamp: "1318622958" };

  it("公式ドキュメントの例と同じ署名になる", () => {
    const header = oauth1Header(
      "POST",
      "https://api.twitter.com/1.1/statuses/update.json",
      credentials,
      { include_entities: "true", status: "Hello Ladies + Gentlemen, a signed OAuth request!" },
      fixed,
    );
    // 署名は Base64 の文字列で、ヘッダーの中では URL 用に書き換えられている（+ → %2B、= → %3D）
    expect(header).toContain(`oauth_signature="${percentEncode("hCtSmYh+iHYCEqBWrE7C7hYmtUk=")}"`);
    expect(header.startsWith("OAuth oauth_consumer_key=")).toBe(true);
  });

  it("ヘッダーに、秘密の鍵（Secret）そのものは入らない", () => {
    const header = oauth1Header("POST", "https://api.x.com/2/tweets", credentials, {}, fixed);
    expect(header).not.toContain(credentials.apiSecret);
    expect(header).not.toContain(credentials.accessTokenSecret);
  });

  it("nonce（1回きりの文字列）は、呼ぶたびに変わる", () => {
    const a = oauth1Header("POST", "https://api.x.com/2/tweets", credentials);
    const b = oauth1Header("POST", "https://api.x.com/2/tweets", credentials);
    expect(a).not.toBe(b);
  });
});
