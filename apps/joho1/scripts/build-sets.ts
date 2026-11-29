/*
  ================================================================
  回（セット）を組むスクリプト（npm run content:build-sets）
  ================================================================
  使い方（apps/joho1 で）：
    npm run content:build-sets           … 回を組んで content/sets/sets.json を書く
    npm run content:build-sets -- --check … 書かずに、sets.json が今の問題と合っているかだけ確かめる（合わなければ失敗）

  作るファイル：content/sets/sets.json
    回の一覧（回の ID・名前・区切りと、出す問題の ID）。正解は入っていない。画面のサーバーが読む。
    AWS AI と違って、ログインした人の Lambda は今はないので（ゲストだけで公開。docs/spec/12-joho1.md 0章）、
    Lambda に同梱するファイルは作らない。

  ■ 回に入れる問題（CLAUDE.md のルール6）
    公開の前（src/lib/brand.ts の SITE_PUBLIC が false）：
      reviewed・published の問題に加えて、確認の済んでいない問題（draft・verified）も「見本の回」として組む。
      画面の形を確かめるためで、見本の回には draft: true の印と「【見本】」の名前が付く。
    公開のあと（SITE_PUBLIC が true）：
      reviewed・published の問題だけで組む。見本の回は消える。
    どちらでも、出題から外す印（key.exclude）のある問題は入れない。

  ■ すでにある回は変えない
    sets.json の回のうち、見本でない回はそのまま残し、どの回にも入っていない問題だけで新しい回を足します
    （packages/joho1-core/src/sets.ts の buildSets）。ある回に、出してはいけなくなった問題が入っていたら、
    勝手に組み直さずにエラーで止めます（前に解いた人の記録と合わなくなるので、開発者が決める）。
*/

import fs from "node:fs";
import path from "node:path";

import { buildSets, validateSets, type Joho1Set } from "@study-shiken/joho1-core/sets";
import { PUBLISHABLE } from "@study-shiken/joho1-core/types";

import { SITE_PUBLIC } from "../src/lib/brand";
import { readQuestions, SETS_FILE } from "./content-files";

/** JSON を、差分が読みやすい形（2つの空白で字下げ・最後に改行）の文字列にする */
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * 今の問題から、sets.json の中身を作る（書き込みはしない）。
 *
 * @param opts.includeDraft 見本の回も組むか（省略時は「公開の前なら組む」）
 * @returns 書く文字列・回・今のファイルと同じか・エラー
 */
export function buildFiles(opts: { includeDraft?: boolean } = {}): {
  setsJson: string;
  sets: Joho1Set[];
  upToDate: boolean;
  errors: string[];
} {
  const includeDraft = opts.includeDraft ?? !SITE_PUBLIC;
  const { pairs } = readQuestions();
  const ok = pairs.filter((p) => !p.key.exclude);
  const isPublishable = (s: string) => (PUBLISHABLE as readonly string[]).includes(s);
  const usable = ok.filter((p) => includeDraft || isPublishable(p.body.status));

  const existing: Joho1Set[] = fs.existsSync(SETS_FILE) ? (JSON.parse(fs.readFileSync(SETS_FILE, "utf8")) as { sets: Joho1Set[] }).sets : [];
  // すでにある（見本でない）回は、出してよい問題だけでできているか
  const errors = validateSets(existing, new Set(ok.filter((p) => isPublishable(p.body.status)).map((p) => p.body.id)));
  if (errors.length > 0) return { setsJson: "", sets: existing, upToDate: false, errors };

  const sets = buildSets(
    usable.map((p) => ({
      id: p.body.id,
      kind: p.body.kind,
      slot: p.body.slot,
      area: p.body.area,
      topics: p.body.topics,
      draft: !isPublishable(p.body.status),
    })),
    existing,
  );
  const setsJson = toJson({
    note: "scripts/build-sets.ts が作るファイル（手で直さない）。正解は入っていない。draft: true は確認の済んでいない問題で組んだ見本の回",
    sets,
  });
  const current = fs.existsSync(SETS_FILE) ? fs.readFileSync(SETS_FILE, "utf8") : "";
  return { setsJson, sets, upToDate: current === setsJson, errors: [] };
}

// ── コマンドとして動かしたときだけ、下を実行する（check-content.ts から読み込んだときは動かさない） ──
if (import.meta.filename === path.resolve(process.argv[1] ?? "")) {
  const checkOnly = process.argv.includes("--check");
  const r = buildFiles();
  if (r.errors.length > 0) {
    console.error(r.errors.join("\n"));
    process.exit(1);
  }
  const summary = r.sets.map((s) => `${s.id}${s.draft ? "（見本）" : ""}`).join("、");
  if (checkOnly) {
    if (!r.upToDate) {
      console.error("sets.json が今の問題と合っていません。npm run content:build-sets を動かしてください。");
      process.exit(1);
    }
    console.log(`sets.json は今の問題と合っています（${r.sets.length} 回：${summary}）。`);
  } else {
    fs.mkdirSync(path.dirname(SETS_FILE), { recursive: true });
    fs.writeFileSync(SETS_FILE, r.setsJson);
    console.log(`sets.json を書きました（${r.sets.length} 回：${summary}）。`);
  }
}
