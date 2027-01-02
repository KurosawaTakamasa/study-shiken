/*
  診断士の「会員（ログインしている人）だけの問題」を見てよいかの判定（サーバー専用）。
  問題の本文（/api/sme/questions）と採点（/api/sme/grade。正解・解説・動画を返す）の両方が、同じこの関数を使います。
  判定が2つに分かれると、片方だけ直し忘れて「問題は見られないのに、正解を説明した動画は見られる」ことが起こるためです。
*/

import "server-only";

import { proxyToApi } from "@study-shiken/ui/api/proxy";

/** 1つのファイルに入っている問題の数（001〜050 が _01.json、051〜100 が _02.json …） */
const PER_FILE = 50;

/**
 * その問題が入っているファイルの名前を求める。
 *
 * @param id 問題 ID（例："zaimu-051"）
 * @returns ファイルの名前（例："zaimu_02.json"）。ID の形が違えば null
 */
export function smeFileOf(id: string): string | null {
  const m = /^([a-z]+)-(\d{3})$/.exec(id);
  if (!m || Number(m[2]) === 0) return null;
  return `${m[1]}_${String(Math.ceil(Number(m[2]) / PER_FILE)).padStart(2, "0")}.json`;
}

/**
 * ログインしているかを、ログインの印（cookie）を API に渡して確かめる。
 *
 * @param request ブラウザから届いたリクエスト
 * @returns ログインしていれば true
 */
export async function isSmeMember(request: Request): Promise<boolean> {
  const cookie = request.headers.get("cookie");
  if (!cookie) return false;
  const response = await proxyToApi(
    new Request(new URL("/api/auth/get-session", request.url), { headers: { cookie } }),
  );
  return response.ok && Boolean((await response.json())?.user?.id);
}
