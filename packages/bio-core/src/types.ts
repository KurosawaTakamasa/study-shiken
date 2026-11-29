/*
  ================================================================
  高校生物の問題の型（共通テストの形）
  ================================================================
  問題は1問ごとに2つのファイルに分かれています（apps/bio/content/questions/）。

    body … 問題文・図・選択肢。画面（ブラウザ）に送ってよい部分
    key  … 正解・配点・解説・出典。サーバーだけが読み、採点のあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。

  ■ 1つのファイル（1問）の大きさ
    共通テストの「中問」（第1問 A など）を1問とします。中問は「リード文（実験の説明・図・グラフ・会話文）」と、
    その下の「小問（問1・問2…）」でできています。定期テスト向けの短い問題は、リード文なしで小問1つの「1問」です。

      1問（QuestionBody）
        ├ lead   … リード文（なくてもよい）
        └ parts  … 小問の並び（問1・問2…）
             ├ stem     … 小問の文
             ├ choices  … 解答群（文の並び、または「組合せ」の表）
             └ marks    … 解答番号の数（ふつうは1。「2つ選べ」なら2）

    模擬試験（回）は、この「1問」を分野ごとに第1問 A・B…と並べて組みます（sets.ts）。
    解答番号（共通テストの［1］［2］…）は、回の中で通し番号にするので、問題のファイルには書きません（sets.ts の markNumbers）。

  ■ 選択肢の番号
    データの中では 0 から数えます（0 ＝ ①）。記号は画面に出すときに作ります（symbols.ts）。
*/

import type { Block } from "./blocks";
import type { FieldId, Skill, SubjectId } from "./fields";

/**
 * 問題の状態。
 *   draft     … 作ったばかり（作成役のセッション）
 *   verified  … 別のセッションで、正解を見ずに解いて一致した（11-biology.md 4-5 の段階4）
 *   reviewed  … 開発者（教員）が目で確かめた
 *   published … 公開済み
 * 公開するのは reviewed・published だけ（CLAUDE.md の「絶対に守るルール」6。sets.ts の isPublishable）。
 */
export type QuestionStatus = "draft" | "verified" | "reviewed" | "published";

/** 問題の形。kyotsu ＝ 共通テストの中問の形（リード文＋小問2〜3）、short ＝ 定期テスト向けの短い問題 */
export type QuestionStyle = "kyotsu" | "short";

/**
 * 解答群。
 *   list  … 文の並び（①〜）。
 *   table … 「組合せ」の表。1行が1つの選択肢（①〜）。head は列の見出し（例：["ア", "イ"]）。
 *           「a・b の正誤の組合せ」「空欄 ア・イ に入る語の組合せ」の問題に使う（共通テストでよく出る形）。
 */
export type ChoiceList = { t: "list"; items: string[] } | { t: "table"; head: string[]; rows: string[][] };

/** 小問（問1・問2…） */
export type Part = {
  /** 小問の番号（1から。問1 の 1） */
  no: number;
  /** 問う力（知識・理解・資料の読み取り・実験の考察・計算） */
  skill: Skill;
  /** 小問の文 */
  stem: Block[];
  /** 解答群 */
  choices: ChoiceList;
  /** 解答番号の数（ふつうは1。「適当なものを2つ選べ」なら2） */
  marks: number;
  /**
   * 解答の順序を問わないか（「2つ選べ。ただし，解答の順序は問わない。」）。
   * 問題文に書いてあることなので、画面に送ってよい（解答欄の案内に使う）。key の scoring "unordered" と必ずそろえる（check.ts）。
   */
  unordered?: boolean;
};

/** 問題文のファイル（content/questions/body/bio-XXXX.json）の中身 */
export type QuestionBody = {
  id: string;
  exam: "bio";
  subject: SubjectId;
  /** 分野（生物基礎では授業資料の章と同じ番号） */
  field: FieldId;
  /** 授業資料のレクチャーの番号（例 "1-5"。fields.ts の LECTURES のどれか）。YouTube・Udemy・Note とつなぐため */
  lec: string;
  style: QuestionStyle;
  status: QuestionStatus;
  /** テーマ（回のページの「この回で出るテーマ」に出す。正解が分かる書き方はしない） */
  topic: string;
  /** リード文（中問の共通の文・図・グラフ・会話文） */
  lead?: Block[];
  /** 小問の並び */
  parts: Part[];
  /** 架空の設定・数値を使った問題なら true（画面に「架空のデータ」と出す。既存の生物アプリの fictional と同じ考え方） */
  fictional?: boolean;
};

