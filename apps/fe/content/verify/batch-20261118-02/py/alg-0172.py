# alg-0172：命令の列の実行
from pseudo import Array, report

def run(op, v, limit=10000):
    x, pc, steps = 0, 1, 0
    while pc <= op.length:
        steps += 1
        if steps > limit:
            return None
        if op[pc] == 1:
            x += v[pc]; pc += 1
        elif op[pc] == 2:
            x *= v[pc]; pc += 1
        elif op[pc] == 3:
            pc = pc + 2 if x >= v[pc] else pc + 1
        else:
            pc = v[pc]
    return (x, steps)

got = run(Array([1, 3, 4, 2]), Array([4, 16, 1, 2]))
print("出力:", got)
OPTIONS = {"ア": (32, 12), "イ": (32, 11), "ウ": (40, 15), "エ": (16, 11), "オ": None}
correct = [m for m, e in OPTIONS.items() if e == got]
notes = {m: f"選択肢 {e}、実行結果 {got} → {'一致' if e == got else '不一致'}" for m, e in OPTIONS.items()}
report(correct, notes)
