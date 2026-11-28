# alg-0234：ロボットの向きと位置
from pseudo import Array, mod, report

def run(cmd, a, b):
    dx = Array([0, 1, 0, -1]); dy = Array([1, 0, -1, 0])
    x = y = dir = 0
    for i in range(1, cmd.length + 1):
        if cmd[i] == "R":
            dir = mod(dir + 1, 4)
        elif cmd[i] == "L":
            dir = a(dir)
        else:
            x += dx[b(dir)]; y += dy[b(dir)]
    return (x, y, dir)

CMD = ["F", "F", "R", "F", "L", "L", "F", "F", "L", "F"]
# 手で追った期待値：北に2→(0,2)、R東→(1,2)、LL西→(-1,2)、L南→(-1,1)、dir=2
EXTRA = [(["L"], (0, 0, 3)), (["L", "F"], (-1, 0, 3)), (["R", "F"], (1, 0, 1)), (["L", "L", "F"], (0, -1, 2))]
OPTIONS = {
    "ア": (lambda d: mod(d + 1, 4), lambda d: d + 1, (-1, 3, 0)),
    "イ": (lambda d: mod(d + 3, 4), lambda d: d + 1, (-1, 1, 2)),
    "ウ": (lambda d: mod(d + 3, 4), lambda d: d + 1, (1, -1, 2)),
    "エ": (lambda d: mod(d + 3, 4), lambda d: d, (-1, 1, 2)),
    "オ": (lambda d: mod(d - 1, 4), lambda d: d + 1, (-1, 1, 2)),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = run(Array(CMD), a, b)
        extra = [run(Array(x), a, b) for x, _ in EXTRA]
        ok = got == c and extra == [e for _, e in EXTRA]
        notes[mark] = f"問題文の命令列 → {got}（c は {c}）、境界の例 {extra}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
