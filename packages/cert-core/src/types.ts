/*
  ================================================================
  AWS 認定（CLF・SAA）の問題の型
  ================================================================
  形は AWS AI（packages/aif-core/src/types.ts）と同じく、1問を2つのファイルに分けます
  （docs/spec/13-aws-clf-saa.md 5-1。置き場所は apps/clf/content/questions/body/clf-0001.json・key/clf-0001.json の予定）。

    body … 問題文・コードのかたまり・選択肢・正解の数。画面（ブラウザ）に送ってよい部分
    key  … 正解・解説・事実を確かめた記録。サーバーだけが読み、提出のあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。

  ■ AWS AI との違い
    - exam が "clf" | "saa"（試験の設定 exam-spec.ts と対応）。分野の番号は試験ごとに 1〜4
    - body に code（コードのかたまり）を持てる（開発者の決定 Q9。SAA の JSON のポリシー・CloudFormation の一部）
    - key に factCheck（数値・提供状況を公式の文書で確かめた日と URL）を持てる（5-1・5-4 の6）
  ■ 情報処理安全確保支援士（SC。2026-12-05 に足した）
    SC の問題のファイルは別の形（packages/sc-content の形。apps/sc/content）ですが、回を組むときに
    sc-format.ts がこの形（QuestionBody・QuestionKey）に直します。そのため、採点・回の組み方・画面は AWS 認定と同じものを使えます。
    SC のために足したのは、記号「ア〜エ」（KANA_LABELS）・問題文の表とコード（blocks）・過去問の出典（source）です。
  ※ 問題の置き場所とファイルの形の細かい決まりは、問題を作る準備（AWS-1）で決めている最中です。
    この型は cert-core に置き、AWS-1 で項目が増えたら、ここに足します。
*/

import type { DomainId, ExamId, Level } from "./exam-spec";
import type { CertExplBlock } from "./explanation";

/** 選択肢の記号（本番の AWS の試験と同じ A〜E。choices の並び順）。AWS 認定（CLF・SAA・AIB）の記号 */
export const LABELS = ["A", "B", "C", "D", "E"] as const;

/**
 * 選択肢の記号（IPA の試験と同じ「ア イ ウ エ オ カ キ ク」。2026-12-05 に情報処理安全確保支援士〈SC〉のために足した）。
 * どの試験がどちらの記号を使うかは、試験の設定（exam-spec.ts の ExamSpec の labels）で決めます。
 * 採点・保存する答えも、この記号のまま扱います（["ウ"] の形。docs/spec/15-sc.md 5-4）。
 */
export const KANA_LABELS = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク"] as const;

/**
 * 選択肢の記号の型（"A"〜"E" か "ア"〜"ク"）。
 * 1つの試験の中で使ってよい記号は、試験の設定の labels だけです（採点の sanitizeSelection がそれ以外を捨てる）。
 */
export type Label = (typeof LABELS)[number] | (typeof KANA_LABELS)[number];

/** 問題の状態（draft ＝ 下書き、reviewed ＝ 確認済み、published ＝ 公開済み） */
export type QuestionStatus = "draft" | "reviewed" | "published";

/** 回に入れてよい（＝本番に出してよい）状態。CLAUDE.md のルール6 */
export const USABLE_STATUSES: readonly QuestionStatus[] = ["reviewed", "published"];

/** コードのかたまりの言語（等幅で出すだけで、色分けはしない）。AWS 認定（CLF・SAA・AIB）で使ってよい言語 */
export const CODE_LANGS = ["json", "yaml", "text"] as const;

/**
 * 情報処理安全確保支援士（SC）の問題・解説で使ってよい言語（packages/sc-content の SC_CODE_LANGS と同じ並び）。
 * SC は、プログラム（Java・JavaScript）・設定・ログを読ませる問題があるので、AWS より多い（docs/spec/15-sc.md 5-4）。
 * どの試験がどの言語を使えるかは、試験の設定（exam-spec.ts の codeLangs）で決めます。
 */
export const SC_CODE_LANGS = ["text", "html", "javascript", "java", "python", "sql", "json", "yaml", "http", "log", "config"] as const;

/** コードの言語の型（すべての試験の言語を合わせたもの。試験ごとの決まりは checkCode の langs で確かめる） */
export type CodeLang = (typeof CODE_LANGS)[number] | (typeof SC_CODE_LANGS)[number];

/**
 * コードのかたまり（問題文と選択肢の間に、等幅・折り返さない形で出す。13-aws-clf-saa.md 5-5）。
 * 画面は React で文字として書き出し、HTML として流し込まない（CLAUDE.md のルール7の考え方）。
 * 正解ではないので、ブラウザに送ってよい。
 */
export type CodeBlock = {
  lang: CodeLang;
  text: string;
  /** かたまりの上に出す説明（例：「S3 バケットのバケットポリシー」） */
  caption?: string;
};

