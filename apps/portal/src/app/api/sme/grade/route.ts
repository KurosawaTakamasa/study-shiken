/*
  ================================================================
  POST /api/sme/grade：診断士の採点（サーバー側）
  ================================================================
  受け取るもの：{ answers: [{ id: "zaimu-001", choice: 2 }, …] }。choice は選んだ番号（0 から）。答えなかった問題は null
  返すもの：{ results: [{ id, answer, correct }] }。answer ＝ 正解の番号、correct ＝ 合っていたか（答えなかった問題は null）
    1問だけのときは detail も返す ＝ その問題の解説と、動画の場所（movie。なければ null）。
    まとめて採点するときに解説を入れないのは、500問ぶんで3MBほどになるため。解説は、見返すときに1問ずつ取りに来ます。

  ■ なぜサーバーで採点するのか（セキュリティ）
    正解を先に送ってブラウザで採点すると、開発者ツール（ブラウザについている調査の道具）で、解く前に正解が見えます。
    2027-01-02 まではその作りだったので、ほかの11試験と同じ形に直しました。

  ■ 見てよい人
    最初の50問（<科目>_01）はだれでも、残りはログインした人だけ。問題の本文（/api/sme/questions）と同じ判定を、ここでも行います。
    1問でも会員だけの問題が混ざっていれば、全体を断ります（一部だけ返すと、画面側の扱いが複雑になるため）。
*/

import { lessonMovieOf } from "@study-shiken/ui/lesson-movie.server";

import { readSmeKey, smeEntryOf } from "@/lib/sme-data.server";
import { isSmeMember, smeFileOf } from "@/lib/sme-member.server";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
/** 1回に採点できる数（1科目の問題の数） */
const MAX_ANSWERS = 500;

/** 届いた内容を確かめて、正解の情報を付ける。形がおかしければ null（ブラウザから届く値は書き換えられるので、必ず確かめる） */
function parse(input: unknown) {
  const answers = (input as { answers?: unknown } | null)?.answers;
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > MAX_ANSWERS) return null;
  const list = [];
  for (const a of answers) {
    const entry = typeof a?.id === "string" ? smeEntryOf(a.id) : null;
    if (!entry) return null;
    if (a.choice !== null && !(Number.isInteger(a.choice) && a.choice >= 0 && a.choice < entry.choices)) return null;
    list.push({ id: a.id as string, choice: a.choice as number | null, entry });
  }
  return list;
}

export async function POST(request: Request) {
  const list = parse(await request.json().catch(() => null));
  if (!list) return new Response(null, { status: 400, headers });
  const memberOnly = list.some((a) => !smeFileOf(a.id)?.endsWith("_01.json"));
  if (memberOnly && !(await isSmeMember(request))) return new Response(null, { status: 401, headers });

  const results = list.map(({ id, choice, entry }) => ({ id, answer: entry.answer, correct: choice === null ? null : choice === entry.answer }));
  if (list.length > 1) return Response.json({ results }, { headers });
  const key = await readSmeKey(list[0].id, list[0].entry);
  if (!key) return new Response(null, { status: 503, headers });
  return Response.json({ results, detail: { ...key, movie: lessonMovieOf("sme", list[0].id) ?? null } }, { headers });
}
