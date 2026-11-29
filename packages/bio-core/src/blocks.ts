/*
  ================================================================
  問題文と解説の「部品（ブロック）」の形と、その確認
  ================================================================
  問題文（リード文・小問の文）も解説も、部品の並びで書きます。AWS AI の解説の部品
  （packages/aif-core/src/explanation.ts：p・h・ul・table・point・flow・nest）と同じ形を土台にし、
  生物の問題で最初の公開に要る3つを足しました（docs/spec/11-biology.md 4-3）。

    p      … ふつうの段落
    h      … 小見出し
    point  … 覚えるポイント（色の付いた枠）
    ul     … 箇条書き
    table  … 表（細胞のつくりの比べ、実験の結果の表など）
    flow   … 流れの図（例：光 → 有機物 → ATP → 生命活動）
    nest   … 入れ子の図（例：個体 ⊃ 器官 ⊃ 組織 ⊃ 細胞）
    figure … 画像の図（授業資料の自作の PNG。代わりの文〈alt〉が必須。記号 a・b… を画像の上に文字で重ねられる）【新】
    graph  … グラフ（数値の並びから、画面の部品が折れ線を描く。軸の名前・単位・目盛り・凡例つき）【新】
    talk   … 会話文（話す人と文の並び。共通テストの会話文の問題）【新】

  cycle（物質の循環など）は BIO-8、cross（交配の表）は「生物」を足すとき（BIO-10）に足します。

  ■ 図を SVG の文字列で持たない理由（aif と同じ）
    SVG・HTML の文字列を画面に流し込む（dangerouslySetInnerHTML）と、データに紛れ込んだ文字が
    そのままページの部品として動いてしまうおそれがあります。ここでは「数値・文字の並び」だけを持たせ、
    画面の部品（apps/bio/src/components/BlockView.tsx）が React で線・四角・文字を描きます。
    React は文字を安全に書き出す（< や > を無害な文字にする）ので、流し込みの危険がありません。読み上げソフトでも読めます。

  ■ 文字の飾り
    文の中の **ことば** は太字になります（それ以外の書き方は使えません）。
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

/**
 * 画像の図に重ねる記号（a・b… など）。x・y は画像の左上からの位置（幅・高さに対する %）。
 * 記号を画像に描き込まず、文字で重ねるのは、同じ図を記号を変えて別の問題に使えるようにするためと、
 * 読み上げソフトでも記号が読めるようにするため（既存の生物アプリの設計。11-biology.md 3-4）。
 */
export type FigureLabel = { text: string; x: number; y: number };
/**
 * 画像の図。src は public/ の中の場所（"/figures/ch1/plant-cell.png" の形）。
 * width・height は画像の本当の大きさ（ピクセル）。画面が縦横の比を保って縮めるため、また読み込みの間に場所を取っておくために使う。
 */
export type FigureBlock = {
  t: "figure";
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  labels?: FigureLabel[];
};

/** グラフの軸（min から max まで、step ごとに目盛り） */
export type GraphAxis = { label: string; unit?: string; min: number; max: number; step: number };
/** グラフの系列（1本の折れ線）。points は [x, y] の並び（x の小さい順） */
export type GraphSeries = { name: string; points: [number, number][] };
/**
 * グラフ（折れ線）。系列は色だけでなく、線の形（実線・破線…）と点の形（●・■…）でも見分けられるように描く。
 * alt はグラフの代わりの文（読み上げソフト用。数値の傾向を文で書く）。
 * fictional ＝ 架空のデータ（問題のために作った数値）なら true。画面に「数値は架空のもの」と出す。
 */
export type GraphBlock = {
  t: "graph";
  x: GraphAxis;
  y: GraphAxis;
  series: GraphSeries[];
  alt: string;
  caption?: string;
  fictional?: boolean;
};

/** 会話文（話す人と文の並び） */
export type TalkBlock = { t: "talk"; lines: { who: string; text: string }[] };

/** 部品1つ */
export type Block =
  | TextBlock
  | UlBlock
  | TableBlock
  | FlowBlock
  | NestBlock
  | FigureBlock
  | GraphBlock
  | TalkBlock;

