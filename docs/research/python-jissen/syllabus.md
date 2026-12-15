# Python 3 実践試験：出題範囲の節の一覧（PY-1。2026-12-15）

問題を作る担当に渡す「範囲の表」。問題の key の `syllabus` には、下の表の ID（`pyj-3.4` の形）を書く。

## 出どころ

- 章ごとの問題数と「除く」の注：試験のページ https://www.pythonic-exam.com/exam/jissen （2026-12-01 からの表。2026-12-15 に確認）
- 節の番号と名前：主教材の出版社のページの目次 https://gihyo.jp/book/2026/978-4-297-15489-9 （2026-12-15 に確認。目次は節までで、その下の見出しは公開されていない）
- 表の下の文：「出題は、主教材からほとんどのサードパーティ製パッケージを除いています。」（試験のページ）

**この表にあるのは「節の名前」だけ。** 本の文・コード・説明は見ない・写さない。中身は Python 3.14 の公式ドキュメント（https://docs.python.org/3.14/ ）から作る。

## ID の付け方

- `pyj-<主教材の章>.<節>`。例：`pyj-3.4` ＝ 3章4節「関数の引数」。
- 分野（`exam-spec.ts` の `PYJ` の domain）は、問題数のある章だけを 1〜15 に番号を付け直したもの。**7章から後は、分野の番号と章の番号がずれる**（下の表の「分野」の列）。
- 「除く」の節は ID を付けない（出題しない）。

## 表

| 分野 | 章 | 章の名前 | 本番の数 | ID | 節の名前 | 公式ドキュメント |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | Pythonの環境 | 1 | pyj-1.1 | pip | https://pip.pypa.io/ ・ https://packaging.python.org/ |
| | | | | pyj-1.2 | venv（仮想環境） | https://docs.python.org/3.14/library/venv.html |
| | | | | pyj-1.3 | uv | https://docs.astral.sh/uv/ |
| 2 | 2 | コーディング規約 | 2 | pyj-2.1 | PEP 8 | https://peps.python.org/pep-0008/ |
| | | | | pyj-2.2 | Ruff | https://docs.astral.sh/ruff/ |
| 3 | 3 | Pythonの言語仕様 | 7 | pyj-3.1 | 例外処理 | tutorial/errors・reference/compound_stmts |
| | | | | pyj-3.2 | with 文 | reference/compound_stmts・library/contextlib |
| | | | | pyj-3.3 | 構造的パターンマッチ | reference/compound_stmts（match）・PEP 636 |
| | | | | pyj-3.4 | 関数の引数 | tutorial/controlflow・reference/compound_stmts |
| | | | | pyj-3.5 | アンパック | tutorial/datastructures・reference/expressions |
| | | | | pyj-3.6 | 内包表記・ジェネレーター式 | tutorial/datastructures・reference/expressions |
| | | | | pyj-3.7 | ジェネレーター | reference/expressions（yield）・glossary |
| | | | | pyj-3.8 | デコレーター | glossary・library/functools（wraps） |
| 4 | 4 | Pythonのクラス | 3 | pyj-4.1 | class 構文 | tutorial/classes |
| | | | | pyj-4.2 | 属性とメソッド | tutorial/classes・library/functions（property・classmethod・staticmethod） |
| | | | | pyj-4.3 | 継承 | tutorial/classes・library/functions（super） |
| | | | | pyj-4.4 | dataclass | library/dataclasses |
| | | | | pyj-4.5 | オブジェクト関連関数 | library/functions（isinstance・getattr・hasattr など） |
| 5 | 5 | 型ヒント | 2 | pyj-5.1 | 型ヒント | library/typing・PEP 484 |
| 6 | 6 | テキストの処理 | 4 | pyj-6.1 | str・string | library/stdtypes（str）・library/string |
| | | | | pyj-6.2 | f-string | reference/lexical_analysis（f-strings）・library/string（書式指定） |
| | | | | pyj-6.3 | t-string | library/string.templatelib・PEP 750 |
| | | | | pyj-6.4 | re（正規表現） | library/re |
| | | | | pyj-6.5 | unicodedata | library/unicodedata |
| 7 | 8 | 日付と時刻の処理 | 2 | pyj-8.1 | datetime | library/datetime |
| | | | | pyj-8.2 | time | library/time |
| | | | | pyj-8.3 | zoneinfo | library/zoneinfo |
| 8 | 9 | データ型とアルゴリズム | 5 | pyj-9.1 | sorted・sort・operator | howto/sorting・library/operator |
| | | | | pyj-9.2 | collections | library/collections |
| | | | | pyj-9.4 | enum | library/enum |
| | | | | pyj-9.6 | itertools | library/itertools |
| | | | | pyj-9.7 | copy | library/copy |
| 9 | 10 | 汎用OS・ランタイムサービス | 2 | pyj-10.1 | os | library/os |
| | | | | pyj-10.2 | io | library/io |
| | | | | pyj-10.3 | sys | library/sys |
| | | | | pyj-10.4 | argparse | library/argparse |
| 10 | 11 | ファイルとディレクトリへのアクセス | 2 | pyj-11.1 | pathlib | library/pathlib |
| | | | | pyj-11.2 | tempfile | library/tempfile |
| | | | | pyj-11.3 | shutil | library/shutil |
| 11 | 13 | 特定のデータフォーマットを扱う | 2 | pyj-13.1 | csv | library/csv |
| | | | | pyj-13.2 | json | library/json |
| | | | | pyj-13.3 | tomllib | library/tomllib |
| 12 | 14 | インターネット上のデータを扱う | 2 | pyj-14.1 | urllib.parse | library/urllib.parse |
| | | | | pyj-14.2 | urllib.request | library/urllib.request |
| | | | | pyj-14.5 | base64 | library/base64 |
| 13 | 16 | テスト | 3 | pyj-16.1 | doctest | library/doctest |
| | | | | pyj-16.2 | unittest | library/unittest |
| | | | | pyj-16.3 | unittest.mock | library/unittest.mock |
| 14 | 17 | デバッグ | 2 | pyj-17.1 | pdb・breakpoint | library/pdb・library/functions（breakpoint） |
| | | | | pyj-17.2 | timeit | library/timeit |
| | | | | pyj-17.4 | logging | library/logging・howto/logging |
| 15 | 18 | 暗号関連 | 1 | pyj-18.1 | secrets | library/secrets |
| | | | | pyj-18.2 | hashlib | library/hashlib |

