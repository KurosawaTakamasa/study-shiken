/*
  診断士の問題データを読み出す（サーバー専用）。
  本番では R2（Cloudflare のファイル置き場）にある1つのファイルから、必要な範囲だけを読みます（作り方は sme-pack.mjs）。
  手元の開発サーバーには R2 の中身がないので、元のデータ（content/sme）から、同じ形を作って返します。

  "server-only" は、ブラウザ側の部品から読み込むとビルドを止める印です。sme-index.json には全問の正解の番号が入っているため、
  ブラウザ用の JavaScript に混ざらないようにします。
*/

import "server-only";

import index from "@/lib/sme-index.json";
import { smeFileOf } from "@/lib/sme-member.server";

type Bucket = {
  get(key: string, options: { range: { offset: number; length: number } }): Promise<{ text(): Promise<string> } | null>;
};
type Entry = { at: [number, number]; answer: number; choices: number };

const subjects = index.subjects as unknown as Record<string, [number, number]>;
const questions = index.questions as unknown as Record<string, [number, number, number, number]>;

/** R2 のファイルの、決まった範囲だけを読む。ファイルがなければ null */
async function readRange([offset, length]: [number, number]): Promise<string | null> {
  const { getCloudflareContext } = await import("@opennextjs/cloudflare");
  const { env } = await getCloudflareContext({ async: true });
  const bucket = (env as unknown as { NEXT_INC_CACHE_R2_BUCKET: Bucket }).NEXT_INC_CACHE_R2_BUCKET;
  const object = await bucket.get(index.key, { range: { offset, length } });
  return object ? object.text() : null;
}

/** 手元の開発サーバー用：元のデータのファイルを読んで、本文と解説に分ける */
async function readSource(files: string[]) {
  const { readFile } = await import("node:fs/promises");
  const { splitQuestion } = await import("../../sme-split.mjs");
  const lists = await Promise.all(files.map(async (f) => JSON.parse(await readFile("content/sme/" + f, "utf8")) as Record<string, unknown>[]));
  return lists.flat().map(splitQuestion);
}

/** その科目があるか（"__proto__" のような、もともとオブジェクトが持つ名前は、ないものとして扱う） */
export const isSmeSubject = (subject: string) => Object.hasOwn(subjects, subject);

/** 会員だけの問題（051〜500）の本文を、科目ごとにまとめて読む（JSON の文字列）。正解・解説は入っていない */
export async function readMemberBodies(subject: string): Promise<string | null> {
  if (process.env.NODE_ENV !== "development") return readRange(subjects[subject]);
  const files = Array.from({ length: 9 }, (_, i) => `${subject}_${String(i + 2).padStart(2, "0")}.json`);
  return JSON.stringify((await readSource(files)).map((p) => p.body));
}

/** 採点に使う情報（正解の番号・選択肢の数）。知らない問題なら null */
export function smeEntryOf(id: string): Entry | null {
  if (!Object.hasOwn(questions, id)) return null;
  const [offset, length, answer, choices] = questions[id];
  return { at: [offset, length], answer, choices };
}

/** 1問の正解・解説を読む。採点する入口（/api/sme/grade）だけが使う */
export async function readSmeKey(id: string, entry: Entry): Promise<Record<string, unknown> | null> {
  if (process.env.NODE_ENV === "development") {
    return (await readSource([smeFileOf(id)!])).find((p) => p.body.id === id)?.key ?? null;
  }
  const text = await readRange(entry.at);
  return text ? JSON.parse(text) : null;
}
