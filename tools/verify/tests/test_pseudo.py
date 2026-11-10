"""
pseudo.py（擬似言語の配列など）の単体テスト。
検証のすべての結果がこの部品に頼るので、「1から始まる」「範囲の外はエラー」を特に確かめます。
"""
import pytest

from pseudo import Array, Array2D, PseudoIndexError, div, mod


def test_要素番号は1から始まる():
    a = Array([10, 20, 30])
    assert a[1] == 10 and a[3] == 30
    assert a.length == 3 and len(a) == 3


@pytest.mark.parametrize("bad", [0, -1, 4, 1.0, True, "1"])
def test_範囲の外や整数でない番号はエラー(bad):
    a = Array([10, 20, 30])
    with pytest.raises(PseudoIndexError):
        a[bad]
    with pytest.raises(PseudoIndexError):
        a[bad] = 1


def test_スライスは使えない():
    with pytest.raises(PseudoIndexError):
        Array([1, 2])[1:2]


def test_書き込みと末尾への追加():
    a = Array.of_length(2)
    assert a.to_list() == [None, None]
    a[2] = 5
    a.append(7)
    assert a == [None, 5, 7] and a.length == 3
    assert repr(Array([1, 2])) == "{1, 2}"


def test_二次元配列():
    t = Array2D.of_size(2, 3, 0)
    t[2, 3] = 9
    assert t[2, 3] == 9 and t.rows == 2 and t.cols == 3
    assert t == [[0, 0, 0], [0, 0, 9]]
    for bad in [(0, 1), (3, 1), (1, 4), (1, 0)]:
        with pytest.raises(PseudoIndexError):
            t[bad]
    with pytest.raises(PseudoIndexError):
        t[1]  # 1行分の取り出しは擬似言語にない


def test_商と余りはIPAと同じ():
    assert div(7, 2) == 3 and mod(7, 2) == 1
    assert div(-7, 2) == -3 and mod(-7, 2) == -1  # Python の // と % とは違う
    with pytest.raises(ZeroDivisionError):
        div(1, 0)


def test_末尾と先頭の要素の削除():
    # スタック（末尾から取り出す）とキュー（先頭から取り出す）の操作。取り出したあと、番号は1から詰まる
    a = Array([1, 2, 3])
    assert a.remove_last() == 3 and a.to_list() == [1, 2]
    assert a.remove_first() == 1 and a.to_list() == [2] and a[1] == 2
    a.remove_last()
    with pytest.raises(PseudoIndexError):
        a.remove_last()
    with pytest.raises(PseudoIndexError):
        a.remove_first()


def test_問題文が0から始まると決めた配列():
    # base=0 は、問題文が「要素番号は 0 から始まる」と明記している配列だけに使う。範囲の外がエラーなのは同じ
    a = Array([10, 20], base=0)
    assert a[0] == 10 and a[1] == 20
    with pytest.raises(PseudoIndexError):
        a[2]
    with pytest.raises(PseudoIndexError):
        a[-1]
    t = Array2D.of_size(2, 3, fill=0, base=0)
    t[1, 2] = 5
    assert t[1, 2] == 5 and t.to_lists() == [[0, 0, 0], [0, 0, 5]]
    with pytest.raises(PseudoIndexError):
        t[2, 0]
