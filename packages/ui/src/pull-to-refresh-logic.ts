/*
  ================================================================
  引っぱって更新の「判定」だけを集めたもの（純粋な関数。2026-11-30）
  ================================================================
  PullToRefresh.tsx（画面の部品）が、指の動きから「引っぱっているか」「離したら更新するか」を決めるときに使います。
  純粋な関数 ＝ 同じ入力なら必ず同じ結果を返し、画面やブラウザに触れない関数。
  ブラウザがなくても Vitest（単体テスト）で確かめられるよう、指の位置などの数だけを受け取る形にして、ここに分けています。
  テストは pull-to-refresh-logic.test.ts（apps/aif の npm run test から動く）。
*/

/** 指をこれだけ（px）下へ動かして離すと、更新する */
export const PULL_THRESHOLD_PX = 80;

/** 指の動きが、これ（px）より小さいうちは、縦か横かを決めない（指のわずかなぶれで決めてしまわないように） */
export const PULL_DECIDE_PX = 10;

/** 上に出す印を、いちばん下までずらす量（px）。指を大きく動かしても、印がこれより下には行かない */
export const PULL_MAX_OFFSET_PX = 72;

/** 指の動きの種類 */
export type PullGesture =
  /** まだ決められない（動きが小さい） */
  | "undecided"
  /** 下への引っぱり（縦の動きが横より大きく、下向き） */
  | "pull"
  /** 引っぱりではない（横の動き・上向きの動き）。この指の動きのあいだは、もう反応しない */
  | "ignore";

/**
 * 指の動き（さわり始めてから今までの移動量）から、引っぱりかどうかを決める。
 * 横の表をスワイプしたり、ページを上へスクロールしたりするときに、まちがって更新しないよう、
 * 「縦の動きが横より大きく、しかも下向き」のときだけ引っぱりとみなします。
 *
 * @param dx 横の移動量（px。右が正）
 * @param dy 縦の移動量（px。下が正）
 * @returns 指の動きの種類
 */
export function classifyGesture(dx: number, dy: number): PullGesture {
  if (Math.abs(dx) < PULL_DECIDE_PX && Math.abs(dy) < PULL_DECIDE_PX) return "undecided";
  if (dy > 0 && Math.abs(dy) > Math.abs(dx)) return "pull";
  return "ignore";
}

/** 上に出す印の状態 */
export type PullStatus =
  /** 引っぱっていない */
  | "idle"
  /** 引っぱっている（まだ足りない。「↓ 引っぱって更新」） */
  | "pulling"
  /** 十分に引っぱった（「↑ 離すと更新」） */
  | "ready";

/**
 * 引っぱった量から、印の状態を決める。
 *
 * @param dy 下へ動かした量（px）
 * @returns 印の状態
 */
export function pullStatus(dy: number): PullStatus {
  if (dy <= 0) return "idle";
  return dy >= PULL_THRESHOLD_PX ? "ready" : "pulling";
}

/**
 * 引っぱった量から、上に出す印をどれだけ下へずらすかを決める。
 * 指の動きの半分だけ動かし、PULL_MAX_OFFSET_PX で止めます（「ゴムを引っぱる」ような手ごたえを出すため）。
 *
 * @param dy 下へ動かした量（px）
 * @param reducedMotion 動きを減らす設定（prefers-reduced-motion）が入っているか。入っていれば、指に合わせて動かさず、決まった位置に出す
 * @returns ずらす量（px）
 */
export function pullOffset(dy: number, reducedMotion: boolean): number {
  if (dy <= 0) return 0;
  if (reducedMotion) return PULL_MAX_OFFSET_PX / 2;
  return Math.min(dy / 2, PULL_MAX_OFFSET_PX);
}

/** 指を離したときにすること */
export type ReleaseAction =
  /** 何もしない（引っぱりが足りない） */
  | "none"
  /** すぐに読み込み直す */
  | "reload"
  /** 解いている途中なので、確認ダイアログを出す */
  | "confirm";

/**
 * 指を離したときにすることを決める。
 *
 * @param dy 下へ動かした量（px）
 * @param guarded 解いている途中の印が立っているか（leave-guard.ts）
 * @returns すること
 */
export function releaseAction(dy: number, guarded: boolean): ReleaseAction {
  if (pullStatus(dy) !== "ready") return "none";
  return guarded ? "confirm" : "reload";
}

/** input の type のうち、文字を打つものではないもの（これらを押しながら引っぱっても、更新してよい） */
const NON_TEXT_INPUT_TYPES = new Set(["button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit"]);

/**
 * 要素が「文字を入力する欄」かどうか。入力中に引っぱって更新すると、打った文字が消えてしまうので、その間は反応しません。
 *
 * @param el 要素の種類（tagName は大文字・小文字どちらでもよい）・input の type・contenteditable（自由に書ける欄）か
 * @returns 文字を入力する欄なら true
 */
export function isTextEntry(el: { tagName: string; type?: string; isContentEditable?: boolean }): boolean {
  if (el.isContentEditable) return true;
  const tag = el.tagName.toLowerCase();
  if (tag === "textarea" || tag === "select") return true;
  if (tag === "input") return !NON_TEXT_INPUT_TYPES.has((el.type ?? "text").toLowerCase());
  return false;
}
