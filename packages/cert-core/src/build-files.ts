/*
  ================================================================
  回の一覧（sets.json）と、Lambda に同梱する問題のファイル（<試験>-pool.json）の中身を作る（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のスクリプト（apps/aif/scripts/build-sets.ts）と同じ2つのファイルを、試験の設定を引数にして作ります。

    1. sets.json
         回の一覧（回の ID・名前・出す問題の ID）。正解は入っていない。画面のアプリ（のサーバー）が読む。
    2. <試験>-pool.json（apps/api/src/content/clf-pool.json など）
         ログインした人の出題・採点・記録をする Lambda（cert-* の仮名）が読む問題。
         回の一覧と、出してよい問題すべての問題文・正解・解説が入る（1問ずつのモードでは、どの回にも入っていない問題も出すため）。
         正解が入っているので、画面（ブラウザ）の部品から読み込まないこと（CLAUDE.md のルール1）。

  ■ ファイルを読む部分と分けている理由
    問題の置き場所とファイルの形は、問題を作る準備（AWS-1）で決めている最中です。
    そこで、この関数は「読み終わった問題（body と key の並び）」を受け取るだけにし、ファイルを読む部分は
    scripts/question-files.ts に分けました。置き場所が変わっても、読む部分を差し替えるだけで済みます。
    また、ファイルに触れないので、テスト用の問題を渡して単体テストできます。

  ■ 出してよい問題だけを使う（CLAUDE.md のルール6）
    回に入れる・同梱するのは、status が reviewed か published で、出題から外す印（key.exclude）がない問題だけです。

  ■ すでにある回は変えない
    すでにある回（existing）はそのまま残し、足りる限り新しい回を足します（sets.ts の buildSets）。
    ある回に、出してはいけなくなった問題が入っていたら、勝手に組み直さずにエラーで止めます
    （前に解いた人の記録と合わなくなるので、開発者が決める）。
*/

import { LEVELS, questionIdRegex, type ExamSpec } from "./exam-spec";
import { checkExpl } from "./explanation";
import { overlapMap } from "./exam-plan";
import { buildSets, validateSets, type CertSet } from "./sets";
import { checkCode, checkQuestionBlocks, USABLE_STATUSES, type QuestionBody, type QuestionKey } from "./types";

/**
 * Lambda に同梱する1問分（画面に出す部分と、正解・解説）。
 * blocks（問題文の表・コード）と source（過去問の出典）は SC の問題だけにある（2026-12-05）。
 * applied（応用問題の印）は応用問題だけにある（2026-12-09。1問ずつのモードで「応用問題だけ」に絞るのに API が使う）。
 * codeChoices（選択肢がコードの印）は Python 3 実践試験の一部の問題だけにある（2026-12-15 の PY-4。画面が選択肢を等幅の字で出すのに使う）。
 */
export type PoolQuestion = Pick<
  QuestionBody,
  "id" | "domain" | "topic" | "question" | "applied" | "code" | "blocks" | "source" | "choices" | "answerCount" | "codeChoices"
> &
  Pick<QuestionKey, "answer" | "explanation" | "expl"> & { choiceNotes: NonNullable<QuestionKey["choiceNotes"]> };

/** Lambda に同梱するファイルの中身 */
export type PoolFile = { note: string; exam: ExamSpec["id"]; sets: CertSet[]; questions: Record<string, PoolQuestion> };

/** 回の一覧のファイル（sets.json）の中身 */
export type SetsFile = { note: string; exam: ExamSpec["id"]; sets: CertSet[] };

/** buildSetFiles に渡すもの（読み終わった問題と、すでにある回） */
export type BuildInput = {
  bodies: readonly QuestionBody[];
  keys: readonly QuestionKey[];
  existing: readonly CertSet[];
};

/** buildSetFiles の結果 */
export type BuildResult = {
  sets: CertSet[];
  setsJson: string; //  sets.json に書く文字列
  poolJson: string; //  <試験>-pool.json に書く文字列
  usableCount: number; // 出してよい問題の数
  errors: string[]; //  1つでもあれば、ファイルを書かずに止める
  summary: string; //   作った回の数のまとめ（コマンドの出力用）
};

