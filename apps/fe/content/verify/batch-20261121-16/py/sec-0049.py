# sec-0049：乗っ取られたメールアカウントの復旧の手順。図1の仕様を状態遷移として書き，表1の操作を順に実行して，
# 図2の前提から終わった時点で「攻撃者がメールを読める状態」（設問の3条件のいずれか）が残るアカウントを求める。
from pseudo import report

def initial(no):
    # 図2：攻撃者は発見時点のパスワードを知り，セッションを1つもつ。自動転送は (四) だけ（宛先は攻撃者）
    return {"pw": "old", "attacker_knows": {"old"}, "sessions": {"attacker": 1}, "forward_to_attacker": no == "四"}

def apply(st, op):
    who, act = op
    if act == "pw_change":        # 図1：変更前のパスワードではログインできない。既存のセッションは切断されない
        st["pw"] = "new-" + str(len(st["attacker_knows"]) + 1)   # 図2：変更後のパスワードを攻撃者は知らない
    elif act == "cut_all":        # 図1：その時点のセッションを全て切断。パスワードは変わらない
        st["sessions"] = {}
    elif act == "login":          # 攻撃者のログイン：知っているパスワードが今のものなら成功してセッションができる
        if st["pw"] in st["attacker_knows"]:
            st["sessions"]["attacker"] = st["sessions"].get("attacker", 0) + 1
            return "成功"
        return "失敗"
    elif act == "set_forward":    # セッションが必要
        assert st["sessions"].get("attacker"), "セッションなしで設定はできない"
        st["forward_to_attacker"] = True
    elif act == "del_forward":
        st["forward_to_attacker"] = False
    return None

TABLE1 = {   # 表1（行われた順）
    "一": [("A", "pw_change"), ("A", "cut_all")],
    "二": [("A", "cut_all"), ("攻撃者", "login", "成功"), ("A", "pw_change")],
    "三": [("A", "pw_change"), ("攻撃者", "set_forward"), ("A", "cut_all")],
    "四": [("A", "del_forward"), ("A", "cut_all"), ("A", "pw_change")],
    "五": [("A", "pw_change"), ("攻撃者", "login", "失敗")],
}

readable = set()
log = {}
for no, ops in TABLE1.items():
    st = initial(no)
    for op in ops:
        r = apply(st, op[:2])
        if len(op) == 3:
            assert r == op[2], f"({no}) 表1の結果 {op[2]} と仕様からの結果 {r} が合わない"
    cond = [bool(st["sessions"].get("attacker")), st["pw"] in st["attacker_knows"], st["forward_to_attacker"]]
    log[no] = cond
    if any(cond):
        readable.add(no)

def s(*xs): return set(xs)
OPTIONS = {
    "ア": s("二", "三"), "イ": s("二", "三", "四", "五"), "ウ": s("二", "三", "五"),
    "エ": s("二", "五"), "オ": s("三", "五"), "カ": s("五"),
}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == readable
    notes[m] = f"{sorted(v)}：実行結果 {sorted(readable)}（各項番の [セッション, パスワード, 転送] = {log}）と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
