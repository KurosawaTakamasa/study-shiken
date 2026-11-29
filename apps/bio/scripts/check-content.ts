/*
  ================================================================
  問題の形の確認（npm run content:check）
  ================================================================
  使い方：cd apps/bio && npm run content:check
          npm run content:check -- bio-0001 bio-0002   （ID を並べると、その問題だけを確かめる。バッチの確認に使う）

  確かめること
    1. 1問ずつの形と、body・key の食い違い（packages/bio-core/src/check.ts の checkQuestion）
    2. 図の画像が public/ にあるか、PNG か、大きさ（幅 FIGURE_MAX_WIDTH ピクセル・FIGURE_MAX_BYTES バイトまで）、
       問題に書いた width・height が画像と同じか（スマホで重くならないように。11-biology.md 4-3）
    3. 回の組（content/sets/sets.json）の中の問題がすべてあるか、下書きを含む回に preview の印があるか
    4. 用語のデータ（packages/bio-core/data/terms。2026-11-29）の形（checkTerms）と、用語の図の画像（2. と同じ決まり）
  そのあとで、状態ごとの数・分野×問う力の配点の表・正解の位置（①〜⑨）の数の表を出します（偏りを見つけるため）。

  エラーが1つでもあれば、終了コード1で止まります（ワークフローや CI で「失敗」と分かるように）。
*/
import fs from "node:fs";
import path from "node:path";

import { answerPositions, checkQuestion, usedFigures } from "@study-shiken/bio-core/check";
import { FIELDS, SKILLS, SKILL_ORDER, type Skill } from "@study-shiken/bio-core/fields";
import { partMaxPoints } from "@study-shiken/bio-core/grading";
import { isPublishable, setQuestionIds, type BioSet } from "@study-shiken/bio-core/sets";
import { choiceSymbol } from "@study-shiken/bio-core/symbols";
import { checkTerms, TERMS } from "@study-shiken/bio-core/terms";
import type { FigureBlock } from "@study-shiken/bio-core/blocks";

import { loadAllQuestions, pngSize, PUBLIC_DIR, SETS_FILE } from "./lib/content";

/** 図の画像の上限（スマホで重くならないように） */
const FIGURE_MAX_WIDTH = 1600;
const FIGURE_MAX_BYTES = 300 * 1024;

const only = process.argv.slice(2);
const all = loadAllQuestions();
const targets = only.length > 0 ? all.filter((q) => only.includes(q.id)) : all;
const errors: string[] = [];

if (only.length > 0) {
  for (const id of only) if (!all.some((q) => q.id === id)) errors.push(`${id}：ファイルがありません`);
}

for (const q of targets) {
  if (q.error || !q.body || !q.key) {
    errors.push(`${q.id}：${q.error}`);
    continue;
  }
  for (const e of checkQuestion(q.body, q.key)) errors.push(`${q.id}：${e}`);
  // ファイル名と中の ID が違うと、画面が別の問題を読んでしまう
  if (q.body.id !== q.id) errors.push(`${q.id}：ファイル名と body.id（${q.body.id}）が違います`);

  // 図の画像
  const figures = [
    ...(q.body.lead ?? []),
    ...(q.body.parts ?? []).flatMap((p) => p.stem ?? []),
    ...(q.key.parts ?? []).flatMap((p) => p.expl ?? []),
  ].filter((b): b is FigureBlock => b?.t === "figure");
  for (const src of usedFigures(q.body, q.key)) {
    const file = path.join(PUBLIC_DIR, src);
    if (!fs.existsSync(file)) {
      errors.push(`${q.id}：図のファイルがありません：public${src}`);
      continue;
    }
    const size = pngSize(file);
    const bytes = fs.statSync(file).size;
    if (!size) errors.push(`${q.id}：PNG ではありません：public${src}`);
    else {
      if (size.width > FIGURE_MAX_WIDTH) errors.push(`${q.id}：図の幅が ${size.width} ピクセルです（${FIGURE_MAX_WIDTH} まで）：${src}`);
      for (const f of figures.filter((b) => b.src === src))
        if (f.width !== size.width || f.height !== size.height)
          errors.push(`${q.id}：図の width・height（${f.width}×${f.height}）が画像（${size.width}×${size.height}）と違います：${src}`);
    }
    if (bytes > FIGURE_MAX_BYTES) errors.push(`${q.id}：図が ${Math.round(bytes / 1024)}KB です（${FIGURE_MAX_BYTES / 1024}KB まで）：${src}`);
  }
}

