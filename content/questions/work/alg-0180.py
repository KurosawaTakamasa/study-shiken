"""
alg-0180（入れ子になった繰返しの略記の展開：回数のスタックと文字列のスタック）のトレース表を作るプログラム。
空欄 a に正解（prev + repeat(cur, cnt)）を入れて expand("2[A3[B]C]") を動かし，1文字を処理するたびに，
i，c，num，cur，strSt，numSt を，トレース表の1行として出力します。
あわせて，再帰で書いた別の作り方の展開と比べて，空欄 a の候補のうち正解だけが仕様どおりに動くこと，
解答群のうち正解の組合せがただ一つであることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def repeat(t, n):
    return t * n


A = {
    "prev + repeat(cur, cnt)": lambda prev, cur, cnt: prev + repeat(cur, cnt),
    "repeat(cur, cnt) + prev": lambda prev, cur, cnt: repeat(cur, cnt) + prev,
    "repeat(prev, cnt) + cur": lambda prev, cur, cnt: repeat(prev, cnt) + cur,
    "repeat(prev + cur, cnt)": lambda prev, cur, cnt: repeat(prev + cur, cnt),
}


def fmt_s(st):
    return "{" + ", ".join('"' + v + '"' for v in st) + "}"


def fmt_n(st):
    return "{" + ", ".join(str(v) for v in st) + "}"


def expand(s, a="prev + repeat(cur, cnt)", trace=False):
    str_st = Array([])
    num_st = Array([])
    cur = ""
    num = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        if c.isdigit():
            num = int(c)
        elif c == "[":
            str_st.append(cur)
            num_st.append(num)
            cur = ""
        elif c == "]":
            prev = str_st[str_st.length]
            str_st.remove_last()
            cnt = num_st[num_st.length]
            num_st.remove_last()
            cur = A[a](prev, cur, cnt)
        else:
            cur = cur + c
        if trace:
            emit([i, c, num, '"' + cur + '"', fmt_s(str_st), fmt_n(num_st)])
    return cur


def reference(s):
    """仕様どおりの展開を，再帰で（スタックを使わずに）書いたもの。expand と別の作り方で確かめるために使う"""

    def parse(pos):
        out = ""
        while pos < len(s) and s[pos] != "]":
            if s[pos].isdigit():
                n = int(s[pos])
                inner, pos = parse(pos + 2)  # 数字の次は必ず "["
                out += inner * n
                pos += 1  # "]" を読み飛ばす
            else:
                out += s[pos]
                pos += 1
        return out, pos

    return parse(0)[0]


INPUT = "2[A3[B]C]"
CORRECT_A = "prev + repeat(cur, cnt)"
CORRECT_B = expand(INPUT, trace=True)
assert CORRECT_B == "ABBBCABBBC" == reference(INPUT)

# 空欄 a の候補のうち，いろいろな入力で仕様どおりに動くのは正解だけ
TESTS = ["A2[B]", "2[A3[B]C]", "X2[A3[B]]C", "3[AB]", "A2[B2[C]D]E", "ABC", "2[A]3[B]", "X2[Y]"]
OK_A = [a for a in A if all(expand(t, a) == reference(t) for t in TESTS)]
assert OK_A == [CORRECT_A]
# 問題文の例（"A2[B]" は "ABB"）だけでも，誤りの候補は全て外れる
assert [a for a in A if expand("A2[B]", a) == "ABB"] == [CORRECT_A]

CHOICES = {
    "ア": ("prev + repeat(cur, cnt)", "ABBCABBCABBC"),
    "イ": ("repeat(cur, cnt) + prev", "ABBBCABBBC"),
    "ウ": ("repeat(cur, cnt) + prev", "BBBACBBBAC"),
    "エ": ("prev + repeat(cur, cnt)", "ABBBCABBBC"),
    "オ": ("repeat(prev, cnt) + cur", "AAABC"),
    "カ": ("repeat(prev + cur, cnt)", "ABABABCABABABC"),
}
# 誤りの選択肢の b が，どの取り違えから来るかを確かめる
assert reference("3[A2[B]C]") == CHOICES["ア"][1]  # 回数の 2 と 3 を逆に当てはめた
assert expand(INPUT, "repeat(cur, cnt) + prev") == CHOICES["ウ"][1]
assert expand(INPUT, "repeat(prev, cnt) + cur") == CHOICES["オ"][1]
assert expand(INPUT, "repeat(prev + cur, cnt)") == CHOICES["カ"][1]
assert [k for k, (a, b) in CHOICES.items() if a in OK_A and b == CORRECT_B] == ["エ"]
