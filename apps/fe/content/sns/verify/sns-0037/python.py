# sns-0037（割引後の端数の切捨てと計算の順）の検証。f(130, 3) を実行し，戻り値を選択肢と比べる。
import json

def f(p, n):
    t = p * n
    d = (t * 15) // 100  # 「÷ 100 の商」は整数の商（切り捨て）
    return t - d

computed = str(f(130, 3))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["332", "333", "345", "390"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0037", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
