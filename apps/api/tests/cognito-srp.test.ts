/*
  Cognito の SRP の計算（src/lib/cognito-srp.ts）のテスト（CF-3）。
  1. 同じ入力で、ブラウザの Amplify（@aws-amplify/auth）の計算と、鍵・署名が同じになるか（答え合わせ）
  2. 手元に作った「にせの Cognito」（SRP の相手方の計算をする）を相手に、正しいパスワードなら通り、
     ちがうパスワードなら通らないか
  本物の Cognito には問い合わせません（AWS に触れない）。本物での確かめは、dev の切り替えの練習（CF-9）で行います。
*/

import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

import {
  cognitoSrpVerifier,
  createClientEphemeral,
  modPow,
  paddedHex,
  passwordAuthenticationKey,
  passwordClaimSignature,
  srpTimestamp,
} from "../src/lib/cognito-srp";

const SRP_DIR = join(
  import.meta.dirname,
  "../../../node_modules/@aws-amplify/auth/dist/esm/providers/cognito/utils/srp",
);
const amplify = async (file: string) => import(pathToFileURL(join(SRP_DIR, file)).href);

const N_HEX =
  "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD" +
  "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED" +
  "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F" +
  "83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B" +
  "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510" +
  "15728E5A8AAAC42DAD33170D04507A33A85521ABDF1CBA64ECFB850458DBEF0A8AEA71575D060C7DB3970F85A6E1E4C7" +
  "ABF5AE8CDB0933D71E8C94E04A25619DCEE3D2261AD2EE6BF12FFA06D98A0864D87602733EC86A64521F2B18177B200C" +
  "BBE117577A615D6C770988C0BAD946E208E24FA074E5AB3143DB5BFCE0FD108E4B82D120A93AD2CAFFFFFFFFFFFFFFFF";
const N = BigInt("0x" + N_HEX);
const g = 2n;

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const sha256Hex = async (data: Uint8Array) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)));
const hexBytes = (h: string) => Uint8Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

/**
 * にせの Cognito の SRP の計算（相手方）。パスワードから verifier を作っておき、B を返し、
 * 届いた A から同じ鍵を計算して、署名を確かめる。
 */
async function fakeServer(poolName: string, userId: string, password: string) {
  const salt = 0x1234abcdn;
  const userHash = await sha256Hex(new TextEncoder().encode(`${poolName}${userId}:${password}`));
  const x = BigInt("0x" + (await sha256Hex(hexBytes(paddedHex(salt) + userHash))));
  const v = modPow(g, x, N);
  const k = BigInt("0x" + (await sha256Hex(hexBytes(paddedHex(N) + paddedHex(g)))));
  const b = 0x9876543210fedcban;
  const B = (k * v + modPow(g, b, N)) % N;
  /** 届いた A から、相手方の S を求め、同じ手順で鍵を作る */
  async function keyFor(A: bigint): Promise<Uint8Array> {
    const u = BigInt("0x" + (await sha256Hex(hexBytes(paddedHex(A) + paddedHex(B)))));
    const S = modPow(A * modPow(v, u, N), b, N);
    const hmac = async (key: Uint8Array, data: Uint8Array) => {
      const k2 = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      return new Uint8Array(await crypto.subtle.sign("HMAC", k2, data));
    };
    const prk = await hmac(hexBytes(paddedHex(u)), hexBytes(paddedHex(S)));
    const info = new Uint8Array([...new TextEncoder().encode("Caldera Derived Key"), 1]);
    return (await hmac(prk, info)).slice(0, 16);
  }
  return { salt, B, keyFor };
}

