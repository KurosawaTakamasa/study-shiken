/*
  ================================================================
  今の Cognito で、メールアドレスとパスワードが正しいかを確かめる（Cloudflare 移行の CF-3）
  ================================================================
  新しいログイン（Better Auth）に移っていない利用者が、初めてログインしたときに1回だけ使います
  （計画書の D2「初回ログインのときに Cognito でパスワードを1回確かめて移す」）。
  パスワードは Cognito の外に取り出せないので、利用者が入力したパスワードを Cognito に確かめてもらい、
  合っていれば、そのパスワードで新しいログインの記録を作ります（src/auth/legacy-migration.ts）。

  ■ SRP という確かめ方
    今の Cognito のアプリのクライアントは、「SRP」（Secure Remote Password。パスワードそのものを送らずに、
    パスワードを知っていることだけを証明する手順）だけを許しています（2026-12-02 に読むだけの操作で確認）。
    「パスワードをそのまま送る方式（USER_PASSWORD_AUTH）」を使うには、本番の Cognito の設定を変える必要があるので、
    設定を変えずに済むよう、ブラウザの Amplify と同じ SRP の手順を、ここで組んでいます。
    計算は Amplify の @aws-amplify/auth（providers/cognito/utils/srp）と同じで、テストで答え合わせをしています
    （tests/cognito-srp.test.ts）。

    手順のあらまし：
      1. こちらで秘密の乱数 a を作り、A = g^a mod N を Cognito に送る（InitiateAuth、USER_SRP_AUTH）
      2. Cognito が B・SALT・SECRET_BLOCK などを返す
      3. パスワードと a・B から、両者だけが同じ値になる鍵を計算し、その鍵で「署名」を作って返す（RespondToAuthChallenge）
      4. パスワードが正しければ、Cognito がログインの印（ID トークン）を返す。正しくなければ NotAuthorizedException
    N・g は、SRP で決まっている大きな素数と生成元（RFC 5054 の 3072 ビットの組。Cognito もこれを使う）。
    BigInt は、JavaScript で桁数に上限のない整数を扱う型です（3072 ビットの数の計算に使う）。

  ■ 返ってきた ID トークンを信じてよい理由
    ID トークンは、こちらから Cognito の正式な URL に HTTPS で問い合わせた、その応答として受け取ったものです。
    途中で書き換えられることはないので、署名の確かめは省き、中身（sub・メールアドレス・admin のグループ）だけを読みます。
    画面から届いたトークンを信じるのとは違います（画面から届くものは、だれでも作れるので必ず確かめる）。
*/

/** RFC 5054 の 3072 ビットの素数 N（Amplify・Cognito と同じ値） */
const N = BigInt(
  "0x" +
    "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD" +
    "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED" +
    "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F" +
    "83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B" +
    "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510" +
    "15728E5A8AAAC42DAD33170D04507A33A85521ABDF1CBA64ECFB850458DBEF0A8AEA71575D060C7DB3970F85A6E1E4C7" +
    "ABF5AE8CDB0933D71E8C94E04A25619DCEE3D2261AD2EE6BF12FFA06D98A0864D87602733EC86A64521F2B18177B200C" +
    "BBE117577A615D6C770988C0BAD946E208E24FA074E5AB3143DB5BFCE0FD108E4B82D120A93AD2CAFFFFFFFFFFFFFFFF",
);
const G = 2n;

// ---------------------------------------------------------------
// 小さな計算の道具（16進の文字列・バイト列・ハッシュ）
// ---------------------------------------------------------------

/** a を b で割った余り（いつも 0 以上。JavaScript の % は負の数を返すことがあるため） */
function mod(a: bigint, b: bigint): bigint {
  const r = a % b;
  return r < 0n ? r + b : r;
}

/** base の exp 乗を m で割った余り（くり返し2乗法 ＝ 指数を2進で見て、2乗とかけ算をくり返す速い求め方） */
export function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  let result = 1n;
  let b = mod(base, m);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

/**
 * 正の整数を、SRP の決まりの16進の文字列にする（Amplify の getPaddedHex と同じ）。
 * 桁数を偶数にそろえ、先頭のビットが 1 なら "00" を前に付ける（負の数と読みちがえられないように）。
 */
