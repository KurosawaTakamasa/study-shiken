/*
  ================================================================
  試験の事実（大学入試センターの公式の資料で確かめたものだけ）
  ================================================================
  トップページの「試験のかたち」と「よくある質問」に出します。
  ここに書くのは、公式の資料で確かめた事実だけです。それぞれに出典と確認日を付け、画面にも出典を出します。
  過去問の分析から分かる大問の形（第1問〜第4問の配点）は、公式の発表ではないので、ここには入れず、
  「過去の試験の形」として分けて書きます（docs/spec/12-joho1.md 3-2・3-3）。

  ■ 確かめたこと（2026-11-29）
    - 令和9年度（2027年）の本試験の日・追再試験の日 … センターの「令和9年度試験」のページ
    - 『情報Ⅰ』の試験時間と配点（60分・100点） … 「令和9年度 出題教科・科目の出題方法等」（PDF）の表
    - プログラムはセンター独自の表記 … 「令和9年度 問題作成方針」（PDF）の『情報Ⅰ』の項（文は要旨。そのまま写していない）
  変わりやすいので、センターの発表があったら見直します。
*/

/** 出典1つ */
export type FactSource = { title: string; url: string };

/** 事実1つ（画面に出す文と、出典） */
export type ExamFact = { label: string; value: string; source: FactSource };

/** 確かめた日 */
export const FACTS_CHECKED = "2026-11-29";

/** 出典 */
export const SOURCES = {
  r9: { title: "令和9年度試験（大学入試センター）", url: "https://www.dnc.ac.jp/kyotsu/shiken_jouhou/r9/" },
  method: {
    title: "令和9年度 出題教科・科目の出題方法等（大学入試センター・PDF）",
    url: "https://www.dnc.ac.jp/albums/abm.php?d=753&f=abm00005360.pdf",
  },
  policy: {
    title: "令和9年度 問題作成方針（大学入試センター・PDF）",
    url: "https://www.dnc.ac.jp/albums/abm.php?d=753&f=abm00005361.pdf",
  },
} as const satisfies Record<string, FactSource>;

/** 試験のかたち（トップページに出す） */
export const EXAM_FACTS: readonly ExamFact[] = [
  { label: "本試験", value: "2027年1月16日（土）・17日（日）", source: SOURCES.r9 },
  { label: "追試験・再試験", value: "2027年1月23日（土）・24日（日）", source: SOURCES.r9 },
  { label: "『情報Ⅰ』の試験時間と配点", value: "60分・100点", source: SOURCES.method },
  {
    label: "プログラムの書き方",
    value: "授業でいろいろなプログラミング言語が使われることから、初めて見ても分かる、大学入試センター独自のプログラムの表記で出題されます",
    source: SOURCES.policy,
  },
];
