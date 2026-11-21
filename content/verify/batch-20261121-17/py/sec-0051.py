# sec-0051：図1の暗号の利用基準と表1の方式を書き写し、2026年11月の点検の時点で基準に合わないシステムを判定する
from datetime import date
from pseudo import report

CHECK = date(2026, 11, 1)   # 点検は2026年11月（月のどの日でも結果は同じ：期限は 2026-03-31 と 2027-03-31）
# 図1：基準に合う方式（用途ごと）と、経過措置（期限の日まで使ってよい）
def compliant(kind, method, bits, today):
    if kind == "暗号化":
        if method == "AES" and bits >= 128: return True               # 「AES，鍵の長さ128ビット以上」
        if method == "3DES" and bits == 168 and today <= date(2026, 3, 31): return True   # 経過措置
        return False
    if kind == "署名":
        return method == "RSA" and bits >= 2048                        # 「RSA，2048ビット以上」
    if kind == "ハッシュ":
        if method in ("SHA-256", "SHA-384"): return True
        if method == "SHA-224" and today <= date(2027, 3, 31): return True  # 経過措置
        return False      # SHA-1 は基準にも経過措置にもない
SYSTEMS = {   # 表1
    "(一)": ("暗号化", "AES", 256),
    "(二)": ("署名", "RSA", 1024),
    "(三)": ("暗号化", "AES", 128),
    "(四)": ("ハッシュ", "SHA-1", None),
    "(五)": ("暗号化", "3DES", 168),
    "(六)": ("ハッシュ", "SHA-224", None),
}
need = sorted(k for k, (kind, m, b) in SYSTEMS.items() if not compliant(kind, m, b, CHECK))
need30 = sorted(k for k, (kind, m, b) in SYSTEMS.items() if not compliant(kind, m, b, date(2026, 11, 30)))
assert need == need30
print("移行が必要：", need)
OPTIONS = {"ア": ["(二)", "(四)"], "イ": ["(二)", "(五)"], "ウ": ["(二)", "(四)", "(五)"],
           "エ": ["(一)", "(三)", "(四)", "(五)"], "オ": ["(二)", "(四)", "(五)", "(六)"]}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = sorted(opt) == need
    notes[mark] = f"選択肢 {opt}／判定 {need}" + ("（一致）" if ok else f"（不足 {sorted(set(need)-set(opt))}、余分 {sorted(set(opt)-set(need))}）")
    if ok: correct.append(mark)
report(correct, notes)
