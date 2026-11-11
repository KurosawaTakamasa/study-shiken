# alg-0041（エラトステネスのふるい）のトレース表を作る確かめのプログラム。
# 解説と同じ n ＝ 30 で、空欄に正解エ（a：i × i、b：j + i）を入れて primes を動かし、
# isP[i] が true の i ごとに「i × i と、false にした j の並び」を1行の JSON の配列で print する。
# i が 7 以降は i × i が 30 を超えて何も取り除かないので、7 の行までを載せる。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def primes(n: int) -> Array:
    isP = Array.of_length(n, True)
    result = Array([])
    isP[1] = False
    for i in range(2, n + 1):
        if isP[i] == True:
            removed = []
            j = i * i  # 空欄 a
            while j <= n:
                isP[j] = False
                removed.append(j)
                j = j + i  # 空欄 b
            if i <= 7:
                print(json.dumps([str(i), str(i * i), ", ".join(map(str, removed)) or "なし"], ensure_ascii=False))
    for i in range(1, n + 1):
        if isP[i] == True:
            result.append(i)
    return result


assert primes(30) == [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
