# sns-0153 の検証：上位4ビットと下位4ビットに1桁ずつ入った値を10進数に直す関数 f を，擬似言語どおりに Python に書き直して f(89) を実行する。
import json

def f(v):
    hi = v // 16   # v ÷ 16 の商
    lo = v % 16    # v mod 16
    return hi * 10 + lo

computed = str(f(89))
items = ["59", "89", "95", "137"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip("アイウエ", items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0153", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
