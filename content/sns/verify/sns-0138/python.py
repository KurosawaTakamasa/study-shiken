# sns-0138 の検証：関数 total の空欄に各選択肢を入れて動かし、合計を返し、q の内容と順序が元のままかを確かめる。
import json, random

OPTIONS = [("ア", "qの末尾 に s を追加する"), ("イ", "qの末尾 に x を追加する"),
           ("ウ", "qの先頭 に x を追加する"), ("エ", "qの末尾の要素を削除する")]

def total(q, opt):
    # q は 1 始まり（先頭にダミー）
    s = 0
    n = len(q) - 1
    for i in range(1, n + 1):
        if len(q) - 1 < 1:
            raise IndexError("範囲外")
        x = q[1]
        del q[1]
        s = s + x
        if opt == "ア": q.append(s)
        elif opt == "イ": q.append(x)
        elif opt == "ウ": q.insert(1, x)
        else:
            if len(q) - 1 < 1:
                raise IndexError("範囲外")
            q.pop()
    return s

random.seed(1)
tests = [[], [5], [1, 2], [3, 1, 4, 1, 5], [0, 0, 0], [-2, 7, -3], [10, 20, 30, 40, 50, 60]]
tests += [[random.randint(-9, 9) for _ in range(random.randint(0, 7))] for _ in range(100)]
options = []
for ch, text in OPTIONS:
    ok = True
    for t in tests:
        q = [None] + list(t)
        try:
            s = total(q, ch)
        except IndexError:
            ok = False; break
        if s != sum(t) or q[1:] != t:
            ok = False; break
    options.append({"choice": ch, "text": text, "matches": ok})
m = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0138", "language": "python",
                  "computed": m[0]["text"] if len(m) == 1 else ",".join(o["text"] for o in m),
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
