/*
  ================================================================
  AWS AI プラクティショナーの「読みやすい解説」の形と、その確認（2026-11-29）
  ================================================================
  それまでの解説（key の explanation）は、1問につき1つの長い文章でした。
  読みやすくするため、解説を「部品（ブロック）」の並びで書けるようにします（key の expl）。

    p      … ふつうの段落
    h      … 小見出し（「なぜ B が正解か」「ほかの選択肢」など）
    ul     … 箇条書き
    table  … 表（選択肢の比べ方、サービスの違いなど）
    point  … 覚えるポイント（色の付いた枠で目立たせる）
    flow   … 流れの図（手順を矢印でつなぐ。例：データ準備 → 学習 → 評価 → デプロイ）
    nest   … 入れ子の図（外側の枠が内側を含む。例：AI ⊃ 機械学習 ⊃ 深層学習）

  ■ 図を SVG（図を文字で書く形式）で持たない理由
    基本情報のアプリは図を SVG の文字列で持ち、画面に HTML として流し込んでいます（dangerouslySetInnerHTML）。
    AWS AI の解説で要る図は「流れ」と「入れ子」がほとんどなので、文字の並びだけを持たせて、
    画面の部品（apps/aif/src/components/ExplanationView.tsx）が四角と矢印を描きます。
    こうすると HTML を流し込む必要がなく、文字は React が安全に書き出してくれます。読み上げソフトでも文字として読めます。

  ■ 文字の飾り
    文の中の **ことば** は太字になります（それ以外の書き方は使えません）。

  ■ 前の形との関係
    expl がない問題は、今までどおり explanation を1つの段落として出します（explBlocksOf）。
    explanation は消さずに残します（検索やシェアなど、文章が1つあると便利な場面のため）。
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

/** 解説の部品1つ */
export type ExplBlock = TextBlock | UlBlock | TableBlock | FlowBlock | NestBlock;

/** 図の数の決まり（多すぎると、スマホの幅で読みにくくなるため） */
export const FLOW_STEPS = { min: 2, max: 6 } as const;
export const NEST_ITEMS = { min: 2, max: 5 } as const;
export const TABLE_COLS = { min: 2, max: 4 } as const;

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
/** 空でない文字の配列かどうか */
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isText);

/**
 * 解説の部品の並びが、決まりどおりかを確かめる（形式チェックと単体テストで使う）。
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
    const allow = (...names: string[]) => {
      const extra = keys.filter((k) => !names.includes(k));
      if (extra.length > 0) errors.push(`${at}：使えない項目 ${extra.join("・")}`);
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
      case "table": {
        allow("t", "head", "rows", "caption");
        const head = b.head;
        if (!isTextList(head) || head.length < TABLE_COLS.min || head.length > TABLE_COLS.max) {
          errors.push(`${at}：head は ${TABLE_COLS.min}〜${TABLE_COLS.max} 個の見出しにしてください`);
          break;
        }
        if (!Array.isArray(b.rows) || b.rows.length === 0) errors.push(`${at}：rows がありません`);
        else
          b.rows.forEach((r: unknown, j) => {
            if (!Array.isArray(r) || r.length !== head.length || !r.every((c) => typeof c === "string"))
              errors.push(`${at}：rows[${j}] の数が見出し（${head.length}）と合いません`);
          });
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        break;
      }
      case "flow":
      case "nest": {
        const field = b.t === "flow" ? "steps" : "items";
        const range = b.t === "flow" ? FLOW_STEPS : NEST_ITEMS;
        allow("t", field, "caption");
        const list = b[field];
        if (!isTextList(list) || list.length < range.min || list.length > range.max)
          errors.push(`${at}：${field} は ${range.min}〜${range.max} 個の文字にしてください`);
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        break;
      }
      default:
        errors.push(`${at}：知らない部品です`);
    }
  });
  return errors;
}

/**
 * 画面に出す解説の部品を返す。expl があればそれを、なければ explanation を1つの段落にして返す。
 *
 * @param key 正解・解説のうち、explanation と expl
 * @returns 解説の部品の並び
 */
export function explBlocksOf(key: { explanation: string; expl?: ExplBlock[] }): ExplBlock[] {
  return key.expl && key.expl.length > 0 ? key.expl : [{ t: "p", text: key.explanation }];
}

/**
 * 文の中の **太字** を、ふつうの部分と太字の部分に分ける（画面の部品が使う）。
 *
 * HTML の文字列を作らずに、部品の並びにして返すのは、React に1つずつ安全に書き出してもらうためです。
 *
 * @param text 文（例："答えは **B** です"）
 * @returns 部分の並び（例：[{text:"答えは ",bold:false},{text:"B",bold:true},{text:" です",bold:false}]）
 */
export function splitBold(text: string): { text: string; bold: boolean }[] {
  // split に () 付きの正規表現を渡すと、区切りの部分も並びに残る。奇数番めが ** で囲まれた部分になる
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);
}

/**
 * 解説の部品の中の文をすべてつなげる（中身の比べ合わせ・検索などに使う）。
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
        return [...b.head, ...b.rows.flat(), b.caption ?? ""];
      case "flow":
        return [...b.steps, b.caption ?? ""];
      case "nest":
        return [...b.items, b.caption ?? ""];
      default:
        return [b.text];
    }
  });
  return parts.join("\n").replaceAll("**", "");
}
