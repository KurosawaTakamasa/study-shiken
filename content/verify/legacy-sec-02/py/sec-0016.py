"""
sec-0016：共連れの防止（最も適切な対策を選ぶ）

■ 問題の要約
  ICカードで解錠されるサーバ室に、許可されていない人物が、運用担当者のすぐ後ろに付いて
  一緒に入室していた（共連れ：認証した人に続いて、認証せずに通ること）。これを「防ぐ」対策を選ぶ。

■ 確かめ方
  入室の場面を小さなシミュレーションにする。「認証した担当者」と「すぐ後ろの未許可者」が扉に来たとき、
  各選択肢の対策を入れた入口で、未許可者が中に入れるかを関数で判定する。
  また、事後に見つけるだけ（検知）の対策は「防ぐ」の条件を満たさないとして区別する。
"""
from pseudo import report

# 各選択肢の対策の性質を書き写す
#   per_person_pass：認証した人だけが1人ずつ通れる（後ろの人は物理的に通れない）か
#   stronger_auth  ：先頭の人の認証が強くなるか（後ろの人には関係しない）
#   detect_only    ：起きた後に見つける対策か（防ぐ対策ではない）
OPTIONS = {
    "ア": {"text": "入退室の記録を毎月確認", "per_person_pass": False, "stronger_auth": False, "detect_only": True},
    "イ": {"text": "ICカード＋暗証番号", "per_person_pass": False, "stronger_auth": True, "detect_only": False},
    "ウ": {"text": "監視カメラで録画", "per_person_pass": False, "stronger_auth": False, "detect_only": True},
    "エ": {"text": "入室できる担当者の人数を減らす", "per_person_pass": False, "stronger_auth": False, "detect_only": False},
    "オ": {"text": "1人ずつしか通過できないセキュリティゲート", "per_person_pass": True, "stronger_auth": False, "detect_only": False},
}

def simulate(opt):
    """
    担当者（許可・正しく認証）と、すぐ後ろの未許可者が入口に来たときに中に入った人を返す。
    """
    people = [{"name": "担当者", "authorized": True}, {"name": "未許可者", "authorized": False}]
    entered = []
    door_open = False
    for p in people:
        if p["authorized"]:
            # 担当者は（暗証番号が加わっても）正しく認証できる
            door_open = True
            entered.append(p["name"])
        else:
            # 未許可者は認証できない。扉が開いていて、1人ずつのゲートでなければ続いて入れる
            if door_open and not opt["per_person_pass"]:
                entered.append(p["name"])
    return entered

correct, notes = [], {}
for mark, opt in OPTIONS.items():
    entered = simulate(opt)
    prevented = "未許可者" not in entered
    ok = prevented and not opt["detect_only"]
    reason = "未許可者の入室を防げる" if ok else (
        "事後の検知にとどまり防げない" if opt["detect_only"] else "担当者の解錠後に未許可者が続いて入れてしまう")
    notes[mark] = f"{opt['text']}：入室した人 {entered} → {reason}"
    if ok:
        correct.append(mark)
report(correct, notes)
