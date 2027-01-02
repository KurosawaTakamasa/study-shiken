/*
  GET /api/sme/questions?subject=<科目>：診断士の、会員（ログインしている人）だけの問題の「本文」を返す。
  正解・解説は入れません。採点の応答（/api/sme/grade）で初めて返します（CLAUDE.md の「正解と解説はブラウザに先に送らない」）。
  だれでも解ける最初の50問の本文は、そのまま配るファイル（public/sme/body/<科目>_01.json）にあります。
*/

import { isSmeSubject, readMemberBodies } from "@/lib/sme-data.server";
import { isSmeMember } from "@/lib/sme-member.server";

// 人によって答えが変わるので、途中のサーバーやブラウザに取っておかせない
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(request: Request) {
  const subject = new URL(request.url).searchParams.get("subject") ?? "";
  if (!isSmeSubject(subject)) return new Response(null, { status: 404, headers });
  if (!(await isSmeMember(request))) return new Response(null, { status: 401, headers });
  const body = await readMemberBodies(subject);
  if (!body) return new Response(null, { status: 503, headers });
  return new Response(body, { headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
}
