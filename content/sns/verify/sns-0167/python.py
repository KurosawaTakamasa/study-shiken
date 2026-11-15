# sns-0167 の検証：関数 f（t から文字を取り除いて s を作れるかの判定）の空欄に、
# 選択肢の式を1つずつ入れて動かし、期待どおりの判定をするかを複数の入力で確かめる。
# 文字列の i 文字目は1から数えるので、Python では s[j - 1] のように1を引いて参照する。
import json
import itertools


def make_f(blank):
    def f(s, t):
        j = 1
        i = 1
        while i <= len(t):
            if j <= len(s) and t[i - 1] == s[j - 1]:
                j = j + 1
            i = i + 1
        return blank(j, s, t)
    return f


blanks = {
    "ア": ("j = sの文字数", lambda j, s, t: j == len(s)),
    "イ": ("j ≧ sの文字数", lambda j, s, t: j >= len(s)),
    "ウ": ("j > sの文字数", lambda j, s, t: j > len(s)),
    "エ": ("j > tの文字数", lambda j, s, t: j > len(t)),
}


def expected(s, t):
    # 正しい答え（部分列かどうか）を、すべての取り除き方を試して求める
    for k in range(len(t) + 1):
        for comb in itertools.combinations(range(len(t)), k):
            if "".join(t[x] for x in comb) == s:
                return True
    return False


tests = [("ace", "abcde"), ("aec", "abcde"), ("", ""), ("", "abc"), ("a", ""),
         ("abc", "abc"), ("abcd", "abc"), ("ab", "ba"), ("aa", "aba"), ("aa", "ab"),
         ("x", "abc"), ("c", "abc"), ("abc", "aabbcc")]

options = []
for ch, (text, blank) in blanks.items():
    f = make_f(blank)
    ok = all(f(s, t) == expected(s, t) for s, t in tests)
    options.append({"choice": ch, "text": text, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0167", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None,
                  "options": options, "notes": ""}, ensure_ascii=False))
