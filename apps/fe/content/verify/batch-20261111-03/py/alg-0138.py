# alg-0138：toCamel("_load_csv__file_2x_")（空欄はプログラム中になく、記述中の戻り値だけ）
from pseudo import report

def upper(c):
    return c.upper() if "a" <= c <= "z" else c

def toCamel(s):
    r = ""
    up = False
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        if c == "_":
            up = True
        elif up == True:
            r = r + upper(c)
            up = False
        else:
            r = r + c
    return r

OPTIONS = {"ア": "loadCsvFile2x", "イ": "LoadCsvFile2x", "ウ": "LoadCsvFile2X", "エ": "LoadCsv_File2x", "オ": "LoadCsvFile2x_"}
ex = toCamel("user_name")
got = toCamel("_load_csv__file_2x_")
print("例 user_name →", ex, " / 戻り値 →", got, " / 境界: ''→", repr(toCamel("")), " '_'→", repr(toCamel("_")), " 'a_2b'→", toCamel("a_2b"))
correct, notes = [], {}
for mark, b in OPTIONS.items():
    ok = got == b and ex == "userName"
    notes[mark] = f"選択肢 {b!r}: 実行結果 {got!r} と{'一致' if got == b else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
