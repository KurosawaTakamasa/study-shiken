"""
sec-0006：生成AIの業務利用ルール（図1）に違反している利用状況だけを選ぶ問題

確かめ方：
  図1の3つのルールを判定関数にし、表1の各利用状況を属性（使ったサービス・入力した情報・
  社外に出したか・正確性の確認と上長承認の有無）に書き直して当てはめる。
  違反のある項番の集合と、解答群の各組合せがぴったり一致するかを比べる。
"""
from pseudo import report

USES = {
    "一": dict(service="社内AI", inputs=set(), external=False, checked=False, approved=False),   # 研修資料の構成案（社内向け）
    "二": dict(service="個人の無料AI", inputs={"社内会議の議事録"}, external=False, checked=False, approved=False),
    "三": dict(service="社内AI", inputs={"個人情報"}, external=False, checked=False, approved=False),  # 顧客の氏名と購入履歴
    "四": dict(service="社内AI", inputs=set(), external=True, checked=True, approved=True),       # 確認・承認のうえ公開
    "五": dict(service="社内AI", inputs=set(), external=False, checked=False, approved=False),   # 社内テスト環境で動作確認
}


def violated_rules(u):
    v = []
    if u["service"] != "社内AI":
        v.append(1)                                   # ルール1：会社が契約したサービスだけ
    if u["inputs"] & {"個人情報", "取引先の秘密情報"}:
        v.append(2)                                   # ルール2：個人情報・取引先の秘密情報を入力しない
    if u["external"] and not (u["checked"] and u["approved"]):
        v.append(3)                                   # ルール3：社外提出・公開は確認＋上長承認
    return v


detail = {k: violated_rules(u) for k, u in USES.items()}
violating = {k for k, v in detail.items() if v}
print("各項番が違反するルール：", detail)

OPTIONS = {
    "ア": {"二"}, "イ": {"二", "三"}, "ウ": {"二", "三", "五"},
    "エ": {"三", "四"}, "オ": {"一", "二", "三"}, "カ": {"二", "四", "五"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violating
    notes[mark] = (f"{sorted(s)}：" + ("違反の集合と一致" if ok else
                   f"違反でない {sorted(s - violating)} を含む／違反の {sorted(violating - s)} が抜けている"))
    if ok:
        correct.append(mark)
report(correct, notes)