/** JSON を、差分が読みやすい形（2つの空白で字下げ・最後に改行）の文字列にする */
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * 出してよい問題1問の、body と key の形を確かめる（回に入れて採点できるかどうかの、最低限の確かめ）。
 * ここで止めるのは「Lambda に同梱すると採点や表示が壊れるもの」だけです。
 * 文の長さ・選択肢の数（択一4つ・複数選択5つ）・factCheck などの作り方の決まりは、AWS-1 の形式チェックで見ます。
 *
 * @param spec 試験の設定
 * @param body 問題文のファイルの中身
 * @param key 正解・解説のファイルの中身
 * @returns 見つかった問題点の文の並び（なければ空）
 */
export function checkQuestionPair(spec: ExamSpec, body: QuestionBody, key: QuestionKey): string[] {
  const at = body.id;
  const errors: string[] = [];
  if (!questionIdRegex(spec).test(body.id))
    errors.push(spec.questionIdPattern ? `${at}：ID の形が違います（${spec.questionIdPattern}）` : `${at}：ID は ${spec.idPrefix}-0001 の形にしてください`);
  if (body.exam !== spec.id) errors.push(`${at}：exam が ${body.exam} です（${spec.id} のはず）`);
  if (key.id !== body.id) errors.push(`${at}：key の ID が ${key.id} です`);
  if (!spec.domains.some((d) => d.id === body.domain)) errors.push(`${at}：分野 ${body.domain} はありません`);
  if (!(LEVELS as readonly unknown[]).includes(body.level)) errors.push(`${at}：level は basic か advanced にしてください`);
  // 選択肢の記号は試験ごとに違う（AWS は A〜E、SC は ア〜エ）。選択肢の数の上限は、その試験の記号の数
  const labels = spec.labels;
  if (!Array.isArray(body.choices) || body.choices.length < 2 || body.choices.length > labels.length)
    errors.push(`${at}：選択肢は 2〜${labels.length} 個にしてください`);
  const choiceCount = Array.isArray(body.choices) ? body.choices.length : 0;
  if (!Number.isInteger(body.answerCount) || body.answerCount < 1 || body.answerCount > spec.maxAnswerCount)
    errors.push(`${at}：answerCount は 1〜${spec.maxAnswerCount} にしてください`);
  const answer = Array.isArray(key.answer) ? key.answer : [];
  const allowed = labels.slice(0, choiceCount) as readonly string[];
  if (answer.length !== body.answerCount) errors.push(`${at}：正解の数（${answer.length}）が answerCount（${body.answerCount}）と合いません`);
  if (new Set(answer).size !== answer.length) errors.push(`${at}：正解に同じ記号が2回あります`);
  if (!answer.every((a) => allowed.includes(a))) errors.push(`${at}：正解の記号が選択肢の外です`);
  if (body.answerCount >= choiceCount) errors.push(`${at}：選択肢が正解の数より多くありません`);
  if (body.code !== undefined) errors.push(...checkCode(body.code, spec.codeLangs).map((e) => `${at}：${e}`));
  if (body.blocks !== undefined) errors.push(...checkQuestionBlocks(body.blocks, spec.codeLangs).map((e) => `${at}：${e}`));
  if (body.source !== undefined && (typeof body.source?.label !== "string" || body.source.label.trim() === ""))
    errors.push(`${at}：source の label（出典の文）が空です`);
  // 選択肢ごとの解説の記号も、その試験の記号でなければならない（画面の「選択肢ごとの説明」の記号が合わなくなるため）
  if (key.choiceNotes !== undefined && !key.choiceNotes.every((n) => Array.isArray(n) && allowed.includes(n[0])))
    errors.push(`${at}：choiceNotes の記号が選択肢の外です`);
  if (key.expl !== undefined) errors.push(...checkExpl(key.expl, spec.codeLangs).map((e) => `${at}：${e}`));
  return errors;
}

/**
 * 回の数のまとめの文を作る（例：「模擬試験 3回、練習 分野1：7回・分野2：9回…」）。
 *
 * @param spec 試験の設定
 * @param sets 回の一覧
 */
export function setsSummary(spec: ExamSpec, sets: readonly CertSet[]): string {
  return (
    `${spec.code}：模擬試験 ${sets.filter((s) => s.mode === "mock").length}回（上限 ${spec.mock.maxSets}回）、練習 ` +
    spec.domains.map((d) => `分野${d.id}：${sets.filter((s) => s.mode === "practice" && s.domain === d.id).length}回`).join("・") +
    // 応用問題の回は、設定のある試験だけ書く（ほかの試験の出力は今までと同じ）
    (spec.applied ? `、応用問題 ${sets.filter((s) => s.mode === "applied").length}回` : "")
  );
}

