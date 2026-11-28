"""
alg-0197（二次元配列に外側から渦巻き状に番号を振る）のトレース表を作るプログラム。
空欄 a，b に正解（top　と　top ≦ bottom）を入れて spiral(3, 4) を動かし，
while の1回（1周）の中の四つの処理（上の行・右の列・下の行・左の列）ごとに，
入れた番号と，その処理の後の top・bottom・left・right を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，どの行数・列数でも正しい渦巻きを作り，
記述の値（seat[2, 2]）も合うことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 空欄 a：右の列に番号を入れる for の最初の値
A = {
    "top": lambda top: top,
    "top + 1": lambda top: top + 1,
}
# 空欄 b：下の行に番号を入れる前の条件
B = {
    "top ≦ bottom": lambda top, bottom, left, right: top <= bottom,
    "left ≦ right": lambda top, bottom, left, right: left <= right,
}


def spiral(h, w, a, b, trace=False):
    seat = Array2D.of_size(h, w, fill=0)
    top, bottom, left, right = 1, h, 1, w
    n = 1
    lap = 0

    def note(name, start):
        """トレース表の1行。番号を一つも入れなかった処理は「なし」，条件で実行しなかった処理は start が None"""
        if not trace:
            return
        if start is None:
            nums = "実行しない"
        elif start == n:
            nums = "なし"
        elif start == n - 1:
            nums = str(start)
        else:
            nums = f"{start}〜{n - 1}"
        emit([lap, name, nums, top, bottom, left, right])

    while top <= bottom and left <= right:
        lap += 1
        s = n
        for i in range(left, right + 1):  # 上の行を左から右へ
            seat[top, i] = n
            n += 1
        top += 1
        note("上の行", s)
        s = n
        for i in range(A[a](top), bottom + 1):  # 右の列を上から下へ
            seat[i, right] = n
            n += 1
        right -= 1
        note("右の列", s)
        if B[b](top, bottom, left, right):
            s = n
            for i in range(right, left - 1, -1):  # 下の行を右から左へ
                seat[bottom, i] = n
                n += 1
            bottom -= 1
            note("下の行", s)
        else:
            note("下の行", None)
        if left <= right:
            s = n
            for i in range(bottom, top - 1, -1):  # 左の列を下から上へ
                seat[i, left] = n
                n += 1
            left += 1
            note("左の列", s)
        else:
            note("左の列", None)
    return seat


def expected(h, w):
    """確かめ用の別の方法：向きを変えながら1マスずつ進んで番号を入れる"""
    g = [[0] * w for _ in range(h)]
    dr, dc = [0, 1, 0, -1], [1, 0, -1, 0]
    r = c = d = 0
    for n in range(1, h * w + 1):
        g[r][c] = n
        nr, nc = r + dr[d], c + dc[d]
        if not (0 <= nr < h and 0 <= nc < w and g[nr][nc] == 0):
            d = (d + 1) % 4
            nr, nc = r + dr[d], c + dc[d]
        r, c = nr, nc
    return g


def works(a, b):
    """1〜6行，1〜6列の全ての組合せで，正しい渦巻きになるか"""
    try:
        return all(spiral(h, w, a, b).to_lists() == expected(h, w) for h in range(1, 7) for w in range(1, 7))
    except IndexError:
        return False


if __name__ == "__main__":
    seat = spiral(3, 4, "top", "top ≦ bottom", trace=True)
    assert seat.to_lists() == [[1, 2, 3, 4], [10, 11, 12, 5], [9, 8, 7, 6]]
    C = seat[2, 2]
    assert C == 11

    CHOICES = {
        "ア": ("top", "top ≦ bottom", 11),
        "イ": ("top", "top ≦ bottom", 13),
        "ウ": ("top", "left ≦ right", 11),
        "エ": ("top", "left ≦ right", 13),
        "オ": ("top + 1", "top ≦ bottom", 10),
        "カ": ("top + 1", "left ≦ right", 12),
    }
    assert [k for k, (a, b, c) in CHOICES.items() if works(a, b) and c == C] == ["ア"]
    # 誤りの選択肢の値が，その空欄で spiral(3, 4) を動かしたときの seat[2, 2] であること
    assert spiral(3, 4, "top", "left ≦ right")[2, 2] == 13  # 同じ行を2回たどって上書きする
    assert spiral(3, 4, "top + 1", "top ≦ bottom")[2, 2] == 10  # 右上の角の下のマスを飛ばす
    assert spiral(3, 4, "top + 1", "top ≦ bottom")[2, 4] == 0
    assert spiral(3, 4, "top + 1", "left ≦ right")[2, 2] == 12
    assert spiral(3, 4, "top + 1", "left ≦ right")[2, 4] == 0
    assert not works("top", "left ≦ right") and not works("top + 1", "top ≦ bottom")
    # 行数と列数が同じときは，b が left ≦ right でも正しく動く（違いが出るのは行数と列数が異なるとき）
    assert all(spiral(n, n, "top", "left ≦ right").to_lists() == expected(n, n) for n in range(1, 7))
