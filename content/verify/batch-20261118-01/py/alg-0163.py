# alg-0163：ポイントを使った後の支払額に付くポイント。プログラムをそのまま実行する。
from pseudo import div, report

def new_points(price, have):
    use = have
    if use > price:
        use = price
    pay = price - use
    earn = div(pay, 100)
    return have - use + earn

ans = new_points(1280, 300)
# 境界：ポイントが価格以上、ポイント0、端数ちょうど
assert new_points(500, 800) == 300
assert new_points(1280, 0) == 12
assert new_points(1300, 300) == 10
print("newPoints(1280, 300) =", ans)
# 読み違いの値：ポイントを使わずに価格全体に付ける → 12、持っているポイントを足す → 309
print("価格全体に付けた場合:", div(1280, 100), "/ have + earn:", 300 + div(980, 100))

OPTIONS = {"ア": 9, "イ": 10, "ウ": 12, "エ": 309}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = v == ans
    if ok: correct.append(mark)
    notes[mark] = f"{v}：" + ("戻り値と一致" if ok else f"戻り値 {ans} と違う")
report(correct, notes)
