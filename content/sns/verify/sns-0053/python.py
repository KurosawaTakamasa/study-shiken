"""
sns-0053（約数を二つ一組で数える）の検証。
擬似言語の関数 f を1行ずつ Python に書き直し、f(36) で「c ← c + 2」の行が実行される回数を数えて、
すべての選択肢と比べる。あわせて、戻り値が 36 の約数の個数（9）になることも確かめる。
"""
import json

count = 0


def f(n):
    global count
    i = 1
    c = 0
    while i * i <= n:
        if n % i == 0:
            if i * i == n:
                c = c + 1
            else:
                c = c + 2
                count += 1
        i = i + 1
    return c


ret = f(36)
assert ret == 9, ret
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["4", "5", "6", "9"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0053",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