/**
 * 採点のしかた（小問ごと）。
 *   each      … 解答番号ごとに採点する（ふつうの形。解答番号1つの小問もこれ）
 *   all       … 完答。すべての解答番号が正しいときだけ points 点（1つでも違えば0点）
 *   unordered … 順不同。正解の集まりと同じものを選んだ数 × points 点（共通テストの正解表の「－でつながれた正解は順序を問わない」）
 */
export type Scoring = "each" | "all" | "unordered";

/** 小問1つ分の正解・配点・解説 */
export type PartKey = {
  /** 小問の番号（body の parts[].no と同じ） */
  no: number;
  /** 解答番号ごとの正解（選択肢の番号。0 ＝ ①）。並びの数は body の marks と同じ */
  answer: number[];
  scoring: Scoring;
  /** 配点。each・unordered は解答番号1つあたり、all は小問全体 */
  points: number;
  /**
   * 部分点（each のときだけ）。決まった誤答を選んだら、決めた点を与える
   * （共通テスト「生物」の正解表の「＊は，別の番号を答えた場合に1点を与える」の形）。
   * mark は何番めの解答番号か（1から）、choice は選択肢の番号（0から）。
   */
  partial?: { mark: number; choice: number; points: number }[];
  /** 解説（部品の並び） */
  expl: Block[];
  /**
   * 誤答の選択肢ごとの「どの誤解か」（既存の生物アプリの設計の why）。choice は選択肢の番号（0から）。
   * 間違えた人に「なぜその選択肢を選んでしまったか」を返すために書く。
   */
  choiceNotes?: { choice: number; note: string }[];
};

/**
 * 出典。授業資料の正本のどのファイルから作ったか、図をどこからコピーしたか、事実をどこで確かめたか。
 *   material … 授業資料の正本（ref は「生物基礎/第1章_生物の特徴/1-5_酵素のはたらき.pptx」のような、高校生物入門/ からの場所）
 *   figure   … 図の画像のコピー元（ref は授業資料の 図/ の中の場所。note にコピー先〈public/figures/…〉を書く）
 *   note     … Note の記事（有料の予想問題を含む。2026-11-29 の開発者の決定で、アプリに入れてよい）
 *   web      … 公的な資料・学術の資料（ref は URL。checked に確認日）。教科書は出典にしない（11-biology.md 4-5）
 */
export type Source = { kind: "material" | "figure" | "note" | "web"; ref: string; note?: string; checked?: string };

/** 正解・解説のファイル（content/questions/key/bio-XXXX.json）の中身 */
export type QuestionKey = {
  id: string;
  parts: PartKey[];
  sources: Source[];
  /** よく似た問題の ID（同じ回に一緒に入れないために使う。aif と同じ） */
  overlapWith?: string[];
  /** 出題から外す印と理由 */
  exclude?: { reason: string };
};

/**
 * 画面に送る問題（body から、画面に要らない項目〈状態〉を除いたもの）。
 * サーバーから返す値は、画面が必要なものだけにする（Next.js の Server Functions の注意）。
 */
export type PublicQuestion = Omit<QuestionBody, "status">;

/**
 * 解答番号を1つ決める鍵（"bio-0001:2:1" ＝ bio-0001 の問2 の1つめの解答番号）。
 * 解答（AnswerMap）の項目の名前に使う。回の中の通し番号（［3］など）は、回によって変わるので鍵には使わない。
 *
 * @param questionId 問題の ID
 * @param partNo 小問の番号（1から）
 * @param mark 何番めの解答番号か（1から）
 */
export function markKey(questionId: string, partNo: number, mark: number): string {
  return `${questionId}:${partNo}:${mark}`;
}

/** 解答：解答番号の鍵（markKey）→ 選んだ選択肢の番号（0から） */
export type AnswerMap = Record<string, number>;
