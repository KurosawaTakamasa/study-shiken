/*
  ================================================================
  情報処理安全確保支援士（SC）の問題1問（body と key）の形式チェック
  ================================================================
  問題をたくさん作るとき（10問ずつのバッチを、いくつも並行して作る）に、決まりに合わない問題が
  混ざらないよう、ファイルを作った時点で機械で止めるための関数です。
  scripts/check-content.ts（npm run content:check -w @study-shiken/sc-content）が全問に使います。

  結果は2種類に分けます。
    errors   … 必ず直すもの。1つでもあれば content:check は失敗（終了コード1）で終わる
    warnings … 目安を超えたもの。直すかどうかは作る担当が判断する（理由があれば残してよい）

  ■ 見ること（docs/spec/15-sc.md 5章）
    形   … ID の形・科目・分野・難易度・状態・選択肢の数（科目A-2 は4つ、科目B は4〜8つ）・正解の数と記号・
           body と key の ID の一致・すべての選択肢の解説・解説の部品・事例の部品（段落・表・コード）
    出典 … 過去問は出典の文（「令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問1」の形）と、
           IPA の PDF と照らし合わせた記録（pastCheck）。自作の問題は出典を持たない（過去問と混ざらないように）
    事実 … 自作の問題は factCheck（確かめた日と一次資料の URL）。出典として認めるのは、IPA・NISC などの官公庁、
           RFC・NIST・W3C など規格を作る団体の公式のページだけ（まとめ記事・問題集・他社の解説サイトは出典にしない）
    書き方 … 句読点（問題文・選択肢・事例は「，」「。」）・長さの目安

  ここで見るのは「形」と「機械で分かること」だけです。内容が正しいか・正解が1つに決まるか・
  過去問に似すぎていないかは、別の文脈で解いて確かめる検証（スキル kamokub-sc-question-verify）で見ます。
*/

import { checkExpl as checkCommonExpl } from "@study-shiken/cert-core/explanation";

import { B_CHOICES, KANA_LABELS, SC_LEVELS, SUBJECT_SPECS, type SubjectSpec } from "./spec";
import { SC_CODE_LANGS, type ScBody, type ScKey } from "./types";

/** 1問を確かめた結果 */
export type CheckResult = { errors: string[]; warnings: string[] };

/** 状態として書いてよい値 */
const STATUSES = ["draft", "reviewed", "published"];

/** ID の形 */
export const ID_PATTERNS = {
  /** 自作の科目A-2 */
  a2: /^sc-a2-\d{4}$/,
  /**
   * 過去問の科目A-2。年度と期の記号は IPA の PDF のファイル名と同じ
   * （h31h ＝ 平成31年度春期、r01a ＝ 令和元年度秋期、r02o ＝ 令和2年度10月、r07a ＝ 令和7年度秋期）
   */
  past: /^sc-(h31h|r\d{2}[aho])-(\d{2})$/,
  /** 科目B */
  b: /^sc-b-\d{4}$/,
} as const;

/** 過去問の出典の文の形（IPA の例「出典：平成31年度 春期 基本情報技術者試験 午前 問1」を SC の午前Ⅱに当てはめた形） */
const PAST_LABEL = /^(平成|令和)(元|\d{1,2})年度 (春期|秋期|10月) 情報処理安全確保支援士試験 午前Ⅱ 問(\d{1,2})$/;

/**
 * 事実の確認の出どころとして認める場所（一次資料だけ）。
 * 官公庁（IPA・NISC・総務省・経産省・個人情報保護委員会・金融庁・デジタル庁・e-Gov の法令）、
 * 暗号の評価（CRYPTREC）、規格・仕様を作る団体（IETF の RFC・NIST・W3C・WHATWG・OWASP・MITRE・FIRST・FIDO・OpenID）、
 * 公的な調整機関（JPCERT/CC・NICT・CISA）。
 */
