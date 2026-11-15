/*
  ================================================================
  検証を通った配信専用の問題を、自動で承認して、配信の予定に並べる（npm run sns:schedule）
  ================================================================
  docs/spec/05-operations.md 6章「確認と承認は自動にする」（2026-11-15、開発者の決定）を、そのまま実行するスクリプトです。
  まだ予定に入っていない配信専用の問題を1問ずつ調べ、次の関門をすべて通ったものだけを
    - 問題の status を "reviewed" にする
    - 配信の予定（content/sns/queue.json）の続きの日付に、approved: true で足す
  1つでも通らなかった問題は、何もしません（status は draft のままで、配信されない）。理由を最後に表示します。

  ■ 関門
    1. 本文と正解・解説の形式、画像1枚に収まる長さ（npm run sns:check と同じ確認）
    2. 検証役の結果（content/sns/verify/<ID>/）があり、正解の選択肢だけが当てはまると判定している（shared/sns.ts の snsVerifyProblems）
    3. アルゴリズムの問題：検証のプログラム（python.py）を、ここでもう一度実行して、記録（python.json）と同じ結果になる
       （記録が、本当にプログラムを動かした結果であることを確かめるため。記録だけを手で書いても、ここで合わなくなる）
    4. 投稿の文（content/sns/post/<ID>.json）があり、X の文字数に収まる

  ■ 並べ方
    本番の科目B（20問のうちアルゴリズム16問・情報セキュリティ4問）に合わせて、5日に1回をセキュリティにします。
    日付は、いまの予定の最後の日の翌日から、--until で指定した日（その日を含む）まで。問題が余れば、予備として残します。

  ■ 予定に入っている問題の確かめ直し（--recheck）
    問題を直したあとは、予定に入っている問題も同じ関門に通し直し、投稿の文（post）から xText・altText を作り直します。
    1問でも通らなければ、何も書き換えずにエラーで終わります（直した問題が、確かめられないまま配信されないように）。
    投稿の文のファイルがない問題（最初の sns-0001〜0008。予定の文を手で書いた）は、投稿の文の確認だけを飛ばし、予定の文はそのままにします。

  使い方：
    npm run sns:schedule -- --recheck                     … 予定に入っている問題を確かめ直して、予定の文を作り直す
    npm run sns:schedule -- --until 2027-05-15            … 実際に書き換える
    npm run sns:schedule -- --until 2027-05-15 --dry-run  … 何が起きるかを表示するだけ（ファイルは書き換えない）
  実行したあとは、npm run sns:build（問題を1つにまとめる）と npm run content:check を実行します。
*/

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { addDays } from "../shared/date";
import {
  snsImageProblems,
  snsQueueSchema,
  snsVerifyProblems,
  snsVerifyResultSchema,
  SNS_VERIFIERS,
  xPostLength,
  X_ALT_TEXT_MAX,
  X_TEXT_MAX,
  type SnsQueueItem,
  type SnsVerifyResult,
} from "../shared/sns";
import { DIFFICULTY_LABELS, type QuestionBody, type QuestionKey } from "../shared/types/question";

import { SNS_BODY_DIR, SNS_DIR, SNS_KEY_DIR, SNS_QUEUE_FILE, SNS_VERIFY_DIR, listJsonNames, readJson, writeJson } from "./lib/content-files";
import { checkPool } from "./lib/content-rules";

/** 何日に1回をセキュリティにするか（5日に1回 ＝ アルゴリズム 4：セキュリティ 1） */
const SECURITY_EVERY = 5;
/** 5日のうち、何日目をセキュリティにするか（0 から数える。週の途中に置く） */
const SECURITY_POSITION = 2;

/** 投稿の本文に付ける、分野の名前（短い形）とハッシュタグ */
const POST_LABEL = {
  algorithm: { name: "アルゴリズム", tags: "#基本情報技術者試験 #科目B #擬似言語" },
  security: { name: "情報セキュリティ", tags: "#基本情報技術者試験 #科目B #情報セキュリティ" },
} as const;

/** 調べた結果：通った問題（予定に足せる）か、通らなかった理由 */
type Checked = { body: QuestionBody; xText: string; altText: string } | { id: string; reasons: string[] };

/**
 * 検証のプログラム（python.py）を実行して、標準出力（JSON）を返す。
 * 止まらないプログラムに備えて、20秒で打ち切ります。-B は、__pycache__（Python が作る作業用のフォルダ）を作らない指定。
 */
function runPython(file: string): unknown {
  const output = execFileSync("python3", ["-B", file], { encoding: "utf8", timeout: 20_000, cwd: process.cwd() });
  return JSON.parse(output);
}

