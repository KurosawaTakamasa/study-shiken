# sns-0085 の検証：関数 f（二つの配列が初めて食い違う位置）を擬似言語どおりに書き直して実行する。
import json

def f(a, b):
    # 要素番号は 1 から。a[0], b[0] はダミー。
    for i in range(1, len(a)):
        if a[i] != b[i]:
            return i
    return 0

computed = str(f([None, 4, 4, 7, 2, 9, 1], [None, 4, 7, 7, 6, 5, 1]))
items = ["2", "3", "4", "5"]
kana = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0085", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
