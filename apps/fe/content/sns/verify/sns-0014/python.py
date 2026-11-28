"""
sns-0014（母音の文字の個数）の検証用プログラム。
擬似言語の関数 f を1行ずつ Python に書き直し，
f({"m","e","s","s","a","g","e"}) を呼び出したときに if の条件が成り立つ回数を数える。
配列の要素番号は1から始まるので，Python の list の先頭にダミーを置いて番号を合わせる。
"""
import json

hits = 0  # if の条件が成り立った回数（検証用に足した変数）


def f(s):
    global hits
    cnt = 0
    for i in range(1, len(s) - 1 + 1):  # s[0] はダミーなので要素数は len(s) - 1
        if (s[i] == "a" or s[i] == "i" or s[i] == "u"
                or s[i] == "e" or s[i] == "o"):
            hits += 1
            cnt = cnt + 1
    return cnt


ret = f([None, "m", "e", "s", "s", "a", "g", "e"])
computed = str(hits)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "7"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0014",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
