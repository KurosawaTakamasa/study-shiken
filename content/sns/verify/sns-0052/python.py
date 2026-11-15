"""
sns-0052（上限と下限で切り替わる運転状態）の検証。
擬似言語の関数 f を1行ずつ Python に書き直し、f({24, 27, 29, 26, 25, 23, 28, 30, 22}) で
「c ← c + 1」の行が実行される回数を数えて、すべての選択肢と比べる。
擬似言語の配列は要素番号が1から始まるので、先頭にダミーの None を置いてそろえる。
"""
import json

count = 0


def f(t):
    global count
    c = 0
    on = False
    n = len(t) - 1  # ダミーを除いた要素数
    for i in range(1, n + 1):
        if (not on) and (t[i] >= 28):
            on = True
            c = c + 1
            count += 1
        elif on and (t[i] <= 24):
            on = False
    return c


f([None, 24, 27, 29, 26, 25, 23, 28, 30, 22])
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["6", "4", "3", "2"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0052",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
