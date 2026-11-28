"""
alg-0195（使用量の段階ごとに単価が変わる水道料金）のトレース表を作るプログラム。
空欄 a に正解（500 + (v − 10) × 120）を入れて関数 fee を幾つかの使用量で動かし，
使用量・当てはまる段階・従量料金・戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，料金表を1単位ずつ当てはめて合計する方法と
同じ結果になること（空欄 b は fee(30) の正しい戻り値であること）を assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "v × 120": lambda v: v * 120,
    "(v − 10) × 120": lambda v: (v - 10) * 120,
    "500 + (v − 10) × 120": lambda v: 500 + (v - 10) * 120,
    "500 + (v − 11) × 120": lambda v: 500 + (v - 11) * 120,
}


def fee(v, a, detail=False):
    f = 800
    if v <= 10:
        stage, add = "10 以下", v * 50
    elif v <= 30:
        stage, add = "10 を超え 30 以下", A[a](v)
    else:
        stage, add = "30 を超える", 2900 + (v - 30) * 200
    f = f + add
    return (stage, add, f) if detail else f


def simulate(v):
    """使用量の1単位ごとに，その単位が入る段階の単価を足していく（確かめ用の別の方法）"""
    total = 800
    for unit in range(1, v + 1):
        if unit <= 10:
            total += 50
        elif unit <= 30:
            total += 120
        else:
            total += 200
    return total


OK_A = "500 + (v − 10) × 120"
for v in [8, 10, 11, 25, 30, 31]:
    stage, add, f = fee(v, OK_A, detail=True)
    emit([v, stage, add, f])

CHOICES = {
    "ア": ("v × 120", 4400),
    "イ": ("(v − 10) × 120", 3200),
    "ウ": ("500 + (v − 10) × 120", 3700),
    "エ": ("500 + (v − 11) × 120", 3580),
}


def ok(a, b):
    return all(fee(v, a) == simulate(v) for v in range(0, 80)) and b == simulate(30)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
# 誤りの選択肢の b は，その式を入れたときの fee(30) の値（解説の根拠）
for k, (a, b) in CHOICES.items():
    assert fee(30, a) == b
