# sec-0072：表2の作業を図1の(2)〜(6)に照らし，証拠として採用しないデータを求める。
from pseudo import report

# (番号, 順位, 立会い者がいるか(録画含む), PCのディスクに一時保存したか, 通常の終了操作の後か)
DATA = [("一", 2, True, False, False),
        ("二", 5, True, False, False),     # 立会い者なしだが録画した → いたとみなす(5)
        ("三", 1, True, False, False),
        ("四", 3, True, True, False),      # デスクトップにいったんまとめた → (4)
        ("五", 3, True, False, False),
        ("六", 4, True, False, False),     # 電源ボタン長押し → (6)は満たす
        ("七", 5, False, False, False)]    # 立会いなし・録画なし → (5)

reject = []
done_ranks = []
for no, rank, witness, tmp_disk, shutdown in DATA:
    bad = False
    if rank != 5 and any(r > rank for r in done_ranks): bad = True   # (2)。順位5は数えない(3)
    if tmp_disk or not witness or shutdown: bad = True               # (4)(5)(6)
    if rank != 5: done_ranks.append(rank)
    if bad: reject.append(no)
print(reject)

OPTIONS = {"ア": ["一", "四", "七"], "イ": ["三", "四", "七"], "ウ": ["二", "三", "四", "七"],
           "エ": ["三", "四", "六", "七"], "オ": ["三", "四", "五", "六", "七"]}
correct, notes = [], {}
for m, opt in OPTIONS.items():
    ok = opt == reject
    notes[m] = f"記載 {opt} / 計算 {reject}" + ("" if ok else "：一致しない")
    if ok: correct.append(m)
notes["根拠"] = "(三)は先に順位2の(一)を収集済み。(四)はPCのディスクに一時保存。(七)は立会いも録画もなし。(五)は同じ順位3の後なので不採用にならない"
report(correct, notes)
