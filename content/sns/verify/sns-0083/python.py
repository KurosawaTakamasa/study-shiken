# sns-0083（末尾の4文字以外を伏せ字にする）の検証。
# 手続 mask を擬似言語のとおりに書き直し（要素番号は1から、配列は参照渡し）、
# "302815769" を1文字ずつ入れた配列で呼び出して、実行後の文字列を各選択肢と比べる。
import json


def mask(s):
    n = len(s) - 4
    for i in range(1, n + 1):
        s[i - 1] = "X"


s = list("302815769")
mask(s)
computed = "".join(s)
items = ["3028XXXXX", "XXXXXX769", "XXXXX5769", "XXXX15769"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip("アイウエ", items)]
ok = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0083",
    "language": "python",
    "computed": computed,
    "answer": ok[0] if len(ok) == 1 else None,
    "options": options,
    "notes": "" if len(ok) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
