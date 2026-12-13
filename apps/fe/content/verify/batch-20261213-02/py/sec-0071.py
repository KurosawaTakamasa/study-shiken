# sec-0071：鍵の版の切替え・定期／緊急の再暗号化・廃棄を日付順にたどり，12/10 時点で復号できないファイルを求める。
from datetime import date
from pseudo import report

PERIOD = [("K1", date(2026, 1, 1)), ("K2", date(2026, 4, 1)), ("K3", date(2026, 7, 1)), ("K4", date(2026, 10, 1))]
def key_for(d):                     # 図1(1)：保存した日が期間に入る版
    k = None
    for name, start in PERIOD:
        if d >= start: k = name
    return k

FILES = {"一": (date(2026, 2, 10), "長期", "FS"), "二": (date(2026, 2, 20), "短期", "FS"),
         "三": (date(2026, 3, 20), "長期", "テープ"), "四": (date(2026, 5, 15), "短期", "FS"),
         "五": (date(2026, 6, 5), "長期", "テープ"), "六": (date(2026, 7, 1), "長期", "テープ"),
         "七": (date(2026, 8, 5), "短期", "テープ"), "八": (date(2026, 9, 12), "短期", "FS")}
END = date(2026, 12, 10)

# 出来事を日付順に並べる（表2）。同じ日は「切替え→廃棄→定期の再暗号化」の順（表2：切替えの後に定期を行う）
events = []
for name, start in PERIOD[1:]:
    events.append((start, 0, "switch", name))
events.append((date(2026, 8, 20), 0, "emergency", "K2"))
events.append((date(2026, 10, 1), 1, "dispose", "K1"))
for mth in range(1, 13):
    events.append((date(2026, mth, 1), 2, "monthly", None))
events.sort(key=lambda e: (e[0], e[1]))

enc = {}          # ファイル → 版（保存した日の後の出来事だけを当てる）
for fid, (d, kind, place) in FILES.items():
    st = {"K1": "有効"}; k = key_for(d); now_key = "K1"
    # 保存日より前の切替えで状態を作る
    for day, _, ev, arg in events:
        if day > END: break
        if ev == "switch":
            st[now_key] = "復号専用"; st[arg] = "有効"; now_key = arg
        elif ev == "dispose":
            st[arg] = "廃棄"
        if day < d:
            continue
        if day > d or (day == d and ev in ("monthly", "emergency")):
            if place == "FS":
                if ev == "monthly" and kind == "長期" and st.get(k) == "復号専用":
                    k = now_key
                if ev == "emergency" and k == arg:
                    k = now_key
        if ev == "emergency":
            st[arg] = "無効"
    enc[fid] = (k, st[k])
cannot = [f for f, (k, s) in enc.items() if s not in ("有効", "復号専用")]
print(enc, cannot)

OPTIONS = {"ア": ["二"], "イ": ["五"], "ウ": ["二", "三"], "エ": ["二", "三", "五"],
           "オ": ["二", "三", "四", "五"], "カ": ["二", "三", "五", "六"]}
correct, notes = [], {}
for m, opt in OPTIONS.items():
    ok = opt == cannot
    notes[m] = f"記載 {opt} / 計算 {cannot}" + ("" if ok else "：一致しない")
    if ok: correct.append(m)
notes["根拠"] = "; ".join(f"({f}){k}={s}" for f, (k, s) in enc.items())
report(correct, notes)
