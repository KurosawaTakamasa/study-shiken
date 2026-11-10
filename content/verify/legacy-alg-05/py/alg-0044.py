"""
alg-0044：インスタンスの参照（a.value と c.value の出力）

Counter 型の変数には「インスタンスの参照」が入る。b ← a とすると，
a と b は同じインスタンスを指す（コピーではない）。Python のオブジェクトも参照で扱われるので，
同じ動きになる。比較のため，「代入でコピーが作られる」と誤解した場合の結果も出し，
参照とコピーで結果が変わることを確かめる（コピーと誤解した結果 (3,3) は解答群にない）。
"""
import copy
from pseudo import report


class Counter:
    """クラス Counter：メンバ変数 value。Counter() で value=0。add(n) で value に n を加える。"""

    def __init__(self):
        self.value = 0

    def add(self, n):
        self.value = self.value + n


def main(assign):
    """assign は代入のしかた（参照の代入なら x をそのまま返す，コピーなら複製を返す）"""
    a = Counter()          # Counter: a ← Counter()
    b = assign(a)          # Counter: b ← a
    c = Counter()          # Counter: c ← Counter()
    a.add(3)               # a.add(3)
    b.add(5)               # b.add(5)
    c.add(a.value)         # c.add(a.value)
    b = assign(c)          # b ← c
    b.add(1)               # b.add(1)
    return (a.value, c.value)   # a.value と c.value をこの順に出力する


ref_result = main(lambda x: x)                 # 問題文どおり：参照の代入
copy_result = main(lambda x: copy.copy(x))     # 誤解：代入でコピーされる場合
print("参照の代入:", ref_result, " コピーと誤解:", copy_result)

OPTIONS = {"ア": (3, 4), "イ": (9, 9), "ウ": (8, 8), "エ": (3, 9), "オ": (8, 9)}
correct, notes = [], {}
for mark, val in OPTIONS.items():
    if val == ref_result:
        correct.append(mark)
        notes[mark] = f"{val}：参照の代入で実行した結果と一致"
    else:
        extra = "（代入でコピーされると誤解した場合の結果）" if val == copy_result else ""
        notes[mark] = f"{val}：実行結果 {ref_result} と違う{extra}"
report(correct, notes)
