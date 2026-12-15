/*
  ================================================================
  Python 3 実践試験：コードの実行の照合で使う、純粋な関数（実行そのものは scripts/run-python.ts）
  ================================================================
  問題の key の run（packages/cert-core/src/types.ts の PythonRun）には、
    「このコードを動かすと、この出力になる（または、この例外で止まる）」
  という、作る担当の主張が書いてあります。scripts/run-python.ts が Python 3.14 で本当に動かし、
  ここの judgeRun で主張と結果が合っているかを決めます（docs/spec/22-python-jissen.md 3-5）。

  ■ なぜ機械で動かすのか
    コードの出力を選ぶ問題は、人が頭の中で動かすと、まちがえることがあります（スペース1つ・改行1つ・順番）。
    本当に動かせば、出力についての誤りは確実に見つかります。他の試験にはない、Python の試験ならではの確かめ方です。

  ■ 動かす前に止めるもの（isRunnable）
    run のコードは自作のものだけですが、まちがってネットにつないだり、ほかのプログラムを起動したりしないよう、
    そうしたモジュールを使うコードは動かさずに止めます。ネットを使う問題（urllib.request など）は run を書かず、
    noRun に理由を書いて、公式ドキュメントだけで確かめます。
*/

import type { PythonRun } from "@study-shiken/cert-core/types";

/**
 * 動かさないモジュール（ネットにつなぐ・ほかのプログラムを起動する）。
 * 単語の区切り（\b）で探すので、文字列の中に書いただけでも止まる。安全のほうに倒す（止まったら noRun にする）。
 * ファイルを消す関数（shutil.rmtree など）は 11章の出題範囲なので止めない。そのかわり、実行は毎回
 * 新しい一時フォルダの中で行い、コードには相対パス（一時フォルダの中）だけを書く決まりにする（スキルの Python の節）。
 */
const BLOCKED = /\b(socket|urllib\.request|urlopen|http\.client|http\.server|ftplib|smtplib|subprocess|multiprocessing|ctypes|os\.system|os\.exec\w*|os\.spawn\w*|os\.popen|webbrowser)\b/;

/**
 * 動かしてよいコードかを確かめる。
 *
 * @param code 実行するコード
 * @returns 動かしてよければ null、だめならその理由
 */
export function isRunnable(code: string): string | null {
  const m = BLOCKED.exec(code);
  return m ? `「${m[1]}」を使うコードは動かしません（ネット・ほかのプログラム。noRun に理由を書いて，公式ドキュメントで確かめる）` : null;
}

/** 実行の結果（scripts/run-python.ts が spawnSync の結果から作る） */
export type RunResult = {
  /** 標準出力 */
  stdout: string;
  /** 標準エラー出力（例外で止まったときは、最後の行が「TypeError: …」の形） */
  stderr: string;
  /** 終了コード（0 は正常。null は時間切れなどで止められたとき） */
  status: number | null;
};

/**
 * 止まったときの例外の名前を、標準エラー出力から読む。
 * Python は例外で止まると、トレースバック（どこで止まったかの記録。字下げした行が続く）のすぐ後に「名前: 説明」を出す。
 * ふつうはそれが最後の行だが、例外に補足（ノート。3.11 から）が付くと、その後ろに補足の行が続く
 * （例：Python 3.14 の json.dumps の TypeError の後ろの「when serializing dict item 'day'」。2026-12-15 に分かった）。
 * また、説明が複数行で、2行め以降が字下げされることもある
 * （例：mock の assert_called_once_with の AssertionError の「  Actual: …」。2026-12-15 に分かった）。
 * そこで「最後の『  File "…"』の行（トレースバックの最後の場所）のあと、字下げした行（コードと ^）を飛ばした最初の行」を
 * 例外の行として読む。File の行がないときは、最初の字下げしていない行を読む。
 *
 * @param stderr 標準エラー出力
 * @returns 例外の名前（json.decoder.JSONDecodeError のようにモジュール名つきのこともある）。読めなければ null
 */
export function errorNameOf(stderr: string): string | null {
  const lines = stderr.trimEnd().split("\n");
  const lastFile = lines.findLastIndex((l) => /^\s+File "/.test(l));
  const line = lines.slice(lastFile + 1).find((l) => !/^\s/.test(l)) ?? "";
  const m = /^([A-Za-z_][\w.]*)(:|$)/.exec(line);
  return m ? m[1] : null;
}

/**
 * 作る担当の主張（run）と、実行の結果が合っているかを決める。
 *   - stdout を書いたとき … 正常に終わり、出力が同じ（最後の改行だけは比べない。print は最後に改行を付けるため）
 *   - error を書いたとき  … その例外で止まる（"JSONDecodeError" は "json.decoder.JSONDecodeError" とも合うとみなす）
 *
 * @param run 作る担当が書いた、期待する結果
 * @param result 実行の結果
 * @returns 合っていれば null、違えばその説明
 */
export function judgeRun(run: PythonRun, result: RunResult): string | null {
  if (result.status === null) return "時間内に終わりませんでした（止めました）";
  if (run.stdout !== undefined) {
    if (result.status !== 0) return `正常に終わるはずが，例外で止まりました：${result.stderr.trimEnd().split("\n").at(-1) ?? ""}`;
    const got = result.stdout.replace(/\n+$/, "");
    const want = run.stdout.replace(/\n+$/, "");
    return got === want ? null : `出力が違います\n  期待：${JSON.stringify(want)}\n  実際：${JSON.stringify(got)}`;
  }
  if (run.error !== undefined) {
    if (result.status === 0) return `${run.error} で止まるはずが，正常に終わりました（出力：${JSON.stringify(result.stdout.trimEnd())}）`;
    const name = errorNameOf(result.stderr);
    const ok = name === run.error || (name !== null && name.endsWith(`.${run.error}`));
    return ok ? null : `${run.error} で止まるはずが，${name ?? "別の理由"} で止まりました`;
  }
  return "stdout か error のどちらかを書いてください";
}
