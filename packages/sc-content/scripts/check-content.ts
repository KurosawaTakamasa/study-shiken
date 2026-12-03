/*
  ================================================================
  情報処理安全確保支援士（SC）の問題の形式チェック（npm run content:check -w @study-shiken/sc-content -- [ID・バッチ名 ...]）
  ================================================================
  使い方（リポジトリのいちばん上で）：
    npm run content:check -w @study-shiken/sc-content                 … 全問
    npm run content:check -w @study-shiken/sc-content -- sc-b00       … バッチ sc-b00 の問題だけ
    npm run content:check -w @study-shiken/sc-content -- sc-a2-0003   … その問題だけ

  確かめること（1問ずつの決まりは src/check.ts の checkQuestion）
    1. 形・出典（過去問）・事実の確認（自作）・書き方
    2. ファイル名と中の ID が同じか（違うと画面が別の問題を読んでしまう）
  そのあとで、状態ごとの数と、科目ごとの分野×（自作・過去問）の数の表を出します（計画の配分と比べ、足りないところから作るため）。

  エラーが1つでもあれば、終了コード1で止まります（ワークフローで並行して作るときに「失敗」と分かるように）。
  警告だけなら成功で終わります。ファイルを書き換えないので、何人かが同時に作業していても安全に使えます。
*/
import { A2, B } from "../src/spec";
import { checkQuestion, tallyTable, type TallyItem } from "../src/check";
import { loadBatch, loadQuestions } from "../src/content";

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);

// 引数のバッチ名（sc-b00 の形。科目B の問題 ID〈sc-b-0001〉とは「-b」のあとの形で見分ける）を、問題 ID の並びに広げる
const only = args.flatMap((a) => (/^sc-b\d+r?$/.test(a) ? loadBatch(a).questionIds : [a]));
const all = loadQuestions();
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
  warnings.push(...r.warnings.map((w) => `${q.id}：${w}`));
  const bodyId = (q.body as { id?: unknown }).id;
  if (bodyId !== q.id) errors.push(`${q.id}：ファイル名と body.id（${String(bodyId)}）が違います`);
}

const items = targets.filter((q) => !q.error).map((q) => q.body as TallyItem);
const byStatus = (s: string) => items.filter((q) => q.status === s).length;

console.log(`情報処理安全確保支援士の問題：${targets.length} 問を確かめました`);
console.log(`状態：draft ${byStatus("draft")}・reviewed ${byStatus("reviewed")}・published ${byStatus("published")}`);
console.log([...tallyTable(A2, items), "", ...tallyTable(B, items)].join("\n"));
if (warnings.length > 0) console.log(`\n警告 ${warnings.length} 件（目安を超えたもの。理由があれば残してよい）\n${warnings.join("\n")}`);
if (errors.length > 0) {
  console.log(`\nエラー ${errors.length} 件\n${errors.join("\n")}`);
  process.exit(1);
}
console.log("\nエラーなし");
