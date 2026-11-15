# sns-0113 の検証：f({1, 1, 0, 1, 1, 1, 0}, 5) の戻り値を求める。
# 擬似言語の配列は要素番号 1 から。Python では先頭に使わない要素を置いて、番号をそろえる。
# 配列は参照で渡されるので、Python の list をそのまま渡す（呼び出した側の list も書き換わる）。
import json


def f(a, i):
    n = len(a) - 1  # aの要素数（先頭のダミーを除く）
    if i < 1 or i > n:
        return 0
    if a[i] == 0:
        return 0
    a[i] = 0
    return 1 + f(a, i - 1) + f(a, i + 1)


computed = str(f([None, 1, 1, 0, 1, 1, 1, 0], 5))

choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "2", "5", "7"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0113",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
