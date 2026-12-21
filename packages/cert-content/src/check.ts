/*
  ================================================================
  AWS 認定（CLF・SAA）の問題1問（body と key）の形式チェック
  ================================================================
  問題をたくさん作るとき（10問ずつのバッチを、いくつも並行して作る）に、決まりに合わない問題が
  混ざらないよう、ファイルを作った時点で機械で止めるための関数です。
  scripts/check-content.ts（npm run content:check）が全問に使います。

  結果は2種類に分けます。
    errors   … 必ず直すもの。1つでもあれば content:check は失敗（終了コード1）で終わる
    warnings … 目安を超えたもの。直すかどうかは作る担当が判断する（理由があれば残してよい）

  ■ 見ること（docs/spec/13-aws-clf-saa.md 5-1・5-4 と、傾向メモの「長さ・状況設定の定石」）
    形      … ID の形・試験・分野・難易度・状態・選択肢の数（択一4つ・複数選択5つ）・正解の数・
               body と key の ID の一致・正解の記号が選択肢の範囲の中か・すべての選択肢の解説（choiceNotes）・
               解説の部品（expl）・コードのかたまり（code。JSON として読めるか）
    事実    … key の factCheck（確かめた日と公式の URL）があるか。日付が正しいか・古すぎないか
    サービス… 正解の選択肢に、2-8 の表のサービス（正解にしない・出題しない）や範囲外のサービスの名前がないか
               （./services.ts）。出題しないサービスは、問題文・選択肢のどこにも書かない
    書き方  … 長さの目安（CLF 150字・SAA 400字。選択肢 CLF 40字・SAA 90字。コードは15行前後）、
               句読点（問題文・選択肢は「，」「。」。CLAUDE.md）、SAA の「最優先の制約」の言葉、
               「すべて選ぶ」を使っていないか、正解の選択肢だけが長くないか

  ■ G検定（gk。2026-12-12 に足した。docs/spec/21-g-kentei.md 3-3）
    AWS の試験ではないので、次の3つを G検定用に変えています。
      - サービスの名前のチェック（./services.ts）をしない
      - key の syllabus（シラバスの中項目の ID。./gk-syllabus.ts）を必ず書き、分野と合っているかを見る
      - factCheck の出どころは、法令（e-Gov）・所管の省庁などの公の機関・JDLA・原論文の置き場所（GK_SOURCE_HOSTS）。
        法律・倫理（分野9・10）は、法律やガイドラインの改正で正解が変わるので、factCheck（確かめた日と出どころ）を必ず書く。
        技術の分野（1〜8）は、人名・年・モデルの名前・数値を使ったときに書く（書いたら同じように確かめる）

  ■ Python 3 エンジニア認定実践試験（pyj。2026-12-15 に足した。docs/spec/22-python-jissen.md 3-3）
    G検定と同じく AWS のサービスの名前は見ません。かわりに次を見ます。
      - key の syllabus（出題範囲の節の ID。./pyj-syllabus.ts）を必ず書き、分野と合っているかを見る（「除く」の節は ID がないので止まる）
      - factCheck は全問に必ず書く。出どころは Python の公式ドキュメント・PEP・pip / uv / Ruff の公式の文書・試験のページ（PYJ_SOURCE_HOSTS）
      - 問題文か選択肢にコードがある問題は、key の run（Python 3.14 で実行して照合するコード）か noRun（実行できない理由）を必ず書く。
        run の中身が正しいかは、scripts/run-python.ts（npm run content:run）で本当に実行して確かめる
      - 選択肢がコードの問題（body の codeChoices）は、選択肢を1行にする

  ここで見るのは「形」と「機械で分かること」だけです。内容が正しいか・正解が1つに決まるか・
  他者の問題に似すぎていないかは、別の文脈で解いて確かめる検証の段階（スキル kamokub-cert-question-verify）で見ます。
*/

import { checkExpl } from "@study-shiken/cert-core/explanation";
import { EXAM_SPECS, LEVELS, type ExamSpec } from "@study-shiken/cert-core/exam-spec";
import { checkCode, LABELS, type QuestionBody, type QuestionKey } from "@study-shiken/cert-core/types";

