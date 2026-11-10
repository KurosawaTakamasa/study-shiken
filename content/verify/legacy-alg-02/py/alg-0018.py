"""
alg-0018：同じ文字が連続する長さの最大値（検証用）

■ 問題の要約
  maxRun(s) は、s の中で同じ文字が続く部分の長さの最大値を返す。
  空欄 a は「前の文字と違ったときに run に入れる値」、空欄 b は maxRun("aabbbabbbba") の戻り値。

■ 確かめ方
  空欄 a に 0 と 1 を入れた maxRun を作り、問題文の例 maxRun("abba") = 2 と、
  正しい答え（Python で別に数えた最大の連続長）を、いろいろな文字列で比べる。
  その a で maxRun("aabbbabbbba") を実行した値が b と一致する選択肢を選ぶ。
  文字列は擬似言語どおり1文字目から数えるため、pseudo.Array に1文字ずつ入れて使う。
"""
from itertools import groupby
from pseudo import Array, report


def max_run(s, a):
    chars = Array(list(s))                 # 「s の i 文字目」を1から数えるため Array にする
    best = 1                               # 整数型: best ← 1
    run = 1                                # 整数型: run ← 1
    for i in range(2, chars.length + 1):   # for (i を 2 から sの文字数 まで 1 ずつ増やす)
        if chars[i] == chars[i - 1]:       #   if (s の i 文字目 が (i − 1) 文字目 と等しい)
            run = run + 1                  #     run ← run + 1
        else:
            run = a                        #     run ← [a]
        if run > best:                     #   if (run > best)
            best = run                     #     best ← run
    return best                            # return best


def expected(s):
    """答え合わせ用：連続する同じ文字のかたまりの長さの最大値"""
    return max(len(list(g)) for _, g in groupby(s))


TESTS = ["abba", "a", "ab", "aaaa", "abab", "aabbbabbbba", "abbb", "aab", "abcc", "aaab"]
TARGET = "aabbbabbbba"

OPTIONS = {"ア": (0, 3), "イ": (0, 4), "ウ": (1, 3), "エ": (1, 4)}

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    results = {s: max_run(s, a) for s in TESTS}
    wrong = {s: (r, expected(s)) for s, r in results.items() if r != expected(s)}
    target = max_run(TARGET, a)
    ok = not wrong and target == b
    notes[mark] = (f"a={a}: maxRun(\"{TARGET}\")={target}（b={b}）, "
                   f"maxRun(\"abba\")={results['abba']}, 誤る入力（結果,正解）={wrong}")
    if ok:
        correct.append(mark)
report(correct, notes)
