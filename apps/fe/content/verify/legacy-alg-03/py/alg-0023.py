"""
alg-0023：整列済み単方向リストへの挿入（空欄 a・b の組合せ）

■ 問題の要約
  手続 insert(x) は、値が昇順に並んだ単方向リスト（先頭は大域変数 listHead）に、
  値 x の要素を昇順が保たれる位置に挿入する。同じ値がすでにあるときは、それらの「後ろ」に入れる。
  while の中の空欄 a（ループを抜ける条件）と、空欄 b（新しい要素 e の次につなぐ先）を選ぶ。

■ 確かめ方
  1. 擬似言語の insert を、1行ずつ Python に書き直す（未定義は None で表す）。
     None の val や next を読もうとすると AttributeError になる＝擬似言語では「未定義の参照をたどった」誤り。
  2. 空欄 a・b に各選択肢を入れ、いろいろな順番で値を挿入する。
  3. できたリストを先頭からたどり、次の3つを確かめる。
     - 挿入した値がすべて、ちょうど1回ずつ入っている（消えた要素・輪になったリストがない）
     - 昇順に並んでいる
     - 同じ値どうしは「先に挿入したものが前」になっている（後ろに挿入する、という条件）
  4. 輪（循環）になったリストをたどると終わらないので、たどる回数に上限をつけて「循環」と判定する。

  ※ この問題は配列を使わない（リストの要素をつなぐ問題）ため、Array は使っていない。
"""
from pseudo import report


class ListElement:
    """クラス ListElement：val（要素の値）と next（次の要素の参照。ないときは未定義＝None）"""

    _counter = 0  # 何番目に作った要素か（同じ値の前後関係を確かめるための目印。問題のプログラムには無い）

    def __init__(self, x):
        # ListElement(x) は val が x で next が未定義の要素を生成する
        self.val = x
        self.next = None
        ListElement._counter += 1
        self.order = ListElement._counter


class LoopGuard(Exception):
    """while が終わらない（無限ループ）とみなしたときのエラー"""


def make_insert(cond_a, expr_b):
    """
    空欄 a・b に選択肢の式を入れた insert を作って返す。
    @param cond_a p と x を受け取り、a の条件（真偽）を返す関数
    @param expr_b p を受け取り、b の値（要素の参照）を返す関数
    @return 挿入の関数と、listHead を読み書きするための入れ物（辞書）
    """
    g = {"listHead": None}  # 大域: ListElement: listHead（最初は空＝未定義）

    def insert(x):
        e = ListElement(x)                      # ListElement: e ← ListElement(x)
        p = None                                # ListElement: p
        # if ((listHead が 未定義) or (x < listHead.val))
        #   注記：listHead が未定義のときは x < listHead.val は評価しない → Python の or も同じ（短絡評価）
        if g["listHead"] is None or x < g["listHead"].val:
            e.next = g["listHead"]              #   e.next ← listHead
            g["listHead"] = e                   #   listHead ← e
        else:
            p = g["listHead"]                   #   p ← listHead
            steps = 0
            while p.next is not None:           #   while (p.next が 未定義でない)
                steps += 1
                if steps > 10000:
                    raise LoopGuard("while が終わらない（リストが輪になっている）")
                if cond_a(p, x):                #     if (a)
                    break                       #       繰返し処理を終了する
                p = p.next                      #     p ← p.next
            e.next = expr_b(p)                  #   e.next ← b
            p.next = e                          #   p.next ← e

    return insert, g


def to_list(head):
    """listHead から先頭順にたどって (値, 作った順) の list にする。輪になっていたらエラー"""
    out, p, steps = [], head, 0
    while p is not None:
        steps += 1
        if steps > 10000:
            raise LoopGuard("リストが輪（循環）になっていて、たどり終わらない")
        out.append((p.val, p.order))
        p = p.next
    return out


# 選択肢（解答群の表の上から ア・イ・ウ・エ）
OPTIONS = {
    "ア": (lambda p, x: p.next.val > x, lambda p: p),
    "イ": (lambda p, x: p.next.val > x, lambda p: p.next),
    "ウ": (lambda p, x: p.val > x, lambda p: p.next),
    "エ": (lambda p, x: p.val > x, lambda p: p),
}

# 挿入する値の並び（境界：1個だけ、同じ値の並び、先頭より小さい・末尾より大きい・途中・重複）
CASES = [
    [5],
    [3, 7],                 # 2個目は末尾へ（while に入らない）
    [7, 3],                 # 2個目は先頭へ（if の側）
    [5, 1, 9, 3, 7],
    [2, 4, 6, 5],           # 途中への挿入（while を途中で抜ける）
    [4, 4, 4],              # 同じ値ばかり → 後ろに入る
    [1, 5, 9, 5, 5, 1, 9],  # 同じ値を途中・先頭・末尾に
    [10, 20, 30, 15, 25, 5, 35, 20],
]


def check(seq, result):
    """
    結果のリストが条件を満たすか調べる。
    @return (満たすか, 理由)
    """
    if sorted(v for v, _ in result) != sorted(seq) or len(result) != len(seq):
        return False, f"要素が足りない・多い（入れた値 {seq}、リスト {[v for v, _ in result]}）"
    # 期待：値の昇順。同じ値は作った順（先に入れたものが前）
    expected = sorted(result, key=lambda t: (t[0], t[1]))
    if result != expected:
        return False, f"順番が違う（{[v for v, _ in result]}、作った順 {[o for _, o in result]}）"
    return True, "OK"


correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok, msgs = True, []
    for seq in CASES:
        ListElement._counter = 0
        insert, g = make_insert(a, b)
        try:
            for x in seq:
                insert(x)
            res = to_list(g["listHead"])
            good, why = check(seq, res)
        except AttributeError as e:
            good, why = False, f"実行時エラー（未定義の要素の val/next を参照）：{e}"
        except LoopGuard as e:
            good, why = False, f"実行時エラー：{e}"
        if not good:
            ok = False
            msgs.append(f"入力 {seq} → {why}")
        print(mark, seq, "OK" if good else why)
    notes[mark] = "全ケースで昇順・同値は後ろに挿入" if ok else "；".join(msgs[:3])
    if ok:
        correct.append(mark)

report(correct, notes)
