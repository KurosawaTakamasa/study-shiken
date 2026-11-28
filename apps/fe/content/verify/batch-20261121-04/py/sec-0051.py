# sec-0051：暗号の利用基準（図1）に照らして、点検時点（2026年11月）で移行が必要なシステムを選ぶ。
import datetime
from pseudo import report

CHECK = datetime.date(2026, 11, 1)   # 本文「2026年11月に…点検した」
# 図1を書き写す
def allowed(method, keylen, purpose, date):
    if purpose == "enc" and method == "AES" and keylen >= 128:
        return True              # 「共通鍵暗号方式は AES とし，鍵の長さは 128 ビット以上」
    if purpose == "sig" and method == "RSA" and keylen >= 2048:
        return True              # 「RSA とし，鍵の長さは 2048 ビット以上」
    if purpose == "hash" and method in ("SHA-256", "SHA-384"):
        return True
    if purpose == "enc" and method == "3DES" and keylen == 168 and date <= datetime.date(2026, 3, 31):
        return True              # 経過措置：2026年3月31日まで
    if purpose == "hash" and method == "SHA-224" and date <= datetime.date(2027, 3, 31):
        return True              # 経過措置：2027年3月31日まで
    return False

# 表1を書き写す
SYSTEMS = {
    "(一)": ("AES", 256, "enc"),
    "(二)": ("RSA", 1024, "sig"),
    "(三)": ("AES", 128, "enc"),
    "(四)": ("SHA-1", None, "hash"),
    "(五)": ("3DES", 168, "enc"),
    "(六)": ("SHA-224", None, "hash"),
}
need = {k for k, (m, l, p) in SYSTEMS.items() if not allowed(m, l, p, CHECK)}
# 11月のどの日でも同じか確かめる
for d in range(1, 31):
    assert need == {k for k, (m, l, p) in SYSTEMS.items() if not allowed(m, l, p, datetime.date(2026, 11, d))}
print(sorted(need))
OPTIONS = {"ア": {"(二)", "(四)"}, "イ": {"(二)", "(五)"}, "ウ": {"(二)", "(四)", "(五)"},
           "エ": {"(一)", "(三)", "(四)", "(五)"}, "オ": {"(二)", "(四)", "(五)", "(六)"}}
correct, notes = [], {}
for mk, s in OPTIONS.items():
    ok = s == need
    notes[mk] = f"{sorted(s)}：移行が必要なのは {sorted(need)}。不足 {sorted(need - s)}、余分 {sorted(s - need)}"
    if ok:
        correct.append(mk)
report(correct, notes)
