# alg-0234：向きを変えながら進むロボット
from pseudo import Array, mod, report

def run(cmd, a, b):
    dx = Array([0, 1, 0, -1]); dy = Array([1, 0, -1, 0])
    x = y = dir_ = 0
    for i in range(1, cmd.length + 1):
        if cmd[i] == "R":
            dir_ = mod(dir_ + 1, 4)
        elif cmd[i] == "L":
            dir_ = a(dir_)
        else:
            x += dx[b(dir_)]; y += dy[b(dir_)]
    return (x, y, dir_)

def ref(cmd):  # 問題文の説明どおりの正しい動き（Python で別に書いた正解の模範）
    x = y = d = 0
    for c in cmd:
        if c == "R": d = (d + 1) % 4
        elif c == "L": d = (d + 3) % 4
        else:
            x += [0, 1, 0, -1][d]; y += [1, 0, -1, 0][d]
    return (x, y, d)

CMD = ["F", "F", "R", "F", "L", "L", "F", "F", "L", "F"]
EXTRA = [["L", "F"], ["L", "L", "L", "F"], ["R", "R", "F", "L", "F"], ["F"]]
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
        extra_ok = all(run(Array(e), a, b) == ref(e) for e in EXTRA)
        ok = got == ref(CMD) and got == c and extra_ok
        notes[mark] = f"出力 {got}（正しい動きは {ref(CMD)}），記述cは {c}，追加の例が正しい={extra_ok}"
    except Exception as e:
        ok = False; notes[mark] = f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
