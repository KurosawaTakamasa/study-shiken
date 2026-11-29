/*
  ================================================================
  問題のファイルの形式チェック（npm run content:check から使う。docs/spec/12-joho1.md 6-6）
  ================================================================
  問題は1問ごとに body（問題文）と key（正解・解説）の2つのファイルです。
  形が崩れたまま本番に出ると、空欄が表示されない・採点がずれる・解説が出ない、といったことが起こるので、
  ファイルを作った時点で、ここで止めます。

  ■ 確かめること
    - body と key の ID が同じで、ID の形が j1-XXXX
    - 状態（status）・単位（kind）・型（slot）・分野（area）・論点（topics。論点の一覧にあるもの）
    - 配点：大問は型ごとの決まった点（第2問A・B 15点、第3問・第4問 25点）、小問は5点。key の配点の合計と同じ
    - 問題文の部品の形（表の列の数・解答群の数など）
    - 空欄：記号がカタカナ1字・重なりなし。問題文の中に {{ア}} がある。問題文の {{ア}} はすべて空欄として宣言してある
    - プログラムがある問題は、添字の始まり（0 か 1）を持ち、問題文の中にそれを書いている（本番の落とし穴を練習するため）
    - key：すべての空欄が、ちょうど1つの採点の単位に入っている。正解の値がその空欄で選べる値。部分点は割り切れる
    - 解説の部品の形（explanation.ts の checkExpl）、出典（1つ以上。URL と確認日）

  画面にもファイルにも触れない純粋な関数なので、check.test.ts で単体テストしています。
  ファイルを読むのは apps/joho1/scripts/check-content.ts です。
*/

import { checkExpl } from "./explanation";
import { blanksIn } from "./inline";
import { DAIMON_POINTS, SHOMON_POINTS } from "./sets";
import { findTopic } from "./topics";
import { BLANK_ID_PATTERN, GROUP_SIZE, type Block, type QuestionBody, type QuestionKey } from "./types";

/** 問題の ID の形 */
export const QUESTION_ID_PATTERN = /^j1-\d{4}$/;

const STATUSES = ["draft", "verified", "reviewed", "published"];
const SLOTS = ["1", "2A", "2B", "3", "4"];

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
/** 空でない文字の配列かどうか */
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isText);

/**
 * 部品の中の文をすべて取り出す（空欄の記号を探すため）。
 *
 * @param b 問題文の部品
 */
function textsOf(b: Block): string[] {
  switch (b.t) {
    case "ul":
      return b.items;
    case "table":
      return [...b.head, ...b.rows.flat(), b.caption ?? ""];
    case "program":
      return [...b.lines, b.caption ?? ""];
    case "group":
      return [b.title ?? "", ...b.choices];
    default:
      return [b.text];
  }
}

/**
 * 問題文の部品1つの形を確かめる。
 *
 * @param b 部品（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param at エラーの文の頭
 * @returns エラーの説明の並び
 */
function checkBlock(b: Record<string, unknown>, at: string): string[] {
  const errors: string[] = [];
  switch (b?.t) {
    case "h":
    case "p":
      if (!isText(b.text)) errors.push(`${at}：text が空です`);
      break;
    case "talk":
      if (!isText(b.speaker) || !isText(b.text)) errors.push(`${at}：speaker と text が要ります`);
      break;
    case "ul":
      if (!isTextList(b.items)) errors.push(`${at}：items は空でない文字の並びにしてください`);
      break;
    case "table": {
      const head = b.head;
      if (!isTextList(head)) {
        errors.push(`${at}：head がありません`);
        break;
      }
      if (!Array.isArray(b.rows) || b.rows.length === 0) errors.push(`${at}：rows がありません`);
      else
        b.rows.forEach((r: unknown, j) => {
          if (!Array.isArray(r) || r.length !== head.length || !r.every((c) => typeof c === "string"))
            errors.push(`${at}：rows[${j}] の数が見出し（${head.length}）と合いません`);
        });
      break;
    }
    case "program":
      if (!Array.isArray(b.lines) || b.lines.length === 0 || !b.lines.every((l) => typeof l === "string"))
        errors.push(`${at}：lines は文字の並びにしてください`);
      break;
    case "group":
      if (!isText(b.id)) errors.push(`${at}：id がありません`);
      if (!isTextList(b.choices) || b.choices.length < GROUP_SIZE.min || b.choices.length > GROUP_SIZE.max)
        errors.push(`${at}：choices は ${GROUP_SIZE.min}〜${GROUP_SIZE.max} 個にしてください`);
      break;
    default:
      errors.push(`${at}：知らない部品です`);
  }
  return errors;
}

