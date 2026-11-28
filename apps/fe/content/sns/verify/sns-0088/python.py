# sns-0088 の検証：関数 f（キューで輪になって一人ずつ抜ける）を擬似言語どおりに書き直して実行する。
import json

def f(n, k):
    q = []
    for i in range(1, n + 1):
        q.append(i)
    while len(q) > 1:
        for i in range(1, k):
            q.append(q[0])   # q[1]（先頭）を末尾に追加
            q.pop(0)         # 先頭の要素を削除
        q.pop(0)
    return q[0]

computed = str(f(7, 2))
items = ["3", "4", "6", "7"]
kana = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0088", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
