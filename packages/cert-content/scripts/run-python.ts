/*
  ================================================================
  Python 3 実践試験：key の run のコードを Python 3.14 で本当に動かして照合する
  （npm run content:run -w @study-shiken/cert-content -- [ID・バッチ名 ...]）
  ================================================================
  使い方（リポジトリのいちばん上で）：
    npm run content:run -w @study-shiken/cert-content                 … 全問
    npm run content:run -w @study-shiken/cert-content -- pyj-b00      … バッチ pyj-b00 の問題だけ
    npm run content:run -w @study-shiken/cert-content -- pyj-0003     … その問題だけ

  前もって uv で Python 3.14 を入れておく（1回だけ）：uv python install 3.14
  （uv ＝ Python の版とパッケージを管理する道具。このリポジトリでは検証の道具に使う）

  ■ 動かし方と、安全のための決まり
    - Python は「uv python find 3.14」で見つけた本体を、直接起動する（-I ＝ まわりの設定やカレントの .py を読まない、
      -X utf8 ＝ 文字コードを UTF-8 に固定）。コードは標準入力で渡す（ファイルを書かない）
    - 1つずつ、新しく作った空の一時フォルダの中で動かし、終わったら消す（ファイルを作る問題が、リポジトリを汚さないように）
    - 時間の上限は 10秒。環境変数は最小にし、時刻の帯（TZ）・言語（LANG）・ハッシュの種（PYTHONHASHSEED）を固定する
      （実行のたびに変わる出力を、答えにしないため）
    - ネット・ほかのプログラムを使うコードは、動かす前に止める（src/python-run.ts の isRunnable）

  終わりに、合わなかったものを並べ、1つでもあれば終了コード1で終わります。
*/
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import type { QuestionKey } from "@study-shiken/cert-core/types";

import { loadBatch, loadQuestions } from "../src/content";
import { isRunnable, judgeRun } from "../src/python-run";

/** 照合に使う Python の版（主教材の改訂新版と同じ。22-python-jissen.md 8章 Q5） */
const PYTHON_VERSION = "3.14";

/**
 * uv で入れた Python 3.14 の本体の場所を探す。
 *
 * @returns 実行ファイルのパス（見つからなければ、入れ方を出して終わる）
 */
function findPython(): string {
  const r = spawnSync("uv", ["python", "find", PYTHON_VERSION], { encoding: "utf8" });
  const found = r.stdout?.trim();
  if (r.status !== 0 || !found) {
    console.error(`Python ${PYTHON_VERSION} が見つかりません。先に「uv python install ${PYTHON_VERSION}」を実行してください`);
    process.exit(2);
  }
  return found;
}

/**
 * コードを1つ動かす。
 *
 * @param python Python の本体の場所
 * @param code 実行するコード
 * @returns 標準出力・標準エラー出力・終了コード
 */
function runOnce(python: string, code: string) {
  const dir = mkdtempSync(path.join(tmpdir(), "pyj-run-"));
  try {
    const r = spawnSync(python, ["-I", "-X", "utf8", "-"], {
      input: code,
      cwd: dir,
      encoding: "utf8",
      timeout: 10_000,
      env: { PATH: "/usr/bin:/bin", HOME: dir, TZ: "UTC", LANG: "C.UTF-8", PYTHONHASHSEED: "0", PYTHONIOENCODING: "utf-8" },
    });
    return { stdout: r.stdout ?? "", stderr: r.stderr ?? "", status: r.error ? null : r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const rest = process.argv.slice(2);
const only = rest.flatMap((a) => (/^[a-z]+-b\d+r?$/.test(a) ? loadBatch("pyj", a).questionIds : [a]));
const all = loadQuestions("pyj");
const targets = only.length > 0 ? all.filter((q) => only.includes(q.id)) : all;

const python = findPython();
const failures: string[] = [];
let ran = 0;
let skipped = 0;
for (const q of targets) {
  const key = (q.key ?? {}) as QuestionKey;
  if (!Array.isArray(key.run)) {
    if (key.noRun) skipped++;
    continue;
  }
  key.run.forEach((run, i) => {
    const at = `${q.id} run[${i}]${run.label ? `（${run.label}）` : ""}`;
    const blocked = isRunnable(run.code);
    if (blocked) return void failures.push(`${at}：${blocked}`);
    const problem = judgeRun(run, runOnce(python, run.code));
    ran++;
    if (problem) failures.push(`${at}：${problem}`);
  });
}

console.log(`Python ${PYTHON_VERSION}（${python}）で ${ran} 個のコードを動かしました（noRun の問題 ${skipped} 問は動かさず）`);
if (failures.length > 0) {
  console.log(`\n合わないもの ${failures.length} 件\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("すべて合っています");
