"""
alg-0311（値の昇順に並んだ二つの単方向リストから，両方に含まれる値だけの新しいリストを作る）のトレース表を作るプログラム。
空欄 a，b，c に正解（p ← p.next，tail.next ← e，tail ← e）を入れた関数 common を，
2 → 5 → 8 → 11 → 14 のリストと 5 → 6 → 11 → 14 → 20 のリストで動かし，while の繰返しの1回ごとに，
比べた p.val と q.val・行った処理・その回を終えた後の新しいリストを，トレース表の1行として出力します。
あわせて，いろいろなリストの組で，正解の組合せだけが「両方に含まれる値を昇順に並べたリスト」を返すことを
assert で確かめます（print はしません）。
"""
import itertools
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class ListElement:
    def __init__(self, v):
        self.val = v
        self.next = None


class PseudoRefError(Exception):
    """未定義の変数のメンバ変数を使ったときのエラー"""


def nxt(e):
    if e is None:
        raise PseudoRefError()
    return e.next


def build(values):
    """値の並びから単方向リストを作り，先頭の要素の参照を返す（空なら未定義＝None）"""
    head = None
    tail = None
    for v in values:
        e = ListElement(v)
        if head is None:
            head = e
        else:
            tail.next = e
        tail = e
    return head


def to_values(head, limit=100):
    """先頭からたどった値の並び。limit 個を超えたら，参照が輪になっているとみなす"""
    out = []
    while head is not None:
        out.append(head.val)
        if len(out) > limit:
            return "輪"
        head = head.next
    return out


A_P = "p ← p.next"
A_Q = "q ← q.next"
B_REV = "e.next ← tail"
B_LINK = "tail.next ← e"
C_ENEXT = "tail ← e.next"
C_E = "tail ← e"
C_TNEXT = "tail ← tail.next"


def common(p, q, a=A_P, b=B_LINK, c=C_E, trace=False):
    head = None
    tail = None
    steps = 0
    while p is not None and q is not None:
        steps += 1
        if steps > 1000:
            return "終わらない"
        pv, qv = p.val, q.val
        if p.val < q.val:
            if a == A_P:
                p = p.next
                did = "p を進める"
            else:
                q = q.next
                did = "q を進める"
        elif p.val > q.val:
            q = q.next
            did = "q を進める"
        else:
            e = ListElement(p.val)
            if head is None:
                head = e
            else:
                if b == B_LINK:
                    if tail is None:
                        raise PseudoRefError()
                    tail.next = e
                else:
                    e.next = tail
            if c == C_E:
                tail = e
            elif c == C_ENEXT:
                tail = e.next
            else:
                tail = nxt(tail)
            p = p.next
            q = q.next
            did = f"{pv} の要素を末尾につなぎ，p と q を進める"
        if trace:
            vals = to_values(head)
            emit([pv, qv, did, " → ".join(str(v) for v in vals) if vals else "（空）"])
    return to_values(head)


def safe(xs, ys, a, b, c):
    try:
        return common(build(xs), build(ys), a, b, c)
    except PseudoRefError:
        return "エラー"


X = [2, 5, 8, 11, 14]
Y = [5, 6, 11, 14, 20]
assert common(build(X), build(Y), trace=True) == [5, 11, 14]

CHOICES = {
    "ア": (A_P, B_REV, C_E),
    "イ": (A_P, B_LINK, C_ENEXT),
    "ウ": (A_P, B_LINK, C_E),
    "エ": (A_P, B_LINK, C_TNEXT),
    "オ": (A_Q, B_LINK, C_E),
    "カ": (A_Q, B_LINK, C_TNEXT),
}
# 1〜7 の値から選んだ昇順の並び（空を含む）の全ての組で確かめる
POOL = [list(c) for r in range(0, 5) for c in itertools.combinations(range(1, 8), r)]
CASES = [(xs, ys) for xs in POOL for ys in POOL]
ok = [k for k, (a, b, c) in CHOICES.items()
      if all(safe(xs, ys, a, b, c) == sorted(set(xs) & set(ys)) for xs, ys in CASES)]
assert ok == ["ウ"], ok

# 問題文の例での，誤りの選択肢の結果（解説に書く値）
assert safe(X, Y, *CHOICES["ア"]) == [5]          # 新しい要素から前の要素へ逆向きにつなぐので，head からは先頭の要素しかたどれない
assert safe(X, Y, *CHOICES["イ"]) == "エラー"     # tail が未定義になり，2個目をつなぐ tail.next で誤り
assert safe(X, Y, *CHOICES["エ"]) == "エラー"     # 1個目のときに tail が未定義のまま tail.next を参照
assert safe(X, Y, *CHOICES["オ"]) == []           # p.val < q.val のときも q を進めるので，p が 2 の要素のまま q だけが末尾まで進む
assert safe(X, Y, *CHOICES["カ"]) == []           # オと同じ（この例では，一致する値が見つからないまま終わる）
# オ・カは，先頭の値が同じなら1個目は見つかる。カは，そこで未定義の tail の next を参照する
assert safe([5, 6, 8], [5, 8], *CHOICES["オ"]) == [5]          # 正しくは 5 → 8
assert safe([5, 6, 8], [5, 8], *CHOICES["カ"]) == "エラー"
