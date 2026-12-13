"""
alg-0314（無料の分を除いた通話時間を30秒ごとに切り上げて求める通話料金）のトレース表を作るプログラム。
空欄 a，b に正解（sec − free × 60，(t + 29) ÷ 30 の商）を入れた関数 fee を，いくつかの引数で呼び出し，
sec・free・t・(t + 29) ÷ 30 の商・戻り値を，トレース表の1行として出力します。
あわせて，いろいろな通話時間と無料の分数で，正解の組合せだけが問題文の決まりどおりの料金を返すことを
assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_MIN = "sec − free"
A_SEC = "sec − free × 60"
B_FLOOR = "t ÷ 30 の商"
B_PLUS1 = "t ÷ 30 の商 + 1"
B_CEIL = "(t + 29) ÷ 30 の商"


def fee(sec, free, a=A_SEC, b=B_CEIL, trace=False):
    t = sec - free if a == A_MIN else sec - free * 60
    if t <= 0:
        if trace:
            emit([sec, free, t, "―", 0])
        return 0
    if b == B_FLOOR:
        units = t // 30
    elif b == B_PLUS1:
        units = t // 30 + 1
    else:
        units = (t + 29) // 30
    if trace:
        emit([sec, free, t, units, units * 22])
    return units * 22


def spec(sec, free):
    """問題文の決まり：無料の分を超えた秒数を，30秒ごと（30秒に満たない端数は切り上げ）に 22 円"""
    over = sec - free * 60
    if over <= 0:
        return 0
    units = 0
    while units * 30 < over:
        units += 1
    return units * 22


for sec, free in [(400, 5), (390, 5), (300, 5), (301, 5), (1000, 10)]:
    fee(sec, free, trace=True)
assert fee(400, 5) == 88

CHOICES = {
    "ア": (A_MIN, B_FLOOR),
    "イ": (A_MIN, B_PLUS1),
    "ウ": (A_MIN, B_CEIL),
    "エ": (A_SEC, B_FLOOR),
    "オ": (A_SEC, B_PLUS1),
    "カ": (A_SEC, B_CEIL),
}
CASES = [(sec, free) for sec in range(0, 1500) for free in (0, 1, 5, 10)]
ok = [k for k, (a, b) in CHOICES.items() if all(fee(s, f, a, b) == spec(s, f) for s, f in CASES)]
assert ok == ["カ"], ok

# 誤りの選択肢の値（解説に書く値）
assert fee(400, 5, A_MIN, B_CEIL) == 14 * 22          # 分と秒をそろえずに引くと，t が 395 になる
assert fee(400, 5, A_SEC, B_FLOOR) == 66              # 100 秒を 3 単位に切り捨ててしまう（正しくは 4 単位で 88 円）
assert fee(400, 5, A_SEC, B_PLUS1) == 88              # 問題文の例では正しい値になる
assert fee(390, 5, A_SEC, B_PLUS1) == 88              # ちょうど 90 秒（3 単位）のときに 4 単位になる（正しくは 66 円）
assert fee(390, 5) == 66
