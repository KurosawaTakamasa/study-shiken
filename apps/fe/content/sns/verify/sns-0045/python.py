"""
sns-0045 の検証：2回の再帰呼出しの間で n を出力する手続 f。
f(3) を呼び出して、出力される値を順に集め、選択肢と比べる。
"""
import json

out = []


def f(n):
    if n > 0:
        f(n - 1)
        out.append(n)  # n を出力する
        f(n - 1)


f(3)
computed = " ".join(str(v) for v in out)

items = ["1 2 1 3 1 2 1", "3 2 1 1 2 1 1", "1 2 3", "1 1 2 1 1 2 3"]
kana = ["ア", "イ", "ウ", "エ"]
options = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
hits = [o["choice"] for o in options if o["matches"]]

print(json.dumps({
    "questionId": "sns-0045",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
