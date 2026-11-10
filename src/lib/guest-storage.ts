/*
  ================================================================
  ブラウザに保存するデータの読み書き（M1 のゲスト用）
  ================================================================
  M1 ではサーバーにデータベースがまだないので、次のものをブラウザに保存します。

    localStorage（ブラウザを閉じても残る保存場所）
      - 解答中のセッション（解答・見直しチェック・終了時刻）… 閉じても再開できるように
      - セットごとの前回の結果（正解数と日付）… 開始画面に表示する
      - 文字の大きさ … 次に開いたときも同じ大きさにする
    sessionStorage（そのタブを閉じると消える保存場所）
      - 採点結果（正解・解説を含む）… 結果画面（/result/guest）で表示する

  採点結果を sessionStorage にするのは、正解・解説を必要以上に長くブラウザに残さないためです
  （docs/spec/08-roadmap.md の M1）。

  注意：
  - ここに保存した値は、利用者が開発者ツールで自由に書き換えられます。
    そのため、読み込むときは zod で形を確かめ、おかしければ「なかったこと」にします。
    また、採点はこの値を信じず、必ずサーバー側で行います（actions.ts）。
  - プライベートブラウズなどで保存が禁止されていると、localStorage は例外（エラー）を出します。
    保存できなくても演習自体は続けられるよう、例外はここで受け止めます。
  - localStorage は「ブラウザの中」にしかないので、この関数はブラウザ側の部品からだけ呼びます。
  - 一番下の clearAllAppStorage（退会のあとに呼ぶ）はゲスト専用ではなく、ログインした人の受験日
    （exam-date-storage.ts）なども含めて、"kamokub:" で始まる値を全部消します。
*/

import { z } from "zod";

import { parseInvert, parsePaneWidth } from "../../shared/exam-display";
import type { ExamSession } from "../../shared/exam-session";
import { CHOICES } from "../../shared/types/question";
import type { AttemptResult, GuestResult } from "@/types/exam";

/*
  保存するときの名前（キー）。ほかのサイトやアプリの値と混ざらないよう、先頭に "kamokub:" を付けます。
  （localStorage はサイト（ドメイン）ごとに分かれていますが、開発中は localhost を共有するため）
*/
const SESSION_KEY = "kamokub:exam-session";
const LAST_RESULT_PREFIX = "kamokub:last-result:";
const FONT_SCALE_KEY = "kamokub:font-scale";
const GUEST_RESULT_KEY = "kamokub:guest-result";

// ---------------------------------------------------------------
// 共通：例外を出さずに読み書きする
// ---------------------------------------------------------------

/** 保存場所から文字列を読む。読めなければ null */
function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

