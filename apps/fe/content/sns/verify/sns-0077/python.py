# sns-0077 の検証：隣接行列で片方向だけの辺の本数を数える関数 f を実行する。
import json

def f(g):
    # 要素番号1からの擬似言語を、0からの Python に合わせて i-1, j-1 で参照する
    c = 0
    for i in range(1, 5):
        for j in range(1, 5):
            if g[i - 1][j - 1] == 1 and g[j - 1][i - 1] == 0:
                c = c + 1
    return c

computed = str(f([[0, 1, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 1, 0, 0]]))
items = ["3", "4", "5", "6"]
choices = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0077", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