/** 図・表の数の決まり（多すぎると、スマホの幅で読みにくくなるため） */
export const FLOW_STEPS = { min: 2, max: 6 } as const;
export const NEST_ITEMS = { min: 2, max: 5 } as const;
/** 表の列の数（細胞のつくりの比べ〈5列〉などがあるので、aif の 4 より多くしている） */
export const TABLE_COLS = { min: 2, max: 6 } as const;
/** グラフの系列の数（線の形と点の形で見分けられる数まで） */
export const GRAPH_SERIES = { min: 1, max: 4 } as const;
/** グラフの目盛りの数の上限（細かすぎると読めないため） */
export const GRAPH_MAX_TICKS = 12;
/** 軸の名前（単位を含む）の長さの上限。グラフの幅（SVG の座標で 440）に1行で入る文字数 */
export const GRAPH_LABEL_MAX = 22;
/** 図の src の形（public/figures/ の下の、英小文字・数字・ハイフンの名前の PNG だけ） */
export const FIGURE_SRC = /^\/figures\/[a-z0-9-]+(\/[a-z0-9-]+)*\.png$/;

/** 空でない文字かどうか */
const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
/** 空でない文字の配列かどうか */
const isTextList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isText);
/** ふつうの数（NaN・無限大でない）かどうか */
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * 軸の決まりを確かめる。
 *
 * @param axis 軸（JSON から読んだ値）
 * @param at エラーの文の頭
 * @returns エラーの説明の並び
 */
function checkAxis(axis: unknown, at: string): string[] {
  const a = axis as Record<string, unknown> | undefined;
  if (!a || typeof a !== "object") return [`${at}：軸がありません`];
  const errors: string[] = [];
  if (!isText(a.label)) errors.push(`${at}：label が空です`);
  if (a.unit !== undefined && !isText(a.unit)) errors.push(`${at}：unit が空です`);
  else if (isText(a.label) && `${a.label}（${a.unit ?? ""}）`.length > GRAPH_LABEL_MAX + 2)
    errors.push(`${at}：軸の名前と単位が長すぎます（合わせて ${GRAPH_LABEL_MAX} 文字まで。グラフの幅に入らないため）`);
  if (!isNum(a.min) || !isNum(a.max) || !isNum(a.step) || a.step <= 0 || a.max <= a.min) {
    errors.push(`${at}：min < max、step > 0 の数にしてください`);
  } else if ((a.max - a.min) / a.step > GRAPH_MAX_TICKS) {
    errors.push(`${at}：目盛りが多すぎます（${GRAPH_MAX_TICKS} 個まで）`);
  }
  return errors;
}

/**
 * 部品の並びが決まりどおりかを確かめる（形の確認〈content:check〉と単体テストで使う）。
 *
 * なぜ確かめるか：画面の部品は、この形を前提に描きます。形が崩れたデータ（表の列の数が合わない、
 * グラフの点が軸の外にあるなど）が本番に出ると、表やグラフが崩れたり、何も出なかったりするので、ファイルを作った時点で止めます。
 *
 * @param blocks 部品の並び（JSON から読んだ値なので、型は分からない前提で調べる）
 * @param where エラーの文に付ける場所の名前（例 "lead"・"parts[0].stem"）
 * @returns 決まりに合わないところの説明の並び（空なら問題なし）
 */