「公式ドキュメント」の列の `library/re` などは https://docs.python.org/3.14/library/re.html の略。

## 出題しない節（試験のページの注）

| 章 | 除く節 |
| --- | --- |
| 5 | 5.2 mypy・5.3 一歩進んだ型ヒントの活用 |
| 8 | 8.4 dateutil |
| 9 | 9.3 bisect・9.5 pprint |
| 10 | 10.5 click |
| 13 | 13.4 PyYAML・13.5 openpyxl・13.6 Pillow |
| 14 | 14.3 Requests・14.4 HTTPX |
| 16 | 16.4 pytest |
| 17 | 17.3 traceback |
| 18 | 18.3 cryptography |
| 7・12・15・19 | 章ごと出題なし |

- 残るサードパーティのものは、1章の pip・uv と、2章の Ruff だけ。これらは公式の文書（pip・uv・Ruff のドキュメント）で確かめる。
- 5章は 5.1 だけなので、型ヒントの「書き方と意味」（`list[int]`・`X | None`・`Callable` など）を問い、mypy の動き・Protocol などの進んだ使い方は問わない。

## 公式の例題の形（形だけ。中身は写さない）

| 例題 | 形 | コード | 選択肢 |
| --- | --- | --- | --- |
| 1 | 空欄に入るものを選ぶ。実行結果が示されている | 2行（1行が空欄） | 4つ。すべて式（コード） |
| 2 | 書きかえた正しいコードを選ぶ | 4行 | 4つ。すべてコード |
| 3 | エラーになるものを選ぶ | 3行（1行が空欄） | 4つ。すべてコード |
| 4 | 空欄に入るものを選ぶ。実行結果が示されている | 3行（1行が空欄） | 4つ。すべてコード |

分かったこと：

1. **選択肢がコード**の問題が中心。画面では選択肢を等幅の文字で出したい（PY-4 で、選択肢をコードとして出すしくみを足す。今の cert-ui の選択肢はふつうの文字）。
2. **空欄（【1】）を埋める形**が多い。本文のコードの中に `【1】` と書き，選択肢で埋める。
3. コードは短い（2〜4行）。このサイトも 15行までを目安にする。
4. 4択・正解は1つ。
