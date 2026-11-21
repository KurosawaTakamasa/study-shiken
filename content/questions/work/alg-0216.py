"""
alg-0216（1の個数が偶数になるように付ける検査用のビットと，誤りの検出）のトレース表を作るプログラム。
countOnes(89)（89 は2進数で 1011001）を動かし，while の繰返しの1回ごとに，
繰返しの始めの x・x mod 2・加えた後の c・繰返しの後の x を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たし，誤りの選択肢が，
よくある間違いをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def count_ones(x, trace=False):
    c = 0
    while x > 0:
        before = x
        c = c + x % 2
        x = x // 2
        if trace:
            emit([before, before % 2, c, x])
    return c


# 空欄 a の候補
CONDS = {
    "countOnes(data) mod 2": lambda data: count_ones(data) % 2,
    "1 − (countOnes(data) mod 2)": lambda data: 1 - count_ones(data) % 2,
}
CORRECT_A = "countOnes(data) mod 2"


def make_code(data, a):
    return data * 2 + CONDS[a](data)


def has_error(code):
    return count_ones(code) % 2 == 1


DATA = 0b1011001
assert DATA == 89
assert count_ones(DATA, trace=True) == 4

# 受け取った符号：送信した8ビットの符号のうち，反転したビットの位置（上位から数えて1〜8。8が検査用のビット）
FLIPS = {
    "(一)": [3],
    "(二)": [2, 5],
    "(三)": [8],
    "(四)": [1, 8],
}


def flip(code, positions):
    for pos in positions:
        code ^= 1 << (8 - pos)
    return code


def detected(a):
    code = make_code(DATA, a)
    return "，".join(k for k, pos in FLIPS.items() if has_error(flip(code, pos)))


assert make_code(DATA, CORRECT_A) == 0b10110010
CORRECT = detected(CORRECT_A)
assert CORRECT == "(一)，(三)"

CHOICES = {
    "ア": ("countOnes(data) mod 2", "(一)，(二)，(三)，(四)"),
    "イ": ("1 − (countOnes(data) mod 2)", "(二)，(四)"),
    "ウ": ("countOnes(data) mod 2", "(一)"),
    "エ": ("countOnes(data) mod 2", "(一)，(三)"),
    "オ": ("1 − (countOnes(data) mod 2)", "(一)，(三)"),
}
assert detected(CHOICES["イ"][0]) == CHOICES["イ"][1]  # 奇数にそろえる方式と取り違えた


# 正解の一意性：a が仕様（符号全体の 1 の個数が偶数になる）どおりで，
# かつ b がこのプログラムでの結果と一致するのは「エ」だけ
def a_is_correct(a):
    return all(count_ones(make_code(d, a)) % 2 == 0 for d in range(128))


assert [k for k, (a, b) in CHOICES.items() if a_is_correct(a) and b == CORRECT] == ["エ"]
