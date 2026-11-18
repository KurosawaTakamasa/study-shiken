# sec-0042：パスワードの再設定の本人確認。図の手順を4つの条件に書き写し、
# 各選択肢の対応がすべての条件を満たすかを判定する。
from pseudo import report

def follows(c):
    """図の手順に従っていれば (True, [])、従っていなければ (False, 破った規則の一覧)"""
    broken = []
    # 図1行目：依頼は社内チャット又は電話で受け付ける
    if c["request_via"] not in ("社内チャット", "電話"):
        broken.append("受付の経路")
    # 図4行目：本人以外（上司を含む）からの代理の依頼は受け付けない
    if c["requester"] != "本人":
        broken.append("代理の依頼")
    # 図2行目：本人確認は、人事システムに登録された依頼者の内線番号にヘルプデスクから電話を掛けて行う（別の経路）
    if c["verify"] != "人事システムの依頼者本人の内線に掛ける":
        broken.append("本人確認の方法")
    # 図3行目：仮パスワードは本人確認ができた電話の中で口頭で伝える
    if c["deliver"] != "本人確認の電話で口頭":
        broken.append("仮パスワードの伝え方")
    return (not broken), broken

OPTIONS = {
    "ア": dict(request_via="社内チャット", requester="本人", verify="人事システムの依頼者本人の内線に掛ける", deliver="本人確認の電話で口頭"),
    "イ": dict(request_via="社内チャット", requester="本人", verify="チャットに書かれた携帯電話番号に掛ける", deliver="本人確認の電話で口頭"),
    "ウ": dict(request_via="電話", requester="上司（代理）", verify="人事システムの課長の内線に掛ける", deliver="課長に伝える"),
    "エ": dict(request_via="電話", requester="本人", verify="受けた電話の中で社員番号と生年月日", deliver="受けた電話で口頭"),
    "オ": dict(request_via="電話", requester="本人", verify="人事システムの依頼者本人の内線に掛ける", deliver="社内チャットで送る"),
}
correct, notes = [], {}
for mark, c in OPTIONS.items():
    ok, broken = follows(c)
    if ok: correct.append(mark)
    notes[mark] = "全ての手順に従っている" if ok else "従っていない：" + "、".join(broken)
report(correct, notes)
