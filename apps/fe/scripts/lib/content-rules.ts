/*
  ================================================================
  問題プールの形式チェックのルール
  ================================================================
  scripts/content-check.ts（npm run content:check）が使うチェックの中身です。
  ファイルの読み込みはしない純粋な関数にしてあるので、
  content-rules.test.ts で「わざと壊したデータ」を渡して、エラーを見つけられるかを確かめられます。

  エラー と 警告 の違い：
    エラー … データとして誤り。直さないと使えない（content:check が失敗する）
    警告   … 今は許すが、公開までに直すもの
             （以前は「subCategory が未分類のまま」がこれだった。M8 で全問を分類して、
               未分類という値ごと消したので、今は警告を出すチェックはない。後で使えるよう仕組みは残している）

  調べること（docs/spec/06-question-pool.md 5章）：
    - 本文・正解解説がスキーマ（型）どおりか、ファイル名と id が一致するか
    - 本文と正解解説が1対1で対応しているか
    - 解答群がちょうど1つあり、optionCount と選択肢の数が一致するか
    - 正解が選択肢の範囲にあるか、choiceNotes が全選択肢分（ア から順に）あるか
    - 本文の名前つき空欄（{{a}} など）と、解答群の見出しが一致するか
    - 分野と細かい分野（subCategory）の組合せが正しいか
    - 図（SVG）に、実行されるコード（<script> や onclick= など）が含まれていないか
*/

import { countOptions, findAnswerGroups, findNamedBlanks } from "../../shared/question-blocks";
import {
  questionBodySchema,
  questionKeySchema,
  snsQuestionBodySchema,
  snsQuestionKeySchema,
} from "../../shared/types/question-schema";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CHOICES,
  DIFFICULTIES,
  SUB_CATEGORIES_BY_CATEGORY,
  type QuestionBody,
  type QuestionKey,
} from "../../shared/types/question";

/** 確かめる対象：問題プール（content/questions）か、SNS の配信専用の問題（content/sns）か */
export type PoolKind = "pool" | "sns";

/** 読み込んだファイル1つ分（ファイル名と、まだ確かめていない中身） */
export type LoadedFile = { name: string; data: unknown };

/** チェックの結果 */
export type CheckResult = {
  errors: string[];
  warnings: string[];
  bodies: QuestionBody[]; // スキーマのチェックを通った本文（集計の表に使う）
};

/**
 * 問題プール全体をチェックする。
 *
 * @param bodyFiles body/ フォルダのファイル（name は拡張子なしのファイル名）
 * @param keyFiles key/ フォルダのファイル
 * @param kind "pool"＝問題プール（alg-・sec-）、"sns"＝SNS の配信専用の問題（sns-）。違うのは問題ID の形だけ
 * @returns 見つかったエラー・警告と、正しく読めた本文
 */
export function checkPool(bodyFiles: LoadedFile[], keyFiles: LoadedFile[], kind: PoolKind = "pool"): CheckResult {
  const bodySchema = kind === "sns" ? snsQuestionBodySchema : questionBodySchema;
  const keySchema = kind === "sns" ? snsQuestionKeySchema : questionKeySchema;
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. スキーマのチェック。通ったものだけを、問題IDをキーにした Map に入れる
  //    （Map ＝「キー → 値」の組を入れておく入れ物。ID から本文・正解解説をすぐ探せる）
  const bodies = new Map<string, QuestionBody>();
  for (const f of bodyFiles) {
    const r = bodySchema.safeParse(f.data);
    if (!r.success) {
      errors.push(`body/${f.name}.json：形式が違います\n${r.error.message}`);
    } else if (r.data.id !== f.name) {
      errors.push(`body/${f.name}.json：ファイル名と id（${r.data.id}）が違います`);
    } else {
      bodies.set(r.data.id, r.data);
    }
  }

  const keys = new Map<string, QuestionKey>();
  for (const f of keyFiles) {
    const r = keySchema.safeParse(f.data);
    if (!r.success) {
      errors.push(`key/${f.name}.json：形式が違います\n${r.error.message}`);
    } else if (r.data.id !== f.name) {
      errors.push(`key/${f.name}.json：ファイル名と id（${r.data.id}）が違います`);
    } else {
      keys.set(r.data.id, r.data);
    }
  }

  // 2. 本文と正解解説の対応（片方しかない問題を見つける）
  //    スキーマで失敗したファイルは上でエラーになっているので、ここでは名前だけで比べる
  const bodyNames = new Set(bodyFiles.map((f) => f.name));
  const keyNames = new Set(keyFiles.map((f) => f.name));
  for (const name of bodyNames) {
    if (!keyNames.has(name)) errors.push(`${name}：正解・解説（key/${name}.json）がありません`);
  }
  for (const name of keyNames) {
    if (!bodyNames.has(name)) errors.push(`${name}：本文（body/${name}.json）がありません`);
  }

  // 3. 1問ずつの中身のチェック
  for (const [id, body] of bodies) {
    const key = keys.get(id);
    const r = checkQuestion(body, key, kind);
    errors.push(...r.errors.map((m) => `${id}：${m}`));
    warnings.push(...r.warnings.map((m) => `${id}：${m}`));
  }

  return { errors, warnings, bodies: [...bodies.values()] };
}

