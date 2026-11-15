# sns-0109 の検証：手続 show を show("algorithm") として呼び出したときに出力される文字を順に並べる。
# 擬似言語の s[i] は 1 文字目から数えるので、Python では s[i - 1] で読む。
import json

out = []


def show(s):
    i = 1
    # for (i を 1 から sの文字数 まで 2 ずつ増やす)
    while i <= len(s):
        out.append(s[i - 1])  # s[i] を出力する
        i += 2


show("algorithm")
computed = "".join(out)

choices = ["ア", "イ", "ウ", "エ"]
texts = ["agrtm", "loih", "agrt", "algor"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0109",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
