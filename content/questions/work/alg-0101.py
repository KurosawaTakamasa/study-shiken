import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

import random
def tally(words,init):
    keys=Array(); counts=Array()
    for i in range(1,words.length+1):
        k=keys.to_list().index(words[i])+1 if words[i] in keys.to_list() else 0
        if k==0: keys.append(words[i]); counts.append(init)
        else: counts[k]=counts[k]+1
    return keys,counts
def meets(words,init):  # 本文で書き足した条件：counts[k] は keys[k] の出現回数と等しい
    keys,counts=tally(Array(words),init)
    return all(counts[k]==words.count(keys[k]) for k in range(1,keys.length+1))
ex=["red","blue","red","green","blue","red"]
ch={"ア":(0,[2,1,0]),"イ":(0,[3,2,1]),"ウ":(1,[1,1,1]),"エ":(1,[3,2,1])}
random.seed(2); ok=[];det={}
for sym,(a,b) in ch.items():
    _,c=tally(Array(ex),a)
    cond=all(meets([random.choice("abc") for _ in range(random.randint(0,8))],a) for _ in range(500)) and meets(ex,a)
    det[sym]=f"counts={c.to_list()}, 条件を満たす={cond}"
    if c.to_list()==b and cond: ok.append(sym)
report(ok,det)
