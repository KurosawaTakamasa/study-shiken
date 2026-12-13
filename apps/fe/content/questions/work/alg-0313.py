"""
alg-0313（在庫が発注点を下回ったら発注し，3日後に納品される在庫の日ごとの移り変わり）のトレース表を作るプログラム。
手続 simulate を動かし，for の繰返しの1回ごとに，d・納品の有無・demand[d]・その回を終えた後の stock・due・cnt を，
トレース表の1行として出力します。
あわせて，解答群のうち正解（イ）だけがプログラムの動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


DEMAND = [12, 10, 6, 4, 6, 8, 4, 6, 6, 4]


def simulate(trace=False, no_reset=False, le=False, dup=False):
    """no_reset：納品されても due を 0 に戻さない（発注は1回きり）と誤解したとき
    le：在庫が発注点と等しいときも発注すると誤解したとき（stock ≦ 20）
    dup：発注済みの間も，下回るたびに重ねて発注すると誤解したとき（納品は，それぞれの発注の3日後）"""
    stock = 40
    due = 0
    cnt = 0
    dues = []          # dup のときだけ使う，納品の予定の日の一覧
    for d in range(1, len(DEMAND) + 1):
        arrived = "なし"
        if dup:
            for _ in [x for x in dues if x == d]:
                stock = stock + 30
        elif d == due:
            stock = stock + 30
            if not no_reset:
                due = 0
            arrived = "あり"
        stock = stock - DEMAND[d - 1]
        assert stock >= 0          # 在庫が足りなくなる日はない
        low = stock <= 20 if le else stock < 20
        if dup:
            if low:
                dues.append(d + 3)
                cnt = cnt + 1
        elif low and due == 0:
            due = d + 3
            cnt = cnt + 1
        if trace:
            emit([d, arrived, DEMAND[d - 1], stock, due, cnt])
    return f"{cnt}，{stock}"


CORRECT = simulate(trace=True)
assert CORRECT == "2，4"

CHOICES = {"ア": "1，4", "イ": "2，4", "ウ": "2，34", "エ": "3，64"}
assert simulate(no_reset=True) == CHOICES["ア"]
assert simulate(le=True) == CHOICES["ウ"]
assert simulate(dup=True) == CHOICES["エ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["イ"]
assert len(set(CHOICES.values())) == len(CHOICES)
