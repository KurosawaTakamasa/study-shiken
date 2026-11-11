"""
================================================================
check_trace.py：トレース表だけを、全問（または指定した問題）について確かめる
================================================================
使い方（リポジトリの直下で）：
    uv run --project tools/verify tools/verify/check_trace.py              … トレース表のある全問
    uv run --project tools/verify tools/verify/check_trace.py alg-0001 alg-0002

■ なぜ compare.py とは別にあるのか
  compare.py は「検証役が解いた結果」と「正解」を照合する道具で、バッチごとに検証のやり直しを伴います。
  すでに検証とレビューを終えた問題（既存の135問）に、あとからトレース表を足したとき（M8）は、
  正解を解き直す必要はなく、「トレース表が作成役の Python の出力と一致するか」だけを確かめれば足ります。
  そのための道具です。確かめ方そのものは compare.py の check_trace と同じものを使います。

■ 結果
  一致しない問題があれば一覧を出し、終了コード 1 で終わります（全部一致なら 0）。
"""

from __future__ import annotations

import sys

from compare import QUESTIONS, check_trace, load_json


def main(argv: list[str]) -> int:
    if argv:
        ids = argv
    else:
        ids = sorted(p.stem for p in (QUESTIONS / "key").glob("*.json"))
    checked, failed = 0, []
    for qid in ids:
        key = load_json(QUESTIONS / "key" / f"{qid}.json")
        if key.get("traceTable") is None:
            continue
        checked += 1
        problem = check_trace(qid, key)
        if problem:
            failed.append((qid, problem))
    print(f"トレース表のある問題：{checked} 問、一致しない問題：{len(failed)} 問")
    for qid, problem in failed:
        print(f"  - {qid}：{problem}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
