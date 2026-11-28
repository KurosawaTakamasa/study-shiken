# sns-0080（階乗の末尾に並ぶ0の個数）の検証。
# 関数 f を擬似言語のとおりに書き直し、f(60) の戻り値を求めて、各選択肢と比べる。
import json


def f(n):
    c = 0
    while n >= 5:
        n = n // 5  # n ÷ 5 の商
        c = c + n
    return c


computed = str(f(60))
items = ["2", "6", "12", "14"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip("アイウエ", items)]
ok = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0080",
    "language": "python",
    "computed": computed,
    "answer": ok[0] if len(ok) == 1 else None,
    "options": options,
    "notes": "" if len(ok) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
