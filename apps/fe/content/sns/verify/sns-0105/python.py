# sns-0105（両端から近づく二つのカウンタ）の検証。
# 擬似言語のプログラムを1行ずつ Python に書き直し，実行後の i，j を選択肢と比べる。
import json

i = 1
j = 12
while i < j:
    i = i + 2
    j = j - 3

computed = f"i＝{i}，j＝{j}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["i＝7，j＝3", "i＝5，j＝6", "i＝9，j＝0", "i＝3，j＝9"]
options = [{"choice": c, "text": x, "matches": x == computed} for c, x in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0105", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
