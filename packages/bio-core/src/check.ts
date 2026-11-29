/*
  ================================================================
  問題1問（body と key）の形の確認
  ================================================================
  問題をたくさん作るとき（ワークフローで並行して作る）に、形の崩れた問題が混ざらないよう、
  ファイルを作った時点で機械的に止めるための関数です。apps/bio の npm run content:check が全問に使います。
  ここで見るのは「形」と「body と key の食い違い」だけです。生物の内容が正しいかは、
  別のセッションで解いて確かめる段階と、開発者の目視で確かめます（11-biology.md 4-5）。

  ■ 見ること（主なもの）
    - ID の形（bio-0001）と、body・key の ID の一致
    - 分野・レクチャー番号（lec の頭の数字が分野と同じ章か）・問う力・状態・形
    - 部品（リード文・小問の文・解説）の形（blocks.ts の checkBlocks）
    - 小問の番号が 1, 2, 3… と並んでいるか、解答群の数（2〜9）、組合せの表の列の数
    - key の小問が body と1対1か、正解の数が解答番号の数と同じか、正解が選択肢の範囲の中か
    - 「順序を問わない」（body の unordered）と、key の採点のしかた（unordered）がそろっているか
    - 部分点は each のときだけ・正解と同じ選択肢に付けていないか
    - 出典が1つ以上あるか（授業資料のどのファイルから作ったか）。図を使うなら、図のコピー元（figure）も
*/

import { checkBlocks, figureSources, type Block } from "./blocks";
import { FIELDS, LECTURES, SKILLS } from "./fields";
import { MAX_CHOICES } from "./symbols";
import type { QuestionBody, QuestionKey } from "./types";

/** 問題の ID の形 */
export const QUESTION_ID = /^bio-\d{4}$/;
/** 解答番号の数の上限（1つの小問で） */
export const MAX_MARKS = 4;

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
/** 0 以上の整数かどうか */
const isIndex = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;

