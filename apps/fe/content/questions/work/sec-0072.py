"""
sec-0072（侵害された PC の証拠の保全。消えやすい情報から順に集める手順と，対応の記録に照らした誤りの特定）の
確かめ用プログラム。
表1（情報の種類と順位）・図1（証拠の保全の手順）・表2（対応の記録）を Python に書き直し，
収集したデータ (一)〜(七) のうち「証拠として採用しない」ことになるものを求めて，
解答群のうち正解の「イ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落としから出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

LOG_RANK = 5  # ログサーバのログの順位（PC の外にあるので，順序の判定では数えない）
DISK_RANK = 4

# 表2：収集の記録（項番，時刻，順位，立会い者がいたか，録画したか，PC のディスクに一時保存したか，電源の切り方）
RECORDS = [
    ("(一)", "10:30", 2, True, False, False, None),
    ("(二)", "10:40", 5, False, True, False, None),
    ("(三)", "10:50", 1, True, False, False, None),
    ("(四)", "11:20", 3, True, False, True, None),
    ("(五)", "11:45", 3, True, False, False, None),
    ("(六)", "12:10", 4, True, False, False, "電源ボタンの長押し"),
    ("(七)", "15:00", 5, False, False, False, None),
]
ALLOWED_POWER_OFF = {"電源ケーブルを抜く", "電源ボタンの長押し"}


def rejected(reverse_order=False, log_counts=False, no_recording_exception=False, only_cable=False):
    """証拠として採用しないデータの項番を返す。引数は読み落としを再現するためのもの"""
    result = []
    for idx, (no, _time, rank, witness, recorded, on_pc_disk, power_off) in enumerate(RECORDS):
        bad = False
        # 図1(2)(3)：自分より順位の大きい情報が先に収集されていたら採用しない（ログは数えない）
        if rank != LOG_RANK or log_counts:
            earlier = [r for r in RECORDS[:idx] if r[2] != LOG_RANK or log_counts]
            later = [r for r in RECORDS[idx + 1:] if r[2] != LOG_RANK or log_counts]
            if reverse_order:
                # 誤り：順位の小さい情報より先に収集した方（順位の大きい方）を採用しないと考える
                if any(r[2] < rank for r in later):
                    bad = True
            elif any(r[2] > rank for r in earlier):
                bad = True
        # 図1(4)：PC のディスクに一時的にでも保存したデータは採用しない
        if on_pc_disk:
            bad = True
        # 図1(5)：立会い者がいない作業のデータは採用しない（最初から最後まで録画していれば，いたものとみなす）
        if not witness and not (recorded and not no_recording_exception):
            bad = True
        # 図1(6)：ディスクは，通常の終了操作をせずに電源を切ってから複製する
        if rank == DISK_RANK:
            allowed = {"電源ケーブルを抜く"} if only_cable else ALLOWED_POWER_OFF
            if power_off not in allowed:
                bad = True
        if bad:
            result.append(no)
    return "，".join(result)


CHOICES = {
    "ア": "(一)，(四)，(七)",
    "イ": "(三)，(四)，(七)",
    "ウ": "(二)，(三)，(四)，(七)",
    "エ": "(三)，(四)，(六)，(七)",
    "オ": "(三)，(四)，(五)，(六)，(七)",
}
answer = rejected()
assert [k for k, v in CHOICES.items() if v == answer] == ["イ"]
assert rejected(reverse_order=True) == CHOICES["ア"]  # 順序を守らなかったとき，先に収集した方を採用しないと考えた
assert rejected(no_recording_exception=True) == CHOICES["ウ"]  # 録画していれば立会い者がいたとみなす決まりを見落とした
assert rejected(only_cable=True) == CHOICES["エ"]  # 電源ボタンの長押しを，通常の終了操作と同じ扱いにした
assert rejected(log_counts=True) == CHOICES["オ"]  # ログサーバのログも順序の判定で数えた
