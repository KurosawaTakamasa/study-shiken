"""
sec-0001：Sサービスのアカウント管理ルールの違反（ルール1だけ）

■ 問題の要約
  図1のルール1（アカウントの割当て）に違反している運用（表1）の項番を全て挙げた組合せを選ぶ。
  ルール1は次の2つ（ルール2の認証・ルール3の管理者アカウントは対象外）。
    1-a 利用者ごとに個別のアカウントを割り当て，複数人で共有しない
    1-b 退職・異動で不要になったアカウントは，その日のうちに無効化する

■ 確かめ方
  表1の各運用を「どの性質をもつか」というデータに書き写し，ルール1の各条件を関数で判定する。
  違反した項番の集合と，解答群の各選択肢の集合が一致するかを調べる。
  （ルール2・3の違反も参考に計算し，「ルール1だけ」に絞らないと選んでしまう選択肢との違いを示す）
"""
from pseudo import report

# 表1を書き写したもの（根拠にした文をコメントに残す）
OPERATIONS = {
    # (一) 総務部で共用アカウントを一つ作成し，部員全員でIDとパスワードを共有
    "(一)": {"shared_account": True, "disable_delay_days": 0, "outside_login_2fa": None, "admin_non_ops": False},
    # (二) 退職者のアカウントを毎月末にまとめて無効化（＝退職日当日とは限らない。最大で約1か月遅れる）
    "(二)": {"shared_account": False, "disable_delay_days": 30, "outside_login_2fa": None, "admin_non_ops": False},
    # (三) 社内ネットワークからのログインはIDとパスワードだけ（ルール2は「社外から」だけが対象）
    "(三)": {"shared_account": False, "disable_delay_days": 0, "outside_login_2fa": None, "admin_non_ops": False},
    # (四) 管理者アカウントは，社外からのログインでも2要素認証の対象外
    "(四)": {"shared_account": False, "disable_delay_days": 0, "outside_login_2fa": False, "admin_non_ops": False},
}


def violates_rule1(op):
    """ルール1（1-a 共有禁止，1-b 当日中に無効化）に違反していれば True。"""
    return op["shared_account"] or op["disable_delay_days"] > 0


def violates_rule2(op):
    """ルール2（社外からのログインは2要素認証）に違反していれば True。参考用。"""
    return op["outside_login_2fa"] is False


def violates_rule3(op):
    """ルール3（管理者アカウントは情報システム部の運用担当者だけ）に違反していれば True。参考用。"""
    return op["admin_non_ops"]


rule1 = {k for k, op in OPERATIONS.items() if violates_rule1(op)}
any_rule = {k for k, op in OPERATIONS.items() if violates_rule1(op) or violates_rule2(op) or violates_rule3(op)}
print("ルール1の違反：", sorted(rule1))
print("どれかのルールの違反（参考）：", sorted(any_rule))

OPTIONS = {
    "ア": {"(一)", "(二)"},
    "イ": {"(一)", "(二)", "(三)"},
    "ウ": {"(一)", "(二)", "(四)"},
    "エ": {"(一)", "(三)"},
    "オ": {"(一)", "(三)", "(四)"},
    "カ": {"(一)", "(四)"},
    "キ": {"(二)", "(三)"},
    "ク": {"(二)", "(三)", "(四)"},
    "ケ": {"(二)", "(四)"},
    "コ": {"(三)", "(四)"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == rule1
    missing, extra = sorted(rule1 - s), sorted(s - rule1)
    if ok:
        notes[mark] = "ルール1の違反 {(一),(二)} と一致"
        correct.append(mark)
    else:
        why = []
        if missing:
            why.append(f"違反なのに入っていない {missing}")
        if extra:
            why.append(f"ルール1の違反ではないものを含む {extra}")
        if s == any_rule:
            why.append("（ルール2の違反まで含めた集合。設問はルール1だけ）")
        notes[mark] = "，".join(why)
    print(mark, sorted(s), "OK" if ok else notes[mark])

report(correct, notes)
