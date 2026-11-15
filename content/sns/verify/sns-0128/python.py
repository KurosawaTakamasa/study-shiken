# sns-0128 の検証：一の位の四捨五入を整数だけで行う。空欄に各選択肢の式を入れて動かす。
import json

def r_a(x): return (x // 10) * 10
def r_i(x): return ((x + 9) // 10) * 10
def r_u(x): return (x + 5) // 10
def r_e(x): return ((x + 5) // 10) * 10

def expected(x):
    # 一の位が 5 以上なら切り上げ、4 以下なら切り捨て
    return (x // 10) * 10 + (10 if x % 10 >= 5 else 0)

tests = [144, 145, 1, 4, 5, 9, 10, 14, 15, 99, 100, 995, 1234, 1235]
funcs = [("ア", "(x ÷ 10 の商) × 10", r_a), ("イ", "((x + 9) ÷ 10 の商) × 10", r_i),
         ("ウ", "(x + 5) ÷ 10 の商", r_u), ("エ", "((x + 5) ÷ 10 の商) × 10", r_e)]
options = [{"choice": c, "text": t, "matches": all(fn(x) == expected(x) for x in tests)} for c, t, fn in funcs]
m = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0128", "language": "python",
                  "computed": m[0]["text"] if len(m) == 1 else "",
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