export function checkBlocks(blocks: unknown, where = "blocks"): string[] {
  if (!Array.isArray(blocks) || blocks.length === 0) return [`${where} は1つ以上の部品の並びにしてください`];
  const errors: string[] = [];
  blocks.forEach((raw: unknown, i) => {
    const b = (raw ?? {}) as Record<string, unknown>;
    const at = `${where}[${i}]（${String(b.t)}）`;
    const keys = Object.keys(b);
    /** 決まった項目以外が入っていたら知らせる（書きまちがいの項目は、画面が黙って無視してしまうため） */
    const allow = (...names: string[]) => {
      const extra = keys.filter((k) => !names.includes(k));
      if (extra.length > 0) errors.push(`${at}：使えない項目 ${extra.join("・")}`);
    };
    switch (b.t) {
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
      case "figure": {
        allow("t", "src", "alt", "width", "height", "caption", "labels");
        if (typeof b.src !== "string" || !FIGURE_SRC.test(b.src))
          errors.push(`${at}：src は "/figures/…/名前.png"（英小文字・数字・ハイフン）にしてください`);
        // 代わりの文は必須（画像が見えない人・読み上げソフトのため。既存の生物アプリの設計）
        if (!isText(b.alt)) errors.push(`${at}：alt（代わりの文）は必須です`);
        if (!isNum(b.width) || !isNum(b.height) || b.width <= 0 || b.height <= 0)
          errors.push(`${at}：width・height は画像のピクセル数にしてください`);
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        if (b.labels !== undefined) {
          if (!Array.isArray(b.labels) || b.labels.length === 0) errors.push(`${at}：labels が空です`);
          else
            b.labels.forEach((l: Record<string, unknown>, j) => {
              if (!isText(l?.text) || !isNum(l?.x) || !isNum(l?.y) || l.x < 0 || l.x > 100 || l.y < 0 || l.y > 100)
                errors.push(`${at}：labels[${j}] は text と、0〜100 の x・y にしてください`);
            });
        }
        break;
      }
      case "graph": {
        allow("t", "x", "y", "series", "alt", "caption", "fictional");
        errors.push(...checkAxis(b.x, `${at}.x`), ...checkAxis(b.y, `${at}.y`));
        if (!isText(b.alt)) errors.push(`${at}：alt（代わりの文）は必須です`);
        if (b.caption !== undefined && !isText(b.caption)) errors.push(`${at}：caption が空です`);
        if (b.fictional !== undefined && typeof b.fictional !== "boolean") errors.push(`${at}：fictional は true か false です`);
        const series = b.series;
        if (!Array.isArray(series) || series.length < GRAPH_SERIES.min || series.length > GRAPH_SERIES.max) {
          errors.push(`${at}：series は ${GRAPH_SERIES.min}〜${GRAPH_SERIES.max} 本にしてください`);
          break;
        }
        const x = b.x as GraphAxis;
        const y = b.y as GraphAxis;
        series.forEach((s: Record<string, unknown>, j) => {
          if (!isText(s?.name)) errors.push(`${at}：series[${j}] の name が空です`);
          const pts = s?.points;
          if (!Array.isArray(pts) || pts.length < 2) {
            errors.push(`${at}：series[${j}] の points は2つ以上にしてください`);
            return;
          }
          let prevX = -Infinity;
          pts.forEach((p: unknown, k) => {
            if (!Array.isArray(p) || p.length !== 2 || !isNum(p[0]) || !isNum(p[1])) {
              errors.push(`${at}：series[${j}].points[${k}] は [x, y] の数にしてください`);
              return;
            }
            // 軸の外の点は、グラフの枠からはみ出して描かれてしまうので止める
            if (p[0] < x.min || p[0] > x.max || p[1] < y.min || p[1] > y.max)
              errors.push(`${at}：series[${j}].points[${k}] が軸の範囲の外です`);
            if (p[0] <= prevX) errors.push(`${at}：series[${j}].points は x の小さい順にしてください`);
            prevX = p[0];
          });
        });
        break;
      }
      case "talk":
        allow("t", "lines");
        if (!Array.isArray(b.lines) || b.lines.length === 0) errors.push(`${at}：lines がありません`);
        else
          b.lines.forEach((l: Record<string, unknown>, j) => {
            if (!isText(l?.who) || !isText(l?.text)) errors.push(`${at}：lines[${j}] は who と text が要ります`);
          });
        break;
      default:
        errors.push(`${at}：知らない部品です`);
    }
  });
  return errors;
}

/**
 * 文の中の **太字** を、ふつうの部分と太字の部分に分ける（画面の部品が使う。aif-core と同じ）。
 * HTML の文字列を作らずに部品の並びにして返すのは、React に1つずつ安全に書き出してもらうためです。
 *
 * @param text 文（例："答えは **②** です"）
 * @returns 部分の並び
 */
export function splitBold(text: string): { text: string; bold: boolean }[] {
  // split に () 付きの正規表現を渡すと、区切りの部分も並びに残る。奇数番めが ** で囲まれた部分になる
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);
}

/**
 * 部品の中の文をすべてつなげる（中身の比べ合わせ・過去問との似すぎの確認・検索などに使う）。
 *
 * @param blocks 部品の並び
 * @returns 文をつなげたもの（** は外す）
 */
export function blocksPlainText(blocks: readonly Block[]): string {
  const parts = blocks.flatMap((b) => {
    switch (b.t) {
      case "ul":
        return b.items;
      case "table":
        return [...b.head, ...b.rows.flat(), b.caption ?? ""];
      case "flow":
        return [...b.steps, b.caption ?? ""];
      case "nest":
        return [...b.items, b.caption ?? ""];
      case "figure":
        return [b.alt, b.caption ?? ""];
      case "graph":
        return [b.alt, b.caption ?? ""];
      case "talk":
        return b.lines.map((l) => `${l.who}：${l.text}`);
      default:
        return [b.text];
    }
  });
  return parts.join("\n").replaceAll("**", "");
}

/**
 * 部品の並びの中の図（figure）の src を集める（形の確認で、画像のファイルがあるかを調べるため）。
 *
 * @param blocks 部品の並び
 * @returns src の並び
 */
export function figureSources(blocks: readonly Block[]): string[] {
  return blocks.flatMap((b) => (b.t === "figure" ? [b.src] : []));
}
