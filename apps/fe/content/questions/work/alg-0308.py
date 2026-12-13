"""
alg-0308（隣り合う同じ文字が3個そろうたびに消すことを，消えた後に隣り合ったものも含めて繰り返す処理）のトレース表を作るプログラム。
関数 crush を crush("bccaabbbacaaaa") として動かし，1文字を調べ終えるたびに，
i・c・配列 ch・配列 num の中身を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ウ）だけがプログラムの動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import itertools
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def braces(values):
    return "{" + ", ".join(str(v) for v in values) + "}"


def crush(s, k=3, trace=False):
    """プログラムどおりの動き。k は，そろったら消す個数（プログラムでは 3）"""
    ch = []
    num = []
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        top = len(ch)
        if top > 0 and ch[top - 1] == c:
            num[top - 1] = num[top - 1] + 1
            if num[top - 1] == k:
                ch.pop()
                num.pop()
        else:
            ch.append(c)
            num.append(1)
        if trace:
            emit([i, c, braces(ch), braces(num)])
    r = ""
    for i in range(1, len(ch) + 1):
        for _ in range(num[i - 1]):
            r = r + ch[i - 1]
    return r


def runs(s):
    """文字列を「同じ文字の続き」ごとに分けて，(文字, 個数) の並びにする"""
    return [(c, len(list(g))) for c, g in itertools.groupby(s)]


def one_pass(s):
    """もとの文字列で3個続いているところを1回だけ消す（消えた後に隣り合ったものは消さない）"""
    return "".join(c * (n % 3) for c, n in runs(s))


def remove_whole_runs(s):
    """3個以上続いていたら，続いている分を全部消すことを繰り返す（4個続くと4個とも消える）"""
    while True:
        t = "".join(c * n for c, n in runs(s) if n < 3)
        if t == s:
            return s
        s = t


S = "bccaabbbacaaaa"
CORRECT = crush(S, trace=True)
assert CORRECT == "ba"

CHOICES = {"ア": "b", "イ": "ac", "ウ": "ba", "エ": "bccca", "オ": "bccaaaca"}
assert remove_whole_runs(S) == CHOICES["ア"]
assert crush(S, k=2) == CHOICES["イ"]            # 2個そろったら消すと誤解
assert one_pass(one_pass(S)) == CHOICES["エ"]    # 消えた後に隣り合ったものを，1回だけ消す
assert one_pass(S) == CHOICES["オ"]              # 消えた後に隣り合ったものを消さない
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
assert len(set(CHOICES.values())) == len(CHOICES)