const OFFICIAL_HOSTS =
  /^https:\/\/([a-z0-9-]+\.)*(ipa\.go\.jp|nisc\.go\.jp|soumu\.go\.jp|meti\.go\.jp|e-gov\.go\.jp|ppc\.go\.jp|fsa\.go\.jp|digital\.go\.jp|cryptrec\.go\.jp|nict\.go\.jp|jpcert\.or\.jp|jisc\.go\.jp|rfc-editor\.org|ietf\.org|nist\.gov|w3\.org|whatwg\.org|owasp\.org|mitre\.org|first\.org|cisa\.gov|fidoalliance\.org|openid\.net|ismap\.go\.jp)\//;

/** 事実の確認がこの日数より古ければ、確かめ直しを促す（ガイドライン・暗号リストは年に何度か改訂されるため） */
export const FACT_CHECK_MAX_AGE_DAYS = 183;

/** 長さの目安（超えたら警告。IPA の過去問の長さを目安にした） */
export const LENGTH_LIMITS = {
  a2Question: 250,
  a2Choice: 100,
  bChoice: 120,
  singlePassage: 1500,
  setPassage: 5000,
  codeLines: 40,
} as const;

/** コードのかたまりの行の上限（これを超えたらエラー。スマホで読めなくなるため） */
export const CODE_MAX_LINES = 60;
/** 表の列の数の範囲（ファイアウォールのルール表などは列が多いので、解説の表〈4列まで〉より広くとる） */
export const TABLE_COLS = { min: 2, max: 8 } as const;

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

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
 * 過去問の ID の年度・期の記号から、IPA の PDF のファイル名を作る（例 r07a → 2025r07a_sc_am2_qs.pdf）。
 * 照らし合わせた記録（pastCheck.pdf）が、ID と同じ回の PDF を指しているかを確かめるのに使う。
 *
 * @param code 年度・期の記号（h31h・r01a・r07a など）
 * @returns PDF のファイル名
 */
export function pastPdfName(code: string): string {
  // 平成31年度と令和元年度は、どちらも西暦2019年（年度の途中で元号が変わった）
  const year = code.startsWith("h31") ? 2019 : 2018 + Number(code.slice(1, 3));
  return `${year}${code}_sc_am2_qs.pdf`;
}

/**
 * 事例・問題文の部品（Block）の並びを確かめる。
 *
 * @param blocks 部品の並び（JSON から読んだ値。型は分からない前提で調べる）
 * @param where エラーの文に付ける場所の名前（例「passage」）
 * @returns エラーと警告
 */
export function checkBlocks(blocks: unknown, where: string): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!Array.isArray(blocks) || blocks.length === 0) return { errors: [`${where} は1つ以上の部品の並びにしてください`], warnings };
  blocks.forEach((raw, i) => {
    const at = `${where}[${i}]`;
    const b = (raw ?? {}) as Record<string, unknown>;
    switch (b.t) {
      case "p":
      case "h":
        if (!isText(b.text)) errors.push(`${at}：text が空です`);
        break;
      case "ul":
        if (!Array.isArray(b.items) || b.items.length === 0 || !b.items.every(isText)) errors.push(`${at}：items は空でない文の並びにしてください`);
        break;
      case "table": {
        const head = Array.isArray(b.head) ? b.head : [];
        if (head.length < TABLE_COLS.min || head.length > TABLE_COLS.max || !head.every(isText)) {
          errors.push(`${at}：head は ${TABLE_COLS.min}〜${TABLE_COLS.max} 列の見出しにしてください`);
        }
        const rows = Array.isArray(b.rows) ? b.rows : [];
        if (rows.length === 0) errors.push(`${at}：rows がありません`);
        rows.forEach((r, j) => {
          // 表のマスは空でもよい（「－」と書く代わりに空のマスにする表もあるため）が、列の数は見出しとそろえる
          if (!Array.isArray(r) || r.length !== head.length || !r.every((c) => typeof c === "string")) {
            errors.push(`${at}：rows[${j}] の列の数が見出しと違います`);
          }
        });
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        break;
      }
      case "code": {
        if (!(SC_CODE_LANGS as readonly unknown[]).includes(b.lang)) errors.push(`${at}：lang は ${SC_CODE_LANGS.join("・")} のどれかにしてください`);
        if (!isText(b.text)) {
          errors.push(`${at}：text が空です`);
          break;
        }
        const lines = b.text.split("\n").length;
        if (lines > CODE_MAX_LINES) errors.push(`${at}：${lines} 行あります（${CODE_MAX_LINES} 行まで）`);
        else if (lines > LENGTH_LIMITS.codeLines) warnings.push(`${at}：コードが ${lines} 行あります（目安は ${LENGTH_LIMITS.codeLines} 行まで）`);
        if (b.lang === "json") {
          try {
            JSON.parse(b.text);
          } catch {
            errors.push(`${at}：JSON として読めません`);
          }
        }
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        break;
      }
      default:
        errors.push(`${at}：知らない部品です（p・h・ul・table・code のどれか）：${String(b.t)}`);
    }
  });
  return { errors, warnings };
}

