/*
  ================================================================
  表の「列の並べ方」を決める共通のルール（純粋な関数だけ。画面に触らない）
  ================================================================
  2026-12-03 開発者の依頼「表で文字が変に折り返されたり、記号がマスの中央にないので、全ての表の体裁を綺麗にする」。

  ■ 起きていたこと
    解説の表の多くは「選択肢｜判定｜理由」の3列です。表の幅いっぱい（width: 100%）に広げると、
    ブラウザは長い文の入った「理由」の列に幅を多く配ります。その結果、
      ・中身が「A」「×」だけの細い列の見出しが「選択／肢」「判／定」と1文字ずつ折り返される
      ・「A」「×」「〇」がマスの左に寄り、中央にない
    という見た目になっていました。

  ■ このファイルのルール
    表の見出し（head）と行（rows）を見て、列ごとに「短い列（short）」か「文の列（text）」かを決めます。
      短い列 … 見出しが 6字以下で、中のマスがすべて 4字以下の列（「選択肢」「判定」「A」「×」など）。
               → 折り返さない・左右の中央にそろえる・列の幅は中身に合わせて最小にする（残りの幅は文の列へ）
      名前の列 … 見出しもマスもすべて 12字以下の列（「試験コード」「D（VPC フローログ）」のような、行の名前の列）。
               → 折り返さない・左寄せ・幅は中身に合わせて最小。字数がまちまちなので、中央より左にそろえるほうが読みやすい。
                 これがないと、「D（VPC フローロ／グ）」のように、短い言葉が途中で折れる。
                 ただし、長い文の列が1つもない表では、名前の列も文の列として扱う（どの列も折り返さないと、
                 余った幅を受け持つ列がなく、表が横にはみ出しやすいため）
      文の列 … それ以外。これまでどおり左寄せ・上寄せ（長い文は、行の頭がそろっているほうが読みやすいため）
    さらに、マスの中身が記号だけ（〇・×・△・✓・―・数字だけ・選択肢の記号「A」「ア」など）のときは、
    上下も中央にそろえます（隣の文の列が何行にもなったとき、記号だけが上に浮いて見えないように）。

    「字数」は、見た目の幅で数えます（全角1字＝1、半角の英数字＝0.5）。
    また、太字の印（**）・空欄の印（{{a}}）・コードの印（`）は、画面には出ないので数えません。

  ■ 使い方
    Tailwind CSS を使う表（多くのサイト）は、headCellClass・bodyCellClass が返すクラスを th・td に足します。
    CSS Modules を使う表（基本情報の問題文の表など）は、analyzeTable の結果（列ごとの kind）と isSymbolCell を見て、
    自分の CSS のクラスを付けます。

    Tailwind は「ソースの中に、クラスの名前がそのままの形で書かれているか」を探して CSS を作ります。
    そのため、このファイルでは "text-center" などのクラスを、文字をつなげて作らず、そのままの形で書いています
    （各サイトの globals.css が @source で packages/ui/src を読み込んでいる）。
*/

/**
 * 列の種類。
 *   short ＝ 短い列（折り返さない・中央・幅は最小）
 *   label ＝ 名前の列（折り返さない・左寄せ・幅は最小）
 *   text  ＝ 文の列（左寄せ・上寄せ。折り返してよい）
 */
export type ColumnKind = "short" | "label" | "text";

/** 表の並べ方（analyzeTable の結果） */
export interface TableLayout {
  /** 列ごとの種類（見出しの数と同じ長さ） */
  kinds: ColumnKind[];
  /**
   * 文の列が1つでもあるか。
   * すべてが短い列・名前の列の表で「幅を最小に」すると、どの列に余った幅を配るかがあいまいになるので、
   * 文の列があるときだけ、短い列・名前の列の幅を最小にする（headCellClass の w-px）。
   */
  hasText: boolean;
}

/** 短い列とみなす、中のマスの字数の上限（見た目の幅。全角1字＝1） */
export const SHORT_CELL_MAX = 4;
/**
 * 短い列とみなす、見出しの字数の上限。
 * 見出しは「選択肢」「解釈しやすさ」のように中身より少し長いことが多く、折り返さずに出すので、中のマスより少しゆるめる。
 */
