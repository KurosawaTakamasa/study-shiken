"""
sns-0059 の検証：関数 g を g(1, 2) として呼び出したときの戻り値を求める。
擬似言語のプログラムを、同じ制御構造・同じ変数名で Python に書き直して実行する。
"""
import json


def g(m, n):
    if m == 0:
        return n + 1
    elif n == 0:
        return g(m - 1, 1)
    else:
        return g(m - 1, g(m, n - 1))


computed = str(g(1, 2))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
result = {
    "questionId": "sns-0059",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