export function paddedHex(n: bigint): string {
  let hex = n.toString(16);
  if (hex.length % 2 !== 0) hex = `0${hex}`;
  if (/^[89a-f]/i.test(hex)) hex = `00${hex}`;
  return hex;
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const utf8 = (s: string) => new TextEncoder().encode(s);

/** SHA-256 のハッシュ（16進の文字列で返す。64文字） */
async function sha256Hex(data: Uint8Array): Promise<string> {
  return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)));
}

/** HMAC-SHA256（鍵つきのハッシュ。鍵を知っている人だけが同じ値を作れる） */
async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

function base64ToBytes(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function bytesToBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

/** k = H(N, g)。SRP の決まった値 */
async function multiplierK(): Promise<bigint> {
  return BigInt("0x" + (await sha256Hex(hexToBytes(paddedHex(N) + paddedHex(G)))));
}

// ---------------------------------------------------------------
// SRP の計算
// ---------------------------------------------------------------

/** こちらの秘密の乱数 a と、送る値 A = g^a mod N を作る */
export function createClientEphemeral(random: Uint8Array = crypto.getRandomValues(new Uint8Array(128))): {
  a: bigint;
  A: bigint;
} {
  const a = BigInt("0x" + bytesToHex(random));
  return { a, A: modPow(G, a, N) };
}

/**
 * パスワードと Cognito の応答から、署名に使う鍵（16バイト）を計算する（Amplify の getPasswordAuthenticationKey と同じ）。
 *
 * @param poolName ユーザープールの ID の「_」より後ろ（例：ap-northeast-1_AbCd → AbCd）
 * @param userIdForSrp Cognito が返した USER_ID_FOR_SRP（利用者名。このプールでは sub と同じ形の値）
 * @param password 利用者が入力したパスワード
 * @param a こちらの秘密の乱数、A 送った値、B・salt Cognito が返した値
 */
export async function passwordAuthenticationKey(args: {
  poolName: string;
  userIdForSrp: string;
  password: string;
  a: bigint;
  A: bigint;
  B: bigint;
  salt: bigint;
}): Promise<Uint8Array> {
  const { poolName, userIdForSrp, password, a, A, B, salt } = args;
  if (mod(B, N) === 0n) throw new Error("SRP の B が 0 です");
  const u = BigInt("0x" + (await sha256Hex(hexToBytes(paddedHex(A) + paddedHex(B)))));
  if (u === 0n) throw new Error("SRP の u が 0 です");
  const userPasswordHash = await sha256Hex(utf8(`${poolName}${userIdForSrp}:${password}`));
  const x = BigInt("0x" + (await sha256Hex(hexToBytes(paddedHex(salt) + userPasswordHash))));
  const k = await multiplierK();
  // S = (B - k * g^x) ^ (a + u * x) mod N
  const S = modPow(mod(B - k * modPow(G, x, N), N), a + u * x, N);
  // HKDF（鍵を引き出す決まった手順）：PRK = HMAC(u, S)、鍵 = HMAC(PRK, "Caldera Derived Key" + 0x01) の先頭16バイト
  const prk = await hmac(hexToBytes(paddedHex(u)), hexToBytes(paddedHex(S)));
  const okm = await hmac(prk, concat(utf8("Caldera Derived Key"), new Uint8Array([1])));
  return okm.slice(0, 16);
}

/** Cognito が決めている形の時刻の文字列（例："Wed Dec 2 06:05:09 UTC 2026"。日は0で埋めない） */
export function srpTimestamp(now: Date = new Date()): string {
  const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    `${WEEK[now.getUTCDay()]} ${MONTH[now.getUTCMonth()]} ${now.getUTCDate()} ` +
    `${two(now.getUTCHours())}:${two(now.getUTCMinutes())}:${two(now.getUTCSeconds())} UTC ${now.getUTCFullYear()}`
  );
}

/** 署名を作る（Amplify の getSignatureString と同じ）。HMAC(鍵, プール名 + 利用者名 + SECRET_BLOCK + 時刻) の base64 */
export async function passwordClaimSignature(args: {
  key: Uint8Array;
  poolName: string;
  userIdForSrp: string;
  secretBlock: string;
  timestamp: string;
}): Promise<string> {
  const { key, poolName, userIdForSrp, secretBlock, timestamp } = args;
  const msg = concat(utf8(poolName), utf8(userIdForSrp), base64ToBytes(secretBlock), utf8(timestamp));
  return bytesToBase64(await hmac(key, msg));
}

