# alg-0306：既定の設定をたどる Setting クラス。配列は pseudo.Array（1始まり）で作る。
from pseudo import Array, report

class Setting:
    def __init__(self, b):
        self.keys, self.vals, self.base = Array([]), Array([]), b
    def find(self, key):
        for i in range(1, self.keys.length + 1):
            if self.keys[i] == key:
                return i
        return 0
    def set(self, key, v):
        i = self.find(key)
        if i > 0:
            self.vals[i] = v
        else:
            self.keys.append(key)
            self.vals.append(v)
    def get(self, key):
        i = self.find(key)
        if i > 0:
            return self.vals[i]
        if self.base is not None:
            return self.base.get(key)
        return -1

std = Setting(None)
std.set("size", 10)
std.set("wait", 30)
a = Setting(std)
b = Setting(std)
c = Setting(a)
a.set("size", 12)
c.set("wait", c.get("wait") + 5)      # c.wait = 35（std の 30 + 5）
std.set("wait", 40)
b.set("size", c.get("size") + 1)      # c→a の size 12 なので b.size = 13
std.set("size", 20)
a.set("wait", b.get("wait") - 15)     # b→std の wait 40 なので a.wait = 25
out = (c.get("size"), b.get("size"), a.get("wait"), c.get("wait"))
print("出力", out)

OPTIONS = {"ア": (10, 11, 15, 35), "イ": (12, 13, 25, 35), "ウ": (20, 11, 25, 35),
           "エ": (20, 20, 25, 25), "オ": (20, 20, 40, 40)}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == out
    notes[m] = f"{v}：実行結果 {out} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
