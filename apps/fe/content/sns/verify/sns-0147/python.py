# sns-0147（二重ループの探索と内側だけの終了）の検証。
# 擬似言語の手続 search を1行ずつ Python に書き直し、出力を順に並べたものを選択肢と比べる。
# 擬似言語の二次元配列は要素番号が1から始まるので、0行目・0列目にダミーを置いて番号を合わせる。
import json

out = []


def search(m, x):
    for i in range(1, 3 + 1):
        j = 1
        while j <= 3:
            if m[i][j] == x:
                out.append(str(i * 10 + j))  # 「出力する」
                j = 4
            else:
                j = j + 1


m = [None, [None, 5, 3, 5], [None, 1, 2, 4], [None, 7, 5, 9]]
search(m, 5)
computed = "，".join(out)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["11", "11，13，32", "11，23", "11，32"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0147", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options,
                  "notes": ""}, ensure_ascii=False))
