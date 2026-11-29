/*
  ================================================================
  共通テスト「情報Ⅰ」の解説の部品の形と、その確認（docs/spec/12-joho1.md 6-4）
  ================================================================
  解説は「部品（ブロック）」の並びで書きます（key の expl）。
  AWS AI のアプリの解説の部品（packages/aif-core/src/explanation.ts）と同じ形を基本にして、情報Ⅰ用の部品を足しました。
  aif-core は AWS AI の採点と一緒に使われているので書き換えず、ここにコピーして広げています（12-joho1.md 6-4）。

    p       … ふつうの段落
    h       … 小見出し（「空欄 ア」「なぜ ② になるか」など）
    ul      … 箇条書き
    table   … 表（2〜4列）
    point   … 覚えるポイント（色の付いた枠で目立たせる）
    flow    … 流れの図（手順を矢印でつなぐ）
    nest    … 入れ子の図（外側の枠が内側を含む）
    ── ここから情報Ⅰで足したもの ──
    program … プログラム（空欄に正解を入れた形。mark の行番号の行に印を付ける）
    trace   … トレース表（プログラムを1行ずつ追ったときの変数の値。2〜8列）
    calc    … 計算の段階（例：画素数 × ビット数 → バイトに直す、を1段ずつ）
    why     … 選択肢ごとの理由（「〜でないもの」を選ぶ問題が多いので、選択肢ごとに正しい・誤りの理由を書く）

  ■ 図を SVG（図を文字で書く形式）で持たない理由
    文字の並びだけを持たせて、画面の部品（apps/joho1/src/components/ExplanationView.tsx）が枠や矢印を描きます。
    HTML を画面に流し込む必要がなく、文字は React が安全に書き出してくれます。読み上げソフトでも文字として読めます。
    グラフ（散布図など）は、データから作る部品をあとの段階（J1-3）で足します。

  ■ 文字の飾り
    文の中の **ことば** は太字、{{ア}} は空欄の枠になります（inline.ts）。
*/

/** 段落・小見出し・覚えるポイント（中身は文1つ） */
export type TextBlock = { t: "p" | "h" | "point"; text: string };
/** 箇条書き */
export type UlBlock = { t: "ul"; items: string[] };
/** 表。rows の1行の数は head の数とそろえる */
export type TableBlock = { t: "table"; head: string[]; rows: string[][]; caption?: string };
/** 流れの図（steps を左から右へ、スマホの幅では上から下へ、矢印でつなぐ） */
export type FlowBlock = { t: "flow"; steps: string[]; caption?: string };
/** 入れ子の図（items[0] がいちばん外側。後ろほど内側） */
export type NestBlock = { t: "nest"; items: string[]; caption?: string };
/** プログラム（mark は印を付ける行の番号。1 から数える） */
export type ProgramExplBlock = { t: "program"; lines: string[]; mark?: number[]; caption?: string };
/** トレース表（head が変数の名前など、rows が1行ずつの値） */
export type TraceBlock = { t: "trace"; head: string[]; rows: string[][]; caption?: string };
/** 計算の段階（上から順に1段ずつ） */
export type CalcBlock = { t: "calc"; steps: string[]; caption?: string };
/** 選択肢ごとの理由（[記号, 理由] の並び。記号は ⓪①… か、空欄の記号） */
export type WhyBlock = { t: "why"; items: [string, string][] };

/** 解説の部品1つ */
export type ExplBlock =
  | TextBlock
  | UlBlock
  | TableBlock
  | FlowBlock
  | NestBlock
  | ProgramExplBlock
  | TraceBlock
  | CalcBlock
  | WhyBlock;

/** 数の決まり（多すぎると、スマホの幅で読みにくくなるため） */
export const FLOW_STEPS = { min: 2, max: 6 } as const;
export const NEST_ITEMS = { min: 2, max: 5 } as const;
export const TABLE_COLS = { min: 2, max: 4 } as const;
export const TRACE_COLS = { min: 2, max: 8 } as const;
export const CALC_STEPS = { min: 1, max: 8 } as const;

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
/** 空でない文字の配列かどうか */
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isText);

/**
 * 表の形（見出しの数・行の数）を確かめる（table と trace で共通）。
 *
 * @param b 部品
 * @param at エラーの文の頭（どの部品か）
 * @param range 列の数の決まり
 * @returns エラーの説明の並び
 */
