"""
sec-0008：表1の各対応を，図1のリスク対応の分類（回避・低減・移転・受容）に当てはめる問題

確かめ方：
  図1の各分類の定義を「対応の性質」による判定関数にし、表1の4つの対応を性質に書き直して分類する。
  得られた (一)～(四) の分類の並びと、解答群の各行が一致するかを比べる。
"""
from pseudo import report

# 表1の「決定した対応」を性質に書き直す
RESPONSES = {
    "一": dict(stop_activity=False, share_loss=True, add_control=False),   # サイバー保険に加入
    "二": dict(stop_activity=True, share_loss=False, add_control=False),   # 旧会員サイトを閉鎖
    "三": dict(stop_activity=False, share_loss=False, add_control=True),   # サーバを二重化
    "四": dict(stop_activity=False, share_loss=False, add_control=False),  # 影響小のため対策なし
}


def classify(r):
    """図1の定義に従って分類する"""
    if r["stop_activity"]:
        return "リスク回避"     # 原因となる活動をやめる
    if r["share_loss"]:
        return "リスク移転"     # 保険・外部委託で損失を他者と分担
    if r["add_control"]:
        return "リスク低減"     # 対策で可能性・影響を小さくする
    return "リスク受容"         # 特別な対策を講じない


expected = [classify(RESPONSES[k]) for k in ["一", "二", "三", "四"]]
print("分類の結果：", expected)

OPTIONS = {
    "ア": ["リスク低減", "リスク回避", "リスク移転", "リスク受容"],
    "イ": ["リスク受容", "リスク回避", "リスク低減", "リスク移転"],
    "ウ": ["リスク移転", "リスク低減", "リスク回避", "リスク受容"],
    "エ": ["リスク移転", "リスク受容", "リスク低減", "リスク回避"],
    "オ": ["リスク移転", "リスク回避", "リスク低減", "リスク受容"],
}
correct, notes = [], {}
for mark, row in OPTIONS.items():
    diff = [f"({k}){row[i]}≠{expected[i]}" for i, k in enumerate(["一", "二", "三", "四"]) if row[i] != expected[i]]
    notes[mark] = "すべて一致" if not diff else "不一致：" + "，".join(diff)
    if not diff:
        correct.append(mark)
report(correct, notes)