/**
 * 解説の部品の並び（key の expl）を確かめる。
 *
 * コードの部品は、SC の言語の一覧（問題文と同じ決まり）で checkBlocks を使って確かめます。
 * それ以外の部品は共通の checkExpl に任せますが、コードの部品をそのまま渡すと AWS 用の決まり
 * （json・yaml・text だけ）で調べられてしまうので、そこには「正しい段落」を仮に置いてから渡します。
 * 並びの番号（expl[3] など）がずれないので、エラーの文の番号は、もとの並びの番号と合います。
 *
 * @param expl key の expl（JSON から読んだ値。型は分からない前提で調べる）
 * @returns エラーと警告
 */
export function checkScExpl(expl: unknown): CheckResult {
  if (!Array.isArray(expl) || expl.length === 0) return { errors: ["key.expl は1つ以上の部品の並びにしてください"], warnings: [] };
  const errors: string[] = [];
  const warnings: string[] = [];
  const stand = expl.map((b: unknown, i) => {
    if (b && typeof b === "object" && (b as { t?: unknown }).t === "code") {
      const r = checkBlocks([b], `key.expl[${i}]`);
      errors.push(...r.errors.map((e) => e.replace(`key.expl[${i}][0]`, `key.expl[${i}]`)));
      warnings.push(...r.warnings.map((e) => e.replace(`key.expl[${i}][0]`, `key.expl[${i}]`)));
      return { t: "p", text: "（コード）" };
    }
    return b;
  });
  errors.push(...checkCommonExpl(stand).map((e) => `key.${e}`));
  return { errors, warnings };
}

/** 部品の並びのうち、文の部分（コードを除く）をつなげる（句読点と長さを見るため。コードの中は「、」があってもよい） */
function blockText(blocks: unknown): string {
  if (!Array.isArray(blocks)) return "";
  return blocks
    .map((raw) => {
      const b = (raw ?? {}) as Record<string, unknown>;
      if (b.t === "p" || b.t === "h") return String(b.text ?? "");
      if (b.t === "ul" && Array.isArray(b.items)) return b.items.join("\n");
      if (b.t === "table") return [b.caption ?? "", ...(Array.isArray(b.head) ? b.head : []), ...(Array.isArray(b.rows) ? b.rows.flat() : [])].join("\n");
      // 前提知識の箱・やりとりの図（2026-12-06）も、句読点（「，」「。」）の決まりを確かめる
      if (b.t === "point") return String(b.text ?? "");
      if (b.t === "terms" && Array.isArray(b.items))
        return [String(b.title ?? ""), ...b.items.map((it: { term?: unknown; desc?: unknown }) => `${String(it?.term ?? "")}\n${String(it?.desc ?? "")}`)].join("\n");
      if (b.t === "seq")
        return [...(Array.isArray(b.actors) ? b.actors : []), ...(Array.isArray(b.steps) ? b.steps.map((st: { text?: unknown }) => String(st?.text ?? "")) : []), String(b.caption ?? "")].join("\n");
      if ((b.t === "flow" || b.t === "nest") && Array.isArray(b.steps ?? b.items)) return [...((b.steps ?? b.items) as unknown[]), String(b.caption ?? "")].join("\n");
      return "";
    })
    .join("\n");
}

/**
 * 選択肢と、その正解・解説を確かめる（科目A-2・1問1答・1問3答の設問で共通）。
 *
 * @param choices 選択肢（JSON から読んだ値）
 * @param answer 正解の記号の並び
 * @param notes 選択肢ごとの解説
 * @param want 選択肢の数の範囲
 * @param at エラーの文に付ける場所の名前
 * @returns エラー
 */
