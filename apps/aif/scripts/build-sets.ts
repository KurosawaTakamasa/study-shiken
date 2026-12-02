/*
  ================================================================
  回（セット）を組み、Lambda に同梱する問題のファイルを作るスクリプト（MX-7 後半。2026-11-29）
  ================================================================
  使い方（apps/aif で）：
    npm run content:build-sets           … 回を組んで、下の2つのファイルを書く
    npm run content:build-sets -- --check … 書かずに、2つのファイルが今の問題と合っているかだけ確かめる（合わなければ失敗）

  作るファイル：
    1. content/sets/sets.json
         回の一覧（回の ID・名前・出す問題の ID）。正解は入っていない。画面の src/proxy.ts が取り込む（知らない回を 404 にするため）。
    2. ../api/src/content/aif-pool.json
         ログインした人の出題・採点・記録をする Lambda（startAifSession・submitAifAttempt など）が読む問題。
         画面のサーバー（src/lib/questions.server.ts。ゲストの出題・採点と回のページ）も、これをビルドのときに取り込む
         （Cloudflare Workers にはディスクがなく、動いている最中にファイルを読めないため。CF-8）。
         回の一覧と、出してよい問題すべての問題文・正解・解説が入る（1問ずつのモードでは、どの回にも入っていない問題も出すため。2026-11-29）。
         Lambda の中に一緒に入れる（同梱する）ので、DB への投入は要らない（docs/spec/10-multi-exam.md 9-7）。
         正解が入っているので、画面（ブラウザ）の部品から読み込まないこと。Lambda のフォルダに置いているのはそのため。

  ■ 出してよい問題だけを使う（CLAUDE.md のルール6）
    回に入れるのは、status が reviewed か published で、出題から外す印（key.exclude）のない問題だけです。
    AIF_ALLOW_DRAFT（手元で下書きを見るための印）は、ここでは使いません。回は本番にもそのまま出るためです。

  ■ すでにある回は変えない
    sets.json がすでにあれば、その回はそのまま残し、どの回にも入っていない問題だけで新しい回を足します
    （packages/aif-core/src/sets.ts の buildSets の説明）。ある回に、出してはいけなくなった問題が入っていたら、
    勝手に組み直さずにエラーで止めます（前に解いた人の記録と合わなくなるので、開発者が決める）。
*/

import fs from "node:fs";
import path from "node:path";

import { overlapMap } from "@study-shiken/aif-core/exam-plan";
import { checkExpl } from "@study-shiken/aif-core/explanation";
import { buildSets, validateSets, type AifSet } from "@study-shiken/aif-core/sets";
import type { DomainId, QuestionBody, QuestionKey } from "@study-shiken/aif-core/types";

const ROOT = path.join(import.meta.dirname, "..");
const QUESTIONS = path.join(ROOT, "content", "questions");
export const SETS_FILE = path.join(ROOT, "content", "sets", "sets.json");
// 置き場所は API の Worker（Cloudflare 移行の CF-5 で移した。今の Lambda もここから読む）
export const POOL_FILE = path.join(ROOT, "..", "api", "src", "content", "aif-pool.json");

/** Lambda に同梱する1問分（画面に出す部分と、正解・解説） */
export type PoolQuestion = Pick<QuestionBody, "id" | "domain" | "topic" | "question" | "choices" | "answerCount"> &
  Pick<QuestionKey, "answer" | "explanation" | "expl"> & { choiceNotes: NonNullable<QuestionKey["choiceNotes"]> };

/** Lambda に同梱するファイルの中身 */
export type PoolFile = { note: string; sets: AifSet[]; questions: Record<string, PoolQuestion> };

/** 1つのフォルダの aif-XXXX.json を、ID の順にすべて読む */
function readAll<T>(dir: string): T[] {
  return fs
    .readdirSync(dir)
    .filter((f) => /^aif-\d{4}\.json$/.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as T);
}

/** JSON を、差分が読みやすい形（2つの空白で字下げ・最後に改行）の文字列にする */
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * 今の問題から、2つのファイルの中身を作る（書き込みはしない）。
 *
 * @returns sets.json と aif-pool.json に書く文字列。回に問題があれば errors に理由
 */
