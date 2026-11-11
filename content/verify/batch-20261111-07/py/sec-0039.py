"""
sec-0039：機能1（会員ID 連続5回失敗でロック）・機能2（IP 1日10回失敗で拒否）を模擬して、表1の各攻撃で成功するかを調べる。
読み方の違い（ロック中・拒否中の失敗を回数に数えるか、試行の順序）を変えても結論が同じかを確かめる。
"""
import itertools
from pseudo import report

def simulate(attempts, correct_pw, count_blocked=True):
    """attempts: [(ip, id, pw)] を順に。correct_pw: {id: pw}。成功した (id) の集合を返す。"""
    id_fail, ip_fail, locked, denied = {}, {}, set(), set()
    success = set()
    for ip, uid, pw in attempts:
        if ip in denied:
            # 拒否した要求は失敗（IPの回数は既に10回。会員IDの失敗に数えるかは2通り試す）
            if count_blocked:
                id_fail[uid] = id_fail.get(uid, 0) + 1
                if id_fail[uid] >= 5: locked.add(uid)
            continue
        ok = (uid not in locked) and correct_pw.get(uid) == pw
        if ok:
            success.add(uid); id_fail[uid] = 0
            continue
        if uid not in locked or count_blocked:
            id_fail[uid] = id_fail.get(uid, 0) + 1
            if id_fail[uid] >= 5: locked.add(uid)
        ip_fail[ip] = ip_fail.get(ip, 0) + 1
        if ip_fail[ip] >= 10: denied.add(ip)
    return success

def attacks(order_variant):
    A = {}
    # (一) 1IP、Xに候補1..8（8番目が正解）
    A["(一)"] = ([("ip1", "X", f"p{i}") for i in range(1, 9)], {"X": "p8"}, "X")
    # (二) 1IP、300個のIDに Q を1回ずつ。7番目が Y（パスワードQ）
    ids = [f"u{i}" for i in range(1, 301)]; ids[6] = "Y"
    A["(二)"] = ([("ip1", u, "Q") for u in ids], {"Y": "Q"}, "Y")
    # (三) 100IP×9回=900回 = 300ID×{Q,R,S}。順序は2通り（ID優先／パスワード優先）
    if order_variant == 0:
        seq = [(u, p) for u in ids for p in ("R", "S", "Q")]   # Yは R,S で2回失敗した後に Q
    else:
        seq = [(u, p) for p in ("Q", "R", "S") for u in ids]
    A["(三)"] = ([(f"ip{k // 9 + 1}", u, p) for k, (u, p) in enumerate(seq)], {"Y": "Q"}, "Y")
    # (四) 1IP、200組、15番目が Z（成功）
    pairs = [(f"v{i}", "x") for i in range(1, 201)]; pairs[14] = ("Z", "zpw")
    A["(四)"] = ([("ip1", u, p) for u, p in pairs], {"Z": "zpw"}, "Z")
    # (五) 50IP×2回、Xに候補を順に（8番目が正解）
    A["(五)"] = ([(f"ip{(i - 1) // 2 + 1}", "X", f"p{i}") for i in range(1, 101)], {"X": "p8"}, "X")
    return A

results = set()
for ov, cb in itertools.product((0, 1), (True, False)):
    r = {k for k, (att, pw, tgt) in attacks(ov).items() if tgt in simulate(att, pw, cb)}
    print("順序", ov, "拒否・ロック中も数える", cb, "→ 成功する攻撃", sorted(r))
    results.add(frozenset(r))
assert len(results) == 1, "読み方で結果が変わる"
succ = set(next(iter(results)))

OPTIONS = {
    "ア": {"(三)"},
    "イ": {"(三)", "(四)"},
    "ウ": {"(二)", "(三)", "(四)"},
    "エ": {"(一)", "(二)", "(三)", "(四)"},
    "オ": {"(二)", "(三)"},
    "カ": {"(二)"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == succ
    notes[m] = f"{sorted(s)}：{'一致' if ok else '模擬の結果 ' + str(sorted(succ)) + ' と不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