// 回の組
if (only.length === 0 && fs.existsSync(SETS_FILE)) {
  const sets = (JSON.parse(fs.readFileSync(SETS_FILE, "utf8")) as { sets: BioSet[] }).sets;
  const byId = new Map(all.map((q) => [q.id, q]));
  for (const s of sets) {
    for (const id of setQuestionIds(s)) {
      const q = byId.get(id);
      if (!q?.body) errors.push(`回 ${s.id}：問題 ${id} がありません`);
      // 下書きの問題が入っているのに preview の印がないと、公開のスイッチを入れたときに下書きが出てしまう（ルール6）
      else if (!isPublishable(q.body.status) && !s.preview) errors.push(`回 ${s.id}：下書きの問題 ${id} が入っているのに preview の印がありません`);
    }
  }
}

// 用語のデータ（ID を並べてバッチだけを確かめるときは、問題だけを見るので飛ばす）
if (only.length === 0) {
  for (const e of checkTerms(TERMS)) errors.push(e);
  for (const t of TERMS) {
    const f = t.figure;
    if (!f?.src) continue;
    const file = path.join(PUBLIC_DIR, f.src);
    if (!fs.existsSync(file)) {
      errors.push(`用語「${t.term}」：図のファイルがありません：public${f.src}`);
      continue;
    }
    const size = pngSize(file);
    if (!size) errors.push(`用語「${t.term}」：PNG ではありません：public${f.src}`);
    else if (size.width !== f.width || size.height !== f.height || size.width > FIGURE_MAX_WIDTH)
      errors.push(`用語「${t.term}」：図の大きさ（${f.width}×${f.height}）が画像（${size.width}×${size.height}）と違うか、幅が上限を超えています`);
    if (fs.statSync(file).size > FIGURE_MAX_BYTES) errors.push(`用語「${t.term}」：図が ${FIGURE_MAX_BYTES / 1024}KB を超えています`);
  }
  console.log(`用語 ${TERMS.length} 語（${FIELDS.map((fl) => `第${fl.id}章 ${TERMS.filter((t) => t.field === fl.id).length}`).join("・")}。図 ${TERMS.filter((t) => t.figure).length}）\n`);
}

// ---- 表 ----
const ok = targets.filter((q) => q.body && q.key);
console.log(`問題 ${targets.length} 問（読めたもの ${ok.length} 問）`);
const byStatus = new Map<string, number>();
for (const q of ok) byStatus.set(q.body!.status, (byStatus.get(q.body!.status) ?? 0) + 1);
console.log(`状態：${[...byStatus.entries()].map(([s, n]) => `${s} ${n}`).join("・") || "なし"}`);

// 分野 × 問う力 の配点（共通テストでの問う力の割合と比べるため。過去問分析.md）
console.log("\n分野 × 問う力（配点の合計）");
console.log(["分野", ...SKILL_ORDER.map((k) => SKILLS[k]), "計"].join("\t"));
for (const f of FIELDS) {
  const row = new Map<Skill, number>();
  for (const q of ok.filter((x) => x.body!.field === f.id))
    for (const p of q.body!.parts ?? []) {
      const k = q.key!.parts?.find((x) => x.no === p.no);
      if (k) row.set(p.skill, (row.get(p.skill) ?? 0) + partMaxPoints(k));
    }
  const total = [...row.values()].reduce((s, n) => s + n, 0);
  if (total > 0) console.log([`${f.id} ${f.name}`, ...SKILL_ORDER.map((k) => row.get(k) ?? 0), total].join("\t"));
}

// 正解の位置（①〜⑨）の数。偏りがあれば作り直す（06-question-pool.md 1-2）
const pos = answerPositions(ok.map((q) => q.key!).filter((k) => Array.isArray(k.parts)));
console.log(`\n正解の位置：${[...pos.entries()].sort((a, b) => a[0] - b[0]).map(([i, n]) => `${choiceSymbol(i)} ${n}`).join("・") || "なし"}`);

if (errors.length > 0) {
  console.error(`\nエラー ${errors.length} 件`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("\nエラー 0 件");
