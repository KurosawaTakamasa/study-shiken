/*
  ================================================================
  ゲストの受験日を、ブラウザ（localStorage）に保存・読み込みする（M9）
  ================================================================
  ログインしている人の受験日はサーバー（UserSettings.examDate）に保存しますが、
  ゲスト（ログインしていない人）にはサーバーの保存場所がないので、このブラウザの localStorage に保存します
  （docs/spec/03-features.md 4-3「ゲストは localStorage」）。

  localStorage ＝ ブラウザを閉じても残る、サイトごとの保存場所です。

  注意（書き方は guest-storage.ts に合わせています）：
  - ここに保存した値は、利用者が開発者ツールで自由に書き換えられます。
    そのため、読み込むときに "YYYY-MM-DD" の形で、実際にある日付かを確かめ、おかしければ「なかったこと」にします。
    受験日は表示に使うだけで、権利や採点には関わらないので、書き換えられても困るのはその人の画面だけです。
  - プライベートブラウズなどで保存が禁止されていると、localStorage は例外（エラー）を出します。
    受験日が保存できなくても演習は続けられるよう、例外はここで受け止めます。
  - localStorage は「ブラウザの中」にしかないので、この関数はブラウザ側の部品からだけ呼びます。
*/

/* 保存するときの名前（キー）。ほかのアプリの値と混ざらないよう、先頭に "kamokub:" を付けます */
const EXAM_DATE_KEY = "kamokub:exam-date";

/**
 * 文字列が "YYYY-MM-DD" の形で、実際にある日付かを確かめる。
 *
 * 過去の日付は「正しい」とします。受験日が過ぎたあとも「お疲れさまでした」と表示するためです
 * （新しく設定するときの「過去の日付は選べない」という確認は、shared/my-stats.ts の parseExamDate で行います）。
 *
 * @param value 確かめる値
 * @returns 正しい日付なら true
 */
function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // 2027-02-30 のような、存在しない日付を断る（Date に直して、同じ日付に戻るかで確かめる）
  const t = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === value;
}

/**
 * ゲストの受験日を読む。
 *
 * @returns 受験日 "YYYY-MM-DD"。保存されていない・形がおかしい・読めないときは null
 */
export function loadGuestExamDate(): string | null {
  try {
    const value = window.localStorage.getItem(EXAM_DATE_KEY);
    return value !== null && isValidDate(value) ? value : null;
  } catch {
    return null; // localStorage が使えない環境
  }
}

/**
 * ゲストの受験日を保存する。null なら消す。
 *
 * @param examDate 受験日 "YYYY-MM-DD"（確かめたあとの値を渡す）。消すときは null
 * @returns 保存（または削除）できたら true。localStorage が使えなければ false
 */
export function saveGuestExamDate(examDate: string | null): boolean {
  try {
    if (examDate === null) window.localStorage.removeItem(EXAM_DATE_KEY);
    else window.localStorage.setItem(EXAM_DATE_KEY, examDate);
    return true;
  } catch {
    return false;
  }
}
