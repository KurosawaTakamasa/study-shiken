/*
  ================================================================
  GET /api/sme/movie?id=<問題ID>：診断士の1問の動画解説を返す（docs/spec/26-lesson-movies.md）
  ================================================================
  返すもの：{ movie: { src, seconds } }。動画のない問題・知らない ID なら { movie: null }
  study.html の showAnswer（答え合わせ）が、答えを見たあとに、その1問の分だけ呼びます。

  ■ ほかの試験とちがう点（セキュリティ）
    ほかの試験は、サーバーが採点した応答に動画の情報を足します。診断士は、今の作りでは正解・解説が
    問題といっしょにブラウザへ届き、採点もブラウザで行うので、サーバーは「採点が済んだか」を確かめられません。
    つまり、この入口を直接呼べば、解く前でも動画の URL は分かります（同じ問題の正解・解説も、すでに届いています）。
    それでも一覧では返さず、1問ずつにして、画面が先回りして全部を持たないようにしています。

  ■ 見てよい人は、解説を見てよい人と同じ
    最初の50問（<科目>_01.json）はだれでも、残りはログインした人だけが、問題と解説を読めます（/api/sme）。
    動画も同じ線引きにするため、会員だけのファイルの一覧（sme-index.json）と、同じ判定（isSmeMember）を使います。
*/

import { lessonMovieOf } from "@study-shiken/ui/lesson-movie.server";

import index from "@/lib/sme-index.json";
import { isSmeMember, smeFileOf } from "@/lib/sme-member.server";

// 人によって答えが変わるので、途中のサーバーやブラウザに取っておかせない（/api/sme と同じ）
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const file = smeFileOf(id);
  const movie = file ? lessonMovieOf("sme", id) : undefined;
  // 動画のない問題がほとんどなので、先に返して、ログインの確かめ（API への通信）を省く
  if (!file || !movie) return Response.json({ movie: null }, { headers });
  if (Object.hasOwn(index.files, file) && !(await isSmeMember(request))) return new Response(null, { status: 401, headers });
  return Response.json({ movie }, { headers });
}
