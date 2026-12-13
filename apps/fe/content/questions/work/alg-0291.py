"""
alg-0291（通し番号から座席の列と番号を求める）のトレース表を作るプログラム。
空欄 a，b に正解を入れた関数 seatCode を，1列が 6 席のときの通し番号 1，6，7，12，13 で動かし，
row・num・戻り値を，トレース表の1行として出力します。
あわせて，解答群の5つの組合せのうち正解（エ）だけが，全ての通し番号と席数で正しいことを assert で確かめます。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "k ÷ w の商 + 1": lambda k, w: k // w + 1,
    "(k + w − 1) ÷ w の商": lambda k, w: (k + w - 1) // w,
}
B = {
    "k mod w": lambda k, w: k % w,
    "(k − 1) mod w + 1": lambda k, w: (k - 1) % w + 1,
    "(k + w − 1) mod w": lambda k, w: (k + w - 1) % w,
}


def seat_code(k, w, a="(k + w − 1) ÷ w の商", b="(k − 1) mod w + 1"):
    row = A[a](k, w)
    num = B[b](k, w)
    return row * 100 + num


def expected(k, w):
    """席を1つずつ数えて求める（確かめ用）"""
    row, num = 1, 1
    for _ in range(k - 1):
        num += 1
        if num > w:
            row, num = row + 1, 1
    return row * 100 + num


for k in [1, 6, 7, 12, 13]:
    code = seat_code(k, 6)
    emit([k, code // 100, code % 100, code])
    assert code == expected(k, 6)

CHOICES = {
    "ア": ("k ÷ w の商 + 1", "k mod w"),
    "イ": ("k ÷ w の商 + 1", "(k − 1) mod w + 1"),
    "ウ": ("(k + w − 1) ÷ w の商", "k mod w"),
    "エ": ("(k + w − 1) ÷ w の商", "(k − 1) mod w + 1"),
    "オ": ("(k + w − 1) ÷ w の商", "(k + w − 1) mod w"),
}


def ok(a, b):
    return all(seat_code(k, w, a, b) == expected(k, w) for w in range(2, 13) for k in range(1, 8 * w + 1))


assert [key for key, (a, b) in CHOICES.items() if ok(a, b)] == ["エ"]
# 解説に書いた値：w = 6 のとき
assert seat_code(6, 6, *CHOICES["ア"]) == 200 and seat_code(6, 6, *CHOICES["イ"]) == 206
assert seat_code(6, 6, *CHOICES["ウ"]) == 100 and seat_code(1, 6, *CHOICES["オ"]) == 100
assert seat_code(6, 6, *CHOICES["オ"]) == 105 and seat_code(7, 6, *CHOICES["オ"]) == 200
