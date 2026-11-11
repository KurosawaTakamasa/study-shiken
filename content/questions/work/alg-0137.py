"""
alg-0137（「?」を含むパターンに一致する単語の数え上げ）のトレース表を作るプログラム。
関数 match の空欄 a に正解を入れて countMatch("?A?E", words) を動かし、
単語の1つごとに、単語・文字数が等しいか・照合の結果（どこで不一致になったか）・その時点の cnt を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（エ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


WORDS = Array(["CAFE", "TAPE", "GAMES", "DATA", "SAFE", "AGE", "WAVE", "BAKED"])

# 空欄 a の候補（p の i 文字目を pc、s の i 文字目を sc とする）
A_AND = lambda pc, sc: pc != "?" and pc != sc  # 正解
A_OR = lambda pc, sc: pc != "?" or pc != sc


def match(p, s, cond, why=None):
    """why に list を渡すと、結果の理由を1つ入れる（トレース表用）"""
    if len(p) != len(s):
        if why is not None:
            why.append("文字数が違う")
        return False
    for i in range(1, len(p) + 1):
        if cond(p[i - 1], s[i - 1]):  # 文字列の i 文字目（1から数える）
            if why is not None:
                why.append(f"{i} 文字目で不一致")
            return False
    if why is not None:
        why.append("一致")
    return True


def count_match(p, words, cond, trace=False):
    cnt = 0
    for k in range(1, words.length + 1):
        why = []
        if match(p, words[k], cond, why):
            cnt = cnt + 1
        if trace:
            emit([k, words[k], why[0], cnt])
    return cnt


assert count_match("?A?E", WORDS, A_AND, trace=True) == 4


def expected(p, s):
    """問題文の説明どおり：文字数が等しく、? 以外の位置の文字がすべて等しい"""
    return len(p) == len(s) and all(pc == "?" or pc == sc for pc, sc in zip(p, s))


OPTIONS = {
    "ア": ("or", 0),
    "イ": ("or", 4),
    "ウ": ("and", 5),
    "エ": ("and", 4),
    "オ": ("and", 6),
}
CONDS = {"and": A_AND, "or": A_OR}
TESTS = ["?A?E", "C??E", "????", "BAKE", "?", "A?E", "??E??"]
ok = []
for k, (c, b) in OPTIONS.items():
    good_a = all(match(p, s, CONDS[c]) == expected(p, s) for p in TESTS for s in WORDS)
    if good_a and count_match("?A?E", WORDS, CONDS[c]) == b:
        ok.append(k)
assert ok == ["エ"], ok
# 誤りの a（or）では、1文字目の「?」で必ず不一致になり、0 個
assert count_match("?A?E", WORDS, A_OR) == 0
# 選択肢オの 6 は、文字数の違う GAMES と BAKED を、先頭4文字だけ見て数えた場合
assert sum(1 for s in WORDS if expected("?A?E", s[:4])) == 6
# 選択肢ウの 5 は、最後の文字を比べなかった（繰返しを pの文字数 − 1 までにした）場合（DATA も数えてしまう）
assert sum(1 for s in WORDS if len(s) == 4 and expected("?A?", s[:3])) == 5
