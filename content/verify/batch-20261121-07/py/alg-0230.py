# alg-0230：文章の差込み。a・b を入れて fill を実行し，c と比べる。
from pseudo import Array, report


def find(names, key):
    for k in range(1, names.length + 1):
        if names[k] == key:
            return k
    return 0


def fill(tpl, names, values, a_false, b_braced):
    result, key, inName = "", "", False
    for i in range(1, len(tpl) + 1):
        c = tpl[i - 1]                    # tpl の i 文字目（1から数える）
        if c == "{":
            inName = True
            key = ""
        elif c == "}":
            inName = False if a_false else True
            k = find(names, key)
            if k == 0:
                result = result + ("{" + key + "}" if b_braced else "")
            else:
                result = result + values[k]
        elif inName:
            key = key + c
        else:
            result = result + c
    return result


def spec(tpl, names, values):            # 問題文の仕様を正規表現で書いた参照の実装
    import re
    d = dict(zip(names.to_list(), values.to_list()))
    return re.sub(r"\{([^{}]*)\}", lambda m: d.get(m.group(1), m.group(0)), tpl)


OPTIONS = {
    "ア": (True, False, "B様，10日はです。"),
    "イ": (True, True, "B様，10日は{room}です。"),
    "ウ": (True, True, "{B}様，{10日}は{room}です。"),
    "エ": (False, True, "B10日{room}"),
    "オ": (False, False, "B10日"),
}
N, V = Array(["name", "day"]), Array(["B", "10日"])
TESTS = ["{name}様，{day}は{room}です。", "", "abc", "{x}", "{name}{name}", "{}a{day}"]
MAIN = "{name}様，{day}は{room}です。"
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    fits = all(fill(t, N, V, a, b) == spec(t, N, V) for t in TESTS)
    got = fill(MAIN, N, V, a, b)
    ok = fits and got == c
    notes[mark] = f"戻り値 {got!r}（仕様どおり {spec(MAIN, N, V)!r}），全テストで仕様どおり {fits}，選択肢 c {c!r}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
