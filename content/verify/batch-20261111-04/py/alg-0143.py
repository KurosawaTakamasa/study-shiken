# alg-0143：値が変わったときだけ登録先に知らせるセンサ
from pseudo import Array, report

class Alarm:
    def __init__(self, lv): self.level, self.hits = lv, 0
    def receive(self, v):
        if v >= self.level: self.hits += 1
class Sensor:
    def __init__(self): self.listeners, self.last = Array([]), 0
    def add(self, a): self.listeners.append(a)

def update(s, v, always=False):
    if v != s.last or always:
        for k in range(1, s.listeners.length + 1):
            s.listeners[k].receive(v)
        s.last = v

def main(always=False):
    a1, a2 = Alarm(5), Alarm(8)
    s1, s2 = Sensor(), Sensor()
    v1, v2 = Array([3, 6, 6, 9]), Array([8, 8, 2, 9])
    s1.add(a1); s1.add(a2); s2.add(a2); s2.add(a2)
    for i in range(1, 5):
        update(s1, v1[i], always); update(s2, v2[i], always)
    return [a1.hits, a2.hits]

got = main(); alt = main(always=True)
OPTIONS = {"ア": [2, 3], "イ": [2, 5], "ウ": [3, 4], "エ": [3, 7]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。値が同じでも知らせると誤読すると {alt}）"
    if ok: correct.append(m)
report(correct, notes)
