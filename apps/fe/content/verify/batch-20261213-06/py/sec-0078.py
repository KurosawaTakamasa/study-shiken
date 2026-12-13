# sec-0078：DNS・DHCP の記録を突き合わせて，X に最初に感染した PC と時刻を特定する
# 表3（DHCP）・表4（DNS。3分進んでいる）を書き写し，sync.x-ctl.example への問合せを
# 実際の時刻に直して，その時刻にそのIPアドレスを借りていた PC を求める。
from pseudo import report

def t(h, m):
    return h * 60 + m

INF = t(24, 0)
# 表3：(IP, PC, 開始, 終了)。終了は含まない（9時30分に返して，9時31分に別のPCへ）
DHCP = [
    ("192.168.1.12", "PC-03", t(8, 30), INF),
    ("192.168.1.18", "PC-08", t(8, 45), INF),
    ("192.168.1.23", "PC-14", t(8, 40), t(9, 30)),
    ("192.168.1.23", "PC-11", t(9, 31), INF),
    ("192.168.1.45", "PC-14", t(9, 31), INF),
]
# 表4：(DNS の時計の時刻, IP, 名前)
DNS = [
    (t(9, 5), "192.168.1.18", "dl.y-ads.example"),
    (t(9, 15), "192.168.1.12", "www.kn-trade.example"),
    (t(9, 32), "192.168.1.23", "sync.x-ctl.example"),
    (t(9, 35), "192.168.1.18", "dl.y-ads.example"),
    (t(10, 2), "192.168.1.45", "sync.x-ctl.example"),
    (t(10, 9), "192.168.1.23", "sync.x-ctl.example"),
    (t(10, 32), "192.168.1.45", "sync.x-ctl.example"),
]
SKEW = 3  # DNS の時計は 3分進んでいる


def pc_at(ip, when):
    for a, pc, s, e in DHCP:
        if a == ip and s <= when < e:
            return pc
    return None


first = {}
for dns_time, ip, name in DNS:
    if name != "sync.x-ctl.example":   # X の通信先（表2）だけを見る
        continue
    real = dns_time - SKEW
    pc = pc_at(ip, real)
    print(f"DNS {dns_time//60}:{dns_time%60:02d} → 実際 {real//60}:{real%60:02d}  {ip} = {pc}")
    first.setdefault(pc, real)

pc0 = min(first, key=first.get)
ans = (pc0, first[pc0])
print("各PCの最初の問合せ：", {k: f"{v//60}:{v%60:02d}" for k, v in first.items()})

OPTIONS = {
    "ア": ("PC-03", t(9, 12)),
    "イ": ("PC-08", t(9, 2)),
    "ウ": ("PC-11", t(9, 29)),
    "エ": ("PC-11", t(9, 32)),
    "オ": ("PC-14", t(9, 29)),
}
correct, notes = [], {}
for mark, (pc, tm) in OPTIONS.items():
    ok = (pc, tm) == ans
    reason = "一致" if ok else (
        f"{pc} は X の問合せがない（表2：保存のみ／別のソフトY）" if pc not in first
        else f"{pc} の最初の問合せは実際 {first[pc]//60}:{first[pc]%60:02d}，最初の感染は {ans[0]} の {ans[1]//60}:{ans[1]%60:02d}")
    notes[mark] = f"{pc} {tm//60}:{tm%60:02d}：{reason}"
    if ok:
        correct.append(mark)
report(correct, notes)