/**
 * 1問を、関門の順に調べる。
 *
 * @param id 問題ID
 * @param requirePost 投稿の文（content/sns/post）を必須にするか。最初の8問のように、予定の文を手で書いた問題では false
 */
function checkOne(id: string, requirePost = true): Checked {
  const reasons: string[] = [];
  let bodyData: unknown;
  let keyData: unknown;
  try {
    bodyData = readJson(path.join(SNS_BODY_DIR, `${id}.json`));
    keyData = readJson(path.join(SNS_KEY_DIR, `${id}.json`));
  } catch (e) {
    return { id, reasons: [`本文か正解・解説のファイルが読めません（${(e as Error).message}）`] };
  }

  // 1. 形式と、画像に収まる長さ
  const pool = checkPool([{ name: id, data: bodyData }], [{ name: id, data: keyData }], "sns");
  reasons.push(...pool.errors);
  const body = pool.bodies[0];
  if (!body) return { id, reasons };
  reasons.push(...snsImageProblems(body));
  const key = keyData as QuestionKey; // 形は、上の checkPool で確かめてある

  // 2. 検証役の結果
  const results: Record<string, SnsVerifyResult | undefined> = {};
  for (const verifier of SNS_VERIFIERS[body.category]) {
    const file = path.join(SNS_VERIFY_DIR, id, `${verifier}.json`);
    if (!fs.existsSync(file)) continue;
    try {
      const parsed = snsVerifyResultSchema.safeParse(readJson(file));
      if (parsed.success) results[verifier] = parsed.data;
      else reasons.push(`検証役 ${verifier} の結果の形が違います`);
    } catch {
      reasons.push(`検証役 ${verifier} の結果が JSON として読めません`);
    }
  }
  reasons.push(...snsVerifyProblems(body, key.answer, results));

  // 3. アルゴリズム：検証のプログラムをもう一度動かして、記録と比べる
  if (body.category === "algorithm" && results.python) {
    const program = path.join(SNS_VERIFY_DIR, id, "python.py");
    try {
      const rerun = snsVerifyResultSchema.parse(runPython(program));
      const same =
        rerun.answer === results.python.answer &&
        JSON.stringify(rerun.options.map((o) => [o.choice, o.matches])) ===
          JSON.stringify(results.python.options.map((o) => [o.choice, o.matches]));
      if (!same) reasons.push("検証のプログラムを動かし直した結果が、記録（python.json）と違います");
    } catch (e) {
      reasons.push(`検証のプログラム（python.py）を動かせませんでした（${(e as Error).message.split("\n")[0]}）`);
    }
  }

  // 4. 投稿の文
  let xText = "";
  let altText = "";
  const postFile = path.join(SNS_DIR, "post", `${id}.json`);
  if (!fs.existsSync(postFile)) {
    if (requirePost) reasons.push("投稿の文（content/sns/post）がありません");
  } else {
    const post = readJson(postFile) as { hook?: unknown; altText?: unknown };
    if (typeof post.hook !== "string" || post.hook.trim() === "" || typeof post.altText !== "string" || post.altText.trim() === "") {
      reasons.push("投稿の文の hook か altText がありません");
    } else {
      const label = POST_LABEL[body.category];
      xText = `【今日の1問】${post.hook.trim()}\n${label.name}・${DIFFICULTY_LABELS[body.difficulty]}\n${label.tags}\n答えと解説はこちら👇`;
      altText = post.altText.trim();
      const length = xPostLength({ date: "", questionId: id, xText, altText, approved: true });
      if (length > X_TEXT_MAX) reasons.push(`X の本文が長すぎます（${length}。上限 ${X_TEXT_MAX}）`);
      if (altText.length > X_ALT_TEXT_MAX) reasons.push(`altText が長すぎます（${altText.length} 文字）`);
    }
  }

  return reasons.length > 0 ? { id, reasons } : { body, xText, altText };
}

/**
 * 予定に入っている問題を、すべて関門に通し直し、投稿の文から xText・altText を作り直す（--recheck）。
 * 1問でも通らなければ、何も書き換えずに終了コード 1 で終わります。
 */
