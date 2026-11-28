# sec-0042 の検証：図の手順を4つの条件に書き写し，各選択肢の対応がすべての条件を満たすかを関数で判定する。
from pseudo import report

# 選択肢の対応を項目に分けて書き写す
CASES = {
    "ア": dict(request="電話", requester_is_self=True, verify="同じ電話で社員番号と生年月日", deliver="本人確認の電話で口頭"),
    "イ": dict(request="チャット", requester_is_self=True, verify="人事システムの内線に掛ける", deliver="本人確認の電話で口頭"),
    "ウ": dict(request="チャット", requester_is_self=True, verify="チャットに書かれた携帯に掛ける", deliver="本人確認の電話で口頭"),
    "エ": dict(request="電話", requester_is_self=True, verify="人事システムの内線に掛ける", deliver="社内チャット"),
    "オ": dict(request="電話", requester_is_self=False, verify="人事システムの内線に掛ける", deliver="本人確認の電話で口頭"),
}

def violations(c):
    v = []
    # 図・1行目：依頼は社内チャット又は電話で受け付ける
    if c["request"] not in ("電話", "チャット"):
        v.append("受付の経路が違う")
    # 図・2行目：本人確認は，人事システムに登録されている内線番号にヘルプデスクから掛けて行う（依頼の経路とは別）
    if c["verify"] != "人事システムの内線に掛ける":
        v.append("本人確認の方法が手順と違う（" + c["verify"] + "）")
    # 図・3行目：仮パスワードは，本人確認ができた電話の中で口頭で伝える
    if c["deliver"] != "本人確認の電話で口頭":
        v.append("仮パスワードの伝え方が違う（" + c["deliver"] + "）")
    # 図・4行目：本人以外（上司を含む）からの代理の依頼は受け付けない
    if not c["requester_is_self"]:
        v.append("代理の依頼を受け付けている")
    return v

correct, notes = [], {}
for mark, c in CASES.items():
    v = violations(c)
    notes[mark] = "手順のすべてに従っている" if not v else "違反：" + "，".join(v)
    if not v:
        correct.append(mark)
report(correct, notes)
