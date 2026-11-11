"""
================================================================
compare.py：検証役の解答と正解を照合する（docs/spec/06-question-pool.md 4章）
================================================================
使い方（リポジトリの直下で）：
    uv run --project tools/verify tools/verify/compare.py content/verify/<バッチ名>
    uv run --project tools/verify tools/verify/compare.py content/verify/<バッチ名> --set-status

■ 何をするか
  検証役（正解を見ずに問題を解いた Claude Code）が書いた次のファイルを読み、正解ファイルと照合します。
    content/verify/<バッチ名>/answers.json   … 問題ごとの解答・自信・あいまいな点
    content/verify/<バッチ名>/py/<問題ID>.py … 問題を Python で解いたプログラム（全問に必須）

■ なぜ「プログラムを実行した結果」で判定するのか
  answers.json の解答は、検証役の「自己申告」です。読み間違いや書き間違いがあっても気づけません。
  そこで、このスクリプトが py/<問題ID>.py を実際に実行し、最後に出力される
    VERIFY_RESULT:{"correct_options": [...], "details": {...}}
  （tools/verify/pseudo.py の report() が出す）を読んで、次をすべて確かめます。
    1. 実行が正常に終わる（10秒以内、終了コード 0）
    2. 条件を満たした選択肢が「ちょうど1つ」で、それが正解と一致する
       → 誤りの選択肢が、実行して本当に誤りになったことも確かめられる
    3. 解答群のすべての選択肢について、details に結果が書かれている（誤りの選択肢も試したこと）
    4. 擬似言語のプログラムに配列があるときは、pseudo.py の Array / Array2D を使っている
       （Python の list のまま 0 から数えると、要素番号が1つずれるため）
    5. answers.json の解答が正解と一致し、confidence が high、あいまいな点・誤字の指摘がない

■ 正解ファイル（content/questions/key/）を読むのは、このスクリプトだけです
  検証役は正解ファイルを開かず、照合をこのスクリプトに任せます（検証の意味がなくなるため）。

■ 結果
  report.md（人が読む表）と result.json（機械用）を、同じフォルダに書きます。
  --set-status を付けると、すべての条件を満たした問題の status を "verified" にします
  （すでに reviewed / published の問題は変えません）。条件を満たさなかった問題の status は変えず、
  report.md の「要確認」に載せます。
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]  # リポジトリの直下
QUESTIONS = ROOT / "content" / "questions"
TOOLS = Path(__file__).resolve().parent  # pseudo.py がある場所

CHOICES = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ"]
MARKER = "VERIFY_RESULT:"
TIMEOUT_SEC = 10


def load_json(path: Path):
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def has_array(body: dict) -> bool:
    """擬似言語のプログラム（code のブロック）に配列が出てくるか"""
    for b in body.get("blocks", []):
        if b.get("t") == "code" and ("配列" in b.get("text", "") or re.search(r"\w\[", b.get("text", ""))):
            return True
    return False


def run_python(py: Path) -> dict:
    """
    検証役の Python を実行し、VERIFY_RESULT の行を読む。

    PYTHONPATH に tools/verify を入れるのは、プログラムから `from pseudo import Array` で読めるようにするため。
    -I（隔離モード）は使わない（PYTHONPATH が効かなくなるため）。代わりに、実行する場所を py のフォルダにする。
    """
    env = {**os.environ, "PYTHONPATH": str(TOOLS), "PYTHONIOENCODING": "utf-8"}
    try:
        p = subprocess.run(
            [sys.executable, str(py)],
            cwd=py.parent,
            env=env,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SEC,
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": f"{TIMEOUT_SEC}秒で終わらなかった"}
    if p.returncode != 0:
        last = (p.stderr.strip().splitlines() or ["(エラーの出力なし)"])[-1]
        return {"ok": False, "error": f"終了コード {p.returncode}：{last}"}
    lines = [l for l in p.stdout.splitlines() if l.startswith(MARKER)]
    if len(lines) != 1:
        return {"ok": False, "error": f"VERIFY_RESULT の行が {len(lines)} 行（1行だけ出す決まり）"}
    try:
        data = json.loads(lines[0][len(MARKER):])
    except json.JSONDecodeError as e:
        return {"ok": False, "error": f"VERIFY_RESULT が JSON として読めない：{e}"}
    return {"ok": True, **data}


def check_question(qid: str, entry: dict | None, batch_dir: Path) -> dict:
    """1問分を照合し、問題点（problems）の一覧を返す。problems が空なら合格"""
    body = load_json(QUESTIONS / "body" / f"{qid}.json")
    key = load_json(QUESTIONS / "key" / f"{qid}.json")
    options = CHOICES[: body["optionCount"]]
    problems: list[str] = []
    result = {"id": qid, "key": key["answer"], "answer": None, "run": None}

    # --- answers.json（自己申告）---
    if entry is None:
        problems.append("answers.json にこの問題がない")
    else:
        result["answer"] = entry.get("answer")
        if entry.get("answer") != key["answer"]:
            problems.append(f"解答が一致しない（検証役 {entry.get('answer')} / 正解 {key['answer']}）")
        if entry.get("confidence") != "high":
            problems.append(f"confidence が {entry.get('confidence')}")
        if entry.get("method") != "python":
            problems.append(f"method が {entry.get('method')}（python で確かめる決まり）")
        if entry.get("ambiguities"):
            problems.append("あいまいな点の指摘：" + " / ".join(entry["ambiguities"]))
        if entry.get("typos"):
            problems.append("誤字の指摘：" + " / ".join(entry["typos"]))

    # --- Python の実行（全問に必須）---
    py = batch_dir / "py" / f"{qid}.py"
    if not py.exists():
        problems.append("py/ にプログラムがない（全問 Python で確かめる決まり）")
    else:
        source = py.read_text(encoding="utf-8")
        if has_array(body) and not re.search(r"\bfrom pseudo import\b.*\bArray", source):
            problems.append("配列があるのに pseudo.py の Array / Array2D を使っていない")
        run = run_python(py)
        result["run"] = run
        if not run["ok"]:
            problems.append("実行に失敗：" + run["error"])
        else:
            correct = run.get("correct_options", [])
            if correct != [key["answer"]]:
                problems.append(f"実行の結果、条件を満たした選択肢が {correct}（正解 {key['answer']} だけになるはず）")
            missing = [o for o in options if o not in (run.get("details") or {})]
            if missing:
                problems.append("試していない選択肢がある：" + "、".join(missing))

    # --- トレース表（作成役の Python）---
    trace_problem = check_trace(qid, key)
    if trace_problem:
        problems.append(trace_problem)

    result["problems"] = problems
    return result


def check_trace(qid: str, key: dict) -> str | None:
    """
    トレース表（key の traceTable）が、作成役の Python（content/questions/work/<問題ID>.py）の出力と一致するかを確かめる。

    トレース表は正解・解説のファイル（key）に置く決まり（shared/types/question.ts の QuestionKey.traceTable）。
    （2026-11-11 まで、ここは問題本文〈body〉の中を探していて、トレース表を一度も確かめていなかった。）
    作成役の Python は、トレース表の1行を、1行ずつ JSON の配列（文字列の配列）で print する決まり。
    [ で始まらない行（途中の説明など）は読み飛ばす。

    @returns 問題があればその説明、なければ None（トレース表のない問題も None）
    """
    trace = key.get("traceTable")
    if trace is None:
        return None
    work = QUESTIONS / "work" / f"{qid}.py"
    if not work.exists():
        return "トレース表があるのに、作成役の work/ の Python がない"
    env = {**os.environ, "PYTHONPATH": str(TOOLS)}
    try:
        p = subprocess.run([sys.executable, str(work)], env=env, capture_output=True, text=True, timeout=TIMEOUT_SEC)
    except subprocess.TimeoutExpired:
        return f"作成役の Python が {TIMEOUT_SEC} 秒で終わらない"
    if p.returncode != 0:
        return "作成役の Python の実行に失敗：" + p.stderr.strip()[-300:]
    rows = [json.loads(l) for l in p.stdout.splitlines() if l.strip().startswith("[")]
    if rows != trace.get("rows"):
        return f"作成役の Python の出力とトレース表が一致しない（出力 {len(rows)} 行、表 {len(trace.get('rows', []))} 行）"
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description="検証役の解答と正解を照合する")
    ap.add_argument("batch_dir", type=Path, help="content/verify/<バッチ名>")
    ap.add_argument("--set-status", action="store_true", help="合格した問題の status を verified にする")
    args = ap.parse_args()

    batch_dir: Path = args.batch_dir if args.batch_dir.is_absolute() else ROOT / args.batch_dir
    batch_name = batch_dir.name
    # バッチファイルの問題IDの一覧は、決まり（scripts/lib/batch.ts）では "questionIds"。
    # 既存135問の再検証のバッチ（legacy-*）は "ids" で書いたので、両方を読めるようにする
    batch = load_json(QUESTIONS / "batches" / f"{batch_name}.json")
    ids: list[str] = batch.get("questionIds") or batch["ids"]
    answers_path = batch_dir / "answers.json"
    answers = {a["id"]: a for a in load_json(answers_path)} if answers_path.exists() else {}

    results = [check_question(qid, answers.get(qid), batch_dir) for qid in ids]
    passed = [r for r in results if not r["problems"]]
    failed = [r for r in results if r["problems"]]

    # --- 書き出し ---
    (batch_dir / "result.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    lines = [
        f"# 照合の結果：{batch_name}",
        "",
        f"- 問題数：{len(results)}　合格：{len(passed)}　要確認：{len(failed)}",
        "",
        "| 問題ID | 正解 | 検証役 | 実行で正しかった選択肢 | 判定 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for r in results:
        run = r["run"] or {}
        shown = "、".join(run.get("correct_options", [])) if run.get("ok") else "（実行失敗）"
        lines.append(f"| {r['id']} | {r['key']} | {r['answer'] or '—'} | {shown} | {'合格' if not r['problems'] else '要確認'} |")
    if failed:
        lines += ["", "## 要確認の問題", ""]
        for r in failed:
            lines.append(f"### {r['id']}")
            lines += [f"- {p}" for p in r["problems"]]
            lines.append("")
    (batch_dir / "report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    if args.set_status:
        for r in passed:
            path = QUESTIONS / "body" / f"{r['id']}.json"
            body = load_json(path)
            if body.get("status") in ("reviewed", "published"):
                continue
            body["status"] = "verified"
            path.write_text(json.dumps(body, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"{batch_name}: 合格 {len(passed)} / {len(results)}（要確認 {len(failed)}）。{batch_dir / 'report.md'}")
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