function checkChoices(choices: unknown, answer: unknown, notes: unknown, want: { min: number; max: number }, at: string): string[] {
  const errors: string[] = [];
  const list = Array.isArray(choices) ? choices : [];
  if (!Array.isArray(choices) || !list.every(isText)) errors.push(`${at}choices は空でない文の並びにしてください`);
  if (list.length < want.min || list.length > want.max) {
    errors.push(want.min === want.max ? `${at}選択肢は ${want.min} つにしてください：${list.length} つ` : `${at}選択肢は ${want.min}〜${want.max} つにしてください：${list.length} つ`);
  }
  if (new Set(list).size !== list.length) errors.push(`${at}同じ文の選択肢があります`);
  const usable = KANA_LABELS.slice(0, list.length) as readonly string[];
  const ans = Array.isArray(answer) ? answer : [];
  // SC は本番と同じく「1つ選ぶ」だけ（複数選択はない）
  if (ans.length !== 1) errors.push(`${at}正解（answer）は1つにしてください：${ans.length} つ`);
  if (ans.some((a) => !usable.includes(a))) errors.push(`${at}正解に選択肢の範囲（${usable.join("・")}）の外の記号があります：${ans.join("・")}`);
  // すべての選択肢について「なぜ正しい・なぜ誤り」を書く（全問解説はこのサイトの強み）
  const noteList = Array.isArray(notes) ? notes : [];
  const noted = noteList.map((n) => (Array.isArray(n) ? n[0] : undefined));
  if (noteList.some((n) => !Array.isArray(n) || n.length !== 2 || !isText(n[1]))) errors.push(`${at}choiceNotes は [記号, 解説の文] の並びにしてください`);
  const missing = usable.filter((l) => !noted.includes(l));
  if (missing.length > 0) errors.push(`${at}choiceNotes に選択肢 ${missing.join("・")} の解説がありません`);
  if (noted.length !== new Set(noted).size || noted.some((l) => !usable.includes(String(l)))) errors.push(`${at}choiceNotes の記号が重なっているか、選択肢の範囲の外です`);
  return errors;
}

/**
 * 正解の選択肢だけが目立って長くないかを確かめる（警告）。
 * 正解だけが長いと、問題を読まずに長さで当てられてしまうため（sc-b00 の検証での指摘）。
 *
 * @param choices 選択肢
 * @param answer 正解の記号の並び
 * @param at 警告の文に付ける場所の名前
 * @returns 警告（なければ空）
 */
function checkAnswerLength(choices: unknown, answer: unknown, at: string): string[] {
  if (!Array.isArray(choices) || !Array.isArray(answer) || answer.length !== 1) return [];
  const idx = KANA_LABELS.indexOf(answer[0]);
  const lens = choices.map((c) => (typeof c === "string" ? c.length : 0));
  if (idx < 0 || idx >= lens.length) return [];
  const longestOther = Math.max(...lens.filter((_, i) => i !== idx));
  // 3割より長く、かつ10字以上の差があるときだけ（短い選択肢での数字のぶれを拾わないため）
  return lens[idx] > longestOther * 1.3 && lens[idx] - longestOther >= 10
    ? [`${at}正解 ${answer[0]} だけが目立って長いです（${lens[idx]} 字。ほかは最長 ${longestOther} 字）`]
    : [];
}

/**
 * 問題1問の body と key を確かめる。
 *
 * @param bodyRaw 問題文のファイルの中身（JSON から読んだ値。型は分からない前提で調べる）
 * @param keyRaw 正解・解説のファイルの中身
 * @param today 今日の日付（YYYY-MM-DD）。テストで日付を固定できるよう、引数で受け取る
 * @returns エラーと警告の並び
 */
