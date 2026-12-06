# 自分の答えと key の正解を照合し，一致したかどうかだけを表示する（key の中身は表示しない）
import json, sys, os
here = os.path.dirname(os.path.abspath(__file__))
keydir = os.path.join(here, "..", "..", "key")
ans = json.load(open(os.path.join(here, "answers.json")))
rows = []
for a in ans:
    k = json.load(open(os.path.join(keydir, a["id"] + ".json")))["answer"]
    ok = sorted(k) == sorted(a["answer"])
    rows.append((a["id"], ok, a["confidence"], a["concerns"]))
lines = ["# 検証の照合：saa-sns-0022〜0028", "", f"- 問題：{len(rows)} 問／一致：{sum(r[1] for r in rows)} 問", "", "| ID | 結果 | 自信 | 指摘 |", "| --- | --- | --- | --- |"]
for i, ok, c, con in rows:
    res = "合格" if ok and not con and c != "low" else ("不一致" if not ok else "要確認")
    lines.append(f"| {i} | {res} | {c} | {'；'.join(con) or '-'} |")
open(os.path.join(here, "report.md"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
