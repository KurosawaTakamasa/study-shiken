"""
alg-0147（文字列の最小の周期）のトレース表を作るプログラム。
period("abaabaabaaba") を動かし，n mod p が 0 になった p ごとに，比較した i と相手の位置，比較の結果，
その p での比較の回数，比較の回数の合計，結果を出力する。
あわせて，空欄 a の候補ごとにプログラムを動かし，正解の組合せだけが条件を満たすことを確かめる。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 空欄 a の候補（i と p から，比べる相手の文字の位置を求める式）
CANDS = {
    "i − p": lambda i, p: i - p,
    "i − 1": lambda i, p: i - 1,
    "p": lambda i, p: p,
    "i mod p": lambda i, p: mod(i, p),
}


def char_at(s, k):
    """s の k 文字目の文字（1から数える。範囲の外はエラー）"""
    if not isinstance(k, int) or k < 1 or k > len(s):
        raise PseudoIndexError(f"{k} 文字目はありません")
    return s[k - 1]


def period(s, a, trace=False):
    """問題文の関数 period。（戻り値，if の判定の回数）を返す"""
    n = len(s)
    cnt = 0
    for p in range(1, n + 1):
        if mod(n, p) == 0:
            ok = True
            i = p + 1
            log = []
            here = 0
            while ok and i <= n:
                j = a(i, p)
                cnt += 1
                here += 1
                if char_at(s, i) != char_at(s, j):
                    ok = False
                    log.append(f"{i} 文字目と {j} 文字目が不一致")
                i += 1
            if trace:
                if ok and here > 0:
                    detail = f"{p + 1}〜{n} 文字目がすべて一致"
                elif ok:
                    detail = "比較なし"
                else:
                    if here == 1:
                        same = ""
                    elif p + 1 == i - 2:
                        same = f"{p + 1} 文字目は一致，"
                    else:
                        same = f"{p + 1}〜{i - 2} 文字目は一致，"
                    detail = same + log[-1]
                out([p, detail, here, cnt, f"return {p}" if ok else "次の p へ"])
            if ok:
                return p, cnt
    return n, cnt


def run(s, a):
    try:
        return period(s, a)
    except PseudoIndexError:
        return ("（実行時エラー）", None)


def reference(s):
    """問題文の説明どおりの最小の周期"""
    n = len(s)
    for p in range(1, n + 1):
        if n % p == 0 and s[:p] * (n // p) == s:
            return p


target = "abaabaabaaba"
result = period(target, CANDS["i − p"], trace=True)
assert result == (3, 12)

tests = ["abaabaabaaba", "aaaa", "abab", "abc", "abcabcab", "a", "aabaab", "abaaba"]
good_a = [k for k, f in CANDS.items() if all(run(s, f)[0] == reference(s) for s in tests)]
assert good_a == ["i − p"], good_a
assert run(target, CANDS["i − 1"]) == (12, 7)
assert run(target, CANDS["p"]) == (12, 7)

# while の条件に ok を書き忘れた（不一致の後も比較を続けた）と考えた場合の回数
assert 11 + 10 + 9 == 30

choices = {
    "ア": ("i − p", 9),
    "イ": ("i − p", 12),
    "ウ": ("i − p", 30),
    "エ": ("i − 1", 7),
    "オ": ("p", 7),
}
ok = [k for k, (a, b) in choices.items() if a in good_a and run(target, CANDS[a])[1] == b]
assert ok == ["イ"], ok
