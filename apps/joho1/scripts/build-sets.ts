/*
  ================================================================
  回（セット）を組むスクリプト（npm run content:build-sets）
  ================================================================
  使い方（apps/joho1 で）：
    npm run content:build-sets           … 回を組んで content/sets/sets.json を書く
    npm run content:build-sets -- --check … 書かずに、sets.json が今の問題と合っているかだけ確かめる（合わなければ失敗）

  作るファイル：
    1. content/sets/sets.json
         回の一覧（回の ID・名前・区切りと、出す問題の ID）。正解は入っていない。
    2. content/pool.json（Cloudflare 移行の CF-8。2026-12-02）
         回の一覧と、すべての問題の問題文（body）・正解と解説（key）を1つにまとめたもの。
         画面のサーバー（src/lib/questions.server.ts）が、これをビルドのときにプログラムへ取り込みます（import）。
         Cloudflare Workers（画面のサーバーが動く所）にはディスクがなく、動いている最中に1問ずつのファイルを読めないためです。
         正解が入っているので、ブラウザ側の部品（"use client"）から読み込まないこと（questions.server.ts の "server-only" で防いでいる）。
    AWS AI と違って、ログインした人の API は今はないので（ゲストだけで公開。docs/spec/12-joho1.md 0章）、
    API に同梱するファイルは作らない。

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
import { POOL_FILE, readQuestions, SETS_FILE } from "./content-files";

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
  poolJson: string;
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
  if (errors.length > 0) return { setsJson: "", poolJson: "", sets: existing, upToDate: false, errors };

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
  /*
    まとめのファイル（content/pool.json）。見本の回（draft）の問題も、出題から外す印（exclude）のある問題も、すべて入れます。
    どの問題を出してよいかは、読む側（questions.server.ts）が状態と印を見て決めるので、ここでは選ばずに、
    1問ずつのファイルとまったく同じ中身を持たせるためです（「ファイルから読んでいたころ」と動きを変えない）。
  */
  const questions: Record<string, { body: (typeof pairs)[number]["body"]; key: (typeof pairs)[number]["key"] }> = {};
  for (const p of pairs) questions[p.body.id] = { body: p.body, key: p.key };
  const poolJson = toJson({
    note: "scripts/build-sets.ts が作るファイル（手で直さない）。回の一覧と、すべての問題の問題文・正解・解説。正解が入っているので、画面のサーバー（src/lib/questions.server.ts）だけが読む",
    sets,
    questions,
  });
  const read = (file: string) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");
  // 2つのファイルのどちらかでも、今の問題と違っていたら「作り直しが要る」とする
  const upToDate = read(SETS_FILE) === setsJson && read(POOL_FILE) === poolJson;
  return { setsJson, poolJson, sets, upToDate, errors: [] };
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
      console.error("sets.json・pool.json が今の問題と合っていません。npm run content:build-sets を動かしてください。");
      process.exit(1);
    }
    console.log(`sets.json・pool.json は今の問題と合っています（${r.sets.length} 回：${summary}）。`);
  } else {
    fs.mkdirSync(path.dirname(SETS_FILE), { recursive: true });
    fs.writeFileSync(SETS_FILE, r.setsJson);
    fs.writeFileSync(POOL_FILE, r.poolJson);
    console.log(`sets.json・pool.json を書きました（${r.sets.length} 回：${summary}）。`);
  }
}
