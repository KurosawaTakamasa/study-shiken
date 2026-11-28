# sns-0149 の検証：空のスタックから取り出そうとした回数を数える関数 f を，擬似言語どおりに Python に書き直して実行する。
import json

def f(ops):
    st = []
    c = 0
    for i in range(1, len(ops) + 1):
        if ops[i - 1] > 0:  # 擬似言語の要素番号は1から
            st.append(ops[i - 1])
        elif len(st) == 0:
            c = c + 1
        else:
            st.pop()
    return c

computed = str(f([0, 4, 0, 0, 7, 2, 5, 0, 0, 0, 0]))
items = ["3", "1", "4", "7"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip("アイウエ", items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0149", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