// ---------------------------------------------------------------
// Cognito への問い合わせ
// ---------------------------------------------------------------

/** 今の Cognito で確かめられた利用者 */
export type LegacyUser = {
  /** Cognito の sub（新しいログインでも、利用者の ID にこの値を使う） */
  sub: string;
  email: string;
  /** admin のグループに入っているか */
  isAdmin: boolean;
};

/** メールアドレスとパスワードを今の Cognito で確かめる関数の型。正しくなければ null */
export type LegacyVerifier = (email: string, password: string) => Promise<LegacyUser | null>;

/**
 * Cognito のユーザープールに問い合わせる LegacyVerifier を作る。
 *
 * @param userPoolId ユーザープールの ID（例：ap-northeast-1_AbCdEf。秘密の値ではない）
 * @param clientId アプリのクライアントの ID（秘密の値ではない。今のブラウザの画面にも入っている）
 * @param fetcher 問い合わせに使う fetch（テストで差しかえるため）
 */
export function cognitoSrpVerifier(userPoolId: string, clientId: string, fetcher: typeof fetch = fetch): LegacyVerifier {
  const region = userPoolId.split("_")[0];
  const poolName = userPoolId.split("_")[1] ?? "";
  const endpoint = `https://cognito-idp.${region}.amazonaws.com/`;

  /** Cognito の API を1つ呼ぶ（AWS の JSON の API の決まった形）。失敗なら { error: 種類 } */
  async function callCognito(target: string, body: unknown): Promise<Record<string, unknown>> {
    const res = await fetcher(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/x-amz-json-1.1",
        "x-amz-target": `AWSCognitoIdentityProviderService.${target}`,
      },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) return { error: String(json.__type ?? "UnknownError") };
    return json;
  }

  return async (email, password) => {
    const { a, A } = createClientEphemeral();
    const init = await callCognito("InitiateAuth", {
      AuthFlow: "USER_SRP_AUTH",
      ClientId: clientId,
      AuthParameters: { USERNAME: email, SRP_A: A.toString(16) },
    });
    // 利用者がいない（UserNotFoundException）・確認が済んでいない などは「確かめられなかった」とする
    if (init.error || init.ChallengeName !== "PASSWORD_VERIFIER") return null;
    const p = init.ChallengeParameters as Record<string, string>;
    const timestamp = srpTimestamp();
    const key = await passwordAuthenticationKey({
      poolName,
      userIdForSrp: p.USER_ID_FOR_SRP,
      password,
      a,
      A,
      B: BigInt("0x" + p.SRP_B),
      salt: BigInt("0x" + p.SALT),
    });
    const signature = await passwordClaimSignature({
      key,
      poolName,
      userIdForSrp: p.USER_ID_FOR_SRP,
      secretBlock: p.SECRET_BLOCK,
      timestamp,
    });
    const answer = await callCognito("RespondToAuthChallenge", {
      ChallengeName: "PASSWORD_VERIFIER",
      ClientId: clientId,
      Session: init.Session,
      ChallengeResponses: {
        USERNAME: p.USER_ID_FOR_SRP,
        PASSWORD_CLAIM_SECRET_BLOCK: p.SECRET_BLOCK,
        TIMESTAMP: timestamp,
        PASSWORD_CLAIM_SIGNATURE: signature,
      },
    });
    // パスワードの誤りは NotAuthorizedException。多要素認証などの追加の手順を求められた場合も、移さない
    const result = answer.AuthenticationResult as { IdToken?: string } | undefined;
    if (answer.error || !result?.IdToken) return null;
    return readIdToken(result.IdToken);
  };
}

/** ID トークン（JWT ＝ 「見出し.中身.署名」を base64url で並べた文字列）の中身を読む（ファイル先頭の「信じてよい理由」） */
function readIdToken(idToken: string): LegacyUser | null {
  const payload = idToken.split(".")[1];
  if (!payload) return null;
  const json = JSON.parse(new TextDecoder().decode(base64ToBytes(payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=")))) as Record<string, unknown>;
  if (typeof json.sub !== "string" || typeof json.email !== "string") return null;
  const groups = Array.isArray(json["cognito:groups"]) ? (json["cognito:groups"] as unknown[]) : [];
  return { sub: json.sub, email: json.email.toLowerCase(), isAdmin: groups.includes("admin") };
}
