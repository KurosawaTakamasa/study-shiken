/*
  診断士の問題（content/sme。本文と正解・解説がまとまった元のデータ）から、配る形のデータを作る。
    node sme-pack.mjs             … 下の 1 と 3 を作り直す（問題を直したら実行して、いっしょにコミットする）
    node sme-pack.mjs production  … 1 と 3 が最新かを確かめてから、2 を R2（Cloudflare のファイル置き場）に入れる（dev も同じ）

  1. public/sme/body/<科目>_01.json … だれでも解ける最初の50問の「本文だけ」
  2. R2 の1つのファイル … 会員だけの問題の本文（科目ごと）と、全3,500問の正解・解説（1問ずつ）を、続けて並べたもの
  3. src/lib/sme-index.json … 2 のどこに何があるか（offset ＝ 先頭からの位置、length ＝ 長さ）と、採点に使う正解の番号。サーバーだけが読む

  1問ずつ位置を持つのは、採点した1問の解説だけを読み出すためです（全部を読むと20MBほどあり、遅くなる）。
*/
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { splitQuestion } from "./sme-split.mjs";

const chunks = [];
let offset = 0;
/** データを後ろに足して、その場所（位置と長さ）を返す */
function append(value) {
  const bytes = Buffer.from(JSON.stringify(value));
  const at = [offset, bytes.length];
  chunks.push(bytes);
  offset += bytes.length;
  return at;
}

const subjects = {}; // 科目 → 会員だけの問題の本文の場所 [位置, 長さ]
const questions = {}; // 問題 ID → [解説の位置, 長さ, 正解の番号, 選択肢の数]
const generated = new Map(); // 書き出すファイルの場所 → 中身（1 と 3）
const names = readdirSync("content/sme").filter((name) => name.endsWith(".json")).sort();
for (const [subject, files] of Object.entries(Object.groupBy(names, (name) => name.split("_")[0]))) {
  const memberBodies = [];
  for (const file of files) {
    const parts = JSON.parse(readFileSync(join("content/sme", file), "utf8")).map(splitQuestion);
    const bodies = parts.map((p) => p.body);
    if (file.endsWith("_01.json")) generated.set("public/sme/body/" + file, JSON.stringify(bodies) + "\n");
    else memberBodies.push(...bodies);
    for (const { body, key } of parts) {
      if (!Number.isInteger(key.answer) || !body.choices[key.answer]) throw Error("正解の番号が選択肢にありません：" + body.id);
      questions[body.id] = [...append(key), key.answer, body.choices.length];
    }
  }
  subjects[subject] = append(memberBodies);
}

const pack = Buffer.concat(chunks);
const key = "sme/" + createHash("sha256").update(pack).digest("hex"); // 中身が変われば名前も変わるので、古いものと混ざらない
// 1問を1行にする（どの問題が変わったかを、Git の差分で見やすくするため）
const lines = (o) => Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n");
generated.set("src/lib/sme-index.json", `{\n  "key": ${JSON.stringify(key)},\n  "subjects": {\n${lines(subjects)}\n  },\n  "questions": {\n${lines(questions)}\n  }\n}\n`);

const mode = process.argv[2];
if (!mode) {
  mkdirSync("public/sme/body", { recursive: true });
  for (const [path, text] of generated) writeFileSync(path, text);
} else {
  if (!["production", "dev"].includes(mode)) throw Error("Invalid environment");
  for (const [path, text] of generated) {
    if (readFileSync(path, "utf8") !== text) throw Error("node sme-pack.mjs を実行して、変わったファイルをコミットしてください：" + path);
  }
  const file = join(tmpdir(), "sme-" + process.pid + ".bin");
  writeFileSync(file, pack, { flag: "wx", mode: 0o600 });
  try {
    const bucket = "study-shiken-portal-cache" + (mode === "dev" ? "-dev" : "");
    execFileSync("npx", ["wrangler", "r2", "object", "put", bucket + "/" + key, "--file", file, "--remote"], { stdio: "inherit" });
  } finally {
    unlinkSync(file);
  }
}