function recheck(dryRun: boolean): void {
  const queue: SnsQueueItem[] = snsQueueSchema.parse(readJson(SNS_QUEUE_FILE));
  const failures: string[] = [];
  let updated = 0;
  const next = queue.map((item) => {
    const hasPost = fs.existsSync(path.join(SNS_DIR, "post", `${item.questionId}.json`));
    const checked = checkOne(item.questionId, hasPost);
    if (!("body" in checked)) {
      failures.push(`${item.date} ${item.questionId}：${checked.reasons.map((x) => x.split("\n")[0]).join(" ／ ")}`);
      return item;
    }
    if (!hasPost) return item; // 予定の文を手で書いた問題は、そのまま
    if (item.xText !== checked.xText || item.altText !== checked.altText) updated += 1;
    return { ...item, xText: checked.xText, altText: checked.altText };
  });

  console.log(`予定に入っている問題：${queue.length} 問を確かめ直しました。投稿の文が変わった問題：${updated} 問`);
  if (failures.length > 0) {
    console.error(`関門を通らなかった問題：${failures.length} 問（何も書き換えていません）`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  if (dryRun) {
    console.log("--dry-run なので、ファイルは書き換えていません");
    return;
  }
  writeJson(SNS_QUEUE_FILE, next);
  console.log("予定の文を書き換えました。続けて npm run sns:build と npm run content:check を実行してください");
}

function main(): void {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  if (args.includes("--recheck")) {
    recheck(dryRun);
    return;
  }
  const until = args[args.indexOf("--until") + 1];
  if (!args.includes("--until") || !/^\d{4}-\d{2}-\d{2}$/.test(until ?? "")) {
    console.error("使い方: npm run sns:schedule -- --until YYYY-MM-DD [--dry-run]");
    process.exit(1);
  }

  const queue: SnsQueueItem[] = snsQueueSchema.parse(readJson(SNS_QUEUE_FILE));
  const scheduled = new Set(queue.map((item) => item.questionId));

  // まだ予定に入っていない問題を、ID 順に調べる
  const passed: Extract<Checked, { body: QuestionBody }>[] = [];
  const rejected: Extract<Checked, { id: string }>[] = [];
  for (const id of listJsonNames(SNS_BODY_DIR)) {
    if (scheduled.has(id)) continue;
    const checked = checkOne(id);
    if ("body" in checked) passed.push(checked);
    else rejected.push(checked);
  }

  // 分野ごとに分けて、5日に1回がセキュリティになるように、日付の順に取り出していく
  const pools = {
    algorithm: passed.filter((p) => p.body.category === "algorithm"),
    security: passed.filter((p) => p.body.category === "security"),
  };
  const lastDate = queue.map((item) => item.date).sort().at(-1);
  if (!lastDate) throw new Error("配信の予定が空です（最初の1件は手で作ります）");

  const added: SnsQueueItem[] = [];
  const reviewedIds: string[] = [];
  let date = addDays(lastDate, 1);
  // 日付の文字列（YYYY-MM-DD）は、文字の順に比べると日付の順になる
  for (let n = 0; date <= until; n += 1, date = addDays(date, 1)) {
    const wantSecurity = n % SECURITY_EVERY === SECURITY_POSITION;
    // 欲しい分野の問題がなくなっていたら、もう一方の分野から取る（配信を止めないことを優先する）
    const next = (wantSecurity ? pools.security.shift() : pools.algorithm.shift()) ?? pools.algorithm.shift() ?? pools.security.shift();
    if (!next) break;
    added.push({ date, questionId: next.body.id, xText: next.xText, altText: next.altText, approved: true });
    reviewedIds.push(next.body.id);
  }

  // 表示
  console.log(`関門を通った問題：${passed.length} 問（アルゴリズム ${passed.filter((p) => p.body.category === "algorithm").length}、セキュリティ ${passed.filter((p) => p.body.category === "security").length}）`);
  console.log(`予定に足す：${added.length} 日分（${added[0]?.date ?? "なし"} 〜 ${added.at(-1)?.date ?? "なし"}）`);
  console.log(`予備として残る：${pools.algorithm.length + pools.security.length} 問`);
  if (added.length > 0 && added.at(-1)?.date !== until) {
    console.log(`注意：問題が足りず、${until} まで埋まりませんでした（最後は ${added.at(-1)?.date}）`);
  }
  if (rejected.length > 0) {
    console.log(`\n通らなかった問題：${rejected.length} 問（配信されません）`);
    for (const r of rejected) console.log(`  - ${r.id}：${r.reasons.map((x) => x.split("\n")[0]).join(" ／ ")}`);
  }
  if (dryRun) {
    console.log("\n--dry-run なので、ファイルは書き換えていません");
    return;
  }

  // 書き換え：予定に足した問題の status を reviewed に、予定を保存
  for (const id of reviewedIds) {
    const file = path.join(SNS_BODY_DIR, `${id}.json`);
    const body = readJson(file) as QuestionBody;
    writeJson(file, { ...body, status: "reviewed" });
  }
  writeJson(SNS_QUEUE_FILE, [...queue, ...added]);
  console.log("\n書き換えました。続けて npm run sns:build と npm run content:check を実行してください");
}

main();