export function checkQuestion(bodyRaw: unknown, keyRaw: unknown, today: string): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const body = (bodyRaw ?? {}) as ScBody & Record<string, unknown>;
  const key = (keyRaw ?? {}) as ScKey & Record<string, unknown>;

  // ---- 試験と科目（ここが分からないと、ほかの決まりが選べない）----
  if (body.exam !== "sc") return { errors: [`body.exam は "sc" にしてください：${String(body.exam)}`], warnings };
  const spec: SubjectSpec | undefined = SUBJECT_SPECS[body.subject as keyof typeof SUBJECT_SPECS];
  if (!spec) return { errors: [`body.subject は "a2" か "b" にしてください（科目A-1 は後回し）：${String(body.subject)}`], warnings };

  // ---- 問題の種類と ID の形 ----
  const id = String(body.id ?? "");
  const pastMatch = ID_PATTERNS.past.exec(id);
  const isPast = pastMatch !== null;
  const kind = body.subject === "a2" ? "a2" : (body as { kind?: unknown }).kind;
  if (body.subject === "a2" && !ID_PATTERNS.a2.test(id) && !isPast) errors.push(`body.id の形が違います（自作は sc-a2-0001、過去問は sc-r07a-01 の形）：${id}`);
  if (body.subject === "b") {
    if (!ID_PATTERNS.b.test(id)) errors.push(`body.id の形が違います（科目B は sc-b-0001 の形）：${id}`);
    if (kind !== "single" && kind !== "set") errors.push(`body.kind は "single"（1問1答）か "set"（1問3答）にしてください：${String(kind)}`);
  }

  // ---- 共通の項目 ----
  if (!spec.domains.some((d) => d.id === body.domain)) errors.push(`body.domain は 1〜${spec.domains.length} にしてください：${String(body.domain)}`);
  if (!(SC_LEVELS as readonly unknown[]).includes(body.level)) errors.push(`body.level は ${SC_LEVELS.join("・")} のどちらかにしてください：${String(body.level)}`);
  if (!STATUSES.includes(String(body.status))) errors.push(`body.status は ${STATUSES.join("・")} のどれかにしてください：${String(body.status)}`);
  if (!isText(body.topic)) errors.push("body.topic（テーマ）が空です");

  // 知らない項目は、正解のヒント（メモなど）がうっかりブラウザに送られるおそれがあるので止める（CLAUDE.md のルール1）
  const known: Record<string, string[]> = {
    a2: ["id", "exam", "subject", "domain", "topic", "level", "status", "question", "blocks", "choices", "source"],
    single: ["id", "exam", "subject", "kind", "domain", "topic", "level", "status", "passage", "question", "choices"],
    set: ["id", "exam", "subject", "kind", "domain", "topic", "level", "status", "passage", "parts"],
  };
  const extra = Object.keys(body).filter((k) => !(known[String(kind)] ?? known.a2).includes(k));
  if (extra.length > 0) errors.push(`body に使えない項目があります：${extra.join("・")}（正解や作り方のメモは key に書く）`);

  // ---- 種類ごとの形 ----
  const texts: string[] = []; // 句読点を見る文（問題文・選択肢・事例。コードは除く）
  if (kind === "a2" || kind === "single") {
    const b = body as { question?: unknown; choices?: unknown };
    if (!isText(b.question)) errors.push("body.question（問題文）が空です");
    else texts.push(b.question);
    const want = kind === "a2" ? { min: 4, max: 4 } : B_CHOICES;
    errors.push(...checkChoices(b.choices, key.answer, key.choiceNotes, want, ""));
    warnings.push(...checkAnswerLength(b.choices, key.answer, ""));
    if (Array.isArray(b.choices)) texts.push(...b.choices.map(String));
    if (key.parts !== undefined) errors.push("key.parts は1問3答だけに書きます（この問題は answer と choiceNotes）");
  }
  if (kind === "a2") {
    const a = body as { question?: unknown; blocks?: unknown; choices?: unknown; source?: unknown };
    if (a.blocks !== undefined) {
      const r = checkBlocks(a.blocks, "body.blocks");
      errors.push(...r.errors);
      warnings.push(...r.warnings);
      texts.push(blockText(a.blocks));
    }
    if (isText(a.question) && a.question.length > LENGTH_LIMITS.a2Question) warnings.push(`問題文が ${a.question.length} 字あります（目安は ${LENGTH_LIMITS.a2Question} 字まで）`);
    if (Array.isArray(a.choices)) {
      a.choices.forEach((c, i) => {
        if (isText(c) && c.length > LENGTH_LIMITS.a2Choice) warnings.push(`選択肢 ${KANA_LABELS[i]} が ${c.length} 字あります（目安は ${LENGTH_LIMITS.a2Choice} 字まで）`);
      });
    }
  }
  if (kind === "single") {
    const s = body as { passage?: unknown; choices?: unknown };
    if (s.passage !== undefined) {
      const r = checkBlocks(s.passage, "body.passage");
      errors.push(...r.errors);
      warnings.push(...r.warnings);
      const t = blockText(s.passage);
      texts.push(t);
      if (t.length > LENGTH_LIMITS.singlePassage) warnings.push(`事例が ${t.length} 字あります（1問1答の目安は ${LENGTH_LIMITS.singlePassage} 字まで）`);
    }
    if (Array.isArray(s.choices)) {
      s.choices.forEach((c, i) => {
        if (isText(c) && c.length > LENGTH_LIMITS.bChoice) warnings.push(`選択肢 ${KANA_LABELS[i]} が ${c.length} 字あります（目安は ${LENGTH_LIMITS.bChoice} 字まで）`);
      });
    }
  }
  if (kind === "set") {
    const s = body as { passage?: unknown; parts?: unknown };
    const r = checkBlocks(s.passage, "body.passage");
    errors.push(...r.errors);
    warnings.push(...r.warnings);
    const t = blockText(s.passage);
    texts.push(t);
    if (t.length > LENGTH_LIMITS.setPassage) warnings.push(`事例が ${t.length} 字あります（1問3答の目安は ${LENGTH_LIMITS.setPassage} 字まで）`);
    const parts = Array.isArray(s.parts) ? s.parts : [];
    // 新制度の科目B は「1問3答（3設問、すべて必須）」（IPA のサンプル問題の注記）
    if (parts.length !== 3) errors.push(`body.parts（設問）は3つにしてください：${parts.length} つ`);
    const keyParts = Array.isArray(key.parts) ? key.parts : [];
    if (keyParts.length !== parts.length) errors.push(`key.parts の数（${keyParts.length}）が設問の数（${parts.length}）と違います`);
    parts.forEach((p, i) => {
      const part = (p ?? {}) as { question?: unknown; choices?: unknown };
      const kp = (keyParts[i] ?? {}) as { answer?: unknown; choiceNotes?: unknown };
      if (!isText(part.question)) errors.push(`設問${i + 1}：question が空です`);
      else texts.push(part.question);
      errors.push(...checkChoices(part.choices, kp.answer, kp.choiceNotes, B_CHOICES, `設問${i + 1}：`));
      warnings.push(...checkAnswerLength(part.choices, kp.answer, `設問${i + 1}：`));
      if (Array.isArray(part.choices)) texts.push(...part.choices.map(String));
    });
    if (key.answer !== undefined || key.choiceNotes !== undefined) errors.push("1問3答の正解と解説は key.parts に設問ごとに書きます（answer・choiceNotes は使わない）");
  }

  // ---- 過去問の出典（IPA の利用条件：出典を明記、改変したらその旨を明記。開発者の決定 Q2）----
  const source = (body as { source?: unknown }).source as { label?: unknown; modified?: unknown } | undefined;
  if (isPast) {
    if (!source) errors.push("過去問には body.source（出典）が必要です（IPA の利用条件）");
    else {
      const m = isText(source.label) ? PAST_LABEL.exec(source.label) : null;
      if (!m) errors.push(`body.source.label は「令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問1」の形にしてください：${String(source.label)}`);
      else if (Number(m[4]) !== Number(pastMatch[2])) errors.push(`出典の問番号（問${m[4]}）が ID の問番号（${pastMatch[2]}）と違います`);
      if (source.modified !== undefined && !isText(source.modified)) errors.push("body.source.modified（改変の内容）が空です");
    }
    const pc = key.pastCheck;
    if (!pc) errors.push("過去問には key.pastCheck（IPA の PDF と照らし合わせた記録）が必要です");
    else {
      const wantPdf = pastPdfName(pastMatch[1]);
      if (pc.pdf !== wantPdf) errors.push(`key.pastCheck.pdf は ID と同じ回の PDF（${wantPdf}）にしてください：${String(pc.pdf)}`);
      if (!isDate(pc.checkedOn) || pc.checkedOn > today) errors.push(`key.pastCheck.checkedOn は今日までの YYYY-MM-DD の日付にしてください：${String(pc.checkedOn)}`);
    }
  } else if (source !== undefined) {
    // 自作の問題に出典を付けると、画面で過去問と見分けがつかなくなるため
    errors.push("自作の問題に body.source（過去問の出典）は付けません");
  }

  // ---- key の共通 ----
  if (key.id !== body.id) errors.push(`key.id（${String(key.id)}）が body.id（${String(body.id)}）と違います`);
  if (!isText(key.explanation)) errors.push("key.explanation（解説の文）が空です");
  if (key.expl === undefined) errors.push("key.expl（読みやすい形の解説）がありません");
  else {
    const r = checkScExpl(key.expl);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }

  // ---- 事実を確かめた記録（自作の問題は必ず。過去問は IPA の正解に従うので、解説で事実を足したときだけ）----
  const fc = key.factCheck;
  if (!fc) {
    if (!isPast) errors.push("key.factCheck（確かめた日と一次資料の URL）がありません");
  } else {
    if (!isDate(fc.checkedOn)) errors.push(`key.factCheck.checkedOn は YYYY-MM-DD の日付にしてください：${String(fc.checkedOn)}`);
    else if (fc.checkedOn > today) errors.push(`key.factCheck.checkedOn が未来の日付です：${fc.checkedOn}`);
    else if (daysBetween(fc.checkedOn, today) > FACT_CHECK_MAX_AGE_DAYS) warnings.push(`事実の確認が ${daysBetween(fc.checkedOn, today)} 日前です。一次資料で確かめ直してください`);
    const sources = Array.isArray(fc.sources) ? fc.sources : [];
    if (sources.length === 0) errors.push("key.factCheck.sources に一次資料の URL を1つ以上書いてください");
    for (const s of sources) {
      if (typeof s !== "string" || !OFFICIAL_HOSTS.test(s)) errors.push(`key.factCheck.sources は一次資料（IPA・官公庁・RFC・NIST など）の https の URL にしてください：${String(s)}`);
    }
  }

  // ---- 句読点：問題文・選択肢・事例は「，」「。」（IPA の試験問題に合わせる。CLAUDE.md の文章の書き方）----
  if (texts.some((t) => t.includes("、"))) errors.push("問題文・選択肢・事例に「、」があります（「，」を使う。コードの中は除く）");
  if (JSON.stringify([key.explanation, key.expl, key.choiceNotes, key.parts]).includes("、")) warnings.push("解説に「、」があります（「，」を使う）");

  return { errors, warnings };
}

