"""
alg-0058：2進数の文字列の加算（addBinary）

問題の要約：
  同じ文字数の 2進数の文字列 x, y の和を 2進数の文字列で返す addBinary の、
  繰り上がり carry を求める空欄に入る式を選ぶ。例：addBinary("1011", "0110") → "10001"。

確かめ方：
  プログラムを一行ずつ書き直し、空欄に各選択肢を入れて、問題文の例と、
  1〜4桁のすべての組合せ（"0"+"0"、"1"+"1"、"1111"+"1111" などの境界を含む）を
  Python の整数の足し算の答えと比べる。÷ の商は div、mod は mod を使う。
"""
import itertools
from pseudo import div, mod, report


def to_int(c):     # 関数 int："0"/"1" → 0/1
    return {"0": 0, "1": 1}[c]


def to_str(n):     # 関数 str：0/1 → "0"/"1"（それ以外が来たら誤りなのでエラー）
    return {0: "0", 1: "1"}[n]


def add_binary(x, y, blank):
    r = ""                                       # 文字列型: r ← ""
    carry = 0                                    # 整数型: carry ← 0
    for i in range(len(x), 0, -1):               # for (i を xの文字数 から 1 まで 1 ずつ減らす)
        s = to_int(x[i - 1]) + to_int(y[i - 1]) + carry  # s ← int(x の i 文字目) + int(y の i 文字目) + carry
        r = to_str(mod(s, 2)) + r                # r ← str(s mod 2) + r
        carry = blank(s)                         # carry ← 〔空欄〕
    # endfor
    if carry == 1:                               # if (carry が 1 と等しい)
        r = "1" + r                              #   r ← "1" + r
    return r


def expected(x, y):
    """正しい和（先頭の余分な0はつけない。ただし桁数は入力の桁数以上にそろえる）"""
    v = int(x, 2) + int(y, 2)
    return format(v, f"0{len(x)}b")


OPTIONS = {
    "ア": lambda s: div(s, 2),   # s ÷ 2 の商
    "イ": lambda s: mod(s, 2),   # s mod 2
    "ウ": lambda s: s - 1,       # s − 1
    "エ": lambda s: 1,           # 1
}

CASES = [("1011", "0110")]
for n in range(1, 5):
    for xs in itertools.product("01", repeat=n):
        for ys in itertools.product("01", repeat=n):
            CASES.append(("".join(xs), "".join(ys)))

correct, notes = [], {}
for mark, blank in OPTIONS.items():
    example = None
    fails = []
    for x, y in CASES:
        try:
            got = add_binary(x, y, blank)
        except Exception as e:
            got = f"エラー({e!r})"
        if (x, y) == ("1011", "0110") and example is None:
            example = got
        if got != expected(x, y):
            fails.append(f"{x}+{y}→{got}（正しくは {expected(x, y)}）")
    ok = not fails
    notes[mark] = (f"例 addBinary(\"1011\",\"0110\") → {example}。"
                   + ("全組合せで正しい" if ok else f"誤り {len(fails)} 件、例：{fails[:2]}"))
    if ok:
        correct.append(mark)
report(correct, notes)
