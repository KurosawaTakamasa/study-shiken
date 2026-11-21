"""
alg-0217（定員を超えた申込みをキャンセル待ちにし，取消しのたびに繰り上げる催しのクラス）のトレース表を作るプログラム。
空欄 a に正解（(wasJoined が true と等しい) and (waitingの要素数 > 0)）を入れて手続 main を動かし，
apply・cancel を呼び出すたびに，操作・参加者の並び・キャンセル待ちの並び・y（s と同じインスタンス）の state を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きと一致すること，誤りの選択肢の出力がどの誤解から来るかを
assert で確かめます（print はしません）。
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Member:
    def __init__(self, n):
        self.no = n
        self.state = "なし"


A_OK = "(wasJoined が true と等しい) and (waitingの要素数 > 0)"
A_NG = "waitingの要素数 > 0"


class Event:
    def __init__(self, c, a, pick_last=False):
        self.cap = c
        self.joined = Array([])
        self.waiting = Array([])
        self.a = a
        self.pick_last = pick_last  # True は「繰上げで待ちの末尾から選ぶ」と誤解したときの動き

    @staticmethod
    def remove_from(arr, m):
        # arr から m と同じインスタンスを取り除き，後ろの要素を一つずつ前に詰める
        k = 1
        while k <= arr.length:
            if arr[k] is m:
                for j in range(k, arr.length):
                    arr[j] = arr[j + 1]
                arr.remove_last()
                return
            k += 1

    def apply(self, m):
        if m.state == "なし":
            if self.joined.length < self.cap:
                self.joined.append(m)
                m.state = "参加"
            else:
                self.waiting.append(m)
                m.state = "待ち"

    def cancel(self, m):
        was_joined = False
        if m.state == "参加":
            was_joined = True
            self.remove_from(self.joined, m)
        elif m.state == "待ち":
            self.remove_from(self.waiting, m)
        m.state = "なし"
        cond = (was_joined and self.waiting.length > 0) if self.a == A_OK else (self.waiting.length > 0)
        if cond:
            w = self.waiting[self.waiting.length] if self.pick_last else self.waiting[1]
            self.remove_from(self.waiting, w)
            self.joined.append(w)
            w.state = "参加"


def nos(arr):
    return "，".join(str(m.no) for m in arr) if arr.length > 0 else "（なし）"


def main(a, pick_last=False, alias=True, stale_alias_state=False, trace=False):
    """
    alias=False … s ← y で y の複製が作られると誤解したとき（同じ会員を二重に登録する）
    stale_alias_state=True … 同じインスタンスを指しているが，y で書き換えた状態が s 側に反映されないと誤解したとき
    """
    ev = Event(2, a, pick_last)
    x, y, z, u, v = Member(1), Member(2), Member(3), Member(4), Member(5)
    s = y if alias else copy.copy(y)
    s_state_seen = s.state  # 「s を通して最後に書き換えた状態」（誤解の再現用）

    def do(label, f, m, via_s=False):
        nonlocal s_state_seen
        f(m)
        if via_s:
            s_state_seen = m.state
        if trace:
            emit([label, nos(ev.joined), nos(ev.waiting), y.state])

    do("ev.apply(x)", ev.apply, x)
    do("ev.apply(y)", ev.apply, y)
    do("ev.apply(z)", ev.apply, z)
    do("ev.apply(s)", ev.apply, s, True)
    do("ev.apply(u)", ev.apply, u)
    do("ev.apply(v)", ev.apply, v)
    do("ev.cancel(u)", ev.cancel, u)
    do("ev.cancel(s)", ev.cancel, s, True)
    do("ev.apply(y)", ev.apply, y)
    st = s_state_seen if stale_alias_state else s.state
    return (nos(ev.joined), nos(ev.waiting), st)


CORRECT = main(A_OK, trace=True)
assert CORRECT == ("1，3", "5，2", "待ち")

CHOICES = {
    "ア": (A_OK, "1，3", "5，2", "待ち"),
    "イ": (A_OK, "1，3", "5，2", "なし"),
    "ウ": (A_OK, "1，2", "3，5", "なし"),
    "エ": (A_OK, "1，5", "3，2", "待ち"),
    "オ": (A_NG, "1，3，5", "2", "待ち"),
}
# 誤りの選択肢の出力が，どの誤解から来るかを確かめる
assert (A_OK,) + main(A_OK, stale_alias_state=True) == CHOICES["イ"]
assert (A_OK,) + main(A_OK, alias=False) == CHOICES["ウ"]
assert (A_OK,) + main(A_OK, pick_last=True) == CHOICES["エ"]
assert (A_NG,) + main(A_NG) == CHOICES["オ"]
# 空欄 a を誤りにすると，定員を超えて参加者が増える
assert main(A_NG)[0].count("，") + 1 > 2
assert [k for k, (a, *out) in CHOICES.items() if a == A_OK and tuple(out) == CORRECT] == ["ア"]
