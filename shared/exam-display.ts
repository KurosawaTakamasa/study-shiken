/*
  ================================================================
  exam-display：解答画面の「見え方」の設定の決まり（M5）
  ================================================================
  本番の CBT（IPA の受験者向けチュートリアル）にある、次の2つの機能の決まりです。

    白黒反転 … 問題文と解答の欄を、黒い背景に白い文字で表示する（まぶしさを抑えたい人のため）
    欄の幅   … 問題文の欄と解答の欄の境目をドラッグして、解答の欄の幅を変える

  どちらも「このブラウザの好み」なので、保存先は localStorage です（src/lib/guest-storage.ts）。
  localStorage の中身は、利用者が書き換えたり、古い形のまま残っていたりするので、
  読むときはこのファイルの関数で「使ってよい値か」を確かめます。
  画面にも Lambda にも依存しない「純粋な関数」なので、単体テストで確かめられます。
*/

/** 解答の欄の幅（px）の決まり。大きい画面（横幅 1024px 以上）でだけ使う */
export const ANSWER_PANE_WIDTH = {
  min: 160, //    これより狭いと、解答ボタンの記号と「見直しチェック」の文字が収まらない
  max: 480, //    これより広いと、問題文の欄が狭くなりすぎる
  default: 224, // 変えていないときの幅（Tailwind の w-56 と同じ）
  step: 16, //    キーボードの ← → で1回に変える幅
} as const;

/**
 * 解答の欄の幅を、決まりの範囲（min〜max）に収めた整数にする。
 *
 * @param px 幅の候補（ドラッグした位置から計算した値など）
 * @returns 範囲に収めた幅（px）。数でなければ default
 */
export function clampPaneWidth(px: number): number {
  if (!Number.isFinite(px)) return ANSWER_PANE_WIDTH.default;
  return Math.round(Math.min(ANSWER_PANE_WIDTH.max, Math.max(ANSWER_PANE_WIDTH.min, px)));
}

/**
 * localStorage に保存した文字列から、解答の欄の幅を読む。
 *
 * @param text 保存されていた文字列（なければ null）
 * @returns 幅（px）。保存されていない・数でないときは default
 */
export function parsePaneWidth(text: string | null): number {
  if (text === null) return ANSWER_PANE_WIDTH.default;
  const n = Number(text);
  return Number.isFinite(n) && text.trim() !== "" ? clampPaneWidth(n) : ANSWER_PANE_WIDTH.default;
}

/**
 * localStorage に保存した文字列から、白黒反転が「入」かを読む。
 * "1" のときだけ true にする（それ以外の値が入っていても、ふつうの表示にしておけば困らないため）。
 *
 * @param text 保存されていた文字列（なければ null）
 */
export function parseInvert(text: string | null): boolean {
  return text === "1";
}