/**
 * 1問分の中身をチェックする。
 *
 * @param body 問題本文（スキーマのチェックを通ったもの）
 * @param key 正解・解説（なければ undefined。そのときは正解に関するチェックをしない）
 * @param kind "pool"＝問題プール、"sns"＝SNS の配信専用の問題
 * @returns エラーと警告のメッセージ（問題IDは付けない）
 */
export function checkQuestion(
  body: QuestionBody,
  key: QuestionKey | undefined,
  kind: PoolKind = "pool",
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 問題IDの頭（alg / sec）と分野が合っているか
  // （SNS の配信専用の問題は、分野に関係なく sns- で始まるので、この確認はしない）
  const expectedPrefix = body.category === "algorithm" ? "alg-" : "sec-";
  if (kind === "pool" && !body.id.startsWith(expectedPrefix)) {
    errors.push(`分野が ${body.category} なのに、問題IDが ${expectedPrefix} で始まっていません`);
  }

  // 分野と細かい分野の組合せ（例：セキュリティの問題に「配列」は付けられない）
  if (!SUB_CATEGORIES_BY_CATEGORY[body.category].includes(body.subCategory)) {
    errors.push(`subCategory「${body.subCategory}」は分野 ${body.category} では使えません`);
  }

  // 解答群はちょうど1つ。選択肢の数が optionCount と一致するか
  const groups = findAnswerGroups(body.blocks);
  if (groups.length !== 1) {
    errors.push(`解答群（list / grid / choices）が ${groups.length} 個あります（1個のはず）`);
  } else {
    const group = groups[0];
    const options = countOptions(group);
    if (options !== body.optionCount) {
      errors.push(`optionCount は ${body.optionCount} ですが、解答群の選択肢は ${options} 個です`);
    }

    // 表の形の解答群：各行のセルの数が見出しの数と同じか
    if (group.t === "choices") {
      group.rows.forEach((row, i) => {
        if (row.length !== group.head.length) {
          errors.push(`解答群の ${CHOICES[i] ?? i + 1} の行のセルが ${row.length} 個です（見出しは ${group.head.length} 個）`);
        }
      });
    }

    // 名前つきの空欄（{{a}} など）があるなら、解答群は表の形で、見出しが空欄の名前と一致するはず
    const blanks = findNamedBlanks(body.blocks);
    if (blanks.length > 0) {
      if (group.t !== "choices") {
        errors.push(`空欄 ${blanks.join("・")} があるのに、解答群が表の形（choices）ではありません`);
      } else if (!sameMembers(blanks, group.head)) {
        errors.push(`本文の空欄（${blanks.join("・")}）と、解答群の見出し（${group.head.join("・")}）が一致しません`);
      }
    }
  }

  // 図（SVG）の安全確認。SVG は画面に HTML として流し込むので（BlockView）、
  // 実行されるコードが含まれていたら、エラーにして表示する前に止める
  const svgs = [...body.blocks, ...(key?.expl ?? [])].flatMap((b) => (b.t === "svg" ? [b.svg] : []));
  for (const svg of svgs) {
    if (UNSAFE_SVG_PATTERN.test(svg)) {
      errors.push("図（SVG）に、実行されるコード（<script>、on〜= の属性、javascript: など）が含まれています");
    }
    // role="img" は、図を包む要素（BlockView）に付けて、そこに読み上げ用の説明（alt）を入れる。
    // SVG にも付いていると、説明のない「図」がもう1つあることになり、読み上げで名前のない図として扱われる
    if (/\srole\s*=/.test(svg)) {
      errors.push("図（SVG）に role 属性があります。図の説明は alt に書き、role は付けないでください");
    }
  }

  if (key) {
    // 正解の記号が、選択肢の範囲（ア から optionCount 個）に入っているか
    const answerIndex = CHOICES.indexOf(key.answer);
    if (answerIndex >= body.optionCount) {
      errors.push(`正解「${key.answer}」が、選択肢の範囲（${body.optionCount} 個）の外です`);
    }

    // 選択肢ごとの解説が、ア から順に、全選択肢分そろっているか
    const expected = CHOICES.slice(0, body.optionCount);
    const actual = key.choiceNotes.map(([choice]) => choice);
    if (actual.join() !== expected.join()) {
      errors.push(`choiceNotes の記号が「${actual.join("")}」です（「${expected.join("")}」のはず）`);
    }

    // トレース表：各行の列の数が見出しと同じか
    key.traceTable?.rows.forEach((row, i) => {
      if (row.length !== key.traceTable!.head.length) {
        errors.push(`traceTable の ${i + 1} 行目の列の数が見出しと違います`);
      }
    });
  }

  return { errors, warnings };
}

