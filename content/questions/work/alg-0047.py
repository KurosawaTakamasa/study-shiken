import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

def extract(s):
    t=0
    for c in s:
        if c.isdigit(): t=t*10+int(c)
    return t
v=extract("x7y08z5")
s="x7y08z5"; digits=[c for c in s if c.isdigit()]
assert len(digits)>=1 and digits[0]!="0"  # 書き足した前提を満たす
ch={"ア":20,"イ":785,"ウ":5807,"エ":7085}
report([k for k,x in ch.items() if x==v],{"戻り値":v})
