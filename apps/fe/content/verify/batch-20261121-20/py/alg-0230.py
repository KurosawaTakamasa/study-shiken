# alg-0230：波括弧で囲んだ名前の差込み
from pseudo import Array, report


def find(names, key):
    for k in range(1, names.length + 1):
        if names[k] == key:
            return k
    return 0


def fill(tpl, names, values, a_false, b_keep):
    result = ""
    key = ""
    inName = False
    for i in range(1, len(tpl) + 1):
        c = tpl[i - 1]
        if c == "{":
            inName = True
            key = ""
        elif c == "}":
            inName = False if a_false else True   # 空欄 a
            k = find(names, key)
            if k == 0:
                result = result + ("{" + key + "}" if b_keep else "")   # 空欄 b
            else:
                result = result + values[k]
        elif inName:
            key = key + c
        else:
            result = result + c
    return result


def spec(tpl, names, values):   # 説明どおりの参照（正規表現で置換）
    import re
    L = names.to_list()
    return re.sub(r"\{([^{}]*)\}", lambda m: values[L.index(m.group(1)) + 1] if m.group(1) in L else m.group(0), tpl)


CASES = [
    ("{name}様，{day}は{room}です。", ["name", "day"], ["B", "10日"]),
    ("こんにちは", ["x"], ["1"]),
    ("{x}{y}z", ["y"], ["Y"]),
    ("a{}b{x}", ["x"], ["X"]),
]
OPTIONS = {
    "ア": (True, False, "B様，10日はです。"),
    "イ": (True, True, "{B}様，{10日}は{room}です。"),
    "ウ": (True, True, "B様，10日は{room}です。"),
    "エ": (False, True, "B10日{room}"),
    "オ": (False, False, "B10日"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    res = [fill(t, Array(n), Array(v), a, b) for t, n, v in CASES]
    exp = [spec(t, Array(n), Array(v)) for t, n, v in CASES]
    ok = res == exp and res[0] == c
    notes[mark] = f"結果 {res}（説明どおりの値 {exp}）、選択肢 c={c}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