/**
 * 読み終わった問題から、回を組み、2つのファイルの中身を作る（書き込みはしない）。
 *
 * @param spec 試験の設定
 * @param input 問題の body・key の並びと、すでにある回
 * @returns 回の一覧・2つのファイルに書く文字列・問題点
 */
export function buildSetFiles(spec: ExamSpec, input: BuildInput): BuildResult {
  const keys = new Map(input.keys.map((k) => [k.id, k]));
  const errors: string[] = [];

  // 出してよい問題（reviewed・published で、key があり、外す印がないもの）を ID の順に
  const usable = input.bodies
    .filter((b) => USABLE_STATUSES.includes(b.status) && keys.has(b.id) && !keys.get(b.id)!.exclude)
    .sort((a, b) => a.id.localeCompare(b.id));
  const ids = new Set<string>();
  for (const b of usable) {
    if (ids.has(b.id)) errors.push(`${b.id}：同じ ID の問題が2つあります`);
    ids.add(b.id);
    errors.push(...checkQuestionPair(spec, b, keys.get(b.id)!));
  }
  // 出してよい状態なのに key がない問題は、黙って外すと気づけないので知らせる
  for (const b of input.bodies) {
    if (USABLE_STATUSES.includes(b.status) && !keys.has(b.id)) errors.push(`${b.id}：key のファイルがありません`);
  }
  const usableMap = new Map(usable.map((b) => [b.id, b.domain]));
  // 応用問題（body の applied が true）の ID。応用問題の回だけに入っているかを確かめるのに使う
  const appliedIds = new Set(usable.filter((b) => b.applied === true).map((b) => b.id));

  const fail = (sets: CertSet[]): BuildResult => ({
    sets,
    setsJson: "",
    poolJson: "",
    usableCount: usable.length,
    errors,
    summary: setsSummary(spec, sets),
  });
  if (errors.length > 0) return fail([...input.existing]);

  const existingErrors = validateSets(spec, input.existing, usableMap, appliedIds);
  if (existingErrors.length > 0) {
    errors.push(...existingErrors.map((e) => `すでにある回：${e}`));
    return fail([...input.existing]);
  }

  const sets = buildSets(
    spec,
    usable.map((b) => ({ id: b.id, domain: b.domain, level: b.level, applied: b.applied === true })),
    overlapMap(usable.map((b) => ({ id: b.id, overlapWith: keys.get(b.id)!.overlapWith }))),
    input.existing,
  );
  errors.push(...validateSets(spec, sets, usableMap, appliedIds));

  const questions: Record<string, PoolQuestion> = {};
  for (const b of usable) {
    const k = keys.get(b.id)!;
    // Lambda が使う項目だけを入れる（状態・難易度・factCheck などの作業の記録は入れない。ファイルを小さくするため）
    questions[b.id] = {
      id: b.id,
      domain: b.domain,
      topic: b.topic,
      question: b.question,
      // 応用問題の印（応用問題だけに付く。ほかの問題・ほかの試験の同梱のファイルは変わらない）
      ...(b.applied === true ? { applied: true as const } : {}),
      ...(b.code ? { code: b.code } : {}),
      // SC の問題文の表・コードと、過去問の出典（ある問題だけ。AWS の問題には付かないので、AWS の同梱のファイルは変わらない）
      ...(b.blocks ? { blocks: b.blocks } : {}),
      ...(b.source ? { source: b.source } : {}),
      choices: b.choices,
      answerCount: b.answerCount,
      // 選択肢がコードの印（Python 3 実践試験の一部の問題だけ。ほかの試験の同梱のファイルは変わらない。2026-12-15 の PY-4）
      ...(b.codeChoices === true ? { codeChoices: true as const } : {}),
      answer: k.answer,
      explanation: k.explanation,
      ...(k.expl ? { expl: k.expl } : {}),
      choiceNotes: k.choiceNotes ?? [],
    };
  }

  const note = "packages/cert-core/scripts/build-sets.ts が作るファイルです。手で書き換えないでください。";
  return {
    sets,
    setsJson: toJson({ note, exam: spec.id, sets } satisfies SetsFile),
    poolJson: toJson({
      note: `${note}正解が入っているので、画面の部品から読み込まないこと。`,
      exam: spec.id,
      sets,
      questions,
    } satisfies PoolFile),
    usableCount: usable.length,
    errors,
    summary: setsSummary(spec, sets),
  };
}
