"""
alg-0260（スタックを使ったパスの整理：「.」と空の名前を読み飛ばし，「..」で一つ上のフォルダに戻る）のトレース表を作るプログラム。
空欄 a，b に正解（stの要素数 > 0，name ≠ "." and name ≠ ""）を入れて，解説で使うパスで関数 simplify を動かし，
名前を1つ処理するたびに，k・name・行った処理・st の中身を，トレース表の1行として出力します。
あわせて，解答群のうち正解（イ）の組合せだけが，でたらめに作ったパスの全てで
「整理した結果」の見本と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "stの要素数 > 0": lambda st: st.length > 0,
    "stの要素数 > 1": lambda st: st.length > 1,
}
B = {
    'name ≠ "."': lambda name: name != ".",
    'name ≠ "." and name ≠ ""': lambda name: name != "." and name != "",
    'name ≠ "." or name ≠ ""': lambda name: name != "." or name != "",
}


def fmt(st):
    return "{" + ", ".join(f'"{v}"' for v in st) + "}"


def simplify(names_list, a, b, trace=False):
    names = Array(names_list)
    st = Array([])
    for k in range(1, names.length + 1):
        name = names[k]
        act = "なし"
        if name == "..":
            if A[a](st):
                st.remove_last()
                act = "取り出す"
        elif B[b](name):
            st.append(name)
            act = "積む"
        if trace:
            emit([k, f'"{name}"', act, fmt(st)])
    if st.length == 0:
        return "/"
    result = ""
    for k in range(1, st.length + 1):
        result = result + "/" + st[k]
    return result


def expected(names):
    """見本：Python の list で同じ決まりどおりに整理したもの"""
    out = []
    for name in names:
        if name == "..":
            if out:
                out.pop()
        elif name not in (".", ""):
            out.append(name)
    return "/" + "/".join(out)


CA, CB = "stの要素数 > 0", 'name ≠ "." and name ≠ ""'
EXAMPLE = ["", "data", "..", "..", "img", ".", "", "2026", "11", ".."]
assert simplify(EXAMPLE, CA, CB, trace=True) == "/img/2026"

CHOICES = {
    "ア": ("stの要素数 > 0", 'name ≠ "."'),
    "イ": ("stの要素数 > 0", 'name ≠ "." and name ≠ ""'),
    "ウ": ("stの要素数 > 0", 'name ≠ "." or name ≠ ""'),
    "エ": ("stの要素数 > 1", 'name ≠ "."'),
    "オ": ("stの要素数 > 1", 'name ≠ "." and name ≠ ""'),
    "カ": ("stの要素数 > 1", 'name ≠ "." or name ≠ ""'),
}

rnd = random.Random(20261130)
TESTS = [EXAMPLE, ["", ".."], ["", "x", ".."], ["", "x", "", "y"], ["", "."]]
for _ in range(3000):
    TESTS.append([""] + [rnd.choice(["a", "b", "c", ".", "..", ""]) for _ in range(rnd.randint(0, 8))])


def ok(a, b):
    return all(simplify(t, a, b) == expected(t) for t in TESTS)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
# 誤りの選択肢が，問題文の例のパスでどうなるか（choiceNotes の根拠）
assert simplify(EXAMPLE, *CHOICES["ア"]) == "/img//2026"
assert simplify(EXAMPLE, *CHOICES["ウ"]) == "/img/.//2026"
assert simplify(EXAMPLE, *CHOICES["エ"]) == "//img//2026"
assert simplify(EXAMPLE, *CHOICES["カ"]) == "//img/.//2026"
assert simplify(EXAMPLE, *CHOICES["オ"]) == "/data/img/2026"
assert simplify(["", "x", ".."], *CHOICES["オ"]) == "/x"
