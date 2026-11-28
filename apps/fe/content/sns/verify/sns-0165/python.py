# sns-0165 の検証：手続 g（隣との差への書換え、後ろから走査）を g({3, 8, 10, 15, 21}) で実行し、
# 呼び出した後の配列 a の内容が、どの選択肢と一致するかを判定する。
# 擬似言語の要素番号は 1 から始まるので、先頭に使わない要素（None）を置いて番号を合わせる。
import json


def g(a):
    # for (i を aの要素数 から 2 まで 1 ずつ減らす)
    n = len(a) - 1
    i = n
    while i >= 2:
        a[i] = a[i] - a[i - 1]
        i -= 1


a = [None, 3, 8, 10, 15, 21]
g(a)
computed = "{" + ", ".join(str(x).replace("-", "−") for x in a[1:]) + "}"

choices = ["ア", "イ", "ウ", "エ"]
texts = ["{3, 5, 2, 5, 6}", "{3, 5, 5, 10, 11}", "{3, 8, 2, 5, 6}", "{3, −5, −2, −5, −6}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
answer = hits[0] if len(hits) == 1 else None
notes = "" if answer else "当てはまる選択肢が1つに決まらない"
print(json.dumps({"questionId": "sns-0165", "language": "python", "computed": computed,
                  "answer": answer, "options": options, "notes": notes}, ensure_ascii=False))
