"""
alg-0051：双方向リストからの要素の削除（空欄 a・b の組合せ）

■ 問題の要約
  手続 delete(e) は，双方向リストから要素 e を取り除く。
  e に前の要素があれば a を，次の要素があれば b を実行する。
■ 確かめ方
  ListElement を Python のクラスで作り，各選択肢の a・b を当てはめた delete を実行する。
  削除後に「listHead から next をたどった並び」と「listTail から prev をたどった並び」が
  どちらも e を除いた正しい並びになっているかを調べる。
  先頭・中央・末尾・要素1個の削除を全部ためす（先頭や末尾だけだと a・b の片方しか通らないため）。
"""
from pseudo import report

UNDEF = None  # 擬似言語の「未定義」


class ListElement:
    """表のメンバ変数 val, prev, next をもつ要素"""
    def __init__(self, val):
        self.val = val
        self.prev = UNDEF
        self.next = UNDEF


G = {"listHead": UNDEF, "listTail": UNDEF}  # 大域: listHead, listTail


def build(values):
    """値の並びから双方向リストを作り，要素の list を返す"""
    elems = [ListElement(v) for v in values]
    for x, y in zip(elems, elems[1:]):
        x.next, y.prev = y, x
    G["listHead"] = elems[0] if elems else UNDEF
    G["listTail"] = elems[-1] if elems else UNDEF
    return elems


# 選択肢の a・b（e を受け取り，代入を行う関数）
def a_A(e): e.next.prev = e.prev      # ア a：e.next.prev ← e.prev
def b_A(e): e.prev.next = e.next      # ア b：e.prev.next ← e.next
def a_I(e): e.prev = e.next           # イ a：e.prev ← e.next
def b_I(e): e.next = e.prev           # イ b：e.next ← e.prev
def a_U(e): e.prev.next = e.next      # ウ a：e.prev.next ← e.next
def b_U(e): e.next.prev = e.prev      # ウ b：e.next.prev ← e.prev
def a_E(e): e.prev.next = e.prev      # エ a：e.prev.next ← e.prev
def b_E(e): e.next.prev = e.next      # エ b：e.next.prev ← e.next

OPTIONS = {"ア": (a_A, b_A), "イ": (a_I, b_I), "ウ": (a_U, b_U), "エ": (a_E, b_E)}


def delete(e, a, b):
    if e.prev is UNDEF:                 # if (e.prev が 未定義)
        G["listHead"] = e.next          #   listHead ← e.next
    else:                               # else
        a(e)                            #   {{a}}
    if e.next is UNDEF:                 # if (e.next が 未定義)
        G["listTail"] = e.prev          #   listTail ← e.prev
    else:                               # else
        b(e)                            #   {{b}}


def forward():
    out, x, steps = [], G["listHead"], 0
    while x is not UNDEF:
        out.append(x.val); x = x.next; steps += 1
        if steps > 50:
            return "ループ"
    return out


def backward():
    out, x, steps = [], G["listTail"], 0
    while x is not UNDEF:
        out.append(x.val); x = x.prev; steps += 1
        if steps > 50:
            return "ループ"
    return out[::-1] if isinstance(out, list) else out


CASES = [([1, 2, 3], 0), ([1, 2, 3], 1), ([1, 2, 3], 2), ([7], 0), ([1, 2, 3, 4], 2)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok, log = True, []
    for values, pos in CASES:
        elems = build(values)
        expect = values[:pos] + values[pos + 1:]
        try:
            delete(elems[pos], a, b)
            f, bw = forward(), backward()
            good = f == expect and bw == expect
            log.append(f"{values}の{pos+1}番目削除→前から{f}/後ろから{bw}{'' if good else '×'}")
        except Exception as ex:
            good = False
            log.append(f"{values}の{pos+1}番目削除→エラー {type(ex).__name__}")
        ok = ok and good
    notes[mark] = "；".join(log)
    if ok:
        correct.append(mark)
    print(mark, ok, notes[mark])

report(correct, notes)