/*
  SVG の中で、ブラウザに実行されてしまう書き方を見つけるための正規表現です。
    <script         … スクリプトのタグ
    <foreignObject  … SVG の中に HTML を埋め込むタグ（そこから実行できてしまう）
    \son[a-z]+\s*=  … onclick= や onload= のような、操作されたときに実行される属性
    javascript:     … リンク先にコードを書く書き方
  i … 大文字・小文字を区別しない
*/
const UNSAFE_SVG_PATTERN = /<script|<foreignObject|\son[a-z]+\s*=|javascript:/i;

/** 2つの配列が、並び順を無視して同じ要素を持つか（重複はないものとする） */
function sameMembers(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

/**
 * 分野 × 難易度、分野 × 細かい分野、状態 の問題数の表を、表示用の文字列で作る。
 * 新しい問題の配分を決めたり、偏りを確かめたりするのに使う。
 *
 * @param bodies 問題本文の配列
 * @returns 画面（ターミナル）に表示する行の配列
 */
export function buildSummary(bodies: QuestionBody[]): string[] {
  const lines: string[] = [];
  const count = (pred: (b: QuestionBody) => boolean) => bodies.filter(pred).length;

  lines.push("■ 分野 × 難易度（1＝基礎、2＝標準、3＝応用）");
  lines.push(["分野", ...DIFFICULTIES.map((d) => `難易度${d}`), "合計"].join("\t"));
  for (const c of CATEGORIES) {
    const row = DIFFICULTIES.map((d) => count((b) => b.category === c && b.difficulty === d));
    lines.push([CATEGORY_LABELS[c], ...row, count((b) => b.category === c)].join("\t"));
  }
  lines.push(["合計", ...DIFFICULTIES.map((d) => count((b) => b.difficulty === d)), bodies.length].join("\t"));

  lines.push("");
  lines.push("■ 分野 × 細かい分野（subCategory）");
  for (const c of CATEGORIES) {
    const subs = SUB_CATEGORIES_BY_CATEGORY[c];
    const parts = subs
      .map((s) => [s, count((b) => b.category === c && b.subCategory === s)] as const)
      .filter(([, n]) => n > 0)
      .map(([s, n]) => `${s} ${n}`);
    lines.push(`${CATEGORY_LABELS[c]}：${parts.join("、") || "なし"}`);
  }

  lines.push("");
  lines.push("■ 状態（status）");
  const statuses = [...new Set(bodies.map((b) => b.status))].sort();
  lines.push(statuses.map((s) => `${s} ${count((b) => b.status === s)}`).join("、") || "なし");

  return lines;
}
