# sec-0031：バックアップの暗号鍵の再ラップと鍵の削除
# 表1（取得時の版）と表2（鍵の操作）を、図1の規則どおりに順に実行し、12月10日の時点で復元できるものを求める。
# 根拠：再ラップは「現行の版」でラップし直す（図1の4つ目）。現行の版は毎月1日に作る版。
#       12月5日の担当者は「表1の取得時の版が v9」のものだけを対象にした（B1 は10月31日に v9 で再ラップ済み）。
from pseudo import report

wrap = {"B1": "v7", "B2": "v7", "B3": "v8", "B4": "v9", "B5": "v10"}
alive = {"v7", "v8", "v9", "v10"}
current = "v9"   # 10月1日に v9 を現行とした（B4 は10月10日に v9、B5 は11月20日に v10 で一致）

def rewrap(targets, ok):
    for b in targets:
        if b in ok:
            wrap[b] = current          # 失敗したものは元の版のまま
# 10/31
rewrap([b for b, v in wrap.items() if v == "v7"], {"B1"})
# 11/1
current = "v10"; alive.add("v10"); alive.discard("v7")
# 11/30
rewrap([b for b, v in wrap.items() if v == "v8"], {"B3"})
# 12/1
current = "v11"; alive.add("v11"); alive.discard("v8")
# 12/5：担当者は表1の「取得時にラップした版」が v9 のもの（B4）だけを対象にした
rewrap(["B4"], {"B4"})
print("12/5 の時点で実際に v9 でラップされていたもの:", [b for b, v in wrap.items() if v == "v9"])
alive.discard("v9")

ok = {b for b, v in wrap.items() if v in alive}
print("ラップの版:", wrap, "残っている版:", sorted(alive), "復元できる:", sorted(ok))

OPTIONS = {
    "ア": {"B3", "B4", "B5"}, "イ": {"B1", "B3", "B4", "B5"}, "ウ": {"B4", "B5"},
    "エ": {"B1", "B4", "B5"}, "オ": {"B3", "B5"}, "カ": {"B1", "B2", "B3", "B4", "B5"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：復元できる {sorted(ok)} と{'一致' if s == ok else '不一致'}"
    if s == ok: correct.append(m)
report(correct, notes)
