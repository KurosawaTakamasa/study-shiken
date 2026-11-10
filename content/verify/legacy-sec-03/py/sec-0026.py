"""
sec-0026：更新プログラムの適用管理

■ 問題の要約
  OS の更新プログラムの適用ルール（図1）に対し，表1の(一)～(五)のうち
  ルールに違反しているものだけを全て挙げた組合せを選ぶ。

■ 確かめ方
  図1の3つのルールを「違反なら True」の関数にし，表1の各行を書き写したデータに当てはめる。
  (四) は「公開から30日経過・未適用」なので，14日の期限を過ぎて違反（ある時点での状況として判定）。
"""
from pseudo import report

# 表1を書き写したもの。経過日数：公開から適用（未適用なら現時点）までの日数
STATUS = {
    "(一)": {"機器": "PC", "適用済み": True, "日数": 7, "検証環境で確認": None, "サポート終了OS": False},
    "(二)": {"機器": "サーバ", "適用済み": True, "日数": 1, "検証環境で確認": False, "サポート終了OS": False},
    "(三)": {"機器": "PC", "適用済み": None, "日数": None, "検証環境で確認": None, "サポート終了OS": True},
    "(四)": {"機器": "PC", "適用済み": False, "日数": 30, "検証環境で確認": None, "サポート終了OS": False},
    "(五)": {"機器": "サーバ", "適用済み": True, "日数": 10, "検証環境で確認": True, "サポート終了OS": False},
}

RULES = {
    # 1. 重要な更新プログラムは，公開されてから14日以内に適用する。
    "1. 14日以内に適用": lambda s: s["日数"] is not None and s["日数"] > 14,
    # 2. サーバは事前に検証環境で確認してから適用する。
    "2. サーバは検証環境で確認": lambda s: s["機器"] == "サーバ" and s["適用済み"] and not s["検証環境で確認"],
    # 3. 開発元のサポートが終了したOSは使用しない。
    "3. サポート終了OSを使わない": lambda s: s["サポート終了OS"],
}

violations = set()
for no, s in STATUS.items():
    hit = [name for name, r in RULES.items() if r(s)]
    print(no, "違反：" + ("，".join(hit) if hit else "なし"))
    if hit:
        violations.add(no)

OPTIONS = {
    "ア": {"(一)", "(二)", "(三)", "(四)"},
    "イ": {"(二)", "(三)"},
    "ウ": {"(二)", "(三)", "(四)"},
    "エ": {"(二)", "(四)"},
    "オ": {"(三)", "(四)"},
    "カ": {"(三)", "(四)", "(五)"},
}

correct, notes = [], {}
for mark, combo in OPTIONS.items():
    ok = combo == violations
    notes[mark] = "違反の集合と一致" if ok else f"不足 {sorted(violations - combo)}・余分 {sorted(combo - violations)}"
    if ok:
        correct.append(mark)
report(correct, notes)
