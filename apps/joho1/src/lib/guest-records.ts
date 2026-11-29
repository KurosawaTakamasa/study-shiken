/*
  ================================================================
  ゲストの記録（受けた回と得点）を、端末の中（localStorage）に残す
  ================================================================
  情報Ⅰのアプリは、ログインなしで公開します（docs/spec/12-joho1.md 0章。高校生には16歳未満の人もいるため、
  登録・サーバーへの記録の保存は、専門家の確認のあとに足す）。
  そこで、解いた結果は、利用者のブラウザの中だけに残します。

  ■ localStorage
    ブラウザが、サイトごとに用意している小さな保存場所。ここに入れたものはサーバーには送られません。
    同じ端末・同じブラウザでだけ見られ、ブラウザのデータを消すと消えます。画面にもそう書きます。
    プライベートブラウズなどでは使えないことがあるので、読み書きは必ず try/catch で包み、使えなくても画面が壊れないようにします。

  ■ 残すもの（これだけ）
    回の ID・回の名前・得点・満点・区切りごとの得点・解いた日時。名前やメールアドレスなどの個人情報は残しません。

  このファイルは、ブラウザに触れない「純粋な関数」だけです（単体テスト guest-records.test.ts）。
  ブラウザの localStorage を読み書きするのは src/lib/use-guest-records.ts です。
*/

/** 記録1件 */
export type GuestRecord = {
  setId: string;
  title: string;
  earned: number;
  points: number;
  sections: { title: string; earned: number; points: number }[];
  at: string; // 解いた日時（ISO 8601 の形。例：2026-11-29T10:00:00.000Z）
};

/** localStorage のキー（中身の形を変えたら v2 にする。前の形のデータを読み違えないように） */
export const RECORDS_KEY = "joho1.guest-records.v1";
/** 残す件数の上限（古いものから消す。保存場所の大きさには限りがあるため） */
export const MAX_RECORDS = 100;

/** 数かどうか（NaN・Infinity は数としない） */
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * localStorage から読んだ文字を、記録の並びにする。形の違うもの（古い形・書き換えられたもの）は捨てる。
 *
 * localStorage の中身は、開発者ツールでだれでも書き換えられます。画面に出すだけで採点には使いませんが、
 * 形が違うと画面が壊れるので、1件ずつ形を確かめます。
 *
 * @param raw localStorage の文字（なければ null）
 * @returns 記録の並び（新しい順）
 */
export function parseRecords(raw: string | null): GuestRecord[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.filter(
    (r): r is GuestRecord =>
      typeof r === "object" &&
      r !== null &&
      typeof r.setId === "string" &&
      typeof r.title === "string" &&
      isNum(r.earned) &&
      isNum(r.points) &&
      typeof r.at === "string" &&
      Array.isArray(r.sections) &&
      r.sections.every((s: unknown) => typeof s === "object" && s !== null && typeof (s as GuestRecord["sections"][number]).title === "string" && isNum((s as GuestRecord["sections"][number]).earned) && isNum((s as GuestRecord["sections"][number]).points)),
  );
}

/**
 * 記録を1件足す（新しいものを先頭に。上限を超えたら古いものを消す）。
 *
 * @param list 今の記録
 * @param rec 足す記録
 * @returns 足したあとの記録
 */
export function addRecord(list: GuestRecord[], rec: GuestRecord): GuestRecord[] {
  return [rec, ...list].slice(0, MAX_RECORDS);
}

/**
 * ある回の記録から、いちばん高い得点を返す。
 *
 * @param list 記録
 * @param setId 回の ID
 * @returns いちばん高い得点。記録がなければ null
 */
export function bestOf(list: GuestRecord[], setId: string): number | null {
  const mine = list.filter((r) => r.setId === setId);
  return mine.length === 0 ? null : Math.max(...mine.map((r) => r.earned));
}
