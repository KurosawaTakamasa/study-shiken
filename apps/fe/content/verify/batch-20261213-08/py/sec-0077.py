"""
sec-0077 の検証：11月20日の時点で M1 の本文を読める人を、図1・表1〜表4 から求める。

モデル化（根拠は問題文）
- 図1 1つめ：共通鍵は To・Cc・送信者の公開鍵で別々に暗号化される
  → メールの「読める鍵の持ち主」の集合 = To ∪ Cc ∪ {送信者}
- 図1 2つめ：メールは暗号化されたままメールボックスに保存（送信者の送信済みも同じ形）
- 図1 3つめ：メールソフトは PC に差した IC カードの秘密鍵だけを使う
- 図1 4つめ：手動の転送は本文を含む新しい暗号メール（鍵は To・Cc・転送者）
- 図1 5つめ：自動転送は暗号化されたまま何も変えずに送る（鍵の集合は元のまま）
- 図1 6つめ：代理アクセスで他人のメールボックスのメールを開ける
- 本文：退職者はメールボックスを使えない。回収カードは承認された期間だけ後任者が借りられる
- 表2 項番4・5 の M2 は M1 の内容を含まない → M1 の読者には関係しない

ある人 p が 11/20 に M1（または M1 の本文を含むメール）を読める条件：
  p が開けるメールボックス（自分のもの＋代理アクセス）に、そのメールの写しがあり、
  かつ p が 11/20 に使える IC カード（自分のもの＋借りたもの）のどれかの持ち主が、そのメールの鍵の集合に入っている。
"""
from pseudo import report

DAY = 20  # 11月20日

PEOPLE = ["B", "C", "D", "E", "F", "G", "H", "K"]

# 表1：11/20 に本人が持っているカード（D は回収済み）
own_card = {p: (p != "D") for p in PEOPLE}

# 表4：回収カードの貸出（承認されたものだけ）
loans = [("G", "D", 13, 30)]  # (借りる人, カードの持ち主, 開始日, 終了日)
# K の申請（11/14）は却下なので入れない

# 表3：代理アクセス (利用者, メールボックス, 開始日)
proxy = [("H", "B", 1), ("G", "D", 13)]

# 退職者は自分のメールボックスを使えない（本文）
retired = {"D"}


def cards_usable(p):
    """11/20 に p が PC に差して使えるカードの持ち主の集合。"""
    s = {p} if own_card[p] else set()
    for who, owner, start, end in loans:
        if who == p and start <= DAY <= end:
            s.add(owner)
    return s


def mailboxes_openable(p):
    """11/20 に p が開けるメールボックスの集合。"""
    s = set() if p in retired else {p}
    for who, box, start in proxy:
        if who == p and start <= DAY:
            s.add(box)
    return s


# M1 の本文を含むメールの写し：(メール名, 鍵の集合, 保存先のメールボックス)
mails = []
# 項番1：B→To C, Cc D。鍵 = {C, D, B}。保存先 = B（送信済み）, C, D
m1_keys = {"C", "D", "B"}
mails.append(("項番1", m1_keys, {"B", "C", "D"}))
# 項番2：C のメールボックスの自動転送 → E。暗号化のまま（鍵は元のまま）
mails.append(("項番2", m1_keys, {"E"}))
# 項番3：C が手動の転送 → F。新しい暗号メール。鍵 = {F, C}。保存先 = C（送信済み）, F
mails.append(("項番3", {"F", "C"}, {"C", "F"}))
# 項番4・5（M2）は M1 の内容を含まないので入れない


def can_read(p):
    for name, keys, boxes in mails:
        if mailboxes_openable(p) & boxes and cards_usable(p) & keys:
            return True, name
    return False, None


readers = set()
why = {}
for p in PEOPLE:
    ok, name = can_read(p)
    why[p] = name
    if ok:
        readers.add(p)
print("読める人:", sorted(readers), why)

OPTIONS = {
    "ア": {"B", "C", "D", "F", "G"},
    "イ": {"B", "C", "E", "F", "G"},
    "ウ": {"B", "C", "F", "G"},
    "エ": {"B", "C", "F", "G", "K"},
    "オ": {"C", "F", "G"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    extra = sorted(s - readers)
    missing = sorted(readers - s)
    ok = not extra and not missing
    notes[mark] = f"{'一致' if ok else '不一致'}：余分 {extra}、不足 {missing}"
    if ok:
        correct.append(mark)

# 誤りの選択肢の根拠のメモ
notes["ア"] += "（D はカード回収済み・退職でメールボックスも使えない）"
notes["イ"] += "（E への自動転送は鍵 {B,C,D} のまま。E の鍵では復号できない）"
notes["エ"] += "（K は M2 だけ受信。D のカードの申請は却下）"
notes["オ"] += "（B は自分の公開鍵でも共通鍵を暗号化しているので送信済みを読める）"
report(correct, notes)
