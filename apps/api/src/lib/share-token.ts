/*
  ================================================================
  シェア用の署名つきトークンと、カードの ID（M12。API の Worker だけで使う）
  今の Lambda の部品 apps/fe/amplify/functions/_lib/share-token.ts を、Cloudflare 移行（CF-4）で移したもの。
  計算は同じなので、今の鍵を secret に入れれば、今までのトークン・カードの ID がそのまま使える
  ================================================================
  docs/spec/02-data-model.md 2-5 の「ゲストの結果の扱い」のしくみです。

  ■ なぜトークンが要るのか
    ゲストの結果はサーバーに保存しません（submitGuestAttempt は採点して返すだけ）。
    そのため、あとでゲストが「この結果をシェアしたい」と言ってきても、サーバーには
    「本当にその点数だったか」を確かめる記録がありません。
    そこで採点のときに、結果の数値に「サーバーだけが知っている秘密の鍵」で署名を付けて渡し（トークン）、
    シェアのときに、その署名が正しいかを確かめます。数値を1文字でも書き換えると署名が合わなくなるので、
    偽の点数のカードは作れません。

  ■ HMAC（エイチマック）
    「秘密の鍵」と「文字列」から、決まった長さの値（署名）を作る計算。
    同じ鍵・同じ文字列なら必ず同じ値になり、鍵を知らない人には、正しい値を作れない。
    ここでは HMAC-SHA256（SHA-256 という計算を使う HMAC）を使う。Node.js の node:crypto に入っている。

  ■ カードの ID の決め方（2026-11-23 開発者の決定）
    「同じ結果は同じカード」にする。カードの ID を、ランダムではなく
      ログインした人 … 受験ID（attemptId）
      ゲスト        … トークンの署名
    と秘密の鍵の HMAC で決める。同じ結果で何回シェアしても、同じ ID のカードを上書きするだけなので、
    「1人1時間10件まで」のような回数を数える表がなくても、カードが増え続けない。
    鍵を知らない人は、受験ID からカードの ID を計算できないので、ID を推測してほかの人のカードを開くこともできない。

  ■ 鍵
    Worker の secret の SHARE_TOKEN_SECRET（env.SHARE_TOKEN_SECRET。cf workers secrets update で入れる。コード・ログには書かない）。
    この鍵を変えると、それまでのトークンはすべて使えなくなり、同じ受験から作るカードの ID も変わる。
*/

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import type { ExamMode } from "../../../fe/shared/grading";
import { SHARE_TOKEN_TTL_SEC } from "../../../fe/shared/share-card";

/** トークンに入れる中身（版・セットID・結果の数値・期限・毎回違う値） */
export type ShareTokenPayload = {
  /** トークンの形の版。形を変えたときに、古い形と見分けるため */
  v: 1;
  setId: string;
  mode: ExamMode;
  score: number | null;
  correctCount: number;
  total: number;
  /** 期限（1970年からの秒数）。これを過ぎたトークンは受け付けない */
  exp: number;
  /**
   * 毎回違うランダムな値（nonce＝1回だけ使う値）。
   * これがないと、同じセットで同じ点数のゲストは全員同じトークン（＝同じカード）になり、
   * あとの人がシェアしたときに、前の人のカードの「連続日数」などを上書きしてしまうため。
   */
  n: string;
};

/** トークン全体の長さの上限。極端に長い文字列を受け取って、計算に時間を使わないため */
const MAX_TOKEN_LENGTH = 1000;

/** カードの ID の長さ（base64url で22文字 ≒ 128ビット。shared/share-card.ts の isShareId と同じ） */
const SHARE_ID_LENGTH = 22;

/**
 * env から秘密の鍵を取り出す。なければすぐにエラーにする（鍵なしで署名すると、だれでも偽造できてしまうため）。
 *
 * @param env Worker の env（SHARE_TOKEN_SECRET を持つもの）
 */
export function shareSecret(env: { SHARE_TOKEN_SECRET?: string }): string {
  const value = env.SHARE_TOKEN_SECRET;
  if (!value) throw new Error("secret の SHARE_TOKEN_SECRET が設定されていません");
  return value;
}

/**
 * HMAC-SHA256 を計算して、base64url の文字列で返す。
 * base64url ＝ バイトの並びを、英数字と - _ だけで書く方法（URL にそのまま入れられる）。
 *
 * @param secret 秘密の鍵
 * @param purpose 何のための計算か（"token" や "card:attempt" など）。
 *   同じ鍵で別の目的の値を作るので、目的を混ぜておき、片方の値をもう片方に流用できないようにする
 * @param message 署名する文字列
 */
