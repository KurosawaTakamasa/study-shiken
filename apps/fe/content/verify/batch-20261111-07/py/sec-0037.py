"""
sec-0037：ACL（表1）と機器（表2）からワームWの感染範囲を幅優先探索で求める。
根拠：表1の規則、同じVLAN内は全て許可（本文）、WはTCP/445だけを使う（図1）、修正プログラムP適用済みは感染しない。
"""
from collections import deque
from pseudo import report

ACL = [  # (送信元VLAN, 宛先VLAN, 宛先ポート)  動作は全て許可
    (10, 30, 445), (50, 30, 445), (30, 20, 445), (20, 40, 445), (40, 50, 3389), (10, 20, 3389),
]
DEVICES = {  # 機器: (VLAN, P適用済みか)
    "PC-A": (10, False), "PC-B": (10, True), "PC-C": (10, False),
    "PC-D": (20, False), "PC-E": (20, True),
    "SV-F": (30, False), "SV-G": (30, True),
    "PC-H": (40, False), "PC-J": (40, False), "PC-K": (50, False),
}

def can_connect(src, dst, port):
    vs, vd = DEVICES[src][0], DEVICES[dst][0]
    if vs == vd:
        return True  # 同じVLAN内はACLの対象外で全て許可
    return (vs, vd, port) in ACL  # 通信の開始の要求は規則に一致するものだけ（応答は感染の経路にならない）

def spread(start="PC-A"):
    infected = {start}
    q = deque([start])
    while q:
        s = q.popleft()
        for d, (_, patched) in DEVICES.items():
            if d not in infected and not patched and can_connect(s, d, 445):
                infected.add(d)
                q.append(d)
    return infected - {start}

result = spread()
OPTIONS = {
    "ア": {"PC-C", "SV-F"},
    "イ": {"PC-C", "SV-F", "PC-D"},
    "ウ": {"PC-C", "SV-F", "PC-D", "PC-H", "PC-J"},
    "エ": {"PC-C", "SV-F", "PC-D", "PC-H", "PC-J", "PC-K"},
    "オ": {"SV-F", "PC-D", "PC-H"},
    "カ": {"PC-C", "SV-F", "PC-D", "PC-H"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == result
    notes[m] = f"{sorted(s)}：{'一致' if ok else '感染範囲 ' + str(sorted(result)) + ' と不一致'}"
    if ok:
        correct.append(m)
print("感染する機器", sorted(result))
report(correct, notes)
