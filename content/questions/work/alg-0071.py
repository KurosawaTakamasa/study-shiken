import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

def f(n):
    c=0
    while n!=0: n&=n-1; c+=1
    return c
props={"1 の個数":lambda n:bin(n).count("1"),"最も上位にある 1 の位置":lambda n:n.bit_length(),
       "0 の個数":lambda n:bin(n)[2:].count("0"),"桁数":lambda n:n.bit_length()}
ch={"ア":(3,"1 の個数"),"イ":(3,"最も上位にある 1 の位置"),"ウ":(4,"0 の個数"),"エ":(7,"桁数")}
ok=[];det={}
for sym,(a,b) in ch.items():
    good=f(88)==a and all(f(n)==props[b](n) for n in range(1,2000))  # n は正の整数
    det[sym]=f"f(88)={f(88)}, 性質の一致={all(f(n)==props[b](n) for n in range(1,2000))}"
    if good: ok.append(sym)
report(ok,det)
