"""
alg-0199（単方向リストの末尾の k 個を先頭に移す）のトレース表を作るプログラム。
空欄 a〜c に正解（len − (k mod len) − 1，newHead ← p.next，p.next ← 未定義）を入れて，
1 → 2 → 3 → 4 → 5 のリストに rotate(head, 7) を行い，
処理の区切りごとに，tail・len・p・newHead が参照する要素の値と，そのときのリストの様子を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，どの要素数・どの k でも正しい並びを返し，
記述の並びも合うことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, val):
        self.val = val
        self.next = None


def make(vals):
    head = None
    for v in reversed(vals):
        e = ListElement(v)
        e.next = head
        head = e
    return head


def walk(e, limit=50):
    """先頭からたどった値の並び。環になっていて終わらないときは「終わらない」を返す"""
    out = []
    while e is not None:
        out.append(e.val)
        e = e.next
        if len(out) > limit:
            return "終わらない"
    return out


# 空欄 a：新しい末尾の要素まで進む回数
A = {
    "len − (k mod len) − 1": lambda ln, k: ln - mod(k, ln) - 1,
    "len − (k mod len)": lambda ln, k: ln - mod(k, ln),
    "len − k − 1": lambda ln, k: ln - k - 1,
    "(k mod len) − 1": lambda ln, k: mod(k, ln) - 1,
}
SAVE = "newHead ← p.next"
CUT = "p.next ← 未定義"


def val(e):
    return "未定義" if e is None else e.val


def rotate(head, k, a, b, c, trace=False):
    tail = head
    p = head
    new_head = None
    ln = 1
    while tail.next is not None:
        tail = tail.next
        ln = ln + 1
    if trace:
        emit(["末尾までたどる", val(tail), ln, val(p), val(new_head), "1 → 2 → 3 → 4 → 5"])
    tail.next = head  # 環にする
    if trace:
        emit(["末尾を先頭につなぐ", val(tail), ln, val(p), val(new_head), "1 → 2 → 3 → 4 → 5 → 1 → …（環）"])
    for i in range(1, A[a](ln, k) + 1):
        p = p.next
        if trace:
            emit([f"p を進める（i ＝ {i}）", val(tail), ln, val(p), val(new_head), "1 → 2 → 3 → 4 → 5 → 1 → …（環）"])
    for stmt in (b, c):
        if stmt == SAVE:
            new_head = p.next
            if trace:
                emit([SAVE, val(tail), ln, val(p), val(new_head), "1 → 2 → 3 → 4 → 5 → 1 → …（環）"])
        else:
            p.next = None
            if trace:
                emit([CUT, val(tail), ln, val(p), val(new_head), " → ".join(str(v) for v in walk(new_head))])
    return new_head


def expected(vals, k):
    """確かめ用の別の方法：末尾の要素を先頭に移す操作を k 回繰り返す"""
    out = list(vals)
    for _ in range(k):
        out = [out[-1]] + out[:-1]
    return out


def works(a, b, c):
    """要素数 1〜6，k が 0〜13 の全ての組合せで，正しい並びを返すか"""
    for n in range(1, 7):
        vals = list(range(1, n + 1))
        for k in range(0, 14):
            if walk(rotate(make(vals), k, a, b, c)) != expected(vals, k):
                return False
    return True


if __name__ == "__main__":
    VALS, K = [1, 2, 3, 4, 5], 7
    OK = ("len − (k mod len) − 1", SAVE, CUT)
    D = walk(rotate(make(VALS), K, *OK, trace=True))
    assert D == [4, 5, 1, 2, 3] == expected(VALS, K)

    CHOICES = {
        "ア": ("len − (k mod len)", SAVE, CUT, [5, 1, 2, 3, 4]),
        "イ": ("len − (k mod len) − 1", CUT, SAVE, [4, 5, 1, 2, 3]),
        "ウ": ("len − (k mod len) − 1", SAVE, CUT, [4, 5, 1, 2, 3]),
        "エ": ("len − k − 1", SAVE, CUT, [2, 3, 4, 5, 1]),
        "オ": ("(k mod len) − 1", SAVE, CUT, [3, 4, 5, 1, 2]),
    }
    assert [k for k, (a, b, c, d) in CHOICES.items() if works(a, b, c) and d == D] == ["ウ"]
    # 誤りの選択肢の並びが，その空欄で動かしたときの結果であること
    assert walk(rotate(make(VALS), K, *CHOICES["ア"][:3])) == [5, 1, 2, 3, 4]  # 切る位置が一つ後ろにずれる
    assert rotate(make(VALS), K, *CHOICES["イ"][:3]) is None  # 先に環を切ると，新しい先頭を失う
    assert walk(rotate(make(VALS), K, *CHOICES["エ"][:3])) == [2, 3, 4, 5, 1]  # 余りを取らないと for が1回も回らない
    assert walk(rotate(make(VALS), K, *CHOICES["オ"][:3])) == [3, 4, 5, 1, 2]  # 先頭の k 個を末尾に移す（逆向き）
    # エは，k が len より小さいときは正しく動く（違いが出るのは k ≧ len のとき）
    assert walk(rotate(make(VALS), 2, *CHOICES["エ"][:3])) == [4, 5, 1, 2, 3]
