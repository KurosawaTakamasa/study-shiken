# alg-0163 の検証：newPoints をそのまま書き直して newPoints(1280, 300) を実行する。
# あわせて，問題文の説明（price を超えない範囲で使う，100円未満切り捨て）から直接求めた値とも比べる。
from pseudo import div, report

def new_points(price, have):
    use = have
    if use > price:
        use = price
    pay = price - use
    earn = div(pay, 100)
    return have - use + earn

got = new_points(1280, 300)
# 説明からの独立計算：300 ポイントすべて使える → 現金 980 円 → 9 ポイント，残り 0 ＋ 9
expected = (300 - min(300, 1280)) + (1280 - min(300, 1280)) // 100
assert got == expected
# 境界：ポイントが価格以上のとき（現金 0 円 → 付与 0）
assert new_points(500, 800) == 300
assert new_points(100, 0) == 1
OPTIONS = {"ア": 9, "イ": 10, "ウ": 12, "エ": 309}
WHY = {"イ": "980÷100 を四捨五入・切り上げした誤り", "ウ": "price 全額 1280 に付けた誤り", "エ": "残りの have(300) からポイントを引かなかった誤り"}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = v == got
    notes[mark] = f"{v}：実行結果 {got} と{'一致' if ok else '不一致'}" + ("" if ok else f"（{WHY[mark]}と考えられる）")
    if ok:
        correct.append(mark)
report(correct, notes)
