# sns-0042 の検証：文字型の配列 s の左に "0" を付けて w 文字にする関数 f の空欄に入る字句を、選択肢を1つずつ入れて確かめる。
import json


def make_f(upper):
    # upper(s, w) は for の終わりの値。s は先頭にダミーを入れた list（要素番号は 1 から）。
    def f(s, w):
        r = []
        n = len(s) - 1
        for i in range(1, upper(n, w) + 1):
            r.append("0")
        for i in range(1, n + 1):
            r.append(s[i])
        return r
    return f


conds = {
    "ア": ("w", lambda n, w: w),
    "イ": ("sの要素数", lambda n, w: n),
    "ウ": ("w − sの要素数", lambda n, w: w - n),
    "エ": ("w − sの要素数 + 1", lambda n, w: w - n + 1),
}

tests = [("47", 5), ("47", 2), ("", 3), ("", 0), ("1", 1), ("123", 4), ("9", 6), ("abc", 3)]

options = []
ok_list = []
for c, (text, up) in conds.items():
    f = make_f(up)
    ok = all("".join(f([None] + list(s), w)) == s.rjust(w, "0") for s, w in tests)
    options.append({"choice": c, "text": text, "matches": ok})
    if ok:
        ok_list.append(text)
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0042",
    "language": "python",
    "computed": " / ".join(ok_list),
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
