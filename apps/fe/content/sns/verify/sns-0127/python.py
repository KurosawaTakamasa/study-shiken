# sns-0127 の検証：取り出した数から二つの数を作るキュー。6番目に出力される値を求める。
import json

out = []

def g():
    q = [1]
    for k in range(1, 7):
        x = q[0]          # 擬似言語の q[1]（先頭）
        del q[0]          # qの先頭の要素を削除する
        out.append(x)     # x を出力する
        q.append(x * 2)
        q.append(x * 3)

g()
computed = str(out[5])
choices = ["ア", "イ", "ウ", "エ"]
texts = ["6", "8", "9", "243"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0127", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
