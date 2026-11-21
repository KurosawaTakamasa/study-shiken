"""
alg-0252（段ごとに空白と記号の個数が変わる山の形の出力：二重の繰返し）のトレース表を作るプログラム。
空欄 a，b に正解（n − i，2 × i − 1）を入れて手続 pyramid(6) を動かし，
段 i ごとに 空白の個数・記号の個数・それまでの空白の総数・記号の総数 をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文の出力例（n ＝ 4 の山の形）と同じ形を出力し，
かつ記述中の総数が n ＝ 6 で正しいことを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "n − i": lambda n, i: n - i,
    "i − 1": lambda n, i: i - 1,
}
B = {
    "2 × i − 1": lambda i: 2 * i - 1,
    "i": lambda i: i,
    "2 × i + 1": lambda i: 2 * i + 1,
}


def pyramid(n, a, b, trace=False):
    """出力する文字列（空白は「.」で表す）と，空白・記号の総数を返す"""
    lines = []
    sp_total = st_total = 0
    for i in range(1, n + 1):
        sp = A[a](n, i)
        st = B[b](i)
        lines.append("." * sp + "*" * st)
        sp_total += sp
        st_total += st
        if trace:
            emit([i, sp, st, sp_total, st_total])
    return "\n".join(lines), sp_total, st_total


EXAMPLE4 = "...*\n..***\n.*****\n*******"  # 問題文に示す n ＝ 4 の出力例

_, SP, ST = pyramid(6, "n − i", "2 × i − 1", trace=True)
assert (SP, ST) == (15, 36)

CHOICES = {
    "ア": ("i − 1", "2 × i − 1", "15，36"),
    "イ": ("n − i", "i", "15，21"),
    "ウ": ("n − i", "2 × i − 1", "21，36"),
    "エ": ("n − i", "2 × i − 1", "15，36"),
    "オ": ("n − i", "2 × i + 1", "15，48"),
}


def ok(a, b, c):
    text4, _, _ = pyramid(4, a, b)
    _, sp, st = pyramid(6, a, b)
    return text4 == EXAMPLE4 and f"{sp}，{st}" == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]
# 誤りの選択肢の総数がどこから来るか
assert pyramid(6, "i − 1", "2 × i − 1")[1:] == (15, 36)  # 逆向き（右が揃わない）形だが総数は同じ
assert pyramid(6, "n − i", "i")[1:] == (15, 21)
assert pyramid(6, "n − i", "2 × i + 1")[1:] == (15, 48)
assert sum(6 - i + 1 for i in range(1, 7)) == 21  # ウ：空白を1個多く数えた場合（n − i + 1 の和）
