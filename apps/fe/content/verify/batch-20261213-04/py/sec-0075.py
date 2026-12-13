# sec-0075：スマートフォン紛失時の手順（図1）に，表3の対応が従っているかを判定する。
from datetime import datetime
from pseudo import report


def t(day, hm):
    h, m = map(int, hm.split(":"))
    return datetime(2026, 12, day, h, m)


# 表2：特権ID，登録されている電話番号（末尾4桁）
HR = {"D": (False, "2210"), "E": (False, "4471"), "F": (True, "3058"),
      "G": (False, "6692"), "H": (False, "1384"), "J": (False, "7725")}

# 表3 を書き写したもの
# disable_wait：無効化を保留したか（本人確認の前に直ちに無効化したか）
# check：(方法, 電話番号の末尾, ヘルプデスクからかけたか)
RECORDS = {
    "(一)": dict(who="D", deferred=False, check=("対面", None, None), issued=t(1, "9:20"), used=t(1, "16:40")),
    "(二)": dict(who="E", deferred=False, check=("電話", "9036", True), issued=t(1, "13:20"), used=t(1, "14:00")),
    "(三)": dict(who="F", deferred=False, check=("上長の承認", None, None), issued=t(2, "11:00"), used=t(2, "11:30")),
    "(四)": dict(who="G", deferred=False, check=("電話", "6692", True), issued=t(2, "9:30"), used=t(3, "10:30")),
    "(五)": dict(who="H", deferred=False, check=("上長の承認", None, None), issued=t(2, "16:00"), used=t(3, "11:00")),
    # (六) は同僚からの連絡を受けたが，本人と連絡が取れるまで無効化を保留した（14:00→17:30）
    "(六)": dict(who="J", deferred=True, check=("電話", "7725", True), issued=t(4, "9:00"), used=t(4, "9:20")),
}


def violations(r):
    v = []
    priv, phone = HR[r["who"]]
    # (1) 本人確認の前に直ちに無効化。本人以外からの連絡でも受け付ける
    if r["deferred"]:
        v.append("(1) 無効化を保留した")
    method, num, from_desk = r["check"]
    # (4) 特権IDをもつ従業員は対面に限る
    if priv and method != "対面":
        v.append("(4) 特権IDなのに対面以外")
    # (2) 表1の方法で本人確認できた場合に限る
    if method == "電話" and not (from_desk and num == phone):
        v.append("(2) 登録されていない番号への電話")
    # (3) 有効期限24時間
    if (r["used"] - r["issued"]).total_seconds() > 24 * 3600:
        v.append("(3) 期限切れの一時コードで再登録")
    return v


bad = set()
log = {}
for k, r in RECORDS.items():
    v = violations(r)
    log[k] = v or "手順どおり"
    if v:
        bad.add(k)
print(log)

OPTIONS = {
    "ア": {"(二)", "(三)", "(四)"},
    "イ": {"(二)", "(三)", "(六)"},
    "ウ": {"(二)", "(四)", "(六)"},
    "エ": {"(三)", "(四)", "(六)"},
    "オ": {"(二)", "(三)", "(四)", "(六)"},
    "カ": {"(二)", "(三)", "(四)", "(五)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == bad
    notes[mark] = "判定結果と一致" if ok else f"足りない {sorted(bad - s)}，余分 {sorted(s - bad)}"
    if ok:
        correct.append(mark)
report(correct, notes)
