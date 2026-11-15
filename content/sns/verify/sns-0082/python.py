# sns-0082（それまでの最大値を更新した回数）の検証。
# 関数 f を擬似言語のとおりに書き直し（要素番号は1から）、★の行を実行した回数を数えて、各選択肢と比べる。
import json

count = 0


def f(a):
    global count
    # 擬似言語の配列は要素番号1から。Python では a[i - 1] で読む。
    mx = a[1 - 1]
    for i in range(2, len(a) + 1):
        if a[i - 1] > mx:
            mx = a[i - 1]  # ★
            count += 1
    return mx


f([5, 8, 8, 3, 6, 11, 2, 9, 12])
computed = str(count)
items = ["2", "3", "4", "5"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip("アイウエ", items)]
ok = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0082",
    "language": "python",
    "computed": computed,
    "answer": ok[0] if len(ok) == 1 else None,
    "options": options,
    "notes": "" if len(ok) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