function checkGrid(b: Record<string, unknown>, at: string, range: { min: number; max: number }): string[] {
  const errors: string[] = [];
  const head = b.head;
  if (!isTextList(head) || head.length < range.min || head.length > range.max) {
    return [`${at}：head は ${range.min}〜${range.max} 個の見出しにしてください`];
  }
  if (!Array.isArray(b.rows) || b.rows.length === 0) errors.push(`${at}：rows がありません`);
  else
    b.rows.forEach((r: unknown, j) => {
      if (!Array.isArray(r) || r.length !== head.length || !r.every((c) => typeof c === "string"))
        errors.push(`${at}：rows[${j}] の数が見出し（${head.length}）と合いません`);
    });
  return errors;
}

/**
 * 解説の部品の並びが、決まりどおりかを確かめる（形式チェック content:check と単体テストで使う）。
 *
 * なぜ確かめるか：画面の部品は、この形を前提に描きます。形が崩れたデータ（表の列の数が合わないなど）が
 * 本番に出ると、表が崩れたり、何も表示されなかったりするので、ファイルを作った時点で止めます。
 *
 * @param expl key の expl（JSON から読んだ値なので、型は分からない前提で調べる）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkExpl(expl: unknown): string[] {
  if (!Array.isArray(expl) || expl.length === 0) return ["expl は1つ以上の部品の並びにしてください"];
  const errors: string[] = [];
  expl.forEach((b: Record<string, unknown>, i) => {
    const at = `expl[${i}]（${String(b?.t)}）`;
    const keys = Object.keys(b ?? {});
    // 決まった項目のほかに、知らない項目が入っていないか（書き間違いに気づくため）
    const allow = (...names: string[]) => {
      const extra = keys.filter((k) => !names.includes(k));
      if (extra.length > 0) errors.push(`${at}：使えない項目 ${extra.join("・")}`);
    };
    const caption = () => {
      if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
    };
    switch (b?.t) {
      case "p":
      case "h":
      case "point":
        allow("t", "text");
        if (!isText(b.text)) errors.push(`${at}：text が空です`);
        break;
      case "ul":
        allow("t", "items");
        if (!isTextList(b.items)) errors.push(`${at}：items は空でない文字の並びにしてください`);
        break;
      case "table":
        allow("t", "head", "rows", "caption");
        errors.push(...checkGrid(b, at, TABLE_COLS));
        caption();
        break;
      case "trace":
        allow("t", "head", "rows", "caption");
        errors.push(...checkGrid(b, at, TRACE_COLS));
        caption();
        break;
      case "flow":
      case "nest":
      case "calc": {
        const field = b.t === "nest" ? "items" : "steps";
        const range = b.t === "flow" ? FLOW_STEPS : b.t === "nest" ? NEST_ITEMS : CALC_STEPS;
        allow("t", field, "caption");
        const list = b[field];
        if (!isTextList(list) || list.length < range.min || list.length > range.max)
          errors.push(`${at}：${field} は ${range.min}〜${range.max} 個の文字にしてください`);
        caption();
        break;
      }
      case "program": {
        allow("t", "lines", "mark", "caption");
        const lines = b.lines;
        // プログラムの行は、空行（""）も使えるので、文字の並びであることだけを確かめる
        if (!Array.isArray(lines) || lines.length === 0 || !lines.every((l) => typeof l === "string")) {
          errors.push(`${at}：lines は文字の並びにしてください`);
          break;
        }
        if (b.mark !== undefined) {
          const ok =
            Array.isArray(b.mark) &&
            b.mark.every((n) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= lines.length);
          if (!ok) errors.push(`${at}：mark は 1〜${lines.length} の行番号の並びにしてください`);
        }
        caption();
        break;
      }
      case "why":
        allow("t", "items");
        if (
          !Array.isArray(b.items) ||
          b.items.length === 0 ||
          !b.items.every((it) => Array.isArray(it) && it.length === 2 && isText(it[0]) && isText(it[1]))
        )
          errors.push(`${at}：items は [記号, 理由] の並びにしてください`);
        break;
      default:
        errors.push(`${at}：知らない部品です`);
    }
  });
  return errors;
}

/**
 * 解説の部品の中の文をすべてつなげる（検索・テストでの比べ合わせなどに使う）。
 *
 * @param expl 解説の部品の並び
 * @returns 文をつなげたもの（** は外す）
 */
export function explPlainText(expl: ExplBlock[]): string {
  const parts = expl.flatMap((b) => {
    switch (b.t) {
      case "ul":
        return b.items;
      case "table":
      case "trace":
        return [...b.head, ...b.rows.flat(), b.caption ?? ""];
      case "flow":
      case "calc":
        return [...b.steps, b.caption ?? ""];
      case "nest":
        return [...b.items, b.caption ?? ""];
      case "program":
        return [...b.lines, b.caption ?? ""];
      case "why":
        return b.items.map(([label, text]) => `${label} ${text}`);
      default:
        return [b.text];
    }
  });
  return parts.join("\n").replaceAll("**", "");
}
