/*
  ================================================================
  1問ずつの記録の形（端末の中〈localStorage〉に残すもの）
  ================================================================
  情報Ⅰ・生物のアプリにはログインがありません（docs/spec/12-joho1.md・11-biology.md の0章。高校生には16歳未満の人もいるため）。
  そこで、1問ずつのモードで解いた記録は、利用者のブラウザの中（localStorage）にだけ残します
  （2026-11-30 開発者の決定「端末の中に記録」）。

  ■ 残すもの（これだけ。個人情報は入れない）
    1回の解答につき、問題の ID・正解したか・解いた日時 の3つだけです。
    名前・メールアドレス・選んだ答えなどは残しません（集計に要らないものは持たない）。

  ■ 件数の上限
    localStorage は、サイトごとに数MBまでしか入りません。1件はおよそ 60 字なので、
    MAX_ATTEMPTS 件（2000件 ≒ 120KB）までにして、超えたら古いものから消します。
    毎日30問ずつ解いても2か月分ほど残る数です。

  ■ キーの版（v1）
    保存の形を変えるときは、キーの名前の版を上げます（例：…-v1 → …-v2）。
    古い形のデータを新しい形として読み違えて、画面が壊れたり、数がおかしくなったりしないようにするためです。
    キーの名前は、それぞれのアプリが今の記録のキーにそろえて決めます（apps/joho1・apps/bio の single-record.ts）。

  このファイルはブラウザに触れない「純粋な関数」だけです（単体テスト record.test.ts）。
  localStorage を読み書きするのは store.ts です。
*/

/** 1回の解答の記録 */
export type SingleAttempt = {
  /** 問題の ID（j1-0001・bio-0001 など） */
  id: string;
  /** 正解したか（大問・中問は、満点のときだけ正解とする。各アプリの採点の結果から決める） */
  correct: boolean;
  /** 解いた日時（ISO 8601 の形。例：2026-11-30T10:00:00.000Z） */
  at: string;
};

/** 残す件数の上限（ファイル先頭の「件数の上限」） */
export const MAX_ATTEMPTS = 2000;

/**
 * 1件が正しい形か（localStorage の中身は、開発者ツールでだれでも書き換えられるので、1件ずつ確かめる）。
 *
 * @param v 読んだ値
 * @returns 正しい形なら true
 */
function isAttempt(v: unknown): v is SingleAttempt {
  if (typeof v !== "object" || v === null) return false;
  const r = v as Record<string, unknown>;
  // 日時は Date で読めるものだけ（並べ替え・日付の表示に使うため）
  return typeof r.id === "string" && r.id !== "" && typeof r.correct === "boolean" && typeof r.at === "string" && !Number.isNaN(Date.parse(r.at));
}

/**
 * localStorage から読んだ文字を、記録の並びにする。形の違うもの（古い形・書き換えられたもの）は捨てる。
 *
 * @param raw localStorage の文字（なければ null）
 * @returns 記録の並び（古い順。保存したときの順のまま）
 */
export function parseAttempts(raw: string | null): SingleAttempt[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return []; // JSON として読めない（壊れている）ときは、記録なしとして扱う
  }
  if (!Array.isArray(data)) return [];
  // 余計な項目があっても、残すのは3つだけにする（書き換えられた大きなデータを、そのまま持ち歩かないように）
  return data.filter(isAttempt).map((a) => ({ id: a.id, correct: a.correct, at: a.at }));
}

/**
 * 記録を1件足す（後ろに足す。上限を超えたら、いちばん古いものから消す）。
 *
 * @param list 今の記録（古い順）
 * @param attempt 足す記録
 * @returns 足したあとの新しい並び（list は書き換えない）
 */
export function addAttempt(list: readonly SingleAttempt[], attempt: SingleAttempt): SingleAttempt[] {
  return [...list, attempt].slice(-MAX_ATTEMPTS);
}

/** 問題ごとの「最後に解いたとき」の記録 */
export type LastResult = { correct: boolean; at: string };

/**
 * 記録から、問題ごとに「最後に解いたとき」の記録を取り出す。
 * 日時で比べるので、記録の並び順に関係なく、いちばん新しいものが残ります（同じ日時なら、後ろにあるもの）。
 *
 * @param attempts 記録
 * @returns 問題の ID → 最後の記録
 */
export function lastResults(attempts: readonly SingleAttempt[]): Map<string, LastResult> {
  const map = new Map<string, LastResult>();
  for (const a of attempts) {
    const cur = map.get(a.id);
    if (!cur || Date.parse(a.at) >= Date.parse(cur.at)) map.set(a.id, { correct: a.correct, at: a.at });
  }
  return map;
}
