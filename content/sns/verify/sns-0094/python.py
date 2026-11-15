"""
sns-0094（引き算の繰返しで商と余りを求める）の検証です。
擬似言語のプログラムを1行ずつ Python に書き直して実行し、q と x の値を、すべての選択肢と比べます。
"""
import json

# 整数型: x ← 47, y ← 9, q ← 0
x = 47
y = 9
q = 0
# while (x ≧ y)
while x >= y:
    x = x - y
    q = q + 1

computed = f"q＝{q}，x＝{x}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["q＝4，x＝11", "q＝5，x＝2", "q＝6，x＝−7", "q＝2，x＝5"]
options = []
for c, t in zip(choices, texts):
    # 選択肢の「−」（全角のマイナス）を半角に直して比べる
    options.append({"choice": c, "text": t, "matches": t.replace("−", "-") == computed})
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0094", "language": "python", "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options, "notes": "",
}, ensure_ascii=False))