/** コードのかたまりの行の数の上限（傾向メモ：読み取りの資料は15行前後まで。長すぎるとスマホで読めないので余裕をみて） */
export const CODE_MAX_LINES = 40;

/**
 * 問題文と選択肢の間に置く部品（段落・小見出し・箇条書き・表・コード）。2026-12-05 に SC のために足した。
 * SC の問題（packages/sc-content の Block）と同じ形です。解説の部品（explanation.ts）と形がそろっているので、
 * 画面では解説と同じ部品（cert-ui の ExplanationView の QuestionBlocksView）で描きます。
 * 問題文の一部で正解ではないので、ブラウザに送ってよいものです。
 */
export type QuestionBlock =
  | { t: "p" | "h"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "table"; head: string[]; rows: string[][]; caption?: string }
  | ({ t: "code" } & CodeBlock);

/** 問題文の表の列の数の範囲（SC の事例の表は 2〜8列。packages/sc-content の TABLE_COLS と同じ） */
export const QUESTION_TABLE_COLS = { min: 2, max: 8 } as const;

/**
 * 過去問の出典（IPA の過去問を出すときに、問題の上に必ず出す文。IPA の利用条件。docs/spec/15-sc.md 5-4）。
 * 2026-12-05 の時点では、過去問はまだ入れていません。あとで入れたときに、そのまま画面に出せるよう、型だけ通しておきます。
 */
export type PastSource = {
  /** 出典の文（例「令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問1」） */
  label: string;
  /** 改変したときだけ、その内容（IPA の条件で、改変したらその旨を書く） */
  modified?: string;
};

/** 問題文のファイル（body）の中身 */
export type QuestionBody = {
  id: string; //            clf-0001 の形
  exam: ExamId;
  domain: DomainId;
  topic: string; //         テーマ（画面に出す短い題）
  level: Level;
  status: QuestionStatus;
  question: string;
  /**
   * 応用問題の印（2026-12-09。docs/spec/16-aws-aib.md 6章）。true なら、本番に近い長文の事例問題。
   * ふつうの回（模擬試験・分野別の練習）には入れず、「応用問題」の回（sets.ts の applied）だけに入れる。
   * ふつうの問題には、この項目を書かない。
   */
  applied?: true;
  code?: CodeBlock;
  /** 問題文と選択肢の間の部品（SC の表・コード。ある問題だけ） */
  blocks?: QuestionBlock[];
  /** 過去問の出典（過去問だけ。問題の上に出す） */
  source?: PastSource;
  choices: string[]; //     択一は4つ（A〜D・ア〜エ）、複数選択は5つ（A〜E）
  answerCount: number; //   正解の数。2なら「（2つ選択）」と出す（本番でも出る情報なので、画面に送ってよい）
  /**
   * 選択肢がコードの印（2026-12-15。Python 3 実践試験。docs/research/python-jissen/syllabus.md の「例題の形」）。
   * true なら、選択肢を等幅の文字で出す（画面の対応は 22-python-jissen.md の PY-4）。選択肢は1行のコードにする。
   * ふつうの問題には、この項目を書かない。
   */
  codeChoices?: true;
};

/**
 * Python のコードを実際に動かして、問題・解説に書いた出力が正しいかを確かめるための記録（Python 3 実践試験だけ。2026-12-15）。
 * key に置き、画面には送りません。packages/cert-content/scripts/run-python.ts が Python 3.14 で code を実行し、
 * 標準出力が stdout と同じか、または error の名前の例外で止まるかを照合します（22-python-jissen.md 3-5）。
 */
export type PythonRun = {
  /** どの選択肢のためのコードか（空欄を埋めた形など。問題文のコードそのものなら書かない） */
  label?: Label;
  /** 実行するコード（自作のものだけ。ネットにつなぐコードは書かない） */
  code: string;
  /** 期待する標準出力（最後の改行は比べない）。error と、どちらか1つを書く */
  stdout?: string;
  /** 期待する例外の名前（例 "TypeError"）。stdout と、どちらか1つを書く */
  error?: string;
};

/** 事実を確かめた記録（数値・提供状況・既定の動きを問題や解説に使ったら必ず書く） */
export type FactCheck = {
  checkedOn: string; //   確かめた日（YYYY-MM-DD）
  sources: string[]; //   確かめた公式の文書の URL
};

