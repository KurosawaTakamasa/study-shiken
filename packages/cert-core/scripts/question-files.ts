/*
  ================================================================
  問題のファイルを読む部分（回を組むスクリプトから使う）── AWS 認定 CLF・SAA
  ================================================================
  問題の置き場所とファイルの形は、問題を作る準備（AWS-1）で決めている最中です。
  今は計画書（docs/spec/13-aws-clf-saa.md 5-1）の案どおり、次の形で読みます。

    <content>/questions/body/clf-0001.json  … 問題文（QuestionBody）
    <content>/questions/key/clf-0001.json   … 正解・解説（QuestionKey）
    <content>/sets/sets.json                … 組んだ回の一覧（すでにある回）
    <content> の既定は apps/<試験>/content（例：apps/clf/content）

  情報処理安全確保支援士（SC。2026-12-05）は、問題のファイルの形が違います（packages/sc-content の形。ID は sc-a2-0001）。
  試験の設定の contentFormat が "sc" のときは、sc-*.json をすべて読み、src/sc-format.ts で回を組む形に直します
  （科目A-2 だけを使い、科目B は読み飛ばす）。

  置き場所や形が変わったら、このファイル（と既定の場所 defaultPaths）だけを直します。
  回の組み方（src/build-files.ts）は「読み終わった問題」を受け取るだけなので、直さなくてよいようにしています。
  ファイルを読むので Node.js の中でだけ使います（ブラウザ・Lambda からは読み込まない）。
*/

import fs from "node:fs";
import path from "node:path";

import type { BuildInput, SetsFile } from "../src/build-files";
import type { ExamSpec } from "../src/exam-spec";
import { fromScFiles } from "../src/sc-format";
import type { CertSet } from "../src/sets";
import type { QuestionBody, QuestionKey } from "../src/types";

/** リポジトリのいちばん上のフォルダ（このファイルは packages/cert-core/scripts/ にある） */
export const REPO_ROOT = path.join(import.meta.dirname, "..", "..", "..");

/**
 * 試験ごとの、既定のファイルの場所。
 *
 * @param spec 試験の設定
 * @returns 問題のフォルダ（content）と、Lambda に同梱するファイルの場所
 */
export function defaultPaths(spec: ExamSpec): { contentDir: string; poolFile: string } {
  return {
    contentDir: path.join(REPO_ROOT, "apps", spec.id, "content"),
    // AWS AI の aif-pool.json と同じく、API の Worker に同梱する（Cloudflare 移行の CF-5 で移した。今の Lambda もここから読む）
    poolFile: path.join(REPO_ROOT, "apps", "api", "src", "content", `${spec.idPrefix}-pool.json`),
  };
}

/** sets.json の場所 */
export const setsFileOf = (contentDir: string) => path.join(contentDir, "sets", "sets.json");

/**
 * 1つのフォルダの <頭>-XXXX.json を、ID の順にすべて読む（フォルダがなければ空）。
 *
 * @param dir フォルダ
 * @param prefix ID の頭（clf など）
 * @param pattern ファイル名の形（省略すると <頭>-XXXX.json。SC は sc- で始まるすべての .json）
 */
function readAll<T>(dir: string, prefix: string, pattern: RegExp = new RegExp(`^${prefix}-\\d{4}\\.json$`)): T[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => pattern.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as T);
}

/**
 * 問題のフォルダから、回を組むのに要るもの（body・key・すでにある回）を読む。
 *
 * @param spec 試験の設定
 * @param contentDir 問題のフォルダ（既定は defaultPaths の contentDir）
 * @returns 読み終わった問題とすでにある回
 */
export function readQuestionFiles(spec: ExamSpec, contentDir: string): BuildInput {
  const questions = path.join(contentDir, "questions");
  const setsFile = setsFileOf(contentDir);
  const existing: CertSet[] = fs.existsSync(setsFile) ? (JSON.parse(fs.readFileSync(setsFile, "utf8")) as SetsFile).sets : [];
  if (spec.contentFormat === "sc") {
    // SC：sc-a2-0001.json・sc-b-0001.json・（過去問の）sc-r07a-01.json をすべて読み、科目A-2 だけを回を組む形に直す
    const scFile = /^sc-[a-z0-9-]+\.json$/;
    const sc = fromScFiles(readAll<unknown>(path.join(questions, "body"), "sc", scFile), readAll<unknown>(path.join(questions, "key"), "sc", scFile));
    return { ...sc, existing };
  }
  return {
    bodies: readAll<QuestionBody>(path.join(questions, "body"), spec.idPrefix),
    keys: readAll<QuestionKey>(path.join(questions, "key"), spec.idPrefix),
    existing,
  };
}
