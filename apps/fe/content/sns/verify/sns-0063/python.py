"""
sns-0063 の検証：関数 f を f(7, 4) として呼び出したときの戻り値を求める。
par[i] は節 i の親（根の親は 0）。配列の要素番号は1から始まるので、
Python では [x - 1] として読む。
"""
import json

par = [0, 1, 1, 2, 2, 3, 5]


def f(x, y):
    mk = [False] * 7  # {7個の false}
    while x != 0:
        mk[x - 1] = True
        x = par[x - 1]
    while not mk[y - 1]:
        y = par[y - 1]
        if y == 0:
            # 擬似言語では mk[0] は範囲の外になる
            raise IndexError("範囲の外の要素番号 mk[0]")
    return y


computed = str(f(7, 4))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["0", "1", "2", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
result = {
    "questionId": "sns-0063",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