/**
 * 問題1問の body と key を確かめる。
 *
 * @param bodyRaw 問題文のファイルの中身（JSON から読んだ値。型は分からない前提で調べる）
 * @param keyRaw 正解・解説のファイルの中身
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkQuestion(bodyRaw: unknown, keyRaw: unknown): string[] {
  const errors: string[] = [];
  const body = (bodyRaw ?? {}) as QuestionBody;
  const key = (keyRaw ?? {}) as QuestionKey;

  // ---- body ----
  if (!isText(body.id) || !QUESTION_ID.test(body.id)) errors.push(`body.id の形が違います（bio-0001 の形）：${String(body.id)}`);
  if (body.exam !== "bio") errors.push(`body.exam は "bio" にしてください`);
  if (body.subject !== "kiso") errors.push(`body.subject は "kiso"（生物基礎）にしてください`);
  const field = FIELDS.find((f) => f.id === body.field);
  if (!field) errors.push(`body.field は 1〜6 にしてください：${String(body.field)}`);
  if (!isText(body.lec) || !(body.lec in LECTURES)) errors.push(`body.lec が授業資料のレクチャーにありません：${String(body.lec)}`);
  else if (field && !body.lec.startsWith(`${field.id}-`)) errors.push(`body.lec（${body.lec}）が分野${field.id}（第${field.id}章）のレクチャーではありません`);
  if (body.style !== "kyotsu" && body.style !== "short") errors.push(`body.style は "kyotsu" か "short" にしてください`);
  if (!["draft", "verified", "reviewed", "published"].includes(body.status)) errors.push(`body.status が違います：${String(body.status)}`);
  if (!isText(body.topic)) errors.push("body.topic が空です");
  if (body.fictional !== undefined && typeof body.fictional !== "boolean") errors.push("body.fictional は true か false です");
  if (body.lead !== undefined) errors.push(...checkBlocks(body.lead, "lead"));

  const parts = Array.isArray(body.parts) ? body.parts : [];
  if (parts.length === 0) errors.push("body.parts（小問）が1つもありません");
  if (body.style === "kyotsu" && body.lead === undefined) errors.push("kyotsu（共通テストの中問）の問題には lead（リード文）を付けてください");
  parts.forEach((p, i) => {
    const at = `parts[${i}]`;
    if (p?.no !== i + 1) errors.push(`${at}.no は ${i + 1} にしてください（1, 2, 3… の順）`);
    if (!(p?.skill in SKILLS)) errors.push(`${at}.skill が違います：${String(p?.skill)}`);
    errors.push(...checkBlocks(p?.stem, `${at}.stem`));
    const c = p?.choices;
    let count = 0;
    if (c?.t === "list") {
      if (!Array.isArray(c.items) || !c.items.every(isText)) errors.push(`${at}.choices.items は空でない文字の並びにしてください`);
      else count = c.items.length;
    } else if (c?.t === "table") {
      if (!Array.isArray(c.head) || c.head.length === 0 || !c.head.every(isText)) errors.push(`${at}.choices.head が空です`);
      else if (!Array.isArray(c.rows) || !c.rows.every((r) => Array.isArray(r) && r.length === c.head.length && r.every(isText)))
        errors.push(`${at}.choices.rows の1行の数は head（${c.head.length}）とそろえてください`);
      else count = c.rows.length;
    } else errors.push(`${at}.choices.t は "list" か "table" にしてください`);
    if (count > 0 && (count < 2 || count > MAX_CHOICES)) errors.push(`${at}：選択肢は 2〜${MAX_CHOICES} 個にしてください（今 ${count} 個）`);
    if (!Number.isInteger(p?.marks) || p.marks < 1 || p.marks > MAX_MARKS) errors.push(`${at}.marks は 1〜${MAX_MARKS} にしてください`);
    if (p?.unordered !== undefined && (p.unordered !== true || p.marks < 2))
      errors.push(`${at}.unordered は、解答番号が2つ以上の小問にだけ true で付けてください`);

    // ---- その小問の key ----
    const k = Array.isArray(key.parts) ? key.parts.find((x) => x?.no === p?.no) : undefined;
    if (!k) {
      errors.push(`key に問${p?.no} の正解がありません`);
      return;
    }
    const kat = `key.parts[問${p.no}]`;
    if (!Array.isArray(k.answer) || k.answer.length !== p.marks) errors.push(`${kat}.answer の数は解答番号の数（${p.marks}）と同じにしてください`);
    else if (!k.answer.every((a) => isIndex(a) && a < count)) errors.push(`${kat}.answer に選択肢の範囲（0〜${count - 1}）の外の番号があります`);
    if (!["each", "all", "unordered"].includes(k.scoring)) errors.push(`${kat}.scoring が違います：${String(k.scoring)}`);
    // 「順序を問わない」と画面に出すかどうか（body）と、採点のしかた（key）が食い違うと、案内と採点が合わなくなる
    if ((k.scoring === "unordered") !== (p.unordered === true)) errors.push(`${kat}：scoring "unordered" と body の unordered: true は必ずそろえてください`);
    if (k.scoring === "unordered" && Array.isArray(k.answer) && new Set(k.answer).size !== k.answer.length)
      errors.push(`${kat}：順不同の正解に同じ番号があります`);
    if (!Number.isInteger(k.points) || k.points < 1) errors.push(`${kat}.points は1以上の整数にしてください`);
    if (k.partial !== undefined) {
      if (k.scoring !== "each") errors.push(`${kat}.partial（部分点）は scoring "each" のときだけ使えます`);
      else if (!Array.isArray(k.partial)) errors.push(`${kat}.partial は並びにしてください`);
      else
        k.partial.forEach((x, j) => {
          if (!Number.isInteger(x?.mark) || x.mark < 1 || x.mark > p.marks) errors.push(`${kat}.partial[${j}].mark が解答番号の範囲の外です`);
          else if (!isIndex(x.choice) || x.choice >= count) errors.push(`${kat}.partial[${j}].choice が選択肢の範囲の外です`);
          else if (x.choice === k.answer?.[x.mark - 1]) errors.push(`${kat}.partial[${j}] が正解と同じ選択肢です`);
          if (!Number.isInteger(x?.points) || x.points < 1 || x.points >= k.points) errors.push(`${kat}.partial[${j}].points は 1 以上、満点より小さくしてください`);
        });
    }
    errors.push(...checkBlocks(k.expl, `${kat}.expl`));
    if (k.choiceNotes !== undefined) {
      if (!Array.isArray(k.choiceNotes)) errors.push(`${kat}.choiceNotes は並びにしてください`);
      else
        k.choiceNotes.forEach((n, j) => {
          if (!isIndex(n?.choice) || n.choice >= count || !isText(n?.note)) errors.push(`${kat}.choiceNotes[${j}] は選択肢の番号と note にしてください`);
        });
    }
  });

  // ---- key 全体 ----
  if (key.id !== body.id) errors.push(`key.id（${String(key.id)}）が body.id と違います`);
  if (Array.isArray(key.parts) && key.parts.length !== parts.length) errors.push(`key.parts の数（${key.parts.length}）が小問の数（${parts.length}）と違います`);
  if (!Array.isArray(key.sources) || key.sources.length === 0) errors.push("key.sources（出典）が1つもありません。授業資料のどのファイルから作ったかを書いてください");
  else
    key.sources.forEach((s, j) => {
      if (!["material", "figure", "note", "web"].includes(s?.kind) || !isText(s?.ref)) errors.push(`key.sources[${j}] は kind と ref が要ります`);
      if (s?.kind === "web" && !isText(s.checked)) errors.push(`key.sources[${j}]：web の出典には確認日（checked）を書いてください`);
    });
  // 図を使う問題は、どこからコピーしたか（授業資料の 図/ のどのファイルか）を必ず書く
  if (usedFigures(body).length > 0 && !(key.sources ?? []).some((s) => s?.kind === "figure"))
    errors.push("図を使っているのに、key.sources に図のコピー元（kind: \"figure\"）がありません");
  return errors;
}

/**
 * 問題文と解説で使っている図の src を集める（画像のファイルがあるかを、スクリプトで調べるため）。
 *
 * @param body 問題文
 * @param key 正解・解説（あれば、解説の中の図も集める）
 * @returns src の並び（重なりなし）
 */
export function usedFigures(body: QuestionBody, key?: QuestionKey): string[] {
  const blocks: Block[] = [
    ...(Array.isArray(body.lead) ? body.lead : []),
    ...(Array.isArray(body.parts) ? body.parts.flatMap((p) => (Array.isArray(p?.stem) ? p.stem : [])) : []),
    ...(key && Array.isArray(key.parts) ? key.parts.flatMap((p) => (Array.isArray(p?.expl) ? p.expl : [])) : []),
  ];
  return [...new Set(figureSources(blocks.filter((b) => b && typeof b === "object")))];
}

/**
 * 正解の位置（①〜⑨ のどれが正解か）の数を数える。
 * 正解が ① ばかり、のような偏りがあると、中身を読まずに当たってしまうので、形の確認で表にして見えるようにします
 * （基本情報・AWS AI で偏った前例がある。06-question-pool.md 1-2・1-3）。
 *
 * @param keys 正解の並び
 * @returns 選択肢の番号（0から）→ 正解になっている解答番号の数
 */
export function answerPositions(keys: readonly Pick<QuestionKey, "parts">[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const k of keys) for (const p of k.parts) for (const a of p.answer) counts.set(a, (counts.get(a) ?? 0) + 1);
  return counts;
}
