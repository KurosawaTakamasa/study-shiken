"""
sns-0062 の検証：関数 find を find(70) として呼び出したとき，
「p ← nxt[p]」を実行する回数を、数える変数 count を足して実際に数える。
配列の要素番号は1から始まるので、Python では [p - 1] として読む。
"""
import json

val = [50, 70, 30, 20, 60]
nxt = [3, 4, 5, 0, 2]
head = 1
count = 0


def find(x):
    global count
    p = head
    loop_guard = 0
    while p != 0 and val[p - 1] != x:
        p = nxt[p - 1]
        count += 1
        loop_guard += 1
        if loop_guard > 1000:
            raise RuntimeError("繰返しが止まらない")
    return p


find(70)
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
result = {
    "questionId": "sns-0062",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
