/*
  ================================================================
  AWS 認定（CLF・SAA・AIB）・G検定・Python 3 実践試験の問題の形式チェック（npm run content:check -w @study-shiken/cert-content -- <clf|saa|aib|gk|pyj|dva> [ID・バッチ名 ...]）
  ================================================================
  使い方（リポジトリのいちばん上で）：
    npm run content:check -w @study-shiken/cert-content -- clf              … CLF の全問
    npm run content:check -w @study-shiken/cert-content -- saa saa-b00      … SAA のバッチ saa-b00 の問題だけ
    npm run content:check -w @study-shiken/cert-content -- clf clf-0003     … その問題だけ

  確かめること（1問ずつの決まりは src/check.ts の checkQuestion）
    1. 形・事実の確認（factCheck）・使ってはいけないサービスの名前・書き方の目安
    2. ファイル名と中の ID が同じか（違うと画面が別の問題を読んでしまう）
    3. 解説の図（figure）の画像のファイルが apps/<試験>/public/figures/<試験ID>/ にあるか（2026-12-21。src の形と alt は 1 で見る）
  そのあとで、状態ごとの数と、分野×難易度の数の表を出します（計画の配分と比べ、足りないところから作るため）。

  エラーが1つでもあれば、終了コード1で止まります（ワークフローで並行して作るときに「失敗」と分かるように）。
  警告だけなら成功で終わります（目安を超えた理由があれば残してよいため）。
  ファイルを書き換えないので、何人かが同時に作業していても安全に使えます。
*/
import { getExamSpec, parseExamId } from "@study-shiken/cert-core/exam-spec";

import { checkQuestion, tallyTable, type TallyItem } from "../src/check";
import { loadBatch, loadQuestions, missingFigureFiles } from "../src/content";
import { GK_SYLLABUS, GK_SYLLABUS_VERSION } from "../src/gk-syllabus";
import { PYJ_SYLLABUS, PYJ_SYLLABUS_VERSION } from "../src/pyj-syllabus";
import { SERVICES_CHECKED_ON } from "../src/services";

const [examArg, ...rest] = process.argv.slice(2);
const exam = parseExamId(examArg);
if (!exam) {
  console.error("試験を clf・saa・aib・gk・pyj・dva のどれかで指定してください（例：npm run content:check -w @study-shiken/cert-content -- clf）");
  process.exit(2);
}
const spec = getExamSpec(exam);
/*
  今日の日付（factCheck の確認日が「未来の日付」でないかを見るのに使う）。
  toISOString() は UTC（世界標準時）の日付になるため、日本時間の 0時〜9時は前の日になり、
  その日の日付を書いた確認日が「未来」としてエラーになっていました（2026-12-13 に直した）。
  確認日は日本時間で書くので、ここも日本時間（Asia/Tokyo）の日付にそろえます。
  "sv-SE" の書式は「2026-12-13」の形（年-月-日）になるので、それを使っています。
*/
const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });

// 引数のバッチ名を、問題 ID の並びに広げる
const only = rest.flatMap((a) => (/^[a-z]+-b\d+r?$/.test(a) ? loadBatch(exam, a).questionIds : [a]));
const all = loadQuestions(exam);
const targets = only.length > 0 ? all.filter((q) => only.includes(q.id)) : all;

const errors: string[] = [];
const warnings: string[] = [];
for (const id of only) if (!all.some((q) => q.id === id)) errors.push(`${id}：ファイルがありません`);

for (const q of targets) {
  if (q.error) {
    errors.push(`${q.id}：${q.error}`);
    continue;
  }
  const r = checkQuestion(q.body, q.key, today);
  errors.push(...r.errors.map((e) => `${q.id}：${e}`));
  // 解説の図（figure）の画像のファイルが apps/<試験>/public/figures/ にあるか（ない図は画面に出ないため）
  errors.push(...missingFigureFiles(exam, (q.key as { expl?: unknown } | undefined)?.expl).map((e) => `${q.id}：${e}`));
  warnings.push(...r.warnings.map((w) => `${q.id}：${w}`));
  const bodyId = (q.body as { id?: unknown }).id;
  if (bodyId !== q.id) errors.push(`${q.id}：ファイル名と body.id（${String(bodyId)}）が違います`);
}

const items = targets.filter((q) => !q.error).map((q) => q.body as TallyItem);
const byStatus = (s: string) => items.filter((q) => q.status === s).length;

// G検定はサービスの一覧を使わず、シラバスの中項目で確かめる（src/check.ts の G検定の節）
// Python 3 実践試験は、出題範囲の節（src/pyj-syllabus.ts）で確かめる
const basis = exam === "gk" ? GK_SYLLABUS_VERSION : exam === "pyj" ? PYJ_SYLLABUS_VERSION : `サービスの一覧は ${SERVICES_CHECKED_ON} に確認`;
console.log(`${spec.code}（${spec.id}）の問題：${targets.length} 問を確かめました（${basis}）`);
console.log(`状態：draft ${byStatus("draft")}・reviewed ${byStatus("reviewed")}・published ${byStatus("published")}`);
console.log(tallyTable(spec, items).join("\n"));
// G検定は中項目ごと、Python 3 実践試験は節ごとの問題の数も出す（まだ問題のないところから作るため。21-g-kentei.md 3-2・22-python-jissen.md 3-2）
const syllabus = exam === "gk" ? GK_SYLLABUS : exam === "pyj" ? PYJ_SYLLABUS : undefined;
if (syllabus) {
  const counts = new Map<string, number>();
  for (const q of targets) {
    const s = (q.key as { syllabus?: unknown } | undefined)?.syllabus;
    if (typeof s === "string") counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const empty = syllabus.filter((s) => !counts.has(s.id));
  const unit = exam === "gk" ? "中項目" : "節";
  console.log(`\n${unit}：${syllabus.length - empty.length} / ${syllabus.length} に問題があります`);
  console.log(syllabus.filter((s) => counts.has(s.id)).map((s) => `  ${s.id} ${s.name}：${counts.get(s.id)}問`).join("\n"));
}
if (warnings.length > 0) console.log(`\n警告 ${warnings.length} 件（目安を超えたもの。理由があれば残してよい）\n${warnings.join("\n")}`);
if (errors.length > 0) {
  console.log(`\nエラー ${errors.length} 件\n${errors.join("\n")}`);
  process.exit(1);
}
console.log("\nエラーなし");