/**
 * 1問分（body と key）の形を確かめる。
 *
 * @param body 問題文のファイルの中身
 * @param key 正解・解説のファイルの中身
 * @returns エラーの説明の並び（空なら問題なし）。どれも「ID：説明」の形
 */
export function checkQuestion(body: QuestionBody, key: QuestionKey): string[] {
  const id = typeof body?.id === "string" ? body.id : "(ID なし)";
  const errors: string[] = [];
  const err = (m: string) => errors.push(`${id}：${m}`);

  // ── body の項目 ──
  if (!QUESTION_ID_PATTERN.test(id)) err("ID は j1-0001 の形にしてください");
  if (key?.id !== body.id) err(`key の ID（${String(key?.id)}）が body と違います`);
  if (body.exam !== "joho1") err('exam は "joho1" にしてください');
  if (!STATUSES.includes(body.status)) err(`status が正しくありません（${String(body.status)}）`);
  if (!isText(body.title)) err("title が空です");
  if (![1, 2, 3, 4].includes(body.area)) err("area は 1〜4 にしてください");
  if (!SLOTS.includes(body.slot)) err("slot は 1・2A・2B・3・4 のどれかにしてください");
  if (body.kind === "shomon") {
    if (body.slot !== "1") err('小問（shomon）の slot は "1" にしてください');
    if (body.points !== SHOMON_POINTS) err(`小問の配点は ${SHOMON_POINTS} 点にしてください（今は ${body.points}）`);
  } else if (body.kind === "daimon") {
    if (body.slot === "1") err("第1問は小問で組むので、大問（daimon）の slot に 1 は使えません");
    else if (SLOTS.includes(body.slot)) {
      const want = DAIMON_POINTS[body.slot as keyof typeof DAIMON_POINTS];
      if (body.points !== want) err(`第${body.slot}問の配点は ${want} 点にしてください（今は ${body.points}）`);
    }
  } else err('kind は "daimon" か "shomon" にしてください');
  if (!Array.isArray(body.topics) || body.topics.length === 0) err("topics（論点の ID）が1つ以上要ります");
  else for (const t of body.topics) if (!findTopic(t)) err(`論点の一覧にない ID です：${t}`);

  // ── 問題文の部品 ──
  const blocks = Array.isArray(body.blocks) ? body.blocks : [];
  if (blocks.length === 0) err("blocks（問題文）がありません");
  const blockErrors = blocks.flatMap((b, i) => checkBlock(b as unknown as Record<string, unknown>, `blocks[${i}]（${String(b?.t)}）`));
  blockErrors.forEach(err);
  // 部品の形が崩れていると、下の確かめ（文の中の空欄を探す）が途中で止まるので、ここで返す
  if (blockErrors.length > 0) return errors;

  const groups = new Map<string, number>();
  for (const b of blocks) {
    if (b.t !== "group") continue;
    if (groups.has(b.id)) err(`解答群の id が重なっています：${b.id}`);
    groups.set(b.id, b.choices.length);
  }

  // ── 添字の始まり ──
  const hasProgram = blocks.some((b) => b.t === "program");
  if (hasProgram) {
    if (body.indexBase !== 0 && body.indexBase !== 1) err("プログラムがある問題は、indexBase を 0 か 1 にしてください");
    else {
      const phrase = `添字は${body.indexBase}から`;
      const said = blocks.some((b) => (b.t === "p" || b.t === "ul") && textsOf(b).some((t) => t.replaceAll("**", "").includes(phrase)));
      if (!said) err(`プログラムの前の文に「${phrase}」と書いてください（添字の始まりは回によって違うため）`);
    }
  } else if (body.indexBase !== null) err("プログラムのない問題は、indexBase を null にしてください");

  // ── 空欄 ──
  const blanks = Array.isArray(body.blanks) ? body.blanks : [];
  if (blanks.length === 0) err("blanks（空欄）がありません");
  const declared = new Set<string>();
  for (const b of blanks) {
    if (!BLANK_ID_PATTERN.test(b.id)) err(`空欄の記号はカタカナ1字にしてください：${b.id}`);
    if (declared.has(b.id)) err(`空欄の記号が重なっています：${b.id}`);
    declared.add(b.id);
    if (b.type === "choice") {
      if (!groups.has(b.group)) err(`空欄 ${b.id} の解答群 ${b.group} がありません`);
    } else if (b.type !== "digit") {
      // 型の上では choice か digit しかないが、JSON の中身は書き間違えることがあるので確かめる
      err(`空欄 ${(b as { id: string }).id} の type は choice か digit にしてください`);
    }
  }
  const used = new Set(blocks.flatMap((b) => textsOf(b).flatMap(blanksIn)));
  for (const b of declared) if (!used.has(b)) err(`空欄 ${b} が問題文の中にありません（{{${b}}} と書いてください）`);
  for (const b of used) if (!declared.has(b)) err(`問題文の {{${b}}} が blanks にありません`);

  // ── key：採点の単位 ──
  const items = Array.isArray(key?.items) ? key.items : [];
  if (items.length === 0) err("key の items（採点の単位）がありません");
  const covered = new Map<string, number>();
  let total = 0;
  const specOf = new Map(blanks.map((b) => [b.id, b]));
  items.forEach((item, i) => {
    const at = `items[${i}]`;
    if (!Array.isArray(item.blanks) || item.blanks.length === 0) {
      err(`${at}：blanks がありません`);
      return;
    }
    for (const b of item.blanks) covered.set(b, (covered.get(b) ?? 0) + 1);
    if (!Number.isInteger(item.points) || item.points <= 0) err(`${at}：points は1以上の整数にしてください`);
    total += item.points;
    const n = item.blanks.length;
    if (item.scoring === "each" && item.points % n !== 0) err(`${at}：部分点（each）は points を空欄の数（${n}）で割り切れる数にしてください`);
    if (item.order === "any" && n < 2) err(`${at}：順不同（any）は空欄が2つ以上のときだけ使えます`);
    for (const [k, ans] of [["answer", item.answer] as const, ...(item.alt ?? []).map((a, j) => [`alt[${j}]`, a] as const)]) {
      if (!Array.isArray(ans) || ans.length !== n) {
        err(`${at}：${k} の数を blanks（${n}）とそろえてください`);
        continue;
      }
      ans.forEach((v, j) => {
        const spec = specOf.get(item.blanks[j]);
        if (!spec) return;
        const max = spec.type === "digit" ? 10 : (groups.get(spec.group) ?? 0);
        if (typeof v !== "string" || !/^\d{1,2}$/.test(v) || Number(v) >= max || String(Number(v)) !== v)
          err(`${at}：${k} の ${item.blanks[j]} の値 ${String(v)} は選べない値です（0〜${max - 1}）`);
      });
    }
  });
  for (const b of declared) {
    const c = covered.get(b) ?? 0;
    if (c !== 1) err(`空欄 ${b} は、ちょうど1つの採点の単位に入れてください（今は ${c} つ）`);
  }
  for (const b of covered.keys()) if (!declared.has(b)) err(`key の空欄 ${b} が body にありません`);
  if (total !== body.points) err(`key の配点の合計（${total}）が body の points（${body.points}）と違います`);

  // ── 解説・出典 ──
  checkExpl(key?.expl).forEach((m) => err(`解説 ${m}`));
  if (key?.blankNotes) for (const b of Object.keys(key.blankNotes)) if (!declared.has(b)) err(`blankNotes の ${b} が空欄にありません`);
  const sources = Array.isArray(key?.sources) ? key.sources : [];
  if (sources.length === 0) err("sources（事実を確かめた資料）が1つ以上要ります");
  sources.forEach((s, i) => {
    if (!isText(s.title) || typeof s.url !== "string" || !s.url.startsWith("https://")) err(`sources[${i}]：title と https の url が要ります`);
    if (typeof s.checked !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s.checked)) err(`sources[${i}]：checked は 2026-11-29 の形にしてください`);
  });
  return errors;
}
