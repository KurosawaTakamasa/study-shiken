# sec-0077：暗号メール M1 を 11月20日の時点で読める人
# 図1・表1〜表4 をデータに書き写し、「M1 の本文を含むメールがあるメールボックス」と
# 「そのメールの共通鍵を暗号化した公開鍵の持ち主のカードを、その人が 11月20日に使えるか」で判定する。
from pseudo import report

DAY = 20  # 11月20日

# 表1：11月20日の時点でカードを持っている（使える）か。D氏は退職して回収済み
CARD_HOLDER = {  # カードの持ち主 -> 11月20日に PC に差して使える人
    "B": {"B"}, "C": {"C"}, "E": {"E"}, "F": {"F"}, "G": {"G"}, "H": {"H"}, "K": {"K"},
    "D": set(),
}
# 表4：承認された申請（G氏が D氏のカードを 11/13〜11/30）。K氏は却下
for applicant, card, ok, start, end in [("G", "D", True, 13, 30), ("K", "D", False, None, None)]:
    if ok and start <= DAY <= end:
        CARD_HOLDER[card].add(applicant)

# メールボックスを開ける人（本人。ただし退職した D氏は使えない）＋代理アクセス（表3）
MAILBOX_OPENERS = {
    "B": {"B", "H"},
    "C": {"C"},
    "D": {"G"},          # 表3：G氏（11月13日から）。D氏本人は退職で使えない
    "E": {"E"}, "F": {"F"}, "G": {"G"}, "H": {"H"}, "K": {"K"},
}

# メールの複製：(置かれるメールボックス, 共通鍵を暗号化した公開鍵の持ち主の集合, M1 を含むか)
# 図1：新規・手動の転送では To・Cc・送信者自身の公開鍵で暗号化。送信者の控えは送信者のメールボックスに残るとみなす
copies = []
def send(sender, to, cc, has_m1):
    keys = {sender} | set(to) | set(cc)
    for box in set(to) | set(cc) | {sender}:
        copies.append((box, keys, has_m1))
    return keys

k1 = send("B", ["C"], ["D"], True)                 # 項番1：M1
copies.append(("E", k1, True))                     # 項番2：自動転送は暗号化されたまま何も変えない（鍵は B,C,D のまま）
send("C", ["F"], [], True)                         # 項番3：手動の転送（M1 の本文を全て含む）
send("C", ["B"], ["F"], False)                     # 項番4：M2（M1 を含まない）
send("F", ["K"], [], False)                        # 項番5：項番4 の転送（M1 を含まない）


def readers():
    r = set()
    for box, keys, has_m1 in copies:
        if not has_m1:
            continue
        for person in MAILBOX_OPENERS[box]:
            # 開いた人の PC に差したカードの秘密鍵が、共通鍵を暗号化した公開鍵の組と対になるか
            usable_cards = {owner for owner, users in CARD_HOLDER.items() if person in users}
            if usable_cards & keys:
                r.add(person)
    return r


R = readers()
print("読める人：", sorted(R))

OPTIONS = {
    "ア": {"B", "C", "D", "F", "G"},
    "イ": {"B", "C", "E", "F", "G"},
    "ウ": {"B", "C", "F", "G"},
    "エ": {"B", "C", "F", "G", "K"},
    "オ": {"C", "F", "G"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == R
    notes[mark] = f"選択肢 {sorted(s)}：" + ("一致" if ok else f"余分 {sorted(s - R)}／不足 {sorted(R - s)}")
    if ok:
        correct.append(mark)
report(correct, notes)
