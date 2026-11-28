"""
alg-0224（文字ごとに枝分かれする木への単語の登録と，同じ書き出しをもつ単語の数）のトレース表を作るプログラム。
空欄 a に正解（child[v, c] が 0 と等しい），b に正解の位置（β）を入れて，
"card"，"care"，"cat"，"car"，"cot" をこの順に add で登録し，add の呼出しごとに，
単語・新しく作った節の番号・登録後の nodeCount・cnt を1増やした節の番号 をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ランダムな単語の集まりで countPrefix と節の数を正しく求め，
かつ記述中の c（nodeCount）と d（countPrefix("car")）が合っていることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def code(ch):
    """問題文の code："a"〜"z" を 1〜26 にする"""
    return ord(ch) - ord("a") + 1


COND = {
    "child[v, c] が 0 と等しい": lambda child, v, c: child[v, c] == 0,
    "child[v, c] が 0 と等しくない": lambda child, v, c: child[v, c] != 0,
}


class Trie:
    def __init__(self, a, b, size=200):
        self.child = Array2D.of_size(size, 26, 0)
        self.cnt = Array.of_length(size, 0)
        self.nodeCount = 1
        self.a = a
        self.b = b  # cnt[v] ← cnt[v] + 1 を置く位置（α・β・γ）

    def add(self, w, log=None):
        v = 1
        made, counted = [], []
        for i in range(1, len(w) + 1):
            c = code(w[i - 1])
            if COND[self.a](self.child, v, c):
                self.nodeCount += 1
                self.child[v, c] = self.nodeCount
                made.append(self.nodeCount)
            if self.b == "α":
                self.cnt[v] += 1
                counted.append(v)
            v = self.child[v, c]
            if self.b == "β":
                self.cnt[v] += 1
                counted.append(v)
        if self.b == "γ":
            self.cnt[v] += 1
            counted.append(v)
        if log is not None:
            log.append([w, "，".join(map(str, made)) if made else "なし", self.nodeCount, "，".join(map(str, counted))])

    def countPrefix(self, p):
        v = 1
        for i in range(1, len(p) + 1):
            c = code(p[i - 1])
            if self.child[v, c] == 0:
                return 0
            v = self.child[v, c]
        return self.cnt[v]


WORDS = ["card", "care", "cat", "car", "cot"]


def build(a, b, words, log=None):
    t = Trie(a, b)
    for w in words:
        t.add(w, log)
    return t


if __name__ == "__main__":
    log = []
    t = build("child[v, c] が 0 と等しい", "β", WORDS, log)
    for r in log:
        emit(r)
    assert t.nodeCount == 9 and t.countPrefix("car") == 3

    CHOICES = {
        "ア": ("child[v, c] が 0 と等しい", "γ", 9, 1),
        "イ": ("child[v, c] が 0 と等しい", "α", 9, 2),
        "ウ": ("child[v, c] が 0 と等しい", "β", 18, 3),
        "エ": ("child[v, c] が 0 と等しい", "β", 9, 3),
        "オ": ("child[v, c] が 0 と等しい", "β", 8, 3),
        "カ": ("child[v, c] が 0 と等しくない", "β", 9, 3),
    }

    rng = random.Random(1)

    def ok(a, b, c, d):
        try:
            for _ in range(300):
                # 同じ単語は2回以上登録しない（問題文の条件）ので，重複を除く
                words = list(dict.fromkeys("".join(rng.choice("abc") for _ in range(rng.randint(1, 4))) for _ in range(rng.randint(1, 6))))
                t = build(a, b, words)
                prefixes = {w[:i] for w in words for i in range(1, len(w) + 1)}
                if t.nodeCount != len(prefixes) + 1:
                    return False
                for p in prefixes | {"ab", "cc", "abca"}:
                    if t.countPrefix(p) != sum(1 for w in words if w.startswith(p)):
                        return False
            t = build(a, b, WORDS)
            return t.nodeCount == c and t.countPrefix("car") == d
        except PseudoIndexError:
            return False

    assert [k for k, v in CHOICES.items() if ok(*v)] == ["エ"]

    # 誤答の値の根拠
    assert build("child[v, c] が 0 と等しい", "γ", WORDS).countPrefix("car") == 1
    assert build("child[v, c] が 0 と等しい", "α", WORDS).countPrefix("car") == 2
    assert sum(len(w) for w in WORDS) + 1 == 18
    try:
        build("child[v, c] が 0 と等しくない", "β", WORDS)
        raise AssertionError("カ は実行時エラーになるはず")
    except PseudoIndexError:
        pass
