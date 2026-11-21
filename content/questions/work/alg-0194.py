"""
alg-0194（部署と社員が互いを参照する関連の付け替え：異動の処理）のトレース表を作るプログラム。
空欄 a，b に正解（detach(s.dept, s)，enter(s, d)）を入れて手続 main を動かし，
move を呼び出すたびに，各部署の members（社員の番号の並び）をトレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，
「どの社員も，自分の dept が参照する部署の members にちょうど1回だけ現れ，ほかの部署には現れない」
「異動した社員は異動先の末尾に入り，ほかの社員の並びは変わらない」
を満たし，c が main の正しい出力であることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Dept:
    def __init__(self):
        self.members = Array.of_length(10)  # 要素数10。初期値は未定義
        self.count = 0


class Staff:
    def __init__(self, n):
        self.id = n
        self.dept = None


def enter(s, d):
    d.count = d.count + 1
    d.members[d.count] = s
    s.dept = d


def detach(x, s):
    k = 0
    for i in range(1, x.count + 1):
        if x.members[i] is s:
            k = i
    if k > 0:
        for i in range(k, x.count):
            x.members[i] = x.members[i + 1]
        x.count = x.count - 1


# 空欄 a，b に入る文（s と d を受け取って実行する）
STMT = {
    "detach(s.dept, s)": lambda s, d: detach(s.dept, s),
    "detach(d, s)": lambda s, d: detach(d, s),
    "enter(s, d)": lambda s, d: enter(s, d),
}


def make_move(a, b):
    def move(s, d):
        STMT[a](s, d)
        STMT[b](s, d)
    return move


def ids(d):
    return [d.members[i].id for i in range(1, d.count + 1)]


def join(values):
    return "，".join(str(v) for v in values) if values else "なし"


def text(lists):
    """各部署の社員の番号の並びを，解答群と同じ書き方の文字列にする"""
    return "　".join(f"d{n}：{join(l)}" for n, l in enumerate(lists, 1))


# main が行う異動（社員の番号，異動先の部署の番号）
MOVES = [(1, 2), (4, 3), (5, 2), (2, 3), (4, 1)]
FIRST = [(1, 1), (2, 1), (3, 1), (4, 2), (5, 2)]  # 最初の配属


def run(a, b, moves, trace=False):
    """最初の配属の後，moves を順に行う。戻り値は (部署の一覧, 社員の一覧)"""
    move = make_move(a, b)
    depts = [Dept() for _ in range(3)]
    staff = {n: Staff(n) for n, _ in FIRST}
    for n, dn in FIRST:
        enter(staff[n], depts[dn - 1])
    if trace:
        emit(["（最初の enter の後）"] + [join(ids(d)) for d in depts])
    for n, dn in moves:
        move(staff[n], depts[dn - 1])
        if trace:
            emit([f"move(s{n}, d{dn})"] + [join(ids(d)) for d in depts])
    return depts, staff


def model(moves, same_dept_keeps=False):
    """Python の list で書いた，仕様どおりの異動（確かめ用の別の方法）"""
    lists = [[], [], []]
    where = {}
    for n, dn in FIRST:
        lists[dn - 1].append(n)
        where[n] = dn - 1
    for n, dn in moves:
        if same_dept_keeps and where[n] == dn - 1:
            continue  # 誤解：同じ部署への異動では並びが変わらないと考える
        lists[where[n]].remove(n)
        lists[dn - 1].append(n)
        where[n] = dn - 1
    return lists, where


def correct_for(a, b, moves):
    """a，b を入れた move が，仕様どおりの結果（並びと dept の参照）になるか"""
    try:
        depts, staff = run(a, b, moves)
    except PseudoIndexError:
        return False
    lists, where = model(moves)
    return [ids(d) for d in depts] == lists and all(staff[n].dept is depts[where[n]] for n in staff)


def output(a, b):
    return text([ids(d) for d in run(a, b, MOVES)[0]])


OK = ("detach(s.dept, s)", "enter(s, d)")
DEPTS, _ = run(*OK, MOVES, trace=True)
CORRECT = text([ids(d) for d in DEPTS])
assert CORRECT == text(model(MOVES)[0]) == "d1：3，4　d2：1，5　d3：2", CORRECT

CHOICES = {
    "ア": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "イ": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：5，1　d3：2"),
    "ウ": ("detach(s.dept, s)", "enter(s, d)", "d1：1，2，3，4　d2：4，1，5　d3：4，2"),
    "エ": ("detach(d, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "オ": ("enter(s, d)", "detach(s.dept, s)", "d1：3，4　d2：1，5　d3：2"),
    "カ": ("enter(s, d)", "detach(s.dept, s)", "d1：1，2，3　d2：4，5　d3：なし"),
}
# 「イ」の c は，同じ部署への異動では並びが変わらないと考えたときの値
assert text(model(MOVES, same_dept_keeps=True)[0]) == CHOICES["イ"][2]
# 「ウ」の c は，異動元から外さない（a を detach(d, s) にした）ときの実際の出力
assert output("detach(d, s)", "enter(s, d)") == CHOICES["ウ"][2], output("detach(d, s)", "enter(s, d)")
# 「カ」の c は，enter を先に実行した（異動先から外してしまう）ときの実際の出力
assert output("enter(s, d)", "detach(s.dept, s)") == CHOICES["カ"][2], output("enter(s, d)", "detach(s.dept, s)")

RNG = random.Random(194)
CASES = [MOVES] + [
    [(RNG.randint(1, 5), RNG.randint(1, 3)) for _ in range(RNG.randint(1, 5))] for _ in range(2000)
]


def ok(a, b, c):
    """a，b を入れた move が全ての場合に仕様どおりで，かつ c が main の正しい出力であること"""
    return all(correct_for(a, b, m) for m in CASES) and c == CORRECT


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
