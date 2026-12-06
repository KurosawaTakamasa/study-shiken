/*
  ================================================================
  リクエストの本文（JSON）を読む（Cloudflare 移行の CF-2）
  ================================================================
  この API の操作は、どれも「POST /v1/<操作の名前>」に、引数を JSON の本文で送る形です
  （今の AppSync の queries.〇〇({ 引数 }) を、そのまま置きかえられるように）。
  本文が JSON のまとまり（{ … }）でなければ 400 で断ります。
*/

import type { Context } from "hono";

import type { AppEnv } from "../env";
import { ApiError } from "./errors";

/** 本文の大きさの上限（文字数）。解答の保存（数十問分）でも 10 万文字には届かない。大きすぎる本文で Worker を疲れさせないため */
const MAX_BODY_LENGTH = 100_000;

/**
 * 本文の JSON を読む。本文が空なら {}（引数のない操作のため）。
 *
 * @param c Hono のリクエストの情報
 * @param maxLength 本文の大きさの上限（文字数）。省略なら 10 万文字。
 *   共通テストの記録をアカウントに保存する操作（routes/kyotsu.ts。G-6）だけは、記録をまとめて送るので大きくする
 * @returns 引数のまとまり。中の値の形は、操作ごとに確かめる（ここでは「まとまりであること」だけを確かめる）
 * @throws ApiError(400) JSON として読めない・まとまりでない・大きすぎる
 */
export async function readBody(c: Context<AppEnv>, maxLength: number = MAX_BODY_LENGTH): Promise<Record<string, unknown>> {
  const text = await c.req.text();
  // 上限を大きくした操作では「大きすぎる」ことがふつうに起こりうるので、413（大きすぎる）で返して画面が見分けられるようにする
  if (text.length > maxLength) throw new ApiError(maxLength === MAX_BODY_LENGTH ? 400 : 413, "送られてきたデータが大きすぎます");
  if (text.trim() === "") return {};
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ApiError(400, "送られてきたデータの形が正しくありません");
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "送られてきたデータの形が正しくありません");
  }
  return value as Record<string, unknown>;
}
