/*
  ================================================================
  問題のプログラムを /playground に持っていく（2026-12-13 開発者の決定「問題のプログラムを動かす」）
  ================================================================
  採点のあとの解説の画面に「このプログラムを動かす」のリンクを置き、押すと、その問題の
  プログラムを入れた状態で /playground（擬似言語を動かす画面）が開くようにします。
  このファイルは、そのための「プログラムを作る」「受け渡す」部分です。

  ■ 受け渡しの方法：localStorage に1回だけ置く
    プログラムは長い（数十行）ので、URL の ?〜 には入れません。URL は履歴やアクセスの記録に残るうえ、
    長さにも上限があるためです。代わりに、リンクを押したときに localStorage（ブラウザの保存場所）の
    決まったキーに置き、/playground が開いたときに読んで（peekImport）、すぐ消します（clearImport）。
    新しいタブで開いても、同じサイトの localStorage は共通なので読めます。
    置いてから時間がたったもの（IMPORT_MAX_AGE_MS より古いもの）は使いません。
    押したあと /playground を開かずにいた人が、何日もあとに開いたとき、急にプログラムが入れ替わらないようにするためです。

  ■ セキュリティ
    ・渡すのは問題の本文（QuestionBody の code の部品）だけです。本文はもともとブラウザに送ってあるもので、
      正解・解説（QuestionKey）は含みません（CLAUDE.md の「絶対に守るルール」1）。
    ・リンクは解説の中（採点のあと）にだけ置きます。空欄は答えで埋めずに「［a］」の形で残すので、
      このしくみから正解が分かることはありません。どの答えを入れるかは、利用者が自分で書き換えます。
    ・サーバーには何も送りません。

  ■ キー
    "kamokub:" で始まるので、退会のときに clearAllAppStorage（src/lib/guest-storage.ts）がまとめて消します。
*/

import type { Block } from "@/types/question";

/** 受け渡しに使う localStorage のキー */
const IMPORT_KEY = "kamokub:playground:import";

/** 置いてから何ミリ秒までのものを使うか（10分。リンクを押してから画面が開くまでには十分な長さ） */
export const IMPORT_MAX_AGE_MS = 10 * 60 * 1000;

/** /playground に渡すもの */
export type PlaygroundImport = {
  /** どの問題のプログラムか（画面の「問題 alg-0123 のプログラムを読み込みました」に使う） */
  questionId: string;
  /** プログラム（空欄は「［a］」の形） */
  source: string;
  /** 空欄があるか（あれば、画面で「空欄を書き換えてから実行してください」と知らせる） */
  hasBlanks: boolean;
};

/**
 * 問題文の部品から、/playground で動かすプログラムを作る。
 *
 * ・code の部品（プログラム）だけを、上から順に、空の行をはさんでつなげます。
 *   問題によっては、クラスごとに「プログラム1」「プログラム2」と分けて書いてあるためです。
 * ・空欄 {{a}} は「［a］」に、名前のない空欄 {{}} は「［　］」に置き換えます。
 *   {{a}} のままだと、空欄の書き方を知らない人には何のことか分からないうえ、
 *   ［ ］は擬似言語では使わない文字なので、そのまま実行すると、その行が「文法の誤り」として印が付き、
 *   どこを書き換えればよいかがすぐ分かるからです。
 *
 * @param blocks 問題文の部品（QuestionBody の blocks）
 * @returns プログラムと、空欄があるかどうか。code の部品が1つもなければ null（リンクを出さない）
 */
export function programFromBlocks(blocks: readonly Block[]): { source: string; hasBlanks: boolean } | null {
  /*
    flatMap ＝ 1つの部品から「0個か1個の値」を返し、まとめて1つの配列にする書き方。
    b.t === "code" と確かめたあとなら、TypeScript は b を「text のある部品」と分かるので、b.text が書ける
  */
  const codes = blocks.flatMap((b) => (b.t === "code" ? [b.text] : []));
  if (codes.length === 0) return null;

  const joined = codes.join("\n\n");
  // /\{\{([^}]*)\}\}/g ＝ 「{{」と「}}」で囲まれた部分（中は } 以外の文字が0個以上）を全部探す正規表現
  const blankPattern = /\{\{([^}]*)\}\}/g;
  const hasBlanks = blankPattern.test(joined);
  const source = joined.replace(blankPattern, (_whole, name: string) => (name.trim() === "" ? "［　］" : `［${name.trim()}］`));
  return { source, hasBlanks };
}

/**
 * /playground に渡すプログラムを置く（リンクを押したときに呼ぶ）。置けなくても何もせずに戻る。
 *
 * @param data 渡すもの
 * @param now 今の時刻（ミリ秒）。テストで時刻を決められるように、引数にしている
 */
export function saveImport(data: PlaygroundImport, now: number = Date.now()): void {
  try {
    window.localStorage.setItem(IMPORT_KEY, JSON.stringify({ ...data, savedAt: now }));
  } catch {
    // 保存できない環境（プライベートブラウズなど）。/playground はふつうに開き、いつものプログラムが出るだけ
  }
}

/**
 * 置いてあったプログラムを読む（消さない。/playground が開いたときに読む）。
 *
 * 読むのと消すのを分けているのは、React の開発用の確認（StrictMode）が、表示の計算（useMemo）を
 * わざと2回動かすためです。読んだときに消すと、2回目は何もない状態になってしまいます。
 * 消すのは、表示のあとに1回だけ動く useEffect から clearImport で行います。
 *
 * @param now 今の時刻（ミリ秒）
 * @returns 受け取ったもの。なければ・古ければ・形がおかしければ null
 */
export function peekImport(now: number = Date.now()): PlaygroundImport | null {
  try {
    return parseImport(window.localStorage.getItem(IMPORT_KEY), now);
  } catch {
    return null;
  }
}

/**
 * 置いてあったプログラムを消す。再読み込みや次に開いたときに、
 * 書いていたプログラムが何度も問題のプログラムに入れ替わらないようにするためです。
 */
export function clearImport(): void {
  try {
    window.localStorage.removeItem(IMPORT_KEY);
  } catch {
    // 消せない環境では、置くこともできていないので、何もしない
  }
}

/**
 * localStorage から読んだ文字列を確かめて、受け取る形にする（peekImport の中身。テストしやすいように分けた）。
 * localStorage の中身は開発者ツールで書き換えられるので、形を1つずつ確かめてから使います。
 *
 * @param raw 読んだ文字列（なければ null）
 * @param now 今の時刻（ミリ秒）
 * @returns 受け取ったもの。使えなければ null
 */
export function parseImport(raw: string | null, now: number): PlaygroundImport | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.questionId !== "string" || typeof v.source !== "string" || typeof v.savedAt !== "number") return null;
  // 古すぎるもの・未来の時刻のもの（時計がずれている・書き換えられた）は使わない
  if (now - v.savedAt > IMPORT_MAX_AGE_MS || v.savedAt > now + 60_000) return null;
  return {
    // 画面に出すので、問題の ID の形（英小文字・数字・ハイフン）でなければ出さない
    questionId: /^[a-z0-9-]{1,20}$/.test(v.questionId) ? v.questionId : "",
    // 入力欄の上限（playground-storage.ts の SOURCE_MAX_LENGTH と同じ 20000 文字）までにする
    source: v.source.slice(0, 20000),
    hasBlanks: v.hasBlanks === true,
  };
}
