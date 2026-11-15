# sns-0174 の検証：手続 count を count("tomato_potato") で呼び出したとき，/* α */ の行が実行される回数を数える。
# 擬似言語の s[i] は 1 文字目から数えるので，Python では s[i - 1] で読む。
import json

alpha_count = 0  # /* α */ の行が実行された回数


def count(s):
    global alpha_count
    c = 0
    for i in range(1, len(s) + 1):
        found = False
        for j in range(1, i - 1 + 1):
            if s[j - 1] == s[i - 1]:
                found = True
        if not found:
            c = c + 1  # /* α */
            alpha_count += 1


count("tomato_potato")
computed = str(alpha_count)
items = ["3", "6", "7", "13"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, items)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0174",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
