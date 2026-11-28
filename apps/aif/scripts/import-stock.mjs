/*
  ================================================================
  AWS AI プラクティショナーの問題のストックを、1問1ファイルに変換する（MX-6。docs/spec/10-multi-exam.md 3-3）
  ================================================================
  ストック（content/stock/）の2つのファイルを読み、基本情報の問題と同じ考え方で、
  問題文（body）と正解・解説（key）を別々のファイルに分けて書き出します。

    content/stock/artifact-380.json … artifact「AWS認定 AIプラクティショナー 練習問題」の380問（基本250・応用130）
    content/stock/practice-35.json  … 別ファイル「未出題論点 コンプリート演習」の35問（選択肢ごとの理由つき）

  書き出す先：
    content/questions/body/aif-0001.json … 画面に送ってよい部分（問題文・選択肢・正解の数）
    content/questions/key/aif-0001.json  … サーバーだけが読む部分（正解・解説・元のストックの ID）
    content/questions/stock-map.json     … 新しい ID と、元のストックの ID の対応表

  ■ なぜ body と key を分けるのか
    正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
    画面は body だけを受け取り、採点はサーバーが key を読んで行います。
    「正解の数」（answerCount）だけは body に入れます。本番の試験でも「（2つ選択）」と画面に出る情報で、
    選んだ数が足りないときに解答できないようにするために画面が使うからです。

  ■ 状態（status）
    変換したばかりの問題は、すべて "draft"（下書き）です。事実の確認と、別のセッションでの検証が済んだものだけを
    "reviewed" にします。本番に入れてよいのは reviewed か published だけです（CLAUDE.md のルール6）。

  ■ 何度動かしても同じ結果（冪等〈べきとう〉）
    ID は、ストックの並び順（380問 → 35問）で決めます。同じストックから何度動かしても同じ ID・同じ中身になります。
    ただし、すでにある body・key を上書きするので、ブラッシュアップや確認を始めたあとは動かさないこと（--force がないと止まる）。

  使い方（apps/aif で）：node scripts/import-stock.mjs [--force]
*/

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd(); // apps/aif で動かす前提
const STOCK_DIR = path.join(ROOT, "content", "stock");
const OUT_DIR = path.join(ROOT, "content", "questions");
const BODY_DIR = path.join(OUT_DIR, "body");
const KEY_DIR = path.join(OUT_DIR, "key");

/** 選択肢の記号（本番の AWS の試験と同じ A〜E） */
const LABELS = ["A", "B", "C", "D", "E"];

/**
 * 通し番号から問題の ID を作る（1 → "aif-0001"）。
 *
 * @param {number} n 1から始まる通し番号
 * @returns {string} 問題の ID
 */
function idOf(n) {
  return `aif-${String(n).padStart(4, "0")}`;
}

/**
 * artifact の380問の1問を、body と key に分ける。
 * 元の形：{ id, domain, topic, q, choices, answer:[番号], explanation, level?:"hard" }
 *
 * @param {object} q 元の1問
 * @param {string} id 新しい ID
 * @returns {{ body: object, key: object }}
 */
function fromArtifact(q, id) {
  return {
    body: {
      id,
      exam: "aif",
      domain: q.domain,
      topic: q.topic,
      level: q.level === "hard" ? "advanced" : "basic", // ID が H で始まる応用編は advanced
      status: "draft",
      question: q.q,
      choices: q.choices,
      answerCount: q.answer.length,
    },
    key: {
      id,
      answer: q.answer.map((i) => LABELS[i]),
      explanation: q.explanation,
      origin: { stock: "artifact-380", originalId: q.id },
    },
  };
}

/**
 * 別ファイルの35問の1問を、body と key に分ける。
 * 元の形：{ id:番号, domain:"d1", topics:[…], multi, question, options:[{text, correct, reason}], summary }
 * 選択肢ごとの理由は、key の choiceNotes（[記号, 理由] の並び。基本情報の解説と同じ形）に入れる。
 *
 * @param {object} q 元の1問
 * @param {string} id 新しい ID
 * @returns {{ body: object, key: object }}
 */
function fromPractice(q, id) {
  const answer = q.options.flatMap((o, i) => (o.correct ? [LABELS[i]] : []));
  return {
    body: {
      id,
      exam: "aif",
      domain: Number(q.domain.replace("d", "")),
      topic: q.topics.join("・"),
      level: "advanced", // 「未出題論点」の演習なので応用として扱う（ブラッシュアップで見直す）
      status: "draft",
      question: q.question,
      choices: q.options.map((o) => o.text),
      answerCount: answer.length,
    },
    key: {
      id,
      answer,
      explanation: q.summary,
      choiceNotes: q.options.map((o, i) => [LABELS[i], o.reason]),
      origin: { stock: "practice-35", originalId: String(q.id) },
    },
  };
}

function main() {
  const force = process.argv.includes("--force");
  if (fs.existsSync(BODY_DIR) && fs.readdirSync(BODY_DIR).length > 0 && !force) {
    console.error("content/questions/body にすでに問題があります。上書きするときだけ --force を付けてください。");
    process.exit(1);
  }
  const artifact = JSON.parse(fs.readFileSync(path.join(STOCK_DIR, "artifact-380.json"), "utf8"));
  const practice = JSON.parse(fs.readFileSync(path.join(STOCK_DIR, "practice-35.json"), "utf8"));

  fs.mkdirSync(BODY_DIR, { recursive: true });
  fs.mkdirSync(KEY_DIR, { recursive: true });

  const items = [
    ...artifact.map((q, i) => fromArtifact(q, idOf(i + 1))),
    ...practice.map((q, i) => fromPractice(q, idOf(artifact.length + i + 1))),
  ];
  for (const { body, key } of items) {
    fs.writeFileSync(path.join(BODY_DIR, `${body.id}.json`), JSON.stringify(body, null, 2) + "\n");
    fs.writeFileSync(path.join(KEY_DIR, `${key.id}.json`), JSON.stringify(key, null, 2) + "\n");
  }
  const map = items.map(({ key }) => ({ id: key.id, ...key.origin }));
  fs.writeFileSync(path.join(OUT_DIR, "stock-map.json"), JSON.stringify(map, null, 2) + "\n");
  console.log(`${items.length}問を書き出しました（${artifact.length}＋${practice.length}）。`);
}

main();
