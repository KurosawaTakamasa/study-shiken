# sec-0054：図1の区画のつながりを書き写し、作業の区画までの経路に含まれる区画だけを求めて選択肢と比べる。
from collections import deque
from pseudo import report

# 〔区画の構成〕建物の入口→区画1、区画1→区画2・区画4、区画2→区画3
EDGES = {"入口": ["区画1"], "区画1": ["区画2", "区画4"], "区画2": ["区画3"], "区画3": [], "区画4": []}


def path_to(goal):
    q, prev = deque(["入口"]), {"入口": None}
    while q:
        v = q.popleft()
        for w in EDGES[v]:
            if w not in prev:
                prev[w] = v
                q.append(w)
    out, v = [], goal
    while v != "入口":
        out.append(v)
        v = prev[v]
    return sorted(out)


need = (path_to("区画3"), path_to("区画4"))  # 作業者X（区画3）、作業者Y（区画4）
OPTIONS = {
    "ア": (["区画3"], ["区画4"]),
    "イ": (["区画1", "区画2", "区画3"], ["区画1", "区画4"]),
    "ウ": (["区画1", "区画2", "区画3", "区画4"], ["区画1", "区画2", "区画3", "区画4"]),
    "エ": (["区画1", "区画2", "区画3"], ["区画1", "区画2", "区画4"]),
    "オ": (["区画2", "区画3"], ["区画1", "区画4"]),
}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    x_ok, y_ok = exp[0] == need[0], exp[1] == need[1]
    notes[mark] = f"必要な区画 X {need[0]}・Y {need[1]}／選択肢 X {exp[0]}・Y {exp[1]}" + (
        "（一致）" if x_ok and y_ok else "（" + ("X " if not x_ok else "") + ("Y " if not y_ok else "") + "が不足または余分）")
    if x_ok and y_ok:
        correct.append(mark)
report(correct, notes)
