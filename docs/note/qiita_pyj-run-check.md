# Qiita 記事：Python 3 実践試験の模擬問題 165問のコードを、Python 3.14 で全部動かして答え合わせした

- 作成日：2026-12-16
- 状態：Qiita の下書きに保存（2026-12-16。https://qiita.com/drafts/4e49c51aabff7c261c8a/edit 。タグ5つ入力済み。本文は文字数・行数・ハッシュがこのファイルと一致。公開は開発者）
- 確かめたこと：記事の例（sorted と set.sort、json.dumps の補足の行、mock の AssertionError）を Python 3.14 で動かし、記事の出力と同じになった
- 出す先：Qiita
- 書き手の表示：肩書き「専門学校の教員（個人開発）」だけ（名前は出さない）
- 材料：packages/cert-content/scripts/run-python.ts、packages/cert-content/src/python-run.ts、2026-12-16 の content:run の結果（243個・noRun 14問・すべて合った）、コミット 94d17a5c（例外の名前の読み方を直した2件）
- 注意：本番の試験の問題は使っていない（自作の問題だけ）。協会・PSF と関係がないことを書く（docs/research/python-jissen/trademark-terms.md）。例のコードは記事のための作り例で、サイトの問題そのものではない
- タグ：Python, Python3, 資格, TypeScript, テスト

---

## 本文

# Python 3 実践試験の模擬問題 165問のコードを、Python 3.14 で全部動かして答え合わせした

Python 3 エンジニア認定実践試験（以下、実践試験）の無料の模擬問題サイトを作りました。
専門学校で情報処理の試験を教えている立場で、個人で作っているものです。

