"""
================================================================
pseudo.py：IPA の擬似言語を Python で再現するための部品
================================================================
問題の検証（スキル kamokub-question-verify）で、擬似言語のプログラムを Python に書き直して
実際に動かすときに使います。

■ なぜ専用の配列クラスが要るのか
  IPA の擬似言語（基本情報技術者試験 科目B）では、配列の要素番号は「1から」始まります。
  Python の list は「0から」なので、そのまま書き直すと、
    - data[1] が「2番目の要素」を指してしまう
    - data[0] がエラーにならず、こっそり先頭の要素を読んでしまう
    - data[-1] が「最後の要素」を読んでしまう（擬似言語ではありえない）
  といった「ずれ」が起き、本当は誤りの選択肢が正しく見えたり、その逆が起きたりします。
  そこで、要素番号が1から始まり、範囲の外（0、負の数、要素数より大きい番号）を使ったら
  その場でエラー（PseudoIndexError）にする配列クラス Array を作り、検証では必ずこれを使います。
  エラーになった選択肢は「実行時エラーになるので誤り」と判定できます。

■ 使い方（例）
    from pseudo import Array, Array2D, div, mod

    data = Array([3, 1, 2])        # {3, 1, 2}
    data[1]                        # → 3（1番目）
    data.length                    # → 3（「dataの要素数」）
    data[0]                        # → PseudoIndexError（擬似言語にない番号）

    empty = Array.of_length(5)     # 要素数5、中身は未定義（None）の配列
    table = Array2D.of_size(3, 4)  # 3行4列の二次元配列。table[2, 3] で2行3列目

■ 擬似言語の演算子との対応
    ÷ の商 … div(a, b)（0 の方向へ切り捨て。負の数も IPA の「商」と同じに扱う）
    mod   … mod(a, b)（a = b × 商 + 余り になる余り）
    ÷     … ふつうの割り算（Python の /）
    and / or / not … Python の and / or / not
"""

from __future__ import annotations

from typing import Any, Iterable, Iterator


class PseudoIndexError(IndexError):
    """擬似言語の配列で、ありえない要素番号を使ったときのエラー"""


def _check_index(index: Any, length: int, what: str, base: int = 1) -> int:
    """
    要素番号が「base 以上、base ＋ 要素数 − 1 以下の整数」かを確かめて、Python の list の位置（0から）にして返す。

    base はふつう 1（IPA の擬似言語の決まり）。問題文が「要素番号は 0 から始まる」と決めている配列だけ 0 にします。
    bool（True/False）は Python では整数の仲間ですが、要素番号に使うのは書き間違いなので断ります。
    """
    if isinstance(index, bool) or not isinstance(index, int):
        raise PseudoIndexError(f"{what}の要素番号が整数ではありません：{index!r}")
    if index < base or index > base + length - 1:
        raise PseudoIndexError(f"{what}の要素番号 {index} は範囲の外です（{base}〜{base + length - 1}）")
    return index - base


class Array:
    """
    要素番号が1から始まる一次元の配列（擬似言語の「〇〇型の配列」）。

    中身は Python の list に「0から」入れておき、出し入れのときだけ番号を1つずらします。
    範囲の外の番号は、読むときも書くときも PseudoIndexError にします。
    """

    def __init__(self, values: Iterable[Any] = (), base: int = 1) -> None:
        """
        @param values 最初の要素の並び（擬似言語の {1, 2, 3} にあたる）
        @param base 最初の要素の番号。ふつうは 1。問題文が「0 から始まる」と決めている配列だけ 0 にする
        """
        self._items: list[Any] = list(values)
        self.base = base

    @classmethod
    def of_length(cls, length: int, fill: Any = None, base: int = 1) -> "Array":
        """
        要素数を決めて配列を作る（擬似言語の「要素数 n の配列」）。

        @param length 要素数（0以上）
        @param fill 最初に入れておく値。省略すると None（＝擬似言語の「未定義」）
        @param base 最初の要素の番号（ふつうは 1）
        """
        if isinstance(length, bool) or not isinstance(length, int) or length < 0:
            raise ValueError(f"要素数は0以上の整数にしてください：{length!r}")
        return cls([fill] * length, base=base)

    @property
    def length(self) -> int:
        """要素数（擬似言語の「dataの要素数」）"""
        return len(self._items)

    def __len__(self) -> int:
        return len(self._items)

    def __getitem__(self, index: int) -> Any:
        if isinstance(index, slice):
            # 擬似言語に「範囲を切り出す」書き方はないので、使ったら書き直しの誤りとして止める
            raise PseudoIndexError("擬似言語の配列では、範囲（スライス）は使えません")
        return self._items[_check_index(index, len(self._items), "配列", self.base)]

    def __setitem__(self, index: int, value: Any) -> None:
        if isinstance(index, slice):
            raise PseudoIndexError("擬似言語の配列では、範囲（スライス）は使えません")
        self._items[_check_index(index, len(self._items), "配列", self.base)] = value

    def append(self, value: Any) -> None:
        """末尾に要素を1つ追加する（擬似言語の「data の末尾に x の値を追加する」）"""
        self._items.append(value)

    def remove_last(self) -> Any:
        """
        末尾の要素を1つ取り除き、その値を返す（擬似言語の「data の末尾の要素を削除する」。スタックの取り出しに使う）。

        要素がないときに削除するのは、擬似言語のプログラムの誤りなので、PseudoIndexError にします
        （Python の list.pop() の IndexError と区別して、「範囲の外」の誤りとして扱うため）。
        """
        if not self._items:
            raise PseudoIndexError("要素のない配列から、末尾の要素を削除しようとしました")
        return self._items.pop()

    def remove_first(self) -> Any:
        """
        先頭の要素を1つ取り除き、その値を返す（擬似言語の「queue の先頭の要素を削除する」。キューの取り出しに使う）。
        残りの要素の番号は1つずつ前に詰まります（2番目だった要素が1番目になる）。
        """
        if not self._items:
            raise PseudoIndexError("要素のない配列から、先頭の要素を削除しようとしました")
        return self._items.pop(0)

    def __iter__(self) -> Iterator[Any]:
        """要素を1番目から順に取り出す（for の書き直しや、結果の表示に使う）"""
        return iter(self._items)

    def __eq__(self, other: object) -> bool:
        if isinstance(other, Array):
            return self._items == other._items
        if isinstance(other, (list, tuple)):
            return self._items == list(other)
        return NotImplemented

    def to_list(self) -> list[Any]:
        """Python の list にする（結果を比べる・表示するときに使う。番号は0からになるので注意）"""
        return list(self._items)

    def __repr__(self) -> str:
        # 擬似言語の書き方 {1, 2, 3} に合わせて表示する
        return "{" + ", ".join(repr(v) for v in self._items) + "}"


