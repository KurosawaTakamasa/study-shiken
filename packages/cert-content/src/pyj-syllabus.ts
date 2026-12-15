/*
  ================================================================
  Python 3 エンジニア認定実践試験の出題範囲の節の一覧（形式チェックで、key の syllabus を確かめるために使う）
  ================================================================
  試験のページの「2026年12月1日から」の出題範囲（主教材『改訂新版 Python実践レシピ』の章ごとの問題数と「除く」の注）と、
  出版社のページの目次（節の番号と名前）から作りました。中身の説明は docs/research/python-jissen/syllabus.md にあります。
  ここは「ID・分野・名前」だけの写しです。試験の範囲が変わったら、syllabus.md とこの一覧を一緒に直します（22-python-jissen.md の PY-10）。

  ■ ID の付け方（syllabus.md と同じ）
    pyj-<主教材の章>.<節>。例：pyj-3.4 ＝ 3章4節「関数の引数」。
    試験の設定（packages/cert-core/src/exam-spec.ts の PYJ）の分野は、問題数のある 15章に 1〜15 の番号を付け直したものなので、
    7章から後は分野の番号と章の番号がずれます（8章 → 分野7 など）。そのため、各節に domain（分野の番号）も持たせます。

  ■ なぜ問題に節を書くのか
    1. 「除く」の節（mypy・bisect・pytest など）や、出題のない章の問題を作ってしまわないため
    2. どの節の問題が足りないかを数えて、偏りなく作るため
*/

/** 出題範囲の節1つ */
export type PyjSyllabusItem = {
  /** 節の ID（pyj-3.4 の形） */
  id: string;
  /** 分野の番号（試験の設定の分野。1〜15） */
  domain: number;
  /** 主教材の章の番号 */
  chapter: number;
  /** 節の名前（目次の節の名前を短くしたもの。モジュールの名前など） */
  name: string;
};

/** 確かめた版と日（形式チェックの表示と、見直しの目安に使う） */
export const PYJ_SYLLABUS_VERSION = "2026-12-01 からの出題範囲（改訂新版の主教材）。2026-12-15 に確認";

/**
 * 章ごとの節（[分野, 章, [[節の番号, 名前], …]]）。「除く」の節は書かない。
 * 節の番号は主教材の目次のまま（9章は 9.3・9.5 が除かれるので 1・2・4・6・7）。
 */
const SECTIONS: readonly (readonly [number, number, readonly (readonly [number, string])[]])[] = [
  [1, 1, [[1, "pip"], [2, "venv（仮想環境）"], [3, "uv"]]],
  [2, 2, [[1, "PEP 8"], [2, "Ruff"]]],
  [3, 3, [[1, "例外処理"], [2, "with 文"], [3, "構造的パターンマッチ"], [4, "関数の引数"], [5, "アンパック"], [6, "内包表記・ジェネレーター式"], [7, "ジェネレーター"], [8, "デコレーター"]]],
  [4, 4, [[1, "class 構文"], [2, "属性とメソッド"], [3, "継承"], [4, "dataclass"], [5, "オブジェクト関連関数"]]],
  [5, 5, [[1, "型ヒント"]]],
  [6, 6, [[1, "str・string"], [2, "f-string"], [3, "t-string"], [4, "re（正規表現）"], [5, "unicodedata"]]],
  [7, 8, [[1, "datetime"], [2, "time"], [3, "zoneinfo"]]],
  [8, 9, [[1, "sorted・sort・operator"], [2, "collections"], [4, "enum"], [6, "itertools"], [7, "copy"]]],
  [9, 10, [[1, "os"], [2, "io"], [3, "sys"], [4, "argparse"]]],
  [10, 11, [[1, "pathlib"], [2, "tempfile"], [3, "shutil"]]],
  [11, 13, [[1, "csv"], [2, "json"], [3, "tomllib"]]],
  [12, 14, [[1, "urllib.parse"], [2, "urllib.request"], [5, "base64"]]],
  [13, 16, [[1, "doctest"], [2, "unittest"], [3, "unittest.mock"]]],
  [14, 17, [[1, "pdb・breakpoint"], [2, "timeit"], [4, "logging"]]],
  [15, 18, [[1, "secrets"], [2, "hashlib"]]],
];

/** 出題範囲の節の一覧（分野の順） */
export const PYJ_SYLLABUS: readonly PyjSyllabusItem[] = SECTIONS.flatMap(([domain, chapter, items]) =>
  items.map(([no, name]) => ({ id: `pyj-${chapter}.${no}`, domain, chapter, name })),
);

/**
 * 節の ID から節を探す。
 *
 * @param id 節の ID（key の syllabus。JSON から読んだ値なので、型は分からない前提）
 * @returns 節。知らない ID（「除く」の節を含む）なら undefined
 */
export function findPyjSyllabusItem(id: unknown): PyjSyllabusItem | undefined {
  return typeof id === "string" ? PYJ_SYLLABUS.find((s) => s.id === id) : undefined;
}