import { findGkSyllabusItem } from "./gk-syllabus";
import { findPyjSyllabusItem } from "./pyj-syllabus";
import { findLifecycle, findOutOfScope } from "./services";

/** 状態として書いてよい値（types.ts の QuestionStatus と同じ） */
const STATUSES = ["draft", "reviewed", "published"];

/** 長さの目安（傾向メモの CLF 第8節・SAA 第11節）。超えたら警告 */
export const LENGTH_LIMITS = {
  clf: { question: 150, choice: 40 },
  saa: { question: 400, choice: 90 },
  // AIB：公式のサンプル問題は 3〜6文の場面と、30〜80字の方針の文の選択肢（docs/research/aws-aib/sample-trends-2026-12-03.md 1章）
  aib: { question: 350, choice: 90 },
  // G検定：145問・100分（1問あたり約40秒）なので，問題文は1〜3文が中心。法律・倫理の「最も不適切」は選択肢が長めの文になる
  // （公式の例題の形。docs/research/g-kentei/example-forms.md）
  gk: { question: 200, choice: 100 },
  // Python 3 実践試験：40問・75分（1問あたり約1分50秒）。公式の例題は短いコード（2〜4行）と，1行のコードの選択肢
  // （docs/research/python-jissen/syllabus.md の「例題の形」）。説明を選ぶ問題は選択肢が文になるので，少し長めまで許す
  pyj: { question: 250, choice: 80 },
  // AWS デベロッパー アソシエイト（2026-12-21）：SAA と同じアソシエイトの試験で、65問・130分も同じなので、SAA と同じ目安にする
  dva: { question: 400, choice: 90 },
} as const;

/*
  応用問題（body の applied が true の問題。2026-12-09。docs/spec/16-aws-aib.md 6章）の長さの目安。
  本番の試験は、ふつうの練習問題より問題文が長く、状況が込み入った事例で出る（開発者からの情報。2026-12-09）ので、
  応用問題は「長いこと」が決まりです。ふつうの問題と逆に、短すぎるときにも警告を出します。
    question    … 問題文の上の目安（超えたら警告）
    questionMin … 問題文の下の目安（短ければ警告。短い問題は、ふつうの問題として作る）
    choice      … 選択肢の上の目安
*/
export const APPLIED_LENGTH_LIMITS = { question: 900, questionMin: 400, choice: 150 } as const;

/** コードのかたまりの行の目安（SAA 第11節「15行前後まで」）。少し余裕をみて、これを超えたら警告 */
export const CODE_SOFT_MAX_LINES = 18;

/** 事実の確認がこの日数より古ければ、確かめ直しを促す警告を出す（AWS は月ごとに提供状況を変えるため。2-8 の下の注） */
export const FACT_CHECK_MAX_AGE_DAYS = 92;

/** 事実の確認の出どころとして認める場所（AWS の公式の文書だけ。他社のまとめ記事や問題集は出典にしない） */
const OFFICIAL_HOSTS = /^https:\/\/(docs\.aws\.amazon\.com|aws\.amazon\.com|repost\.aws|d1\.awsstatic\.com)\//;

/**
 * DVA（2026-12-21）だけ、出どころとして Kiro の公式の文書（kiro.dev）も認める。
 * DVA-C03 の試験ガイドは Kiro を範囲に入れているが、Kiro の文書は AWS のドメインではなく kiro.dev にあるため
 * （docs/spec/25-aws-dva.md 2-3）。ほかの試験は今までどおり AWS の公式の文書だけ。
 */
const DVA_EXTRA_HOSTS = /^https:\/\/kiro\.dev\//;

/**
 * G検定の事実の確認の出どころとして認める場所（21-g-kentei.md 2章「正解の決め手」）。
 *   - 法令 … e-Gov 法令検索（laws.e-gov.go.jp・elaws.e-gov.go.jp）
 *   - ガイドライン … 所管の省庁など日本の公の機関（○○.go.jp。経済産業省・個人情報保護委員会・文化庁・総務省・特許庁・公正取引委員会など）、
 *                     海外の公の機関（EU の europa.eu、OECD、UNESCO、米国の NIST など）
 *   - 試験・シラバス … JDLA（jdla.org）
 *   - 技術 … 原論文の置き場所（arXiv・DOI・学会の論文集）
 * まとめ記事・問題集・他社の対策サイトは出典にしない（AWS と同じ考え）。
 */
