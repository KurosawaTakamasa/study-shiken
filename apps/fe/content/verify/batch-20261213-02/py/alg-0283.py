# alg-0283：二つのキューでスタックを実現する。空欄 a の2通りで実行し，b・c を求めて解答群と照らす。
from pseudo import Array, report

def run(a_mode):
    q, buf = Array([]), Array([])
    def push(x):
        while q.length > 0:
            buf.append(q[1]); q.remove_first()
        if a_mode == "buf":
            buf.append(x)
        else:
            q.append(x)
        while buf.length > 0:
            q.append(buf[1]); buf.remove_first()
    def pop():
        x = q[1]; q.remove_first(); return x
    pops = []
    push(2); push(5); push(7); pops.append(pop()); push(4); pops.append(pop()); push(8)
    return pops, q.to_list()

OPTIONS = {
    "ア": ("buf", [2, 5], [7, 4, 8]),
    "イ": ("buf", [2, 5], [8, 4, 7]),
    "ウ": ("q", [7, 4], [2, 5, 8]),
    "エ": ("q", [7, 4], [8, 2, 5]),
    "オ": ("q", [7, 4], [8, 5, 2]),
}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    pops, qq = run(a)
    # スタックであること（後に追加した値から取り出す）も条件にする。正しいスタックなら pop は 7，4，残りは先頭から 8，5，2
    is_stack = pops == [7, 4] and qq == [8, 5, 2]
    ok = is_stack and pops == b and qq == c
    notes[m] = f"スタックになる={is_stack}：a={a}末尾に追加 → pop={pops}, q={qq}（記載 b={b}, c={c}）"
    if ok: correct.append(m)
# 補足：a=buf のときは単なるキュー（先入れ先出し）になりスタックにならない
report(correct, notes)
