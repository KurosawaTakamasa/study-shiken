# sns-0034（単方向リストの向きを逆にする）の検証。rev(nxt, 1) を実行し，実行後の nxt を選択肢と比べる。
import json

def rev(nxt, head):
    # 擬似言語の配列は1から。Python の list の先頭に未使用の要素を置いて番号をそろえる。
    prev = 0
    cur = head
    while cur != 0:
        n = nxt[cur]
        nxt[cur] = prev
        prev = cur
        cur = n

nxt = [None, 3, 0, 4, 2]
rev(nxt, 1)
computed = "{" + ", ".join(str(x) for x in nxt[1:]) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{0, 0, 4, 2}", "{0, 4, 1, 3}", "{1, 2, 3, 4}", "{2, 4, 0, 3}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0034", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