export const SHORT_HEAD_MAX = 6;
/**
 * 文の列でも、見出しがこの字数以下なら折り返さない（「理由」「この問題では」など）。
 * これより長い見出し（「S3 Glacier Flexible Retrieval での目安」など）まで折り返さないと、表が横にはみ出すため。
 */
export const NOWRAP_HEAD_MAX = 8;
/** 名前の列とみなす、見出しと中のマスの字数の上限（「D（VPC フローログ）」が 9.5 字。少し余裕を見る） */
export const LABEL_MAX = 12;

/**
 * 画面に出ない印（太字の **、空欄の {{a}} の括弧、コードの `、折り返しの印 ZWSP）を取り除いた文を返す。
 *
 * @param text マスの中身（記法の入った文）
 * @returns 画面に見える文字だけの文（前後の空白も除く）
 */
export function visibleText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/\{\{([^}]*)\}\}/g, "$1")
    .replace(/`/g, "")
    .replace(/​/g, "")
    .trim();
}

/**
 * 文の見た目の幅を数える（全角1字＝1、半角の英数字・記号＝0.5）。
 * 「S3」と「判定」は同じ2文字でも、画面での幅は「判定」のほうが2倍あるため、文字の数ではなく幅で比べる。
 *
 * @param text マスの中身（記法の入った文でよい）
 * @returns 見た目の幅（全角の文字いくつ分か）
 */
export function textWidth(text: string): number {
  let w = 0;
  // for…of で1文字ずつ見る（絵文字などの2つの部品でできた文字も、1文字として数えられる）
  for (const ch of visibleText(text)) {
    const code = ch.codePointAt(0) ?? 0;
    // 0x20〜0x7e ＝ 半角の英数字と記号、0xff61〜0xff9f ＝ 半角カタカナ
    w += (code >= 0x20 && code <= 0x7e) || (code >= 0xff61 && code <= 0xff9f) ? 0.5 : 1;
  }
  return w;
}

/**
 * 記号だけのマスとみなす形。
 *   ・〇×△✓― などの記号、数字（小数点・カンマ・%・正負の符号を含む）だけ
 *   ・選択肢の記号1つ（A〜Z・ア〜ン）、または「A・C」「B, D」のように選択肢の記号を区切りでつないだもの
 */
const SYMBOL_ONLY = /^[〇○◯●◎×✕✗✖△▲▽✓✔―－—–\-+＋.,，、%％0-9０-９\s/／]+$/u;
const CHOICE_LABELS = /^(?:[A-ZＡ-Ｚ]|[ア-ン])(?:\s*[・、,，/／]\s*(?:[A-ZＡ-Ｚ]|[ア-ン]))*$/u;

/**
 * マスの中身が記号だけ（〇・×・数字・選択肢の記号など）か。
 * 記号だけのマスは、上下も中央にそろえる（文の列が何行にもなったとき、記号だけが上に浮いて見えないように）。
 *
 * @param text マスの中身（記法の入った文でよい）
 * @returns 記号だけなら true（空のマスは false）
 */
export function isSymbolCell(text: string): boolean {
  const v = visibleText(text);
  if (v === "") return false;
  return SYMBOL_ONLY.test(v) || CHOICE_LABELS.test(v);
}

/**
 * 表の見出しと行から、列ごとに「短い列」か「文の列」かを決める。
 *
 * @param head 見出し（列の名前）。見出しのない表は空の配列でよい（そのときは行の長さで列の数を決める）
 * @param rows 行（1行＝マスの中身の配列）。行によってマスの数が足りないときは、空のマスとみなす
 * @returns 列ごとの種類と、文の列があるか
 */
export function analyzeTable(head: readonly string[], rows: readonly (readonly string[])[]): TableLayout {
  const cols = Math.max(head.length, ...rows.map((r) => r.length), 0);
  const kinds: ColumnKind[] = [];
  for (let c = 0; c < cols; c++) {
    const headWidth = textWidth(head[c] ?? "");
    // 列の中でいちばん長いマスの字数（Math.max(...配列) ＝ 配列の中の最大の値。行がなければ 0）
    const cellMax = Math.max(0, ...rows.map((r) => textWidth(r[c] ?? "")));
    // 行が1つもない表は、中身で決められないので文の列にしておく（これまでどおりの見た目）
    if (rows.length === 0) kinds.push("text");
    else if (headWidth <= SHORT_HEAD_MAX && cellMax <= SHORT_CELL_MAX) kinds.push("short");
    else if (headWidth <= LABEL_MAX && cellMax <= LABEL_MAX) kinds.push("label");
    else kinds.push("text");
  }
  const hasText = kinds.includes("text");
  // 文の列がない表では、名前の列を文の列にもどす（上の説明。余った幅を受け持つ列を残すため）
  return { kinds: hasText ? kinds : kinds.map((k) => (k === "label" ? "text" : k)), hasText };
}

/**
 * 見出しのマス（th）に足す Tailwind のクラス（折り返し・左右のそろえ方・幅）。
 * 枠線・余白・背景などの見た目は、呼ぶ側のクラスのままにする。
 *
 * @param layout analyzeTable の結果
 * @param col 列の番号（0 から）
 * @param text 見出しの文（文の列で、短い見出しを折り返さないかを決めるため）
 * @returns クラスの文字列
 */
export function headCellClass(layout: TableLayout, col: number, text: string): string {
  if (layout.kinds[col] === "short") {
    // w-px ＝ 幅を 1px に。表のマスは中身より狭くならないので、結果として「中身ぴったりの幅」になる
    return layout.hasText ? "w-px whitespace-nowrap text-center align-middle" : "whitespace-nowrap text-center align-middle";
  }
  if (layout.kinds[col] === "label") {
    /*
      名前の列の見出しは、8字以下なら折り返さない。それより長い見出し（「いちばん大事にすること」など）は、
      中のマスの幅に合わせて折り返してよい（文節の切れ目で折れる。jp-wrap.css）。見出しのために列を広げすぎないため
    */
    const nowrap = textWidth(text) <= NOWRAP_HEAD_MAX;
    if (layout.hasText) return nowrap ? "w-px whitespace-nowrap text-left align-middle" : "w-px text-left align-middle";
    return nowrap ? "whitespace-nowrap text-left align-middle" : "text-left align-middle";
  }
  return textWidth(text) <= NOWRAP_HEAD_MAX ? "whitespace-nowrap text-left align-middle" : "text-left align-middle";
}

/**
 * 中身のマス（td、または行の見出しの th）に足す Tailwind のクラス（折り返し・左右と上下のそろえ方）。
 *
 * @param layout analyzeTable の結果
 * @param col 列の番号（0 から）
 * @param text マスの中身（記号だけなら上下も中央にする）
 * @returns クラスの文字列
 */
export function bodyCellClass(layout: TableLayout, col: number, text: string): string {
  if (layout.kinds[col] === "short") {
    return isSymbolCell(text)
      ? "whitespace-nowrap text-center align-middle"
      : "whitespace-nowrap text-center align-top";
  }
  if (layout.kinds[col] === "label") return "whitespace-nowrap text-left align-top";
  return "text-left align-top";
}

/**
 * 画面の部品（React の要素）の中の文字だけを、つないで返す。
 * 記事の表のマスには、文字だけでなく <Link> や <strong> も入るので、字数を数える前に文字だけを取り出す。
 * React の要素は { props: { children: … } } の形のオブジェクトなので、children をたどって文字を集める。
 *
 * @param node マスの中身（文字・数・配列・React の要素・null など）
 * @returns 中の文字をつないだ文（文字のない部品は空の文字）
 */
export function nodeText(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (node !== null && typeof node === "object" && "props" in node) {
    const props = (node as { props?: { children?: unknown } }).props;
    return nodeText(props?.children);
  }
  // null・undefined・true/false は、画面に何も出さないので空の文字
  return "";
}
