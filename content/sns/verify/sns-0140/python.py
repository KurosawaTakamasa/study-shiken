# sns-0140（輪になって数えて一人ずつ抜ける）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、f(3) の戻り値を求めて、すべての選択肢と比べる。
# 配列 a は擬似言語では要素番号 1 から始まるので、先頭に使わない要素を1つ置いて番号をそろえる。
import json


def f(k):
    a = [None, 1, 1, 1, 1, 1]  # a[1]〜a[5] を使う
    i = 0
    c = 0
    rest = 5
    loops = 0
    while rest > 0:
        loops += 1
        if loops > 10000:  # 止まらない繰返しの検出
            raise RuntimeError("止まらない")
        i = (i % 5) + 1
        c = c + a[i]
        if c == k:
            a[i] = 0
            c = 0
            rest = rest - 1
    return i


computed = str(f(3))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "5", "3", "4"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
answer = hits[0] if len(hits) == 1 else None
notes = "" if answer else "当てはまる選択肢が1つに決まらない"
print(json.dumps({"questionId": "sns-0140", "language": "python", "computed": computed,
                  "answer": answer, "options": options, "notes": notes}, ensure_ascii=False))
