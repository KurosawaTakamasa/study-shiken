"""
sns-0193 の検証：proc({8, 3, 6, 6, 2, 5, 1}) で出力される値を、出力される順に並べる。
擬似言語の配列は要素番号1から始まるので、先頭にダミーを置いて a[1] から使う。
"""
import json

out = []


def proc(a_list):
    a = [None] + a_list
    mx = 0
    i = len(a_list)
    while i >= 1:
        if a[i] > mx:
            out.append(a[i])
            mx = a[i]
        i -= 1


proc([8, 3, 6, 6, 2, 5, 1])
computed = "，".join(str(v) for v in out)
items = [("ア", "1，5，6，8"), ("イ", "8，6，5，1"), ("ウ", "1，5，6，6，8"), ("エ", "8")]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in items]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0193",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