export function buildFiles(): { setsJson: string; poolJson: string; errors: string[]; sets: AifSet[] } {
  const bodies = readAll<QuestionBody>(path.join(QUESTIONS, "body"));
  const keys = new Map(readAll<QuestionKey>(path.join(QUESTIONS, "key")).map((k) => [k.id, k]));

  // 出してよい問題（reviewed・published で、外す印がないもの）
  const usable = bodies.filter(
    (b) => (b.status === "reviewed" || b.status === "published") && keys.has(b.id) && !keys.get(b.id)!.exclude,
  );
  const usableMap = new Map<string, DomainId>(usable.map((b) => [b.id, b.domain]));

  const existing: AifSet[] = fs.existsSync(SETS_FILE) ? JSON.parse(fs.readFileSync(SETS_FILE, "utf8")).sets : [];
  const existingErrors = validateSets(existing, usableMap);
  if (existingErrors.length > 0) return { setsJson: "", poolJson: "", errors: existingErrors, sets: existing };

  const sets = buildSets(
    usable.map((b) => ({ id: b.id, domain: b.domain })),
    overlapMap(usable.map((b) => ({ id: b.id, overlapWith: keys.get(b.id)!.overlapWith }))),
    existing,
  );
  const errors = validateSets(sets, usableMap);
  // 読みやすい形の解説（expl）の形を確かめる。崩れた表などが Lambda に同梱されて、本番の画面に出ないようにするため
  for (const b of usable) {
    const k = keys.get(b.id)!;
    if (k.expl !== undefined) errors.push(...checkExpl(k.expl).map((e) => `${b.id}：${e}`));
  }

  const questions: Record<string, PoolQuestion> = {};
  for (const b of usable) {
    const id = b.id;
    const k = keys.get(id)!;
    // Lambda が使う項目だけを入れる（出典などの作業の記録は入れない。ファイルを小さくするため）
    questions[id] = {
      id,
      domain: b.domain,
      topic: b.topic,
      question: b.question,
      choices: b.choices,
      answerCount: b.answerCount,
      answer: k.answer,
      explanation: k.explanation,
      // 読みやすい形の解説は、ある問題だけ入れる（ない問題は、画面が explanation を段落にして出す）
      ...(k.expl ? { expl: k.expl } : {}),
      choiceNotes: k.choiceNotes ?? [],
    };
  }

  const note = "apps/aif/scripts/build-sets.ts が作るファイルです。手で書き換えないでください。";
  return {
    setsJson: toJson({ note, sets }),
    poolJson: toJson({ note: `${note}正解が入っているので、画面の部品から読み込まないこと。`, sets, questions } satisfies PoolFile),
    errors,
    sets,
  };
}

/** コマンドとして動かしたときの処理 */
function main() {
  const check = process.argv.includes("--check");
  const { setsJson, poolJson, errors, sets } = buildFiles();
  if (errors.length > 0) {
    console.error("回に問題があります：\n" + errors.map((e) => `  - ${e}`).join("\n"));
    process.exit(1);
  }
  const summary = (s: AifSet[]) =>
    `模擬試験 ${s.filter((x) => x.mode === "mock").length}回、練習 ` +
    [1, 2, 3, 4, 5].map((d) => `分野${d}：${s.filter((x) => x.domain === d).length}回`).join("・");

  if (check) {
    const same = (file: string, text: string) => fs.existsSync(file) && fs.readFileSync(file, "utf8") === text;
    if (!same(SETS_FILE, setsJson) || !same(POOL_FILE, poolJson)) {
      console.error("sets.json か aif-pool.json が、今の問題と合っていません。npm run content:build-sets で作り直してください。");
      process.exit(1);
    }
    console.log(`回のファイルは最新です（${summary(sets)}）`);
    return;
  }
  fs.mkdirSync(path.dirname(SETS_FILE), { recursive: true });
  fs.writeFileSync(SETS_FILE, setsJson);
  fs.writeFileSync(POOL_FILE, poolJson);
  console.log(`書きました：${summary(sets)}`);
}

// tsx で直接動かしたときだけ main を動かす（テストから buildFiles だけを読み込めるようにするため）
if (import.meta.url === `file://${process.argv[1]}`) main();
