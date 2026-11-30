# alg-0260：スタックでパスを整理する simplify
from pseudo import Array, report


def simplify(names, a, b):
    st = Array()
    for k in range(1, names.length + 1):
        name = names[k]
        if name == "..":
            if a(st):
                st.remove_last()
        elif b(name):
            st.append(name)
    if st.length == 0:
        return "/"
    result = ""
    for k in range(1, st.length + 1):
        result = result + "/" + st[k]
    return result


def ref(path):
    """自分で書いた正しい整理（比較用）"""
    st = []
    for nm in path.split("/"):
        if nm == "..":
            if st:
                st.pop()
        elif nm not in (".", ""):
            st.append(nm)
    return "/" + "/".join(st)


A0 = lambda st: st.length > 0
A1 = lambda st: st.length > 1
B1 = lambda nm: nm != "."
B2 = lambda nm: nm != "." and nm != ""
B3 = lambda nm: nm != "." or nm != ""
OPTIONS = {"ア": (A0, B1), "イ": (A0, B2), "ウ": (A0, B3), "エ": (A1, B1), "オ": (A1, B2), "カ": (A1, B3)}
PATHS = ["/data/../../img/.//2026/11/..", "/", "/a", "/..", "/a/..", "//a//b/", "/a/./b/../../c", "/x/y/../.."]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [simplify(Array(p.split("/")), a, b) for p in PATHS]
        exp = [ref(p) for p in PATHS]
        ok = got == exp and got[0] == "/img/2026"
        notes[mark] = f"例→{got[0]}、全体 {got}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