/** 保存場所に文字列を書く。書けなければ false */
function write(storage: () => Storage, key: string, value: string): boolean {
  try {
    storage().setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** 保存場所から消す */
function remove(storage: () => Storage, key: string): void {
  try {
    storage().removeItem(key);
  } catch {
    // 消せなくても困らない
  }
}

/*
  localStorage を「関数」で渡しているのは、サーバー側でこのファイルが読み込まれたときに
  window.localStorage に触ってエラーにならないよう、使う瞬間まで取り出さないためです。
*/
const local = () => window.localStorage;
const session = () => window.sessionStorage;

/** JSON の文字列を読み、zod の形のルールに合うときだけ値を返す */
function parseWith<T>(schema: z.ZodType<T>, text: string | null): T | null {
  if (text === null) return null;
  try {
    const result = schema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null; // JSON として壊れている
  }
}

// ---------------------------------------------------------------
// 解答中のセッション
// ---------------------------------------------------------------

/** 保存されたセッションの形のルール（shared/exam-session.ts の ExamSession と同じ形） */
const examSessionSchema = z
  .object({
    version: z.literal(1),
    sessionId: z.string().min(1),
    setId: z.string().min(1),
    startedAt: z.number(),
    deadline: z.number().nullable(),
    answers: z.array(z.enum(CHOICES).nullable()),
    flags: z.array(z.boolean()),
    current: z.number().int().min(0),
  })
  // 解答と付箋の数がそろっていて、今の問題番号がその範囲にあること
  .refine((s) => s.answers.length === s.flags.length && s.current < s.answers.length);

/*
  解答中のセッションは、同時に1つだけ保存します（新しく始めると、前のものは上書きされます）。
  複数を並行して解く使い方は想定しておらず、1つにしておくと「どれを再開するか」で迷わないためです。
*/

/** 解答中のセッションを読む。なければ（または壊れていれば）null */
export function loadSession(): ExamSession | null {
  return parseWith(examSessionSchema, read(local, SESSION_KEY));
}

/** 解答中のセッションを保存する（解答を選ぶたびに呼ぶ） */
export function saveSession(s: ExamSession): void {
  write(local, SESSION_KEY, JSON.stringify(s));
}

/** 解答中のセッションを消す（提出したとき） */
export function clearSession(): void {
  remove(local, SESSION_KEY);
}

// ---------------------------------------------------------------
// 前回の結果（開始画面に表示する）
// ---------------------------------------------------------------

/** 前回の結果として覚えておく内容 */
export type LastResult = {
  correctCount: number;
  total: number;
  score: number | null; // 模擬試験の得点（練習なら null）
  date: string; //         提出した日時（ISO 形式）
};

const lastResultSchema = z.object({
  correctCount: z.number().int().min(0),
  total: z.number().int().positive(),
  score: z.number().nullable(),
  date: z.string(),
});

/** セットの前回の結果を読む */
export function loadLastResult(setId: string): LastResult | null {
  return parseWith(lastResultSchema, read(local, LAST_RESULT_PREFIX + setId));
}

/** セットの前回の結果を保存する */
export function saveLastResult(setId: string, r: LastResult): void {
  write(local, LAST_RESULT_PREFIX + setId, JSON.stringify(r));
}

// ---------------------------------------------------------------
// 文字の大きさ
// ---------------------------------------------------------------

/** 文字の大きさの範囲（%）と刻み。docs/spec/03-features.md 2-2 */
export const FONT_SCALE_MIN = 80;
export const FONT_SCALE_MAX = 150;
export const FONT_SCALE_STEP = 10;

/** 文字の大きさを読む。保存されていなければ 100（標準） */
export function loadFontScale(): number {
  const n = Number(read(local, FONT_SCALE_KEY));
  // 範囲の外や数でない値（書き換えられた値など）は、標準に戻す
  return Number.isInteger(n) && n >= FONT_SCALE_MIN && n <= FONT_SCALE_MAX ? n : 100;
}

/** 文字の大きさを保存する */
export function saveFontScale(scale: number): void {
  write(local, FONT_SCALE_KEY, String(scale));
}

// ---------------------------------------------------------------
// 解答画面の見え方：白黒反転・解答の欄の幅（M5。決まりは shared/exam-display.ts）
// ---------------------------------------------------------------

const INVERT_KEY = "kamokub:invert-colors";
const ANSWER_PANE_WIDTH_KEY = "kamokub:answer-pane-width";

/** 白黒反転が「入」か。保存されていなければ「切」 */
export function loadInvertColors(): boolean {
  return parseInvert(read(local, INVERT_KEY));
}

/** 白黒反転の入・切を保存する */
export function saveInvertColors(on: boolean): void {
  write(local, INVERT_KEY, on ? "1" : "0");
}

/** 解答の欄の幅（px）。保存されていなければ、変えていないときの幅 */
export function loadAnswerPaneWidth(): number {
  return parsePaneWidth(read(local, ANSWER_PANE_WIDTH_KEY));
}

/** 解答の欄の幅（px）を保存する */
export function saveAnswerPaneWidth(px: number): void {
  write(local, ANSWER_PANE_WIDTH_KEY, String(px));
}

// ---------------------------------------------------------------
// 採点結果（結果画面で表示する）
// ---------------------------------------------------------------

/*
  採点結果はサーバーが作ったもので、同じタブの中で結果画面に渡すためだけに保存します。
  中身が大きく、形も複雑なので、ここでは細かい形のチェックはせず、
  「必要な項目があるか」だけを確かめます（書き換えられても、その人の画面の表示が変わるだけで、
  ほかの人や採点には影響しないため）。
*/
const guestResultSchema = z
  .object({
    setId: z.string(),
    title: z.string(),
    result: z.object({ questions: z.array(z.unknown()) }).loose(),
    bodies: z.array(z.unknown()),
    keys: z.array(z.unknown()),
    durationSec: z.number(),
    submittedAt: z.string(),
  })
  .loose(); // loose ＝ ルールに書いていない項目があっても、消さずにそのまま残す

/** 採点結果を保存する。保存できなければ false */
export function saveGuestResult(r: GuestResult): boolean {
  return write(session, GUEST_RESULT_KEY, JSON.stringify(r));
}

/** 採点結果を読む。なければ null */
export function loadGuestResult(): GuestResult | null {
  // 形を確かめたうえで、GuestResult として扱う（上のコメントのとおり、細部までは確かめない）
  return parseWith(guestResultSchema, read(session, GUEST_RESULT_KEY)) as GuestResult | null;
}

// ---------------------------------------------------------------
// ログインユーザーの採点結果（/result/<受験ID> で表示する）
// ---------------------------------------------------------------

/*
  ログインユーザーの結果は、Attempt・AnswerHistory としてサーバーにも保存されています。
  ただ、正解・解説をもう一度サーバーから受け取る API（getReview）は M9 で作るので、
  M2 では、提出のときに受け取った結果（正解・解説を含む）を、このタブの sessionStorage に入れて表示します。
  タブを閉じたあとに開くと、得点などの記録だけを表示します（/result/[attemptId] の説明）。
*/
const ATTEMPT_RESULT_PREFIX = "kamokub:attempt-result:";

/** ログインユーザーの採点結果を保存する */
export function saveAttemptResult(r: AttemptResult): boolean {
  return write(session, ATTEMPT_RESULT_PREFIX + r.attemptId, JSON.stringify(r));
}

/** ログインユーザーの採点結果を読む。なければ null */
export function loadAttemptResult(attemptId: string): AttemptResult | null {
  return parseWith(
    guestResultSchema.and(z.object({ attemptId: z.string(), late: z.boolean() }).loose()),
    read(session, ATTEMPT_RESULT_PREFIX + attemptId),
  ) as AttemptResult | null;
}

// ---------------------------------------------------------------
// このブラウザに保存した、このアプリのデータを全部消す（M6：退会）
// ---------------------------------------------------------------

/** このアプリが保存するキーの先頭の文字（上の SESSION_KEY などと、exam-date-storage.ts の受験日も同じ） */
const APP_KEY_PREFIX = "kamokub:";

/**
 * 1つの保存場所から、キーが "kamokub:" で始まるものを全部消す。
 *
 * 先にキーの一覧を配列に写してから消しています。
 * storage.key(i) で番号を数えながら消すと、1つ消すたびに番号が前へずれて、消し残しが出るためです。
 */
function removeAppKeys(storage: () => Storage): void {
  try {
    const s = storage();
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (key !== null && key.startsWith(APP_KEY_PREFIX)) keys.push(key);
    }
    for (const key of keys) s.removeItem(key);
  } catch {
    // 保存場所が使えない（プライベートブラウズなど）なら、消すものもないので何もしない
  }
}

/**
 * このブラウザに保存した、このアプリのデータ（localStorage と sessionStorage の "kamokub:" で始まるもの）を全部消す。
 * 退会のあとに呼びます。サーバーのデータを消しても、ブラウザに解答中のセッション・前回の結果・受験日などが
 * 残っていると、同じパソコンを使うほかの人に見えてしまうおそれがあるためです。
 * ほかのサイトやアプリの値（"kamokub:" で始まらないもの）には触りません。
 */
export function clearAllAppStorage(): void {
  removeAppKeys(local);
  removeAppKeys(session);
}
