# sns-0069 の検証：手続 sub を sub({"k","e","y","b","o","a","r","d"}, 4, 3) で呼び出したときの出力を求める。
# 擬似言語の配列は要素番号 1 から始まるので、Python の list の先頭に未使用の要素を置いて番号を合わせる。
import json

out = []


def sub(s, p, n):
    i = p
    while i <= p + n - 1:
        out.append(s[i])  # s[i] を出力する
        i += 1


s = [None, "k", "e", "y", "b", "o", "a", "r", "d"]
sub(s, 4, 3)
computed = "".join(out)

choices = ["ア", "イ", "ウ", "エ"]
texts = ["boa", "boar", "oar", "board"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0069", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
