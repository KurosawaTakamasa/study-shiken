# sec-0050：廃棄する機器・媒体のデータの消去方法。図のルールと表1を Python のデータに書き写し，
# 表2の各予定がルールに合っているかを関数で判定する。
from pseudo import report

# 表1：(媒体, 機密区分) → 必要な消去方法（全て行う）
TABLE1 = {
    ("磁気ディスク", "機密"): {"上書き消去", "物理的破壊"},
    ("磁気ディスク", "社内"): {"上書き消去"},
    ("SSD", "機密"): {"物理的破壊"},
    ("SSD", "社内"): {"上書き消去"},
    ("光ディスク", "機密"): {"細断"},
    ("光ディスク", "社内"): {"細断"},
    ("紙", "機密"): {"業者委託の溶解"},
    ("紙", "社内"): {"細断"},
}

# 表2：媒体，顧客の情報を一度でも記録したか（図：現在の内容にかかわらず機密），予定の消去方法，社外に委託した方法，証明書の有無
PLAN = {
    "一": dict(media="磁気ディスク", customer=False, methods={"上書き消去"}, outsourced=set(), cert=False),
    "二": dict(media="SSD", customer=True, methods={"上書き消去"}, outsourced=set(), cert=False),   # 削除・初期化は代わりにならない
    "三": dict(media="紙", customer=True, methods={"業者委託の溶解"}, outsourced={"業者委託の溶解"}, cert=True),
    "四": dict(media="光ディスク", customer=True, methods={"細断"}, outsourced=set(), cert=False),  # 社内の細断機
    "五": dict(media="磁気ディスク", customer=True, methods={"上書き消去", "物理的破壊"}, outsourced={"物理的破壊"}, cert=False),  # メールは証明書の代わりにならない
}

def violates(p):
    level = "機密" if p["customer"] else "社内"
    need = TABLE1[(p["media"], level)]
    if not need <= p["methods"]:
        return True
    if p["outsourced"] and not p["cert"]:
        return True
    return False

ng = {k for k, p in PLAN.items() if violates(p)}

def s(*xs): return set(xs)
OPTIONS = {
    "ア": s("一", "二", "五"), "イ": s("一", "四", "五"), "ウ": s("二"),
    "エ": s("二", "四", "五"), "オ": s("二", "五"), "カ": s("五"),
}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == ng
    notes[m] = f"{sorted(v)}：ルールに合わない予定は {sorted(ng)}。{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
