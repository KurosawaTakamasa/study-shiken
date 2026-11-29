/*
  ================================================================
  共通テスト「情報Ⅰ」の問題の型（docs/spec/12-joho1.md 6章）
  ================================================================
  問題は1問ごとに2つのファイルに分かれています（apps/joho1/content/questions/）。

    body … 問題文・解答群・空欄の並び。画面（ブラウザ）に送ってよい部分
    key  … 正解・配点の内訳・解説・出典。サーバーだけが読み、提出のあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。

  ■ 問題の単位（共通テストに近い形）
    大問（kind: "daimon"） … 第2問A・第2問B・第3問・第4問の形。長い問題文・会話文・表・プログラムと、たくさんの空欄
    小問（kind: "shomon"） … 第1問（小問集合）の問1〜問4の1つ。短い問題文と1〜3個の空欄。論点の練習にも使う

  ■ 空欄（ア・イ・ウ…）と答え方（本番のマークシートと同じ）
    choice … 解答群（⓪①②…）から1つ選んでマークする
    digit  … 数値を1桁ずつマークする（0〜9）。「ウエ」なら ウ が十の位、エ が一の位の2つの空欄
    いくつかの空欄をまとめて採点するもの（完答・順不同・部分点）は、key の items で決めます（grading.ts）。

  ■ 問題文の中の書き方（inline.ts）
    **ことば**  … 太字
    {{ア}}      … 空欄 ア（四角い枠で表示する）
*/

import type { ExplBlock } from "./explanation";
import type { AreaId } from "./topics";

/** 問題の状態（draft ＝ 下書き、verified ＝ 別のセッションで解いて検証済み、reviewed ＝ 教員〈開発者〉の確認済み、published ＝ 公開済み） */
export type QuestionStatus = "draft" | "verified" | "reviewed" | "published";

/** 本番に出してよい状態（CLAUDE.md の「絶対に守るルール」6） */
export const PUBLISHABLE: readonly QuestionStatus[] = ["reviewed", "published"];

/** 問題の単位（大問・小問） */
export type QuestionKind = "daimon" | "shomon";

/**
 * 大問の型（模擬試験のどこに入るか）。
 * "1" は第1問（小問集合）で、小問（shomon）だけが入る。ほかは大問（daimon）が1つずつ入る。
 */
export type DaimonSlot = "1" | "2A" | "2B" | "3" | "4";

/** 空欄の記号に使える文字（カタカナ1字。本番と同じ ア・イ・ウ…） */
export const BLANK_ID_PATTERN = /^[ア-ン]$/;

/**
 * 解答群の記号（本番と同じ ⓪①②…。choices の並び順）。
 * 10個より多い解答群は、本番では ⓐⓑ… を使うので、それに合わせる。
 */
export const CHOICE_LABELS = ["⓪", "①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "ⓐ", "ⓑ"] as const;

/** 1つの解答群に置ける選択肢の数 */
export const GROUP_SIZE = { min: 2, max: CHOICE_LABELS.length } as const;

/** 問題文の部品（上から順に並べて表示する） */
export type Block =
  | { t: "h"; text: string } //                                          小見出し（「問1」など）
  | { t: "p"; text: string } //                                          段落
  | { t: "talk"; speaker: string; text: string } //                      会話文（話し手の名前つき）
  | { t: "ul"; items: string[] } //                                      箇条書き
  | { t: "table"; head: string[]; rows: string[][]; caption?: string } // 表
  | { t: "program"; lines: string[]; caption?: string } //               プログラム（行番号は画面が付ける）
  | { t: "group"; id: string; title?: string; choices: string[] }; //    解答群（⓪①…）。id は空欄の group から指す

/** 空欄1つ */
export type BlankSpec =
  | { id: string; type: "choice"; group: string } // 解答群（Block の group）から1つ選ぶ
  | { id: string; type: "digit" }; //                0〜9 の数字を1つマークする

/** 問題文のファイル（content/questions/body/j1-XXXX.json）の中身 */
export type QuestionBody = {
  id: string; //                 j1-0001 の形
  exam: "joho1";
  status: QuestionStatus;
  kind: QuestionKind;
  slot: DaimonSlot; //           小問は "1"
  title: string; //              題材の短い名前（結果の画面・回の中身の一覧に出す）
  area: AreaId; //               指導要領の分野（主なもの1つ）
  topics: string[]; //           論点の ID（先頭が主な論点。topics.ts にあるもの）
  indexBase: 0 | 1 | null; //    配列の添字の始まり（プログラムのある問題は必ず 0 か 1。ない問題は null）
  points: number; //             配点の合計（大問は型ごとに決まった点。小問は5点）
  blocks: Block[];
  blanks: BlankSpec[]; //        解答欄に並べる順（ふつうは ア・イ・ウ…の順）
};

/** 画面に送る問題（状態など、表示に要らない項目は送らない） */
export type PublicQuestion = Pick<
  QuestionBody,
  "id" | "kind" | "slot" | "title" | "area" | "topics" | "indexBase" | "points" | "blocks" | "blanks"
>;

/**
 * 採点の単位1つ（1つ以上の空欄をまとめたもの）。
 *   blanks  … まとめる空欄（["ア"]、["ウ","エ"] など）
 *   answer  … 正解。blanks と同じ順・同じ数。解答群は選択肢の番号（"0"〜"11"）、数値は数字（"0"〜"9"）
 *   points  … 配点
 *   order   … "fixed"（決まった順。省略時）／"any"（順不同）
 *   scoring … "all"（完答：全部合って得点。省略時）／"each"（部分点：合った数 × points ÷ 空欄の数）
 *   alt     … ほかに正解とする答えの並び（別解。answer と同じ形）
 */
export type KeyItem = {
  blanks: string[];
  answer: string[];
  points: number;
  order?: "fixed" | "any";
  scoring?: "all" | "each";
  alt?: string[][];
};

/** 出典（事実を確かめた公的な資料） */
export type Source = { title: string; url: string; checked: string; note?: string };

/** 正解・解説のファイル（content/questions/key/j1-XXXX.json）の中身 */
export type QuestionKey = {
  id: string;
  items: KeyItem[];
  expl: ExplBlock[]; //                       問題全体の解説
  blankNotes?: Record<string, string>; //     空欄ごとの短い解説（空欄の記号 → 文）
  sources: Source[];
  exclude?: boolean; //                       出題から外す印（誤りが見つかったときなど）
};

/** 1つの空欄への解答（空欄の記号 → マークした値） */
export type BlankAnswers = Record<string, string>;

/** 回の解答（問題の ID → その問題の空欄への解答） */
export type AnswerMap = Record<string, BlankAnswers>;

/**
 * body から、画面に送る部分だけを取り出す（状態などは送らない）。
 *
 * @param b 問題文のファイルの中身
 * @returns 画面に送る問題
 */
export function toPublic(b: QuestionBody): PublicQuestion {
  return {
    id: b.id,
    kind: b.kind,
    slot: b.slot,
    title: b.title,
    area: b.area,
    topics: b.topics,
    indexBase: b.indexBase,
    points: b.points,
    blocks: b.blocks,
    blanks: b.blanks,
  };
}

/**
 * マークした値を、画面に出す記号にする（解答群は ⓪①…、数値はその数字）。
 *
 * @param type 空欄の種類
 * @param value 値（"0"〜。null はマークなし）
 * @returns 記号。マークなしは「−」
 */
export function markLabel(type: BlankSpec["type"], value: string | null): string {
  if (value === null) return "−";
  return type === "choice" ? (CHOICE_LABELS[Number(value)] ?? value) : value;
}
