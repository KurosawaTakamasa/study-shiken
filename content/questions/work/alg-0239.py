"""
alg-0239（石を交互に取り合うゲームで，先に取る側が必ず勝てるかを調べる再帰）のトレース表を作るプログラム。
1回に取ってよい個数を {1, 3, 4} とし，n ＝ 0 〜 10 について win(n) の値を求めます。
各 n について，取ってよい手ごとの「取った後の石の数と，その win の値」と，win(n) の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解だけが「空欄 a の式が問題文の決まりに合い，b の n の組が実際の結果と一致する」こと，
誤りの選択肢がよくある間違い（否定を忘れる，全ての手で相手が負ける場合だけ true とする，
n が 0 のときの戻り値を true と取り違える）から来ることを assert で確かめます。
"""
import json
import os
import sys
from functools import lru_cache

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

MOVES = Array([1, 3, 4])


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def tf(b):
    return "true" if b else "false"


def make_win(negate=True, all_moves=False, zero_true=False):
    """
    negate=False … 空欄 a を「win(n − moves[k])」にした（否定を忘れた）
    all_moves=True … 全ての手で相手が負けるときだけ true を返す
    zero_true=True … n が 0 のとき true を返すと取り違えた
    """

    @lru_cache(maxsize=None)
    def win(n):
        if n == 0 and zero_true:
            return True
        results = []
        for k in range(1, MOVES.length + 1):
            if MOVES[k] <= n:
                r = win(n - MOVES[k])
                results.append((not r) if negate else r)
        if all_moves:
            return len(results) > 0 and all(results)
        # 問題のプログラム：条件が成り立つ手が一つでもあれば，その場で true を返す
        return any(results)

    return win


def losing(win):
    lost = [n for n in range(1, 11) if not win(n)]
    if len(lost) == 10:
        return "1〜10 の全て"
    return "，".join(str(n) for n in lost) if lost else "なし"


WIN = make_win()
for n in range(0, 11):
    parts = []
    for k in range(1, MOVES.length + 1):
        if MOVES[k] <= n:
            parts.append(f"{n - MOVES[k]}：{tf(WIN(n - MOVES[k]))}")
    emit([n, "，".join(parts) if parts else "取れる手なし", tf(WIN(n))])

CORRECT = losing(WIN)
assert CORRECT == "2，7，9"

A_OK = "not win(n − moves[k])"
A_NG = "win(n − moves[k])"
CHOICES = {
    "ア": (A_NG, "1〜10 の全て"),
    "イ": (A_NG, "なし"),
    "ウ": (A_OK, "2，4，5，6，7，9"),
    "エ": (A_OK, "2，7，9"),
    "オ": (A_OK, "1，3，8，10"),
}
# 誤りの選択肢の b の由来
assert losing(make_win(negate=False)) == CHOICES["ア"][1]  # 否定を忘れると，win は常に false
assert losing(make_win(negate=False, zero_true=True)) == CHOICES["イ"][1]  # 否定を忘れ，n が 0 で true にすると，常に true
assert losing(make_win(all_moves=True)) == CHOICES["ウ"][1]  # 全ての手で相手が負けるときだけ true
assert losing(make_win(zero_true=True)) == CHOICES["オ"][1]  # n が 0 のとき true と取り違えた
# 値の組が全て異なり，a が問題文の決まりに合って b が実際の結果と一致するのは「エ」だけ
assert len({v for v in CHOICES.values()}) == len(CHOICES)
ok = [k for k, (a_text, b) in CHOICES.items() if a_text == A_OK and b == CORRECT]
assert ok == ["エ"]