/** 正解・解説のファイル（key）のうち、このアプリが使う部分 */
export type QuestionKey = {
  id: string;
  answer: Label[];
  explanation: string;
  /** 読みやすい形の解説（見出し・箇条書き・表・図・コードの部品の並び。./explanation.ts） */
  expl?: CertExplBlock[];
  choiceNotes?: [Label, string][]; // 選択肢ごとの解説
  /** よく似た問題の ID（同じ回に一緒に入れないために使う。AWS AI と同じ） */
  overlapWith?: string[];
  /** 出題から外す印と理由（提供状況が変わって正解が古くなった問題など） */
  exclude?: { reason: string };
  factCheck?: FactCheck;
  /**
   * シラバスの中項目の ID（G検定だけ。2026-12-12。"gk-5-3" ＝ 大項目5の3つめの中項目。docs/research/g-kentei/syllabus.md）。
   * 問題がシラバスの範囲の中にあることと、どの中項目の問題が足りないかを数えるために書く（21-g-kentei.md 3-2）。
   * 作業の記録なので key に置き、画面には送らない。
   */
  syllabus?: string;
  /**
   * Python のコードの実行の照合（Python 3 実践試験だけ。上の PythonRun）。
   * 問題文か選択肢にコードがある問題は、run か noRun のどちらかを必ず書く（形式チェック）。
   */
  run?: PythonRun[];
  /** 実行して確かめられない理由（ネットにつなぐ urllib.request の問題など）。この問題は公式ドキュメントだけで確かめる */
  noRun?: string;
};

/**
 * 画面に送る問題（body から、画面に要らない項目〈状態・難易度〉を除いたもの）。
 * サーバーから返す値は、画面が必要なものだけにする。
 */
export type PublicQuestion = Pick<QuestionBody, "id" | "domain" | "topic" | "question" | "code" | "blocks" | "source" | "choices" | "answerCount" | "codeChoices">;

/**
 * コードのかたまりが決まりどおりかを確かめる（回を組むときと形式チェックで使う）。
 * 崩れたもの（読めない JSON・長すぎるもの）が本番の画面に出ないよう、ファイルを作る時点で止めるため。
 *
 * @param code body の code（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param langs 使ってよい言語（試験の設定の codeLangs。省略すると AWS 認定の言語 CODE_LANGS）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkCode(code: unknown, langs: readonly string[] = CODE_LANGS): string[] {
  if (code === null || typeof code !== "object" || Array.isArray(code)) return ["code は { lang, text } の形にしてください"];
  const c = code as Record<string, unknown>;
  const errors: string[] = [];
  const extra = Object.keys(c).filter((k) => !["lang", "text", "caption"].includes(k));
  if (extra.length > 0) errors.push(`code：使えない項目 ${extra.join("・")}`);
  if (!(langs as readonly unknown[]).includes(c.lang)) errors.push(`code：lang は ${langs.join("・")} のどれかにしてください`);
  if (typeof c.text !== "string" || c.text.trim() === "") {
    errors.push("code：text が空です");
    return errors;
  }
  const lines = c.text.split("\n").length;
  if (lines > CODE_MAX_LINES) errors.push(`code：${lines} 行あります（${CODE_MAX_LINES} 行まで）`);
  if (c.lang === "json") {
    try {
      JSON.parse(c.text);
    } catch {
      errors.push("code：JSON として読めません");
    }
  }
  if (c.caption !== undefined && (typeof c.caption !== "string" || c.caption.trim() === "")) errors.push("code：caption が空です");
  return errors;
}

/**
 * 問題文と選択肢の間の部品（blocks）が決まりどおりかを確かめる（回を組むときに使う。SC）。
 * 細かい作り方の決まり（文の長さ・句読点など）は packages/sc-content の形式チェックが見ます。
 * ここで止めるのは「画面に出すと崩れるもの」（知らない部品・列の数の合わない表・読めないコード）だけです。
 *
 * @param blocks body の blocks（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param langs コードに使ってよい言語（試験の設定の codeLangs）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkQuestionBlocks(blocks: unknown, langs: readonly string[]): string[] {
  if (!Array.isArray(blocks) || blocks.length === 0) return ["blocks は1つ以上の部品の並びにしてください"];
  const errors: string[] = [];
  const isText = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
  blocks.forEach((raw: unknown, i) => {
    const at = `blocks[${i}]`;
    const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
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
        if (head.length < QUESTION_TABLE_COLS.min || head.length > QUESTION_TABLE_COLS.max || !head.every(isText)) {
          errors.push(`${at}：head は ${QUESTION_TABLE_COLS.min}〜${QUESTION_TABLE_COLS.max} 列の見出しにしてください`);
        }
        const rows = Array.isArray(b.rows) ? b.rows : [];
        if (rows.length === 0) errors.push(`${at}：rows がありません`);
        rows.forEach((r: unknown, j) => {
          if (!Array.isArray(r) || r.length !== head.length || !r.every((c) => typeof c === "string")) errors.push(`${at}：rows[${j}] の列の数が見出しと違います`);
        });
        break;
      }
      case "code": {
        const { t: _t, ...code } = b;
        errors.push(...checkCode(code, langs).map((e) => `${at}（code）：${e.replace(/^code：/, "")}`));
        break;
      }
      default:
        errors.push(`${at}：知らない部品です（p・h・ul・table・code のどれか）`);
    }
  });
  return errors;
}