describe("Amplify の計算との答え合わせ", () => {
  it("同じ a・B・salt・パスワードなら、鍵と署名が Amplify と同じになる", async () => {
    const { default: BigInteger } = await amplify("BigInteger/BigInteger.mjs");
    const { default: AuthenticationHelper } = await amplify("AuthenticationHelper/AuthenticationHelper.mjs");
    const { getSignatureString } = await amplify("getSignatureString.mjs");

    const random = new Uint8Array(128).map((_, i) => (i * 37 + 11) % 256);
    const { a, A } = createClientEphemeral(random);
    const server = await fakeServer("AbCdEf", "user-123", "Abcdef1!");

    // Amplify の部品で、同じ a から計算する
    const bigA = new BigInteger(A.toString(16), 16);
    const helper = new AuthenticationHelper({
      userPoolName: "AbCdEf",
      a: new BigInteger(a.toString(16), 16),
      g: new BigInteger("2", 16),
      A: bigA,
      N: new BigInteger(N_HEX, 16),
    });
    const amplifyKey: Uint8Array = await helper.getPasswordAuthenticationKey({
      username: "user-123",
      password: "Abcdef1!",
      serverBValue: new BigInteger(server.B.toString(16), 16),
      salt: new BigInteger(server.salt.toString(16), 16),
    });
    const ourKey = await passwordAuthenticationKey({
      poolName: "AbCdEf",
      userIdForSrp: "user-123",
      password: "Abcdef1!",
      a,
      A,
      B: server.B,
      salt: server.salt,
    });
    expect(hex(ourKey)).toBe(hex(new Uint8Array(amplifyKey)));

    const secretBlock = btoa("secret-block-bytes");
    const timestamp = "Wed Dec 2 06:05:09 UTC 2026";
    const amplifySig = getSignatureString({
      userPoolName: "AbCdEf",
      username: "user-123",
      challengeParameters: { SECRET_BLOCK: secretBlock },
      dateNow: timestamp,
      hkdf: amplifyKey,
    });
    const ourSig = await passwordClaimSignature({
      key: ourKey,
      poolName: "AbCdEf",
      userIdForSrp: "user-123",
      secretBlock,
      timestamp,
    });
    expect(ourSig).toBe(amplifySig);
  });

  it("時刻の形は Cognito の決まり（日は0で埋めず、時・分・秒は2けた）", () => {
    expect(srpTimestamp(new Date("2026-12-02T06:05:09Z"))).toBe("Wed Dec 2 06:05:09 UTC 2026");
    expect(srpTimestamp(new Date("2026-01-15T23:00:00Z"))).toBe("Thu Jan 15 23:00:00 UTC 2026");
  });
});

describe("にせの Cognito を相手に確かめる", () => {
  /** にせの Cognito の API（InitiateAuth・RespondToAuthChallenge）を、fetch の代わりに置く */
  async function fakeCognito(password: string, groups: string[] = []) {
    const server = await fakeServer("AbCdEf", "user-123", password);
    let A = 0n;
    const calls: string[] = [];
    const fetcher = (async (_url: string, init: RequestInit) => {
      const target = String((init.headers as Record<string, string>)["x-amz-target"]).split(".")[1];
      const body = JSON.parse(String(init.body));
      calls.push(target);
      const json = (status: number, data: unknown) => new Response(JSON.stringify(data), { status });
      if (target === "InitiateAuth") {
        if (body.AuthParameters.USERNAME !== "taro@example.com") return json(400, { __type: "UserNotFoundException" });
        A = BigInt("0x" + body.AuthParameters.SRP_A);
        return json(200, {
          ChallengeName: "PASSWORD_VERIFIER",
          Session: "session-1",
          ChallengeParameters: {
            USER_ID_FOR_SRP: "user-123",
            SRP_B: server.B.toString(16),
            SALT: server.salt.toString(16),
            SECRET_BLOCK: btoa("block"),
          },
        });
      }
      // RespondToAuthChallenge：相手方の鍵で署名を作り直し、届いた署名と同じなら通す
      const r = body.ChallengeResponses;
      const expected = await passwordClaimSignature({
        key: await server.keyFor(A),
        poolName: "AbCdEf",
        userIdForSrp: "user-123",
        secretBlock: r.PASSWORD_CLAIM_SECRET_BLOCK,
        timestamp: r.TIMESTAMP,
      });
      if (r.PASSWORD_CLAIM_SIGNATURE !== expected) return json(400, { __type: "NotAuthorizedException" });
      const payload = btoa(JSON.stringify({ sub: "sub-abc", email: "Taro@Example.com", "cognito:groups": groups }))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      return json(200, { AuthenticationResult: { IdToken: `header.${payload}.signature` } });
    }) as unknown as typeof fetch;
    return { fetcher, calls };
  }

  it("正しいパスワードなら、sub・メールアドレス（小文字）・admin かどうかが返る", async () => {
    const { fetcher } = await fakeCognito("Abcdef1!", ["admin"]);
    const verify = cognitoSrpVerifier("ap-northeast-1_AbCdEf", "client-1", fetcher);
    expect(await verify("taro@example.com", "Abcdef1!")).toEqual({
      sub: "sub-abc",
      email: "taro@example.com",
      isAdmin: true,
    });
  });

  it("パスワードがちがえば null", async () => {
    const { fetcher, calls } = await fakeCognito("Abcdef1!");
    const verify = cognitoSrpVerifier("ap-northeast-1_AbCdEf", "client-1", fetcher);
    expect(await verify("taro@example.com", "Wrong123!")).toBeNull();
    expect(calls).toEqual(["InitiateAuth", "RespondToAuthChallenge"]);
  });

  it("Cognito にいない人なら null（パスワードの確かめまで進まない）", async () => {
    const { fetcher, calls } = await fakeCognito("Abcdef1!");
    const verify = cognitoSrpVerifier("ap-northeast-1_AbCdEf", "client-1", fetcher);
    expect(await verify("nobody@example.com", "Abcdef1!")).toBeNull();
    expect(calls).toEqual(["InitiateAuth"]);
  });
});
