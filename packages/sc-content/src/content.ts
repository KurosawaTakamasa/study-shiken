/*
  ================================================================
  情報処理安全確保支援士（SC）の問題ファイルの置き場所と読み込み（スクリプト・テスト用）
  ================================================================
  問題はアプリのフォルダの下に置きます（docs/spec/15-sc.md 5-4。CLF・SAA と同じ形）。

    apps/sc/content/questions/body/sc-a2-0001.json   … 問題文（ブラウザに送ってよい）
    apps/sc/content/questions/key/sc-a2-0001.json    … 正解・解説・事実の確認（サーバーだけが読む）
    apps/sc/content/batches/sc-b00.json              … 10問ずつのバッチ（{ name, questionIds }）
    apps/sc/content/verify/sc-b00/                   … 検証の担当が解いた答え（answers.json）と照合の結果（report.md）

  画面のアプリ（apps/sc）は別の作業（SC-6）で作ります。問題のフォルダを先に置いておくと、
  画面を作るときに、ほかの試験と同じ場所から読めます。

  Node.js のファイルの読み書き（fs）を使うので、スクリプトとテストだけが使います（画面・API からは使わない）。
*/
import fs from "node:fs";
import path from "node:path";

/** リポジトリのいちばん上のフォルダ（このファイルは packages/sc-content/src にある） */
export const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..", "..");

/** 問題のフォルダの場所 */
export function contentPaths() {
  const root = path.join(REPO_ROOT, "apps", "sc", "content");
  return {
    root,
    body: path.join(root, "questions", "body"),
    key: path.join(root, "questions", "key"),
    batches: path.join(root, "batches"),
    verify: path.join(root, "verify"),
  };
}

/** 読み込んだ問題1問（読めなかったときは error に理由が入る） */
export type LoadedQuestion = { id: string; body?: unknown; key?: unknown; error?: string };

/**
 * JSON のファイルを読む。
 *
 * @param file ファイルの場所
 * @returns 中身。ファイルがない・JSON として読めないときは、理由の文を投げる
 */
export function readJson(file: string): unknown {
  if (!fs.existsSync(file)) throw new Error(`${path.basename(file)} がありません`);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`${path.basename(file)} を JSON として読めません（${(e as Error).message}）`);
  }
}

/**
 * 問題をすべて読む（ファイルの名前の順）。key だけあって body がないものも、エラーとして並べる。
 *
 * @returns 問題の並び
 */
export function loadQuestions(): LoadedQuestion[] {
  const p = contentPaths();
  const idOf = (f: string) => f.replace(/\.json$/, "");
  const list = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map(idOf) : []);
  const ids = [...new Set([...list(p.body), ...list(p.key)])].sort();
  return ids.map((id) => {
    try {
      return { id, body: readJson(path.join(p.body, `${id}.json`)), key: readJson(path.join(p.key, `${id}.json`)) };
    } catch (e) {
      return { id, error: (e as Error).message };
    }
  });
}

/** バッチのファイルの中身 */
export type Batch = { name: string; questionIds: string[] };

/**
 * バッチのファイルを読む。
 *
 * @param name バッチの名前（sc-b00 など）
 * @returns バッチ
 */
export function loadBatch(name: string): Batch {
  const batch = readJson(path.join(contentPaths().batches, `${name}.json`)) as Batch;
  if (batch.name !== name || !Array.isArray(batch.questionIds)) throw new Error(`${name}.json の形が違います（{ name, questionIds }）`);
  return batch;
}