- サイト：[Python 3 実践試験 模試](https://python-jissen.study-shiken.com)

実践試験には「このコードを動かすと何が出力されるか」を選ぶ問題がよく出ます。
模擬問題を作る側にとって、ここがいちばんこわいところです。
人が頭の中で動かすと、空白1つ・改行1つ・順番1つで答えがずれるからです。

そこで、問題に出てくるコードを **Python 3.14 で本当に全部動かして**、作った人の答えと照らし合わせるしくみを作りました。

**先に結果**

| 数 | 中身 |
| --- | --- |
| 165問 | いま公開している問題 |
| 243個 | 動かしたコード（正解の選択肢だけでなく、まちがいの選択肢も動かす） |
| 14問 | 動かさなかった問題（ネットにつなぐものなど。公式ドキュメントで確かめた） |
| 0個 | 答えが合わなかったコード |

答えのずれは見つかりませんでした。
そのかわり、**照らし合わせる道具の側のまちがい** が2つ見つかりました。
後半で書きます。

## 1. 問題に「動かすとこうなる」を書いておく

問題の答えのファイル（JSON）に、`run` という欄を作りました。
「このコードを動かすと、この出力になる」か「この例外で止まる」かを書きます。

例（記事のための作り例です）：

```json
{
  "run": [
    { "label": "A", "code": "print(sorted({3, 1, 2}))", "stdout": "[1, 2, 3]" },
    { "label": "B", "code": "print({3, 1, 2}.sort())", "error": "AttributeError" }
  ]
}
```

ポイントは、**まちがいの選択肢も動かす** ことです。
解説に「B は AttributeError になる」と書いたら、本当にそうなるかを確かめます。
解説のまちがいは、正解のまちがいと同じくらい学ぶ人をこまらせるからです。

## 2. 動かす（TypeScript から Python を起動する）

サイトは TypeScript（Next.js）で作っているので、照合の道具も TypeScript で書きました。
Node.js の `spawnSync` で Python を起動します。

```ts
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

function runOnce(python: string, code: string) {
  // 毎回、空の一時フォルダの中で動かす（ファイルを作る問題があっても、まわりを汚さない）
  const dir = mkdtempSync(path.join(tmpdir(), "pyj-run-"));
  try {
    const r = spawnSync(python, ["-I", "-X", "utf8", "-"], {
      input: code, // コードは標準入力で渡す（ファイルに書かない）
      cwd: dir,
      encoding: "utf8",
      timeout: 10_000, // 10秒で止める
      env: { PATH: "/usr/bin:/bin", HOME: dir, TZ: "UTC", LANG: "C.UTF-8", PYTHONHASHSEED: "0", PYTHONIOENCODING: "utf-8" },
    });
    return { stdout: r.stdout ?? "", stderr: r.stderr ?? "", status: r.error ? null : r.status };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
```

気をつけたことは次のとおりです。

| 設定 | ねらい |
| --- | --- |
| `-I` | まわりの設定や、今いるフォルダの `.py` を読まない |
| `-X utf8` | 文字コードを UTF-8 に決める（日本語の出力がある） |
| 空の一時フォルダ | ファイルを作る・消す問題があっても、リポジトリに残らない |
| `TZ`・`LANG`・`PYTHONHASHSEED` を決める | 動かすたびに変わる出力を、答えにしてしまわない |
| 10秒の上限 | うっかり止まらないコードを書いても、待ち続けない |

Python の本体は [uv](https://docs.astral.sh/uv/) で入れ、`uv python find 3.14` で場所を見つけています。
試験の主教材の改訂版に合わせて、3.14 にしました。

### ネットやほかのプログラムを使うコードは動かさない

`urllib.request` や `subprocess` を使うコードは、動かす前に止めます。
単語を探すだけの、わざと「止めすぎる」作りです。

```ts
const BLOCKED = /\b(socket|urllib\.request|urlopen|http\.client|http\.server|ftplib|smtplib|subprocess|multiprocessing|ctypes|os\.system|os\.exec\w*|os\.spawn\w*|os\.popen|webbrowser)\b/;
```

止まった問題は `noRun` にして理由を書き、公式ドキュメントで確かめます。
いまは14問がこれです。

## 3. 照らし合わせる

決まりは2つだけです。

- `stdout` を書いたとき：正常に終わり、出力が同じ（最後の改行だけは比べない。`print` が付けるため）
- `error` を書いたとき：その例外で止まる

例外の名前は、標準エラー出力の最後の行（`TypeError: ...`）から読めばよい。
はじめはそう思っていました。

## 4. 見つかったのは、道具のまちがいだった

全部動かしてみると、合わないものが出ました。
調べると、問題の答えではなく、**例外の名前の読み方** がまちがっていました。

### その1：例外に「補足」が付くと、最後の行ではなくなる

Python 3.11 から、例外に補足（note）を付けられるようになりました。
3.14 の `json.dumps` は、変換できない値に出会うと、例外の後ろにこんな行を足します。

```text
TypeError: Object of type date is not JSON serializable
when serializing dict item 'day'
```

最後の行だけを読むと、例外の名前が取れません。

### その2：説明が何行にもなることがある

`unittest.mock` の `assert_called_once_with` が失敗すると、`AssertionError` の説明が何行も続きます。
2行めからは字下げされます。

```text
AssertionError: expected call not found.
Expected: mock(1)
  Actual: mock(2)
```

### 直し方

「最後の `File "..."` の行（どこで止まったかの記録の最後）より後ろで、字下げしていない最初の行」を、例外の行として読むようにしました。

```ts
export function errorNameOf(stderr: string): string | null {
  const lines = stderr.trimEnd().split("\n");
  const lastFile = lines.findLastIndex((l) => /^\s+File "/.test(l));
  const line = lines.slice(lastFile + 1).find((l) => !/^\s/.test(l)) ?? "";
  const m = /^([A-Za-z_][\w.]*)(:|$)/.exec(line);
  return m ? m[1] : null;
}
```

`json.decoder.JSONDecodeError` のように、モジュール名が付いて出る例外もあります。
答えに `JSONDecodeError` と書いたときも合うとみなしています。

## 5. やってみて

- 頭の中で動かす確認は、何人でやっても「たぶん合っている」で終わります。動かせば「合っている」と言えます。
- まちがいの選択肢も動かすと、解説の「〜になる」が全部確かめられます。
- 3.14 の新しい動き（例外の補足など）に、照合の道具が先にぶつかりました。試験の勉強にもなりました。

問題は [Python 3 実践試験 模試](https://python-jissen.study-shiken.com) で解けます。
登録しなくても使えます。

---

このサイトは、一般社団法人Pythonエンジニア育成推進協会・Python Software Foundation とは関係のない、個人の非公式な演習サイトです。
問題は自作で、本番の試験の問題は使っていません。
「Python」は Python Software Foundation の商標です。
