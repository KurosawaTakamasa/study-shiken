# sns-0144（括弧の入れ子の最も深い段数）の検証。
# 擬似言語の関数 depth を1行ずつ Python に書き直し、問題文の呼出しの戻り値を選択肢と比べる。
# 擬似言語の配列は要素番号が1から始まるので、先頭にダミーを置いて番号を合わせる。
import json


def depth(s):
    i = None
    d = 0
    mx = 0
    for i in range(1, len(s)):  # s[0] はダミー
        if s[i] == "(":
            d = d + 1
            if d > mx:
                mx = d
        elif s[i] == ")":
            d = d - 1
    return mx


s = [None, "(", "(", ")", ")", "(", "(", "(", ")", ")", ")"]
computed = str(depth(s))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["0", "2", "3", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0144", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options,
                  "notes": ""}, ensure_ascii=False))