/** 数の表の1つの問題分（集計に使う項目だけ） */
export type TallyItem = { id: string; subject: string; domain: number; level: string; status: string };

/**
 * 科目ごとに、分野×（自作・過去問）×難易度の数の表を、文字の表（Markdown の形）にする。
 * 計画の配分（15-sc.md 5-1）と比べ、足りない分野から作るために出す。
 *
 * @param spec 科目の設定
 * @param items 問題の科目・分野・難易度・状態
 * @returns 表の行の並び
 */
export function tallyTable(spec: SubjectSpec, items: readonly TallyItem[]): string[] {
  const mine = items.filter((q) => q.subject === spec.id);
  const lines = [`### ${spec.name}`, "| 分野 | 重み | 自作 basic | 自作 advanced | 過去問 | うち reviewed 以上 |", "| --- | --- | --- | --- | --- | --- |"];
  for (const d of spec.domains) {
    const inDomain = mine.filter((q) => q.domain === d.id);
    const past = inDomain.filter((q) => ID_PATTERNS.past.test(q.id));
    const own = inDomain.filter((q) => !ID_PATTERNS.past.test(q.id));
    const done = inDomain.filter((q) => q.status === "reviewed" || q.status === "published").length;
    lines.push(`| ${d.id} ${d.name} | ${d.weight}% | ${own.filter((q) => q.level === "basic").length} | ${own.filter((q) => q.level === "advanced").length} | ${past.length} | ${done} |`);
  }
  lines.push(`| 計 | 100% |  |  |  | ${mine.length} 問 |`);
  return lines;
}
