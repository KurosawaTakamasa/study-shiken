"""
sec-0077 の検証：11月20日の時点で M1 の本文を読める人を、
図1のしくみと表1〜表4をデータに書き写して判定する。
"""
from pseudo import report

DAY = 20  # 11月20日

# 図1：メールは「本文を共通鍵で暗号化」＋「共通鍵を To・Cc・送信者の公開鍵で別々に暗号化」。
# よって、あるメールのコピーを復号できるのは、その鍵の持ち主の秘密鍵（ICカード）を使える人だけ。
# 各コピー：(置かれたメールボックス, 本文に M1 を含むか, 共通鍵を暗号化した相手の集合)
copies = []

# 表2 項番1：B → To C, Cc D。M1。鍵は C・D・B（送信者自身）。
k1 = {"B", "C", "D"}
for box in ["C", "D", "B"]:          # B は送信済みとして自分のメールボックスに保存（図1 2行目）
    copies.append((box, True, k1))
# 表2 項番2：C のメールボックスの自動転送 → E。図1「暗号化されたまま，何も変えずに」→ 鍵は k1 のまま
copies.append(("E", True, k1))
# 表2 項番3：C の手動の転送 → F。図1「新しいメールとして，上と同じ手順で暗号化」→ 鍵は F・C。本文に M1 の全文を含む
k3 = {"F", "C"}
copies.append(("F", True, k3))
copies.append(("C", True, k3))       # C の送信済み
# 自動転送は「届いたメール」だけ（表3）なので、C が送った転送メールは E へは行かない
# 表2 項番4：M2（M1 の内容は含まない）→ M1 判定には無関係
k4 = {"B", "F", "C"}
for box in ["B", "F", "C"]:
    copies.append((box, False, k4))
# 表2 項番5：F の手動の転送 → K。項番4のメール（M2）→ M1 を含まない
k5 = {"K", "F"}
copies.append(("K", False, k5))
copies.append(("F", False, k5))

# 表1：ICカードの状態（11月20日）。D のカードは金庫。
own_card = {"B": True, "C": True, "D": False, "E": True, "F": True, "G": True, "H": True, "K": True}
# 表4：回収したカードの利用（承認されたものだけ。K の申請は却下）
borrow = {"G": [("D", 13, 30)]}
# 表3：代理アクセス（開始日つき）。D は退職してメールボックスを使えない（本文の段落）
proxy = {"B": [("H", 1)], "C": [], "D": [("G", 13)]}
retired = {"D"}
people = ["B", "C", "D", "E", "F", "G", "H", "K"]


def boxes_openable(p):
    """p が自分のメールソフトで開けるメールボックス"""
    s = set()
    if p not in retired:
        s.add(p)
    for box, lst in proxy.items():
        for who, start in lst:
            if who == p and DAY >= start:
                s.add(box)
    return s


def keys_usable(p):
    """p が PC に差して使える秘密鍵（図1：カードの外に出せない。差したカードの鍵だけ使う）"""
    s = set()
    if own_card[p]:
        s.add(p)
    for owner, a, b in borrow.get(p, []):
        if a <= DAY <= b:
            s.add(owner)
    return s


def can_read_m1(p):
    for box, has_m1, keys in copies:
        if has_m1 and box in boxes_openable(p) and keys & keys_usable(p):
            return True
    return False


readers = {p for p in people if can_read_m1(p)}
print("M1 を読める人:", sorted(readers))
for p in people:
    print(p, "開けるボックス", sorted(boxes_openable(p)), "使える鍵", sorted(keys_usable(p)), "→", can_read_m1(p))

OPTIONS = {
    "ア": {"B", "C", "D", "F", "G"},
    "イ": {"B", "C", "E", "F", "G"},
    "ウ": {"B", "C", "F", "G"},
    "エ": {"B", "C", "F", "G", "K"},
    "オ": {"C", "F", "G"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    extra, missing = s - readers, readers - s
    if not extra and not missing:
        correct.append(mark)
        notes[mark] = "判定結果と一致"
    else:
        notes[mark] = f"余分 {sorted(extra)} / 不足 {sorted(missing)}"
# 理由のメモ
notes["ア"] += "（D はカードが金庫・退職でメールボックスも使えない）"
notes["イ"] += "（E への自動転送は暗号化のままで、共通鍵は B・C・D の公開鍵でしか暗号化されていない）"
notes["エ"] += "（K に届いたのは項番4 の M2 で M1 を含まない。D のカードの申請は却下）"
notes["オ"] += "（B は送信者自身の公開鍵でも暗号化しているので送信済みの M1 を読める）"
report(correct, notes)
