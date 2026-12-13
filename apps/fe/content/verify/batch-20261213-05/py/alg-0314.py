# alg-0314：通話料金。空欄 a・b に各選択肢を入れ，例と多数の sec・free で期待値（超過秒を30秒単位に切り上げ×22円）と比べる。
from pseudo import div, report

def expected(sec, free):
    over = sec - free * 60
    if over <= 0:
        return 0
    return -(-over // 30) * 22

A = {"sec−free": lambda s, f: s - f, "sec−free×60": lambda s, f: s - f * 60}
B = {"t÷30": lambda t: div(t, 30), "t÷30+1": lambda t: div(t, 30) + 1, "(t+29)÷30": lambda t: div(t + 29, 30)}
OPTIONS = {"ア": ("sec−free", "t÷30"), "イ": ("sec−free", "t÷30+1"), "ウ": ("sec−free", "(t+29)÷30"),
           "エ": ("sec−free×60", "t÷30"), "オ": ("sec−free×60", "t÷30+1"), "カ": ("sec−free×60", "(t+29)÷30")}

def fee(sec, free, a, b):
    t = a(sec, free)
    if t <= 0:
        return 0
    return b(t) * 22

correct, notes = [], {}
for m, (ka, kb) in OPTIONS.items():
    bad = [(s, f) for s in range(0, 1300) for f in range(0, 11) if fee(s, f, A[ka], B[kb]) != expected(s, f)]
    ex = fee(400, 5, A[ka], B[kb])
    ok = not bad
    notes[m] = f"例 400秒・5分 → {ex}円；" + ("全テスト一致" if ok else f"不一致 {len(bad)} 件（例 {bad[0]} → {fee(*bad[0], A[ka], B[kb])} ≠ {expected(*bad[0])}）")
    if ok:
        correct.append(m)
report(correct, notes)
