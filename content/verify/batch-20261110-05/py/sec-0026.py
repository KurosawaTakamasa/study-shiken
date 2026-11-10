"""sec-0026：更新プログラムの適用管理。図1のルールに違反する状況だけを全て挙げる。"""
from pseudo import report

MARKS = "アイウエオカ"
# 表1（機器の種類, 適用までの日数（未適用は None と経過日数）, 検証環境で確認, サポート終了OS）
TABLE = {
    "一": dict(kind="PC", applied_after=7, elapsed=None, verified=None, eol=False),
    "二": dict(kind="サーバ", applied_after=1, elapsed=None, verified=False, eol=False),  # 生産管理サーバ，確認せず翌日適用
    "三": dict(kind="PC", applied_after=14, elapsed=None, verified=None, eol=True),       # サポート終了OS（更新は14日以内に適用済み）
    "四": dict(kind="PC", applied_after=None, elapsed=30, verified=None, eol=False),      # 公開から30日経過，未適用
    "五": dict(kind="サーバ", applied_after=10, elapsed=None, verified=True, eol=False),  # 確認後，10日後に適用
}
# 本文：「(三) 以外の機器のOSは，開発元のサポート期間内である」

def violations(r):
    v = []
    # ルール1：重要な更新プログラムは公開から14日以内に適用
    if r["applied_after"] is not None and r["applied_after"] > 14:
        v.append(1)
    if r["applied_after"] is None and r["elapsed"] > 14:   # 14日を過ぎても未適用
        v.append(1)
    # ルール2：サーバは事前に検証環境で確認してから適用
    if r["kind"] == "サーバ" and r["verified"] is False:
        v.append(2)
    # ルール3：サポートが終了したOSは使用しない
    if r["eol"]:
        v.append(3)
    return v

main = {k for k, r in TABLE.items() if violations(r)}
OPTIONS = [set(s) for s in [["一", "二", "三", "四"], ["二", "三"], ["二", "三", "四"], ["二", "四"], ["三", "四"], ["三", "四", "五"]]]
correct, notes = [], {}
for mark, opt in zip(MARKS, OPTIONS):
    ok = opt == main
    notes[mark] = f"選択肢 {sorted(opt)} / 違反 {sorted(main)}（{ {k: violations(r) for k, r in TABLE.items()} }）→ {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
