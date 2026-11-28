# alg-0172：命令の列を順に実行する処理。プログラムをそのまま書き直して実行し，出力を各選択肢と比べる。
from pseudo import Array, report

def run(op, v, limit=10000):
    x, pc, steps = 0, 1, 0
    while pc <= op.length:
        steps += 1
        if steps > limit:
            return None              # 終わらない（打ち切り）
        if op[pc] == 1:
            x = x + v[pc]; pc += 1
        elif op[pc] == 2:
            x = x * v[pc]; pc += 1
        elif op[pc] == 3:
            pc = pc + 2 if x >= v[pc] else pc + 1
        else:
            pc = v[pc]
    return (x, steps)

# 手でたどった流れ（確認用）：1:x+=4 → 2:x>=16? → 3:1へ戻る … x=16 になったら 2 から 4 へ飛び，4:x*=2
got = run(Array([1, 3, 4, 2]), Array([4, 16, 1, 2]))
print("run の出力：", got)
# 境界：飛越しで要素数を超える（pc が n+1 や n+2）場合に終わること
print("境界 op={3},v={0}：", run(Array([3]), Array([0])))
print("境界 op={4},v={1}（自分へ戻る）：", run(Array([4]), Array([1]), limit=100))

OPTIONS = {"ア": (16, 11), "イ": (32, 11), "ウ": (32, 12), "エ": (40, 15), "オ": None}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp if exp else '終わらない'}／実行結果 {got}"
    if ok:
        correct.append(mark)
report(correct, notes)
