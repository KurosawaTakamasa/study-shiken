/*
  解答画面の「マーカー」と「打ち消し線」の範囲を扱う、画面を持たない処理（2026-12-14 開発者の依頼）。

  開発者が AWS の本番の試験（テストセンターの CBT）を受けたときの画面に合わせる：
    - 問題文や選択肢の文字を選んでから、画面の左上の「マーカー」「打ち消し線」のボタンを押すと、その文字に引ける
    - マーカーは、いくつかの色から選べる
  ここでは「どの文の、何文字目から何文字目に、何を引いたか」を数字で持つ（Annotation）。
  文字そのものに色の印を入れる（HTML を書きかえる）のではなく、数字で持って、描くときに文を区切って色を付ける。
  こうすると、React が描く画面とずれず、利用者の文字を HTML として扱うこともないので安全。

  用語：
    フィールド（field） … マーカーを引ける1つの文。問題文は "q"、選択肢は "c0"・"c1"…（何番目の選択肢か）
    オフセット（offset） … 文の先頭から数えた文字の位置（0 から）。start は含み、end は含まない
*/

/** マーカーの色（本番の画面のように、いくつかから選ぶ） */
export const MARKER_COLORS = ["yellow", "green", "pink", "blue"] as const;
export type MarkerColor = (typeof MARKER_COLORS)[number];

/** 画面に出す色の名前（ボタンの読み上げにも使う） */
export const MARKER_COLOR_NAMES: Record<MarkerColor, string> = {
  yellow: "黄",
  green: "緑",
  pink: "ピンク",
  blue: "青",
};

/** 引いたもの1つ。kind が "marker" のときだけ color がある */
export type Annotation =
  | { field: string; start: number; end: number; kind: "marker"; color: MarkerColor }
  | { field: string; start: number; end: number; kind: "strike" };

/** 選んだ範囲（1つのフィールドの中） */
export type FieldRange = { field: string; start: number; end: number };

/**
 * 範囲に、マーカーか打ち消し線を足す。
 * 同じ種類（マーカー同士・打ち消し線同士）で重なった部分は、新しいほうで上書きする
 * （同じ文字に2色のマーカーが重なると見にくいため。マーカーと打ち消し線は、同じ文字に両方引ける）。
 *
 * @param list 今の一覧
 * @param range 足す範囲
 * @param kind "marker" か "strike"
 * @param color マーカーの色（打ち消し線のときは使わない）
 * @returns 足したあとの新しい一覧（もとの一覧は変えない）
 */
export function addAnnotation(
  list: readonly Annotation[],
  range: FieldRange,
  kind: Annotation["kind"],
  color: MarkerColor = "yellow",
): Annotation[] {
  if (range.end <= range.start) return [...list];
  // 同じ種類の重なる部分を先に取りのぞく
  const rest = removeRange(list, range, kind);
  const added: Annotation =
    kind === "marker" ? { ...range, kind: "marker", color } : { ...range, kind: "strike" };
  return [...rest, added];
}

/**
 * 範囲にかかっている印を消す（範囲の外にはみ出した部分は残す）。
 *
 * @param list 今の一覧
 * @param range 消す範囲
 * @param kind この種類だけ消す（省くと、マーカーも打ち消し線も消す）
 */
export function removeRange(list: readonly Annotation[], range: FieldRange, kind?: Annotation["kind"]): Annotation[] {
  const out: Annotation[] = [];
  for (const a of list) {
    const hit = a.field === range.field && (!kind || a.kind === kind) && a.start < range.end && range.start < a.end;
    if (!hit) {
      out.push(a);
      continue;
    }
    // 範囲より前に出ている部分と、後ろに出ている部分だけを残す
    if (a.start < range.start) out.push({ ...a, end: range.start });
    if (range.end < a.end) out.push({ ...a, start: range.end });
  }
  return out;
}

/** 文を区切った1かけら（描くときに使う） */
export type Segment = { text: string; marker: MarkerColor | null; strike: boolean };

/**
 * 1つの文を、印の境目で区切る。描く側は、かけらごとに色と線を付ける。
 *
 * @param text 文
 * @param field この文のフィールドの名前
 * @param list 印の一覧（ほかのフィールドのものは使わない）
 */
export function segmentsOf(text: string, field: string, list: readonly Annotation[]): Segment[] {
  const mine = list.filter((a) => a.field === field);
  if (mine.length === 0) return [{ text, marker: null, strike: false }];
  // 境目の位置を集めて、小さい順に並べる
  const cuts = new Set<number>([0, text.length]);
  for (const a of mine) {
    cuts.add(Math.max(0, Math.min(text.length, a.start)));
    cuts.add(Math.max(0, Math.min(text.length, a.end)));
  }
  const points = [...cuts].sort((x, y) => x - y);
  const out: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i];
    const to = points[i + 1];
    if (from === to) continue;
    let marker: MarkerColor | null = null;
    let strike = false;
    for (const a of mine) {
      if (a.start <= from && to <= a.end) {
        if (a.kind === "marker") marker = a.color; // あとに足したものが勝つ（一覧の後ろほど新しい）
        else strike = true;
      }
    }
    const prev = out[out.length - 1];
    // 見た目が同じ隣どうしは1つにまとめる（読み上げソフトが細かく区切って読まないように）
    if (prev && prev.marker === marker && prev.strike === strike) prev.text += text.slice(from, to);
    else out.push({ text: text.slice(from, to), marker, strike });
  }
  return out;
}