const GK_SOURCE_HOSTS =
  /^https:\/\/([a-z0-9-]+\.)*(go\.jp|jdla\.org|europa\.eu|oecd\.org|unesco\.org|nist\.gov|arxiv\.org|doi\.org|aclanthology\.org|openaccess\.thecvf\.com|proceedings\.neurips\.cc|papers\.nips\.cc|proceedings\.mlr\.press|openreview\.net|nature\.com|science\.org|iso\.org)\//;

/**
 * Python 3 実践試験の事実の確認の出どころとして認める場所（22-python-jissen.md 2章「正解の決め手」）。
 *   - Python の公式ドキュメント（docs.python.org）・PEP（peps.python.org）
 *   - 1章・2章のツールの公式の文書（packaging.python.org・pip.pypa.io・docs.astral.sh〈uv・Ruff〉）
 *   - 試験のページ（pythonic-exam.com。範囲や試験の形の問題のとき）
 * 主教材（市販の本）・まとめ記事・問題集は出典にしない（本の中身を写さないため。22-python-jissen.md 3-2）。
 */
const PYJ_SOURCE_HOSTS = /^https:\/\/(docs\.python\.org|peps\.python\.org|packaging\.python\.org|pip\.pypa\.io|docs\.astral\.sh|(www\.)?pythonic-exam\.com)\//;

/** 例外の名前の形（TypeError・json.JSONDecodeError など。Python の識別子をドットでつないだもの） */
const PYTHON_ERROR_NAME = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)*$/;

/** G検定で factCheck を必ず書く分野（9 ＝ AIに関する法律と契約、10 ＝ AI倫理・AIガバナンス。法律・ガイドラインの改正で正解が変わるため） */
export const GK_FACT_CHECK_DOMAINS: readonly number[] = [9, 10];

/**
 * SAA の問題文に「最優先の制約」が書かれているかを見るための言葉（SAA 第11節の定石4）。
 * 書かないと「動くが最適でない」選択肢と区別がつかず、正解が2つになるため。
 * 言葉の有無しか見られないので、警告にとどめる。
 */
const SAA_CONSTRAINT_WORDS = /最も|最小|ダウンタイム|既存の|変えずに|RPO|RTO|インターネットを(通さ|経由せ)|追加の(費用|料金)|運用の手間|コスト/;

/** 1問を確かめた結果 */
export type CheckResult = { errors: string[]; warnings: string[] };

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/**
 * 値の中の文字列をすべて集める（解説の部品は入れ子の並び・オブジェクトなので，奥まで見る）。
 *
 * @param v 調べる値
 * @returns 中の文字列の並び
 */
function stringsIn(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(stringsIn);
  if (v !== null && typeof v === "object") return Object.values(v).flatMap(stringsIn);
  return [];
}

/**
 * 太字の印 ** の書き方に問題がないかを見る（Python 3 実践試験の解説）。
 * 決まり：Python の ** （**kwargs・{**d}・べき乗）は必ずバッククォートの中に書く。バッククォートの外の ** は太字の印だけ。
 * 画面は，バッククォートの中を等幅のコードとして出し，その中の ** を太字の印として読まない（PY-4 で画面をそうする）。
 *   - \* … 画面は \ を消さないので，そのまま出る
 *   - バッククォートの外の ** の数が奇数 … Python の ** が外に出ているか，太字が閉じていない
 *   - バッククォートの数が奇数 … コードの部分が閉じていない
 *
 * @param text 解説の文
 * @returns 見つかった問題の説明の並び（なければ空）
 */
export function boldProblems(text: string): string[] {
  const out: string[] = [];
  if (text.includes("\\*")) out.push("\\* は画面でそのまま出ます（Python の * はバッククォートの中に書く）");
  const parts = text.split("`");
  if (parts.length % 2 === 0) out.push("バッククォートの数が奇数で，コードの部分が閉じません");
  // バッククォートで分けると，偶数番めがバッククォートの外
  const outside = parts.filter((_, i) => i % 2 === 0).join("");
  if ((outside.match(/\*\*/g) ?? []).length % 2 === 1) out.push("バッククォートの外の ** の数が奇数です（Python の ** はバッククォートの中に書く）");
  return out;
}

