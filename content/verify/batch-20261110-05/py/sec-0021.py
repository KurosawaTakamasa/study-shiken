"""sec-0021：情報の機密区分と取扱い。図1のルールに違反するものだけを全て挙げる。"""
from pseudo import report

MARKS = "アイウエオカ"
# 表1（区分, 行為, 暗号化, 部長の承認）
TABLE = {
    "一": dict(cls="極秘", act="送付", enc=True, approval=None),      # 配合表を暗号化して取引先に送付
    "二": dict(cls="社外秘", act="送付", enc=True, approval=None),    # 会議資料を暗号化して送付
    "三": dict(cls="公開", act="送付", enc=False, approval=None),     # カタログを暗号化せず送付
    "四": dict(cls="極秘", act="持出し", enc=None, approval=True),    # 部長承認を得て自宅に持ち帰り（図1：自宅への持ち帰りも持出し）
    "五": dict(cls="社外秘", act="送付", enc=False, approval=None),   # 見積書を暗号化せず送付
}

def violates(r):
    if r["cls"] == "極秘":
        if r["act"] == "送付":       # 図1：極秘は社外への送付を禁止（暗号化しても不可）
            return True
        if r["act"] == "持出し":     # 図1：持出しは部長の承認を得た場合だけ認める
            return not r["approval"]
    if r["cls"] == "社外秘" and r["act"] == "送付":   # 図1：社外へ送付する場合は暗号化
        return not r["enc"]
    return False                     # 公開：制限なし

main = {k for k, r in TABLE.items() if violates(r)}
OPTIONS = [set(s) for s in [["一"], ["一", "三", "五"], ["一", "四", "五"], ["一", "五"], ["二", "五"], ["四", "五"]]]
correct, notes = [], {}
for mark, opt in zip(MARKS, OPTIONS):
    ok = opt == main
    notes[mark] = f"選択肢 {sorted(opt)} / 違反 {sorted(main)} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
