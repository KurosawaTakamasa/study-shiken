# sns-0093（月の日数が30日かどうかの判定）の検証：空欄に各選択肢の式を入れた関数 days を全部動かし，
# 2月を除く全部の月（1, 3〜12）で正しい日数を返すかを確かめる。
import json

blanks = {
    "ア": ("m = 9 or m = 11", lambda m: m == 9 or m == 11),
    "イ": ("m = 9 and m = 11", lambda m: m == 9 and m == 11),
    "ウ": ("m = 9 or m = 10", lambda m: m == 9 or m == 10),
    "エ": ("m mod 2 = 0", lambda m: m % 2 == 0),
}


def make_days(blank):
    def days(m):
        if m == 4 or m == 6 or blank(m):
            return 30
        else:
            return 31
    return days


expected = {m: (30 if m in (4, 6, 9, 11) else 31) for m in [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]}
options = []
for ch, (text, blank) in blanks.items():
    days = make_days(blank)
    ok = all(days(m) == e for m, e in expected.items())
    options.append({"choice": ch, "text": text, "matches": ok})
hit = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0093", "language": "python",
                  "computed": hit[0]["text"] if len(hit) == 1 else "",
                  "answer": hit[0]["choice"] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
