# sns-0043 の検証：昇順に並んだひと続きの区間の個数を数える関数 f で、行 c ← c + 1 が実行される回数を数える。
import json

count = 0


def f(a):
    global count
    # a は先頭にダミーを入れた list（要素番号は 1 から）
    c = 1
    for i in range(2, len(a)):
        if a[i] < a[i - 1]:
            c = c + 1
            count += 1
    return c


ret = f([None, 3, 3, 6, 2, 5, 5, 4, 1, 8, 7])
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "4", "5", "6"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0043",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
