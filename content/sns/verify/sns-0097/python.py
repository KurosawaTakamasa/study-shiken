"""
sns-0097（前方一致の判定）の検証です。
選択肢の条件を1つずつ空欄に入れた関数 f を、いくつもの入力で動かし、
「s の先頭が p と一致するとき true（同じ場合を含む）、そうでないとき false」を返し、
配列の範囲外を参照しないかを確かめます。要素番号は1から始まるので、先頭に None を置いて合わせます。
"""
import json

choices = ["ア", "イ", "ウ", "エ"]
texts = ["pの要素数 > sの要素数", "pの要素数 ≧ sの要素数", "pの要素数 < sの要素数", "pの要素数 = 0"]
conds = [
    lambda ls, lp: lp > ls,
    lambda ls, lp: lp >= ls,
    lambda ls, lp: lp < ls,
    lambda ls, lp: lp == 0,
]


def f(s_str, p_str, cond):
    """空欄に cond を入れた f。範囲外を参照したら IndexError を出す。"""
    s = [None] + list(s_str)
    p = [None] + list(p_str)
    ls, lp = len(s_str), len(p_str)
    if cond(ls, lp):
        return False
    for i in range(1, lp + 1):      # for (i を 1 から pの要素数 まで 1 ずつ増やす)
        if i > ls:
            raise IndexError("範囲外")
        if s[i] != p[i]:
            return False
    return True


tests = [
    ("ABCDE", "ABC"), ("ABC", "ABC"), ("AB", "ABC"), ("ABCDE", "ABD"),
    ("ABC", ""), ("", ""), ("", "A"), ("A", "A"), ("A", "B"), ("XABC", "ABC"),
]

options = []
for c_, t, cond in zip(choices, texts, conds):
    ok = True
    for s, p in tests:
        try:
            if f(s, p, cond) != s.startswith(p):
                ok = False
        except IndexError:
            ok = False
    options.append({"choice": c_, "text": t, "matches": ok})

matched = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0097", "language": "python",
    "computed": " / ".join(o["text"] for o in matched),
    "answer": matched[0]["choice"] if len(matched) == 1 else None,
    "options": options, "notes": "",
}, ensure_ascii=False))
