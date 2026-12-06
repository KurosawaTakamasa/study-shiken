/*
  ================================================================
  X の「今日の1問」の配信の問題から、サイトに取り込む生成ファイルを作るスクリプト（S-2。docs/spec/18-sns-multi-exam.md）
  ================================================================
  使い方（リポジトリのいちばん上で）：
    npm run sns:build -w @study-shiken/cert-core                      … 5つの試験すべての生成ファイルを書く
    npm run sns:build -w @study-shiken/cert-core -- --exam sc         … 支援士だけ
    npm run sns:build -w @study-shiken/cert-core -- --check           … 書かずに、生成ファイルが今の問題と合っているかだけ確かめる
  各アプリの package.json の content:build-sns も、このスクリプトを呼ぶ近道です。

  読むもの（apps/<試験>/content/sns/。問題を作る担当が置く。このスクリプトは中身を変えない）：
    body/<試験>-sns-0001.json … 問題文（試験ごとの今の形。支援士は sc-content の形）
    key/<試験>-sns-0001.json  … 正解・解説
    queue.json                … 配信の予定（なければ空の配列 [] で作る）
  書くもの（同じフォルダ）：
    bodies.generated.json … 本文だけ（ブラウザに届く部品・Proxy・API の定期実行も読んでよい）
    keys.generated.json   … 正解・解説だけ（サイトのサーバーだけが読む。import "server-only" のファイルから）

  ■ なぜ生成ファイルを作るのか
    サイトが動く Cloudflare Workers にはディスクがないので、問題を fs で読めません。そこで、ビルドのときに import で
    プログラムに取り込みます。フォルダの中の何十ものファイルは import しにくいので、1つにまとめたファイルを作ります
    （基本情報の apps/fe/content/sns/bodies.generated.json・keys.generated.json と同じ考え方）。
    本文と正解を分けるのは、本文だけを使う所に正解が入らないようにするためです（CLAUDE.md の「絶対に守るルール」1）。

  ■ 問題を足したり直したりしたら
    もう一度このスクリプトを動かします。動かし忘れは --check（scripts/build-sns.test.ts も同じことを確かめる）で気づけます。
*/

import fs from "node:fs";
import path from "node:path";

import { buildSnsFiles, checkSnsQueue, parseSnsQueue, SNS_EXAMS, type SnsExamId } from "../src/sns";
import { REPO_ROOT } from "./question-files";

/** 配信の問題のフォルダ（apps/<試験>/content/sns） */
export function snsDirOf(exam: SnsExamId): string {
  return path.join(REPO_ROOT, "apps", exam, "content", "sns");
}

/**
 * フォルダの <試験>-sns-XXXX.json を、ID の順にすべて読む（フォルダがなければ空）。
 *
 * @param dir フォルダ
 * @param exam 試験の ID
 */
function readAll(dir: string, exam: SnsExamId): unknown[] {
  if (!fs.existsSync(dir)) return [];
  const pattern = new RegExp(`^${exam}-sns-\\d{4}\\.json$`);
  return fs
    .readdirSync(dir)
    .filter((f) => pattern.test(f))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as unknown);
}

/** JSON をファイルに書く形の文字にする（2つの空白で字下げし、最後に改行） */
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** 1つの試験の結果 */
export type SnsRunResult = { exam: SnsExamId; ok: boolean; message: string };

/**
 * 1つの試験の生成ファイルを書く（または確かめる）。テストから呼べるように、終了はせずに結果を返す。
 *
 * @param exam 試験の ID
 * @param check true なら書かずに確かめるだけ
 * @param dir 配信の問題のフォルダ（テストで差しかえる。既定は apps/<試験>/content/sns）
 * @returns 成功したか、と出す文
 */
export function runSnsBuild(exam: SnsExamId, check: boolean, dir: string = snsDirOf(exam)): SnsRunResult {
  const built = buildSnsFiles(exam, readAll(path.join(dir, "body"), exam), readAll(path.join(dir, "key"), exam));
  const queueFile = path.join(dir, "queue.json");
  const queueRaw: unknown = fs.existsSync(queueFile) ? JSON.parse(fs.readFileSync(queueFile, "utf8")) : [];
  const errors = [...built.errors];
  try {
    const queue = parseSnsQueue(queueRaw, exam);
    const status = new Map(built.bodies.map((b) => [b.id, b.status]));
    errors.push(...checkSnsQueue(queue, exam, (id) => status.get(id)));
  } catch (e) {
    errors.push((e as Error).message);
  }
  if (errors.length > 0) return { exam, ok: false, message: `${exam}：問題があります：\n${errors.map((e) => `  - ${e}`).join("\n")}` };

  const files: [string, string][] = [
    [path.join(dir, "bodies.generated.json"), toJson(built.bodies)],
    [path.join(dir, "keys.generated.json"), toJson(built.keys)],
  ];
  const reviewed = built.bodies.filter((b) => b.status === "reviewed" || b.status === "published").length;
  const tail = `（配信の問題 ${built.bodies.length}問、うち確認済み ${reviewed}問）`;
  if (check) {
    const stale = files.filter(([file, text]) => !fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text);
    if (stale.length > 0 || !fs.existsSync(queueFile)) {
      return { exam, ok: false, message: `${exam}：生成ファイルが今の問題と合っていません。--check を外して作り直してください。` };
    }
    return { exam, ok: true, message: `${exam}：生成ファイルは最新です${tail}` };
  }
  fs.mkdirSync(dir, { recursive: true });
  // 予定がまだないときは、空の予定を作る（開発者の承認のあとに、配信の担当が中身を入れる）
  if (!fs.existsSync(queueFile)) fs.writeFileSync(queueFile, "[]\n");
  for (const [file, text] of files) fs.writeFileSync(file, text);
  return { exam, ok: true, message: `${exam}：書きました${tail}` };
}

/** コマンドとして動かしたときの処理 */
function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf("--exam");
  const only = i >= 0 ? argv[i + 1] : undefined;
  if (only !== undefined && !(SNS_EXAMS as readonly string[]).includes(only)) {
    console.error(`--exam は ${SNS_EXAMS.join("・")} のどれかを指定してください`);
    process.exit(1);
  }
  const exams = only ? [only as SnsExamId] : SNS_EXAMS;
  const results = exams.map((exam) => runSnsBuild(exam, argv.includes("--check")));
  for (const r of results) (r.ok ? console.log : console.error)(r.message);
  if (results.some((r) => !r.ok)) process.exit(1);
}

// tsx で直接動かしたときだけ main を動かす（テストから runSnsBuild だけを読み込めるようにするため）
if (import.meta.url === `file://${process.argv[1]}`) main();