function hmac(secret: string, purpose: string, message: string): string {
  return createHmac("sha256", secret).update(`${purpose}\n${message}`).digest("base64url");
}

/**
 * 結果の数値に署名したトークンを作る（submitGuestAttempt が採点のあとに呼ぶ）。
 * 形は「中身（JSON を base64url にしたもの）.署名」。中身は暗号化していない（見られても困らない数値だけ）。
 *
 * @param result セットID・モード・得点・正解数・問題数（採点した Lambda が求めた値）
 * @param secret 秘密の鍵
 * @param now 今の時刻（テストで時刻を決められるように、引数で受け取る）
 * @returns トークンの文字列
 */
export function signShareToken(
  result: { setId: string; mode: ExamMode; score: number | null; correctCount: number; total: number },
  secret: string,
  now: Date,
): string {
  const payload: ShareTokenPayload = {
    v: 1,
    setId: result.setId,
    mode: result.mode,
    score: result.score,
    correctCount: result.correctCount,
    total: result.total,
    exp: Math.floor(now.getTime() / 1000) + SHARE_TOKEN_TTL_SEC,
    n: randomBytes(9).toString("base64url"),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(secret, "token", body)}`;
}

/** トークンを確かめた結果 */
export type VerifyResult =
  | { ok: true; payload: ShareTokenPayload; signature: string }
  | { ok: false; reason: "invalid" | "expired" };

/** 0 以上の整数か */
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/**
 * 中身（JSON）の形を確かめる。署名が正しければ、中身はこの Lambda が作ったものだが、
 * 鍵が漏れた場合などに備えて、形がおかしいものはここでも断る。
 */
function parsePayload(value: unknown): ShareTokenPayload | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  if (p.v !== 1 || typeof p.setId !== "string" || typeof p.n !== "string") return null;
  if (p.mode !== "mock" && p.mode !== "practice") return null;
  if (!isCount(p.correctCount) || !isCount(p.total) || p.total === 0 || p.correctCount > p.total) return null;
  if (p.score !== null && !isCount(p.score)) return null;
  if (!isCount(p.exp)) return null;
  return p as ShareTokenPayload;
}

/**
 * トークンの署名と期限を確かめる（createShareCard が呼ぶ）。
 *
 * @param token 画面から届いたトークン（だれでも書き換えられる値として扱う）
 * @param secret 秘密の鍵
 * @param now 今の時刻
 * @returns 正しければ中身と署名。だめなら理由（偽物・形が違う＝invalid、期限切れ＝expired）
 */
export function verifyShareToken(token: string, secret: string, now: Date): VerifyResult {
  if (typeof token !== "string" || token.length > MAX_TOKEN_LENGTH) return { ok: false, reason: "invalid" };
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "invalid" };
  const [body, signature] = parts;

  /*
    署名を比べるときは timingSafeEqual（かかる時間が、どこで違っても同じになる比べ方）を使う。
    ふつうの === は、先頭から比べて違ったところで止まるので、かかった時間の差から
    「何文字目まで合っているか」を少しずつ探る攻撃（タイミング攻撃）に使われるおそれがあるため。
  */
  const expected = Buffer.from(hmac(secret, "token", body));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return { ok: false, reason: "invalid" };

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "invalid" };
  }
  const payload = parsePayload(decoded);
  if (!payload) return { ok: false, reason: "invalid" };
  if (payload.exp <= Math.floor(now.getTime() / 1000)) return { ok: false, reason: "expired" };
  return { ok: true, payload, signature };
}

/**
 * ログインした人の受験から、カードの ID を決める（同じ受験なら、いつも同じ ID）。
 *
 * @param attemptId 受験ID（本人の受験だと確かめたもの）
 * @param secret 秘密の鍵
 */
export function shareIdForAttempt(attemptId: string, secret: string): string {
  return hmac(secret, "card:attempt", attemptId).slice(0, SHARE_ID_LENGTH);
}

/**
 * ゲストのトークンから、カードの ID を決める（同じトークンなら、いつも同じ ID）。
 *
 * @param signature 確かめ済みのトークンの署名（verifyShareToken の返り値の signature）
 * @param secret 秘密の鍵
 */
export function shareIdForToken(signature: string, secret: string): string {
  return hmac(secret, "card:guest", signature).slice(0, SHARE_ID_LENGTH);
}