/** YYYY-MM-DD の形の、実在する日付かどうか */
function isDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** 2つの日付（YYYY-MM-DD）の差の日数（to − from） */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * 問題1問の body と key を確かめる。
 *
 * @param bodyRaw 問題文のファイルの中身（JSON から読んだ値。型は分からない前提で調べる）
 * @param keyRaw 正解・解説のファイルの中身
 * @param today 今日の日付（YYYY-MM-DD）。事実の確認が未来の日付や古すぎる日付でないかを見るのに使う。
 *              テストで日付を固定できるよう、引数で受け取る
 * @returns エラーと警告の並び
 */
export function checkQuestion(bodyRaw: unknown, keyRaw: unknown, today: string): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const body = (bodyRaw ?? {}) as QuestionBody;
  const key = (keyRaw ?? {}) as QuestionKey;

  // ---- 試験（ここが分からないと、ほかの決まりが選べない）----
  const spec: ExamSpec | undefined = EXAM_SPECS[body.exam as keyof typeof EXAM_SPECS];
  // 情報処理安全確保支援士（sc。2026-12-05 に試験の設定へ足した）の問題は、別の道具（packages/sc-content の形式チェック）で確かめる
  if (!spec || !Object.hasOwn(LENGTH_LIMITS, spec.id))
    return { errors: [`body.exam は "clf"・"saa"・"aib"・"gk"・"pyj"・"dva" のどれかにしてください：${String(body.exam)}`], warnings };
  // 応用問題は長文の事例なので、長さの目安を別に持つ（APPLIED_LENGTH_LIMITS）
  const limits = body.applied === true ? APPLIED_LENGTH_LIMITS : LENGTH_LIMITS[spec.id as keyof typeof LENGTH_LIMITS];

  // ---- body の形 ----
  const idPattern = new RegExp(`^${spec.idPrefix}-\\d{4}$`);
  if (!isText(body.id) || !idPattern.test(body.id)) errors.push(`body.id の形が違います（${spec.idPrefix}-0001 の形）：${String(body.id)}`);
  if (!spec.domains.some((d) => d.id === body.domain)) errors.push(`body.domain は 1〜${spec.domains.length} にしてください：${String(body.domain)}`);
  if (!(LEVELS as readonly unknown[]).includes(body.level)) errors.push(`body.level は ${LEVELS.join("・")} のどちらかにしてください：${String(body.level)}`);
  if (!STATUSES.includes(body.status)) errors.push(`body.status は ${STATUSES.join("・")} のどれかにしてください：${String(body.status)}`);
  if (!isText(body.topic)) errors.push("body.topic（テーマ）が空です");
  if (!isText(body.question)) errors.push("body.question（問題文）が空です");
  const known = ["id", "exam", "domain", "topic", "level", "status", "question", "code", "choices", "answerCount", "applied", "codeChoices"];
  const extra = Object.keys(body).filter((k) => !known.includes(k));
  // 知らない項目は、正解のヒント（メモなど）がうっかりブラウザに送られるおそれがあるので止める（CLAUDE.md のルール1）
  if (extra.length > 0) errors.push(`body に使えない項目があります：${extra.join("・")}（正解や作り方のメモは key に書く）`);

  // 応用問題の印は、書くなら true だけ。難易度は advanced にそろえる（長文の事例問題に、基本の問題はないため）
  if (body.applied !== undefined && body.applied !== true) errors.push("body.applied は，書くなら true にしてください（応用問題でなければ項目ごと消す）");
  if (body.applied === true && body.level !== "advanced") errors.push("応用問題（applied）の level は advanced にしてください");

  const choices = Array.isArray(body.choices) ? body.choices : [];
  if (!Array.isArray(body.choices) || !choices.every(isText)) errors.push("body.choices は空でない文の並びにしてください");
  if (body.answerCount !== 1 && body.answerCount !== spec.maxAnswerCount) {
    errors.push(`body.answerCount は 1 か ${spec.maxAnswerCount} にしてください（複数選択は「2つ選ぶ」まで。2-2）：${String(body.answerCount)}`);
  }
  // 択一は4つ（A〜D）、複数選択は5つ（A〜E）。本番の AWS の試験と同じ（試験ガイド「試験内容」）
  const wantChoices = body.answerCount === 1 ? 4 : 5;
  if (choices.length !== wantChoices) errors.push(`選択肢は ${wantChoices} つにしてください（択一は4つ・複数選択は5つ）：${choices.length} つ`);
  if (new Set(choices).size !== choices.length) errors.push("同じ文の選択肢があります");
  if (isText(body.question)) {
    if (body.answerCount === 2 && !body.question.endsWith("（2つ選択）")) errors.push("複数選択の問題文は「（2つ選択）」で終えてください");
    if (body.answerCount === 1 && body.question.includes("つ選択）")) errors.push("択一の問題文に「（◯つ選択）」があります");
    if (/すべて選/.test(body.question)) errors.push("「すべて選ぶ」形は使いません（本番にない形。5-4 の3）");
  }
  // コードの言語は試験の設定の codeLangs で見る（AWS は json・yaml・text、Python 3 実践試験は python・text）
  if (body.code !== undefined) errors.push(...checkCode(body.code, spec.codeLangs));
  // 選択肢がコードの印は、Python 3 実践試験だけ・書くなら true だけ。選択肢は1行のコードにする（等幅で1行に出すため）
  if (body.codeChoices !== undefined) {
    if (spec.id !== "pyj") errors.push("body.codeChoices は Python 3 実践試験の問題だけに書きます");
    else if (body.codeChoices !== true) errors.push("body.codeChoices は，書くなら true にしてください");
    else if (choices.some((c) => typeof c === "string" && c.includes("\n"))) errors.push("選択肢がコードの問題（codeChoices）は，選択肢を1行にしてください");
  }

  // ---- key の形 ----
  if (key.id !== body.id) errors.push(`key.id（${String(key.id)}）が body.id（${String(body.id)}）と違います`);
  const usable = LABELS.slice(0, choices.length) as readonly string[];
  const answer = Array.isArray(key.answer) ? key.answer : [];
  if (!Array.isArray(key.answer) || answer.length !== body.answerCount) errors.push(`key.answer の数（${answer.length}）が body.answerCount（${String(body.answerCount)}）と違います`);
  if (answer.some((a) => !usable.includes(a))) errors.push(`key.answer に選択肢の範囲（${usable.join("・")}）の外の記号があります：${answer.join("・")}`);
  if (new Set(answer).size !== answer.length) errors.push("key.answer に同じ記号が2回あります");
  if (!isText(key.explanation)) errors.push("key.explanation（解説の文）が空です");
  if (key.expl === undefined) errors.push("key.expl（読みやすい形の解説）がありません");
  // 試験の ID も渡し、図（figure）の src がこの試験のフォルダ（/figures/<試験ID>/）かも見る。
  // 画像のファイルが本当にあるかは、ファイルを読むので、ここではなく scripts/check-content.ts で見る（content.ts の missingFigureFiles）
  else errors.push(...checkExpl(key.expl, spec.codeLangs, spec.id).map((e) => `key.${e}`));
  // すべての選択肢について「なぜ正しい・なぜ誤り」を書く（5-4 の8。傾向メモの解説の形）
  const notes = Array.isArray(key.choiceNotes) ? key.choiceNotes : [];
  const noted = notes.map((n) => (Array.isArray(n) ? n[0] : undefined));
  const missing = usable.filter((l) => !noted.includes(l as (typeof LABELS)[number]));
  if (missing.length > 0) errors.push(`key.choiceNotes に選択肢 ${missing.join("・")} の解説がありません`);
  if (notes.some((n) => !Array.isArray(n) || n.length !== 2 || !isText(n[1]))) errors.push("key.choiceNotes は [記号, 解説の文] の並びにしてください");
  if (noted.length !== new Set(noted).size || noted.some((l) => !usable.includes(String(l)))) errors.push("key.choiceNotes の記号が重なっているか、選択肢の範囲の外です");

  // ---- シラバスの中項目（G検定。./gk-syllabus.ts）・出題範囲の節（Python 3 実践試験。./pyj-syllabus.ts）----
  const isGk = spec.id === "gk";
  const isPyj = spec.id === "pyj";
  // AWS の試験ではない（サービスの名前の一覧を使わない）試験
  const notAws = isGk || isPyj;
  if (isGk) {
    const item = findGkSyllabusItem(key.syllabus);
    if (key.syllabus === undefined) errors.push("key.syllabus（シラバスの中項目の ID。gk-5-3 の形）がありません");
    else if (!item) errors.push(`key.syllabus がシラバスの中項目の ID ではありません（docs/research/g-kentei/syllabus.md）：${String(key.syllabus)}`);
    else if (item.domain !== body.domain) errors.push(`key.syllabus（${item.id} ${item.name}）が body.domain（${String(body.domain)}）の中項目ではありません`);
  } else if (isPyj) {
    const item = findPyjSyllabusItem(key.syllabus);
    if (key.syllabus === undefined) errors.push("key.syllabus（出題範囲の節の ID。pyj-3.4 の形）がありません");
    else if (!item) errors.push(`key.syllabus が出題範囲の節の ID ではありません（「除く」の節・出題のない章を含む。docs/research/python-jissen/syllabus.md）：${String(key.syllabus)}`);
    else if (item.domain !== body.domain) errors.push(`key.syllabus（${item.id} ${item.name}）が body.domain（${String(body.domain)}）の節ではありません（7章から後は分野の番号と章の番号がずれます）`);
  } else if (key.syllabus !== undefined) {
    errors.push("key.syllabus は G検定・Python 3 実践試験の問題だけに書きます");
  }

  // ---- Python のコードの実行の照合（Python 3 実践試験だけ。types.ts の PythonRun）----
  if (isPyj) {
    const hasCode = body.code !== undefined || body.codeChoices === true;
    const runs = Array.isArray(key.run) ? key.run : undefined;
    if (key.run !== undefined && !runs) errors.push("key.run は [{ code, stdout か error }] の並びにしてください");
    if (key.noRun !== undefined && !isText(key.noRun)) errors.push("key.noRun（実行できない理由）が空です");
    if (runs && key.noRun !== undefined) errors.push("key.run と key.noRun は，どちらか一方だけ書いてください");
    if (hasCode && !runs?.length && key.noRun === undefined) errors.push("コードのある問題には，key.run（Python 3.14 で実行して照合するコード）か key.noRun（実行できない理由）を書いてください");
    (runs ?? []).forEach((r, i) => {
      const at = `key.run[${i}]`;
      if (r === null || typeof r !== "object") return void errors.push(`${at} は { code, stdout か error } の形にしてください`);
      const extraRun = Object.keys(r).filter((k) => !["label", "code", "stdout", "error"].includes(k));
      if (extraRun.length > 0) errors.push(`${at} に使えない項目があります：${extraRun.join("・")}`);
      if (!isText(r.code)) errors.push(`${at}.code（実行するコード）が空です`);
      if ((r.stdout === undefined) === (r.error === undefined)) errors.push(`${at} は stdout（期待する出力）か error（期待する例外の名前）の，どちらか1つを書いてください`);
      if (r.stdout !== undefined && typeof r.stdout !== "string") errors.push(`${at}.stdout は文字にしてください`);
      if (r.error !== undefined && (typeof r.error !== "string" || !PYTHON_ERROR_NAME.test(r.error))) errors.push(`${at}.error は例外の名前（TypeError など）にしてください：${String(r.error)}`);
      if (r.label !== undefined && !usable.includes(r.label)) errors.push(`${at}.label が選択肢の範囲（${usable.join("・")}）の外です：${String(r.label)}`);
    });
  } else if (key.run !== undefined || key.noRun !== undefined) {
    errors.push("key.run・key.noRun は Python 3 実践試験の問題だけに書きます");
  }
  // 太字の印 ** と，Python の ** （**kwargs・べき乗）がぶつからないか（Python 3 実践試験だけ）。
  // 画面の splitBold は **…** を太字にするだけで，\* やバッククォートの中を特別に扱わない。
  // そのため Python の ** を解説に書くと，太字がずれたり \ がそのまま出たりする（PY-3 の校閲で 5問見つかった。2026-12-15）
  if (isPyj) for (const t of stringsIn(key.expl)) warnings.push(...boldProblems(t).map((p) => `key.expl：${p}：${t.slice(0, 40)}…`));

  // ---- 事実を確かめた記録（5-1。数値・提供状況・既定の動きは作るたびに公式で確かめる）----
  const fc = key.factCheck;
  // G検定の技術の分野（1〜8）は、人名・年・数値などを使ったときだけ書く（書いたら、下で同じように確かめる）
  // Python 3 実践試験は全問に書く（中身を主教材ではなく公式ドキュメントから作ったことを残すため）
  const factCheckRequired = !isGk || GK_FACT_CHECK_DOMAINS.includes(body.domain);
  if (!fc) {
    if (isPyj) errors.push("key.factCheck（確かめた日と，Python の公式ドキュメント・PEP の URL）がありません（全問に書く）");
    else if (factCheckRequired) errors.push(isGk ? "key.factCheck（確かめた日と，法令・所管の省庁などの一次資料の URL）がありません（分野9・10は必ず書く）" : "key.factCheck（確かめた日と公式の URL）がありません");
  } else {
    if (!isDate(fc.checkedOn)) errors.push(`key.factCheck.checkedOn は YYYY-MM-DD の日付にしてください：${String(fc.checkedOn)}`);
    else if (fc.checkedOn > today) errors.push(`key.factCheck.checkedOn が未来の日付です：${fc.checkedOn}`);
    else if (daysBetween(fc.checkedOn, today) > FACT_CHECK_MAX_AGE_DAYS) warnings.push(`事実の確認が ${daysBetween(fc.checkedOn, today)} 日前です。公式で確かめ直してください`);
    const sources = Array.isArray(fc.sources) ? fc.sources : [];
    if (sources.length === 0) errors.push("key.factCheck.sources に公式の文書の URL を1つ以上書いてください");
    for (const s of sources) {
      if (isPyj) {
        if (typeof s !== "string" || !PYJ_SOURCE_HOSTS.test(s)) errors.push(`key.factCheck.sources は Python の公式ドキュメント・PEP・pip / uv / Ruff の公式の文書・試験のページ（https）だけにしてください：${String(s)}`);
      } else if (isGk) {
        if (typeof s !== "string" || !GK_SOURCE_HOSTS.test(s)) errors.push(`key.factCheck.sources は一次資料（e-Gov・省庁などの公の機関・JDLA・原論文。https）だけにしてください：${String(s)}`);
      } else if (typeof s !== "string" || !(OFFICIAL_HOSTS.test(s) || (spec.id === "dva" && DVA_EXTRA_HOSTS.test(s))))
        errors.push(`key.factCheck.sources は AWS の公式の文書（https。DVA は Kiro の公式の文書も可）だけにしてください：${String(s)}`);
    }
  }

  // ---- サービスの名前（./services.ts）。G検定・Python 3 実践試験は AWS の試験ではないので見ない ----
  const questionText = [body.question, body.code?.text ?? ""].join("\n");
  const bodyText = [questionText, ...choices].join("\n");
  if (!notAws) for (const h of findLifecycle(bodyText, ["never"])) errors.push(`出題しないサービス「${h.name}」が問題文か選択肢にあります（${h.detail}。2-8）`);
  for (const label of notAws ? [] : answer) {
    const text = choices[(LABELS as readonly string[]).indexOf(label)];
    if (typeof text !== "string") continue;
    for (const h of findLifecycle(text, ["notAnswer"])) errors.push(`正解 ${label} に、正解にしないサービス「${h.name}」があります（${h.detail}。2-8）`);
    for (const h of findLifecycle(text, ["confirm"])) warnings.push(`正解 ${label} に「${h.name}」があります（${h.detail}）。factCheck に確かめた URL を残してください`);
    for (const h of findOutOfScope(spec.id, text)) errors.push(`正解 ${label} に、範囲外のサービス「${h.name}」があります（2-4・2-6・2-7）`);
  }
  if (!notAws) for (const h of findOutOfScope(spec.id, questionText)) warnings.push(`問題文に範囲外のサービス「${h.name}」があります。範囲内の知識だけで解けるか確かめてください`);

  // ---- 書き方の目安（警告）----
  if (isText(body.question) && body.question.length > limits.question) {
    warnings.push(`問題文が ${body.question.length} 字あります（目安は ${limits.question} 字まで）`);
  }
  if (body.applied === true && isText(body.question) && body.question.length < APPLIED_LENGTH_LIMITS.questionMin) {
    warnings.push(`応用問題の問題文が ${body.question.length} 字しかありません（目安は ${APPLIED_LENGTH_LIMITS.questionMin} 字から）`);
  }
  choices.forEach((c, i) => {
    if (isText(c) && c.length > limits.choice) warnings.push(`選択肢 ${LABELS[i]} が ${c.length} 字あります（目安は ${limits.choice} 字まで）`);
  });
  // 正解だけが長いと、読まずに当てられてしまう（SAA 第11節「長さをそろえる」）
  if (answer.length === 1 && choices.length >= 4) {
    const idx = (LABELS as readonly string[]).indexOf(answer[0]);
    const others = choices.filter((_, i) => i !== idx).map((c) => c.length);
    const longestOther = Math.max(...others);
    if (choices[idx] && choices[idx].length > longestOther * 1.3 && choices[idx].length - longestOther >= 10) {
      warnings.push(`正解 ${answer[0]} だけが目立って長いです（${choices[idx].length} 字。ほかは最長 ${longestOther} 字）`);
    }
  }
  if (body.code && typeof body.code.text === "string") {
    const lines = body.code.text.split("\n").length;
    if (lines > CODE_SOFT_MAX_LINES) warnings.push(`コードが ${lines} 行あります（目安は15行前後）`);
  }
  // 句読点：問題文・解説は「，」「。」（CLAUDE.md の文章の書き方。IPA の試験問題に合わせる）
  const bodyComma = [body.question ?? "", ...choices].some((t) => typeof t === "string" && t.includes("、"));
  if (bodyComma) errors.push("問題文か選択肢に「、」があります（問題文・解説は「，」を使う）");
  if (JSON.stringify([key.explanation, key.expl, key.choiceNotes]).includes("、")) warnings.push("解説に「、」があります（「，」を使う）");
  // 読み取りの問題（コードのかたまりを読む）は「どれが正しいか」を問うので、制約の言葉がなくてよい
  if (spec.id === "saa" && body.level === "advanced" && body.code === undefined && isText(body.question) && !SAA_CONSTRAINT_WORDS.test(body.question)) {
    warnings.push("問題文に「最優先の制約」（最もコスト効率よく・運用の手間を最小に・ダウンタイムなし など）が見当たりません");
  }

  return { errors, warnings };
}

