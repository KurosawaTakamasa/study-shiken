# sec-0044：振込先の口座の変更の依頼への対応が図1のルールに従っているか
from pseudo import report

# 表1を書き写す
# confirm: 確認に使った連絡先（"台帳の電話"／"メールの署名の電話"／"メールへの返信"）
# result: 確認の結果（"本物"／"本物でない"／"確認できず"）、paid: 変更後の口座に振り込んだか
CASES = {
    "(一)": dict(confirm="メールの署名の電話", result="本物", paid=True),
    "(二)": dict(confirm="メールへの返信", result="本物", paid=True),
    "(三)": dict(confirm="台帳の電話", result="本物", paid=True),
    "(四)": dict(confirm="台帳の電話", result="本物でない", paid=False),
    "(五)": dict(confirm="台帳の電話", result="確認できず", paid=True),
}

def follows(c):
    # ルール2：確認は台帳に登録してある電話番号に経理部から電話をかけて行う（依頼で伝えられた連絡先は使わない）
    confirmed = c["confirm"] == "台帳の電話" and c["result"] == "本物"
    # ルール1・3：確認ができるまで／本物でないときは振り込まない
    if c["paid"]:
        return confirmed
    return True   # 振り込んでいなければルール違反にならない

ok = [k for k, c in CASES.items() if follows(c)]
print("ルールに従っている:", ok)
OPTIONS = {"ア": ["(三)", "(四)"], "イ": ["(四)"], "ウ": ["(一)", "(三)", "(四)"],
           "エ": ["(二)", "(三)", "(四)"], "オ": ["(三)", "(四)", "(五)"],
           "カ": ["(一)", "(二)", "(三)", "(四)"]}
correct = [m for m, s in OPTIONS.items() if s == ok]
notes = {m: f"{s}：判定結果 {ok} と{'一致' if s == ok else '不一致'}" for m, s in OPTIONS.items()}
report(correct, notes)
