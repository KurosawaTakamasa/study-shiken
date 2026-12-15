/*
  Python 3 実践試験の実行の照合（python-run.ts）の単体テスト。
  Python を本当に動かす部分（scripts/run-python.ts）は使わず、実行の結果を手で作って、照合の決まりだけを確かめます。
*/
import { describe, expect, it } from "vitest";

import { errorNameOf, isRunnable, judgeRun } from "./python-run";

const ok = (stdout: string) => ({ stdout, stderr: "", status: 0 });
const fail = (last: string) => ({ stdout: "", stderr: `Traceback (most recent call last):\n  File "<stdin>", line 1, in <module>\n${last}\n`, status: 1 });

describe("judgeRun：期待と実行の結果を比べる", () => {
  it("出力が同じなら合う（最後の改行は比べない）", () => {
    expect(judgeRun({ code: "print(1)", stdout: "1" }, ok("1\n"))).toBeNull();
    expect(judgeRun({ code: "print(1)", stdout: "1\n" }, ok("1\n"))).toBeNull();
  });

  it("出力が違えば、期待と実際を出す（途中のスペース1つも違いとみなす）", () => {
    expect(judgeRun({ code: "", stdout: "[1, 2]" }, ok("[1,2]\n"))).toContain("出力が違います");
  });

  it("例外の名前で止まれば合う。モジュール名つきの名前の、最後の部分だけを書いてもよい", () => {
    expect(judgeRun({ code: "", error: "TypeError" }, fail("TypeError: unsupported operand"))).toBeNull();
    expect(judgeRun({ code: "", error: "JSONDecodeError" }, fail("json.decoder.JSONDecodeError: Expecting value"))).toBeNull();
    expect(judgeRun({ code: "", error: "StopIteration" }, fail("StopIteration"))).toBeNull();
  });

  it("別の例外・正常に終わった・出力のはずが例外、はどれも合わない", () => {
    expect(judgeRun({ code: "", error: "TypeError" }, fail("ValueError: x"))).toContain("ValueError");
    expect(judgeRun({ code: "", error: "TypeError" }, ok("1\n"))).toContain("正常に終わりました");
    expect(judgeRun({ code: "", stdout: "1" }, fail("NameError: x"))).toContain("例外で止まりました");
  });

  it("時間切れは合わない", () => {
    expect(judgeRun({ code: "", stdout: "" }, { stdout: "", stderr: "", status: null })).toContain("時間内");
  });
});

describe("errorNameOf・isRunnable", () => {
  it("トレースバックの最後の行から、例外の名前を読む", () => {
    expect(errorNameOf(fail("KeyError: 'a'").stderr)).toBe("KeyError");
    expect(errorNameOf("")).toBeNull();
    // 補足（ノート）の行が後ろに続いても、例外の行を読む
    const noted = `${fail("TypeError: Object of type date is not JSON serializable").stderr}when serializing dict item 'day'\n`;
    expect(errorNameOf(noted)).toBe("TypeError");
    // 構文エラーは、^ の字下げした行のあとに名前が出る
    expect(errorNameOf('  File "<stdin>", line 1\n    x =\n       ^\nSyntaxError: invalid syntax\n')).toBe("SyntaxError");
    // 説明が複数行で、2行めが字下げされていても、例外の行を読む（mock の AssertionError）
    const multi = `${fail("AssertionError: expected call not found.").stderr}Expected: f(1)\n  Actual: f(2)\n`;
    expect(errorNameOf(multi)).toBe("AssertionError");
    // 例外が続けて起きたとき（During handling …）は、最後のトレースバックの例外を読む
    const chained = `${fail("KeyError: 'a'").stderr}\nDuring handling of the above exception, another exception occurred:\n\n${fail("ValueError: x").stderr}`;
    expect(errorNameOf(chained)).toBe("ValueError");
  });

  it("ネット・ほかのプログラムを使うコードは動かさない。ふつうのコードは動かす", () => {
    expect(isRunnable("import urllib.request\nurllib.request.urlopen('https://example.com')")).toContain("urllib.request");
    expect(isRunnable("import subprocess")).toContain("subprocess");
    expect(isRunnable("import json\nprint(json.dumps([1]))")).toBeNull();
    expect(isRunnable("from urllib.parse import urlparse")).toBeNull();
  });
});
