"""
sec-0049（乗っ取られたメールアカウントの復旧の手順の順序）の確かめ。
図1（サービスMの仕様）と図2（発見した時点の状況）をモデルにして，表1の操作をアカウントごとに順に当てはめ，
最後の時点で「攻撃者が切断されていないセッションをもつ」「攻撃者がその時点のパスワードを知っている」
「攻撃者宛ての自動転送が設定されている」のいずれかに当てはまるアカウントを求めます。
解答群のうち正解の組合せだけが一致すること，誤りの選択肢がそれぞれの見落としから出てくることを assert で確かめます。
（トレース表はないので，何も print しません。）
"""


class Account:
    def __init__(self, forward):
        self.attacker_sessions = 1  # 図2：発見した時点で，攻撃者はセッションを一つもっている
        self.attacker_knows_pw = True  # 図2：発見した時点のパスワードを知っている
        self.forward = forward  # 図2：攻撃者宛ての自動転送（項番(四)だけ）

    def apply(self, op, session_ignored=False, forward_ignored=False):
        if op == "pw":  # パスワードの変更：変更前のセッションは切断されない（図1）
            self.attacker_knows_pw = False
        elif op == "kill":  # 全セッションの切断：パスワードは変わらず，自動転送も消えない（図1）
            self.attacker_sessions = 0
        elif op == "del_fwd":
            self.forward = False
        elif op == "atk_login":  # 攻撃者のログイン：その時点のパスワードを知っていれば成功する
            if self.attacker_knows_pw:
                self.attacker_sessions += 1
        elif op == "atk_fwd":  # 攻撃者の自動転送の設定：セッションがあればできる
            if self.attacker_sessions > 0:
                self.forward = True

    def readable(self, session_ignored=False, forward_ignored=False):
        return (
            (self.attacker_sessions > 0 and not session_ignored)
            or self.attacker_knows_pw
            or (self.forward and not forward_ignored)
        )


# 表1：項番 → 操作の列
OPS = {
    "(一)": ["pw", "kill"],
    "(二)": ["kill", "atk_login", "pw"],
    "(三)": ["pw", "atk_fwd", "kill"],
    "(四)": ["del_fwd", "kill", "pw"],
    "(五)": ["pw", "atk_login"],
}
# 表1の記録：(二)の攻撃者のログインは成功，(五)は失敗。モデルの結果と記録が合うことも確かめる
LOGIN_RESULT = {"(二)": True, "(五)": False}


def run(**ignore):
    result = []
    for no, ops in OPS.items():
        acc = Account(forward=(no == "(四)"))
        for op in ops:
            before = acc.attacker_sessions
            acc.apply(op)
            if op == "atk_login":
                assert (acc.attacker_sessions > before) == LOGIN_RESULT[no], no
        if acc.readable(**ignore):
            result.append(no)
    return "，".join(result)


CORRECT = run()
assert CORRECT == "(二)，(三)，(五)", CORRECT

CHOICES = {
    "ア": "(二)，(三)",
    "イ": "(二)，(三)，(四)，(五)",
    "ウ": "(二)，(三)，(五)",
    "エ": "(二)，(五)",
    "オ": "(三)，(五)",
    "カ": "(五)",
}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
# ア：パスワードを変更すれば十分（変更前のセッションも使えなくなる）と考えると，(五)が落ちる
assert "(五)" not in CHOICES["ア"] and "(五)" in CORRECT
# エ：自動転送の設定を見落とすと，(三)が落ちる
assert run(forward_ignored=True) == CHOICES["エ"]
# カ：パスワードの変更と切断の両方を行ったものは全て安全と考えると，(二)と(三)が落ちる
both = [no for no, ops in OPS.items() if "pw" in ops and "kill" in ops]
assert "，".join(no for no in CORRECT.split("，") if no not in both) == CHOICES["カ"]
assert len(set(CHOICES.values())) == len(CHOICES)
