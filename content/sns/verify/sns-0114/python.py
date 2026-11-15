# sns-0114 の検証：手続 make（i が奇数なら dq の先頭、偶数なら末尾に追加）を実行した後の dq の内容を求める。
import json

def make():
    dq = []
    i = None
    for i in range(1, 5 + 1):
        if i % 2 == 1:
            dq.insert(0, i)  # dqの先頭 に i を追加する
        else:
            dq.append(i)     # dqの末尾 に i を追加する
    return dq

dq = make()
computed = "{" + ", ".join(str(v) for v in dq) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{1, 3, 5, 2, 4}", "{5, 3, 1, 2, 4}", "{5, 3, 1, 4, 2}", "{4, 2, 1, 3, 5}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0114", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
