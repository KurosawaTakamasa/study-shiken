/*
  文を「ふつう／太字／コード」に分ける splitInline（explanation.ts。2026-12-15 の PY-4）の単体テスト。
    - Python の ** を含むコード（`**kw`）を太字の印にしない
    - 太字の中のコード・閉じていない印
    - バッククォートのない文では、今までの splitBold と同じ切り方になる（ほかの試験の見た目が変わらない）。
      API に同梱した全部の試験の解説の文で確かめる。
*/
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { PoolFile } from "./build-files";
import { EXAM_IDS } from "./exam-spec";
import { splitBold, splitInline, type CertExplBlock, type InlinePart } from "./explanation";

/** 切れを短い文字にする（読みやすく比べるため）：太字は **…**、コードは `…`、太字のコードは **`…`** */
const show = (parts: InlinePart[]) =>
  parts.map((p) => (p.code ? (p.bold ? `**\`${p.text}\`**` : `\`${p.text}\``) : p.bold ? `**${p.text}**` : p.text)).join("|");

describe("splitInline", () => {
  it("コードの中の ** は太字の印にしない（依頼の例）", () => {
    expect(splitInline("呼び出しで `**辞書` と書くと，**キーワード引数**に展開されます。")).toEqual([
      { text: "呼び出しで ", bold: false, code: false },
      { text: "**辞書", bold: false, code: true },
      { text: " と書くと，", bold: false, code: false },
      { text: "キーワード引数", bold: true, code: false },
      { text: "に展開されます。", bold: false, code: false },
    ]);
  });

  it("コードの中の * や `*args`・`**kw` が並んでも、太字の組がずれない", () => {
    expect(show(splitInline("あまった 5 は `*args` に**タプル (5,)** として入り，d=7 だけが `**kw` に入ります。"))).toBe(
      "あまった 5 は |`*args`| に|**タプル (5,)**| として入り，d=7 だけが |`**kw`| に入ります。",
    );
  });

  it("太字の中のコードは、太字のコードになる", () => {
    expect(splitInline("元の例外が **`__cause__` 属性**に入ります。")).toEqual([
      { text: "元の例外が ", bold: false, code: false },
      { text: "__cause__", bold: true, code: true },
      { text: " 属性", bold: true, code: false },
      { text: "に入ります。", bold: false, code: false },
    ]);
  });

  it("閉じていないバッククォート・組にならない ** は、ふつうの文字のまま", () => {
    expect(splitInline("記号 ` だけ")).toEqual([{ text: "記号 ` だけ", bold: false, code: false }]);
    expect(show(splitInline("**A** と **B"))).toBe("**A**| と **B");
    // コードの中の ** は数えないので、外の ** が1つだけなら太字にならない
    expect(show(splitInline("`a ** b` と ** だけ"))).toBe("`a ** b`| と ** だけ");
  });

  it("飾りのない文・空の文", () => {
    expect(splitInline("飾りなし")).toEqual([{ text: "飾りなし", bold: false, code: false }]);
    expect(splitInline("")).toEqual([]);
  });
});

/*
  ■ バッククォートのない文では splitBold と同じ（ほかの試験の画面を変えない）
    API に同梱した問題のファイル（apps/api/src/content/*-pool.json）の解説の文を全部取り出し、
    バッククォートのない文は、splitInline の結果から code を外したものが splitBold の結果と同じになることを確かめる。
    あわせて、Python 3 実践試験（pyj）より前の試験の解説にバッククォートがないこと（見た目が変わらないこと）も確かめる。
*/
const CONTENT_DIR = path.resolve(__dirname, "../../../apps/api/src/content");

/**
 * 解説の部品の並びから、文をすべて取り出す。
 *
 * @param expl 解説の部品の並び
 * @returns 文の並び
 */
function textsOf(expl: readonly CertExplBlock[]): string[] {
  return expl.flatMap((b) => {
    switch (b.t) {
      case "ul":
        return b.items;
      case "table":
        return [...b.head, ...b.rows.flat(), b.caption ?? ""];
      case "flow":
        return [...b.steps, b.caption ?? ""];
      case "nest":
        return [...b.items, b.caption ?? ""];
      case "terms":
        return [b.title ?? "", ...b.items.flatMap((it) => [it.term, it.desc])];
      case "seq":
        return [...b.actors, ...b.steps.map((s) => s.text), b.caption ?? ""];
      case "code":
        return [b.caption ?? ""];
      default:
        return [b.text];
    }
  });
}

/**
 * 試験の ID → その試験の解説の文（解説・選択肢ごとの説明・部品の文）。
 * 読むのは、この形（cert-core の PoolFile）の試験のファイルだけ（content/ には、形の違う AWS AI などのファイルもある）。
 */
const TEXTS: Record<string, string[]> = Object.fromEntries(
  EXAM_IDS.filter((exam) => readdirSync(CONTENT_DIR).includes(`${exam}-pool.json`)).map((exam) => {
    const pool = JSON.parse(readFileSync(path.join(CONTENT_DIR, `${exam}-pool.json`), "utf8")) as PoolFile;
    const texts = Object.values(pool.questions).flatMap((q) => [q.explanation, ...q.choiceNotes.map(([, n]) => n), ...textsOf(q.expl ?? [])]);
    return [exam, texts.filter((t) => t.length > 0)];
  }),
);

describe("バッククォートのない文では splitBold と同じ", () => {
  it("同梱した問題のファイルが読める", () => {
    expect(Object.keys(TEXTS)).toEqual(expect.arrayContaining(["clf", "saa", "aib", "sc", "gk", "pyj"]));
  });

  for (const [exam, texts] of Object.entries(TEXTS)) {
    it(`${exam}：バッククォートのない文は、splitBold と同じ切れ方`, () => {
      for (const t of texts.filter((x) => !x.includes("`"))) {
        expect(
          splitInline(t).map(({ text, bold }) => ({ text, bold })),
          t,
        ).toEqual(splitBold(t));
      }
    });
  }

  it("Python 3 実践試験より前の試験（clf・saa・aib・sc・gk）の解説には、バッククォートがない（見た目が変わらない）", () => {
    for (const exam of ["clf", "saa", "aib", "sc", "gk"]) {
      expect(TEXTS[exam].filter((t) => t.includes("`")), exam).toEqual([]);
    }
  });

  it("Python 3 実践試験の解説のバッククォートは、すべて組になっていて、コードの切れとして取り出せる", () => {
    const withCode = TEXTS.pyj.filter((t) => t.includes("`"));
    expect(withCode.length).toBeGreaterThan(0);
    for (const t of withCode) {
      const parts = splitInline(t);
      expect(parts.some((p) => p.code), t).toBe(true);
      // コードの外にバッククォートが残っていない（閉じていない印がない）
      expect(parts.filter((p) => !p.code).some((p) => p.text.includes("`")), t).toBe(false);
    }
  });
});
