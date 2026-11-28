# sns-0194 の検証：関数 f（過半数の候補を残す走査）を擬似言語どおりに Python に書き直して実行する。
import json

def f(a):
    # a は 1 始まりの擬似言語の配列。Python では a[i - 1] で読む。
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
    return cand

computed = str(f([7, 4, 4, 4, 1, 7, 1, 6]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["7", "1", "4", "6"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0194", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
