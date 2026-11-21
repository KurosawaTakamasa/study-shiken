"""
alg-0185（料金の計算を包み重ねるオブジェクト：割増し・値引き・下限を適用する順序）のトレース表を作るプログラム。
空欄 a に正解（inner.amount()）を入れて手続 main を動かし，f1・f2・f3 のそれぞれについて，
内側のインスタンスから順に amount() が返す値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文どおりの動きの結果と一致し，
誤りの選択肢が，よくある取り違えをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json

BASE, RATE, DISCOUNT, LOWER = 1, 2, 3, 4
KIND_NAME = {BASE: "基本料金", RATE: "割増し", DISCOUNT: "値引き", LOWER: "下限"}


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Fee:
    def __init__(self, k, v, f):
        self.kind = k
        self.value = v
        self.inner = f  # 基本料金のときは None（未定義の値）

    def amount(self, blank_a="inner.amount()", log=None):
        if self.kind == BASE:
            result = self.value
        else:
            if blank_a == "inner.amount()":
                x = self.inner.amount(blank_a, log)
            elif blank_a == "inner.value":
                x = self.inner.value  # 内側の計算をせずに，内側の value をそのまま使う（誤り）
            else:
                raise ValueError(blank_a)
            if self.kind == RATE:
                result = x * (100 + self.value) // 100  # 正の数どうしなので // は「商」と同じ
            elif self.kind == DISCOUNT:
                result = x - self.value
            elif x < self.value:
                result = self.value
            else:
                result = x
        if log is not None:
            log.append((self.kind, self.value, result))
        return result


def build():
    """手続 main と同じ三つのインスタンスを作る（基本料金のインスタンスは共有せず，それぞれに作る）"""
    f1 = Fee(RATE, 25, Fee(DISCOUNT, 300, Fee(LOWER, 800, Fee(BASE, 850, None))))
    f2 = Fee(LOWER, 800, Fee(DISCOUNT, 300, Fee(RATE, 25, Fee(BASE, 850, None))))
    f3 = Fee(RATE, 25, Fee(LOWER, 800, Fee(DISCOUNT, 300, Fee(BASE, 850, None))))
    return [f1, f2, f3]


def layers(f):
    """外側から内側へ，(kind, value) を並べる（基本料金を除く）"""
    out = []
    while f.kind != BASE:
        out.append((f.kind, f.value))
        f = f.inner
    return out, f.value


def apply(kinds, base):
    """kinds の順に計算を行ったときの金額（取り違えの再現に使う）"""
    x = base
    for kind, value in kinds:
        if kind == RATE:
            x = x * (100 + value) // 100
        elif kind == DISCOUNT:
            x = x - value
        else:
            x = max(x, value)
    return x


def fmt(values):
    return "，".join(str(v) for v in values)


# ---- 正解の動きとトレース表 ----
results = []
for name, f in zip(["f1", "f2", "f3"], build()):
    log = []
    results.append(f.amount(log=log))
    for n, (kind, value, result) in enumerate(log, 1):
        emit([name, n, f"{KIND_NAME[kind]}（{value}）", result])
CORRECT = fmt(results)
assert CORRECT == "687，800，1000"

# ---- 取り違えたときの結果 ----
outer_first, lower_first = [], []
for f in build():
    ks, base = layers(f)  # ks は外側 → 内側
    outer_first.append(apply(ks, base))  # 外側の包みから先に計算する
    inner_order = ks[::-1]  # 正しい順（内側 → 外側）
    lower_first.append(apply([k for k in inner_order if k[0] == LOWER] + [k for k in inner_order if k[0] != LOWER], base))
value_only = [f.amount("inner.value") for f in build()]

CHOICES = {
    "ア": ("inner.amount()", "687，800，1000"),
    "イ": ("inner.amount()", "687，762，687"),
    "ウ": ("inner.amount()", "800，687，762"),
    "エ": ("inner.amount()", "800，800，800"),
    "オ": ("inner.value", "375，800，1000"),
    "カ": ("inner.value", "687，800，1000"),
}
assert fmt(lower_first) == CHOICES["イ"][1]
assert fmt(outer_first) == CHOICES["ウ"][1]
assert fmt(value_only) == CHOICES["オ"][1]
# 「包む順序が違っても同じ金額になる」という取り違え（エ）は，実際の結果が3通りとも違うので誤り
assert len(set(results)) == 3
# 空欄 a は inner.amount() でなければ，内側の計算（値引き・下限）が行われない
assert fmt(value_only) != CORRECT
# 正解と同じ組合せは一つだけ
assert [k for k, (a, b) in CHOICES.items() if a == "inner.amount()" and b == CORRECT] == ["ア"]
assert len(set(CHOICES.values())) == len(CHOICES)