/** 数の表の1つの問題分（集計に使う項目だけ） */
export type TallyItem = { domain: number; level: string; status: string };

/**
 * 分野×難易度の数の表を、文字の表（Markdown の形）にする。
 * 計画の配分（13-aws-clf-saa.md 5-2・5-3）と比べ、足りない分野・難易度から作るために出す。
 *
 * @param spec 試験の設定（分野の名前と配点）
 * @param items 問題の分野・難易度・状態
 * @returns 表の行の並び
 */
export function tallyTable(spec: ExamSpec, items: readonly TallyItem[]): string[] {
  const lines = ["| 分野 | 配点 | basic | advanced | 計 | うち reviewed 以上 |", "| --- | --- | --- | --- | --- | --- |"];
  for (const d of spec.domains) {
    const inDomain = items.filter((q) => q.domain === d.id);
    const basic = inDomain.filter((q) => q.level === "basic").length;
    const advanced = inDomain.filter((q) => q.level === "advanced").length;
    const done = inDomain.filter((q) => q.status === "reviewed" || q.status === "published").length;
    lines.push(`| ${d.id} ${d.name} | ${d.weight}% | ${basic} | ${advanced} | ${inDomain.length} | ${done} |`);
  }
  const total = items.length;
  const basic = items.filter((q) => q.level === "basic").length;
  const pct = (n: number) => (total === 0 ? "-" : `${Math.round((n / total) * 100)}%`);
  lines.push(`| 計 | 100% | ${basic}（${pct(basic)}） | ${total - basic}（${pct(total - basic)}） | ${total} | ${items.filter((q) => q.status !== "draft").length} |`);
  lines.push(`（難易度の目安：basic ${spec.levelMix.basic}%・advanced ${spec.levelMix.advanced}%）`);
  return lines;
}