class Array2D:
    """
    要素番号が1から始まる二次元の配列（擬似言語の「〇〇型の二次元配列」）。

    table[i, j] で i 行 j 列目を読み書きします（擬似言語の table[i, j] と同じ書き方）。
    1行分を取り出す table[i] は擬似言語にないので使えません（書き直しの誤りを防ぐため）。
    """

    def __init__(self, rows: Iterable[Iterable[Any]], base: int = 1) -> None:
        """
        @param rows 行の並び。各行の要素数は同じにする（例：{{1, 2}, {3, 4}}）
        @param base 行番号・列番号の始まり。ふつうは 1。問題文が「0 から始まる」と決めている配列だけ 0 にする
        """
        self._rows: list[list[Any]] = [list(r) for r in rows]
        self.base = base
        widths = {len(r) for r in self._rows}
        if len(widths) > 1:
            raise ValueError("二次元配列の各行の要素数がそろっていません")

    @classmethod
    def of_size(cls, rows: int, cols: int, fill: Any = None, base: int = 1) -> "Array2D":
        """行数と列数を決めて作る。中身は fill（省略すると None ＝ 未定義）。base は番号の始まり（ふつうは 1）"""
        for n in (rows, cols):
            if isinstance(n, bool) or not isinstance(n, int) or n < 0:
                raise ValueError(f"行数・列数は0以上の整数にしてください：{n!r}")
        return cls([[fill] * cols for _ in range(rows)], base=base)

    @property
    def rows(self) -> int:
        """行数（擬似言語の「table の行数」）"""
        return len(self._rows)

    @property
    def cols(self) -> int:
        """列数（擬似言語の「table の列数」）"""
        return len(self._rows[0]) if self._rows else 0

    def _pos(self, key: Any) -> tuple[int, int]:
        if not (isinstance(key, tuple) and len(key) == 2):
            raise PseudoIndexError("二次元配列は table[行, 列] の形で使います")
        i = _check_index(key[0], self.rows, "二次元配列の行", self.base)
        j = _check_index(key[1], self.cols, "二次元配列の列", self.base)
        return i, j

    def __getitem__(self, key: tuple[int, int]) -> Any:
        i, j = self._pos(key)
        return self._rows[i][j]

    def __setitem__(self, key: tuple[int, int], value: Any) -> None:
        i, j = self._pos(key)
        self._rows[i][j] = value

    def to_lists(self) -> list[list[Any]]:
        """Python の list の list にする（結果を比べる・表示するとき用）"""
        return [list(r) for r in self._rows]

    def __eq__(self, other: object) -> bool:
        if isinstance(other, Array2D):
            return self._rows == other._rows
        if isinstance(other, (list, tuple)):
            return self._rows == [list(r) for r in other]
        return NotImplemented

    def __repr__(self) -> str:
        return "{" + ", ".join("{" + ", ".join(repr(v) for v in r) + "}" for r in self._rows) + "}"


def div(a: int, b: int) -> int:
    """
    擬似言語の「a ÷ b の商」（整数の割り算）。

    Python の // は「小さいほうへ切り捨て」なので、負の数で IPA の「商」と違う値になります
    （例：-7 // 2 は -4、IPA の商は -3）。ここでは 0 の方向へ切り捨てます。
    """
    if b == 0:
        raise ZeroDivisionError("0 で割っています")
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b >= 0) else -q


def mod(a: int, b: int) -> int:
    """
    擬似言語の「a mod b」（a ÷ b の余り）。a = b × 商 + 余り になるように、div と組にして決めます。
    （正の数どうしなら Python の % と同じ）
    """
    return a - b * div(a, b)


def report(correct_options: list[str], details: dict[str, Any] | None = None) -> None:
    """
    検証の結果を、照合スクリプト（compare.py）が読める形で出力する。必ずプログラムの最後に1回だけ呼ぶ。

    @param correct_options 実行して「問題文の条件を満たした」選択肢の記号の一覧（例：["ウ"]）
    @param details 選択肢ごとの実行結果のメモ（例：{"ア": "出力 {5,4,3,2,1} にならない", ...}）。
                   誤りの選択肢が「なぜ誤りか」も、ここに残す
    最後の1行に、目印 "VERIFY_RESULT:" をつけた JSON を出します。
    """
    import json

    print("VERIFY_RESULT:" + json.dumps({"correct_options": correct_options, "details": details or {}}, ensure_ascii=False))
