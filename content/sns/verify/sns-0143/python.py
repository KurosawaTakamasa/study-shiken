# sns-0143（正方行列の右上の三角部分の和）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、f({{3, 8, 1}, {5, 2, 9}, {7, 4, 6}}) の戻り値を求めて、
# すべての選択肢と比べる。要素番号は1から始まるので、a[i, j] は a[i - 1][j - 1] として読む。
import json


def f(a):
    i = None
    j = None
    s = 0
    for i in range(1, 3 + 1):
        for j in range(i, 3 + 1):
            s = s + a[i - 1][j - 1]
    return s


computed = str(f([[3, 8, 1], [5, 2, 9], [7, 4, 6]]))
options = ["18", "27", "29", "45"]
marks = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, options)]
hits = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0143", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": opts,
                  "notes": ""}, ensure_ascii=False))
