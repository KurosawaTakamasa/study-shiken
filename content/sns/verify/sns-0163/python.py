# sns-0163 の検証：手続 proc を proc({4, 2, 4, 7, 7, 4, 4}) で呼び出したとき，
# 繰返しが終わった時点の cand と cnt の値を求める。配列の要素番号は 1 から。
import json


def proc(a):
    cand = 0
    cnt = 0
    for i in range(1, len(a) + 1):
        if cnt == 0:
            cand = a[i - 1]
            cnt = 1
        elif a[i - 1] == cand:
            cnt = cnt + 1
        else:
            cnt = cnt - 1
    return cand, cnt


cand, cnt = proc([4, 2, 4, 7, 7, 4, 4])
computed = "cand：" + str(cand) + "，cnt：" + str(cnt)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["cand：4，cnt：4", "cand：7，cnt：0", "cand：4，cnt：1", "cand：4，cnt：3"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0163", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
