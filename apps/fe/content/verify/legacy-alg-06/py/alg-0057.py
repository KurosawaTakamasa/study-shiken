"""
alg-0057：ハノイの塔（出力の行数 a と 5行目 b の組合せ）

■ 問題の要約
  再帰の手続 hanoi(n, from, to, via) が出力する手順について，
  hanoi(3, "A", "C", "B") の出力の行数（a）と 5行目（b）を選ぶ。
■ 確かめ方
  擬似言語を一行ずつ Python に書き直し，出力を list にためて行数と5行目を調べる。
  さらに，出力の手順を実際に3本の棒でシミュレーションし，
  「小さい円盤の上に大きい円盤を置かない」「最後に全部 C にある」ことも確かめる。
  n=1, 2, 4 でも行数が 2^n − 1 になるかを見る。
"""
from pseudo import report

out = []


def hanoi(n, frm, to, via):
    if n == 0:                                   # if (n が 0 と等しい)
        return                                   #   return
    hanoi(n - 1, frm, via, to)                   # hanoi(n − 1, from, via, to)
    out.append("円盤" + str(n) + frm + "から" + to + "へ")  # 連結して出力する
    hanoi(n - 1, via, to, frm)                   # hanoi(n − 1, via, to, from)


def simulate(n, lines):
    """出力の手順どおりに円盤を動かし，ルール違反がないかを調べる"""
    pegs = {"A": list(range(n, 0, -1)), "B": [], "C": []}
    for s in lines:
        disk = int(s[2:s.index("から") - 1])
        frm, to = s[s.index("から") - 1], s[s.index("から") + 2]
        assert pegs[frm] and pegs[frm][-1] == disk, f"{s}：{frm} の一番上が円盤{disk}でない"
        assert not pegs[to] or pegs[to][-1] > disk, f"{s}：小さい円盤の上に置いている"
        pegs[to].append(pegs[frm].pop())
    return pegs["C"] == list(range(n, 0, -1))


results = {}
for n in (1, 2, 3, 4):
    out = []
    hanoi(n, "A", "C", "B")
    results[n] = list(out)
    print(n, len(out), simulate(n, out), out if n <= 3 else "")

lines3 = results[3]
cnt, fifth = len(lines3), lines3[4]   # 5行目（Python の list では添字4）

OPTIONS = {"ア": (7, "円盤1BからAへ"), "イ": (7, "円盤1CからAへ"),
           "ウ": (7, "円盤2BからCへ"), "エ": (8, "円盤1BからAへ")}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == cnt) and (b == fifth)
    notes[mark] = f"a={a}（実際 {cnt}）{'' if a == cnt else '×'}，b={b}（実際の5行目 {fifth}）{'' if b == fifth else '×'}"
    if ok:
        correct.append(mark)
notes["補足"] = f"n=3 の全出力 {lines3}，n=1〜4 の行数 {[len(results[n]) for n in (1,2,3,4)]}，シミュレーションで規則違反なし"
report(correct, notes)
