"use client";
/*
  ================================================================
  PseudoToPython：擬似言語を Python に訳して見せる欄（2026-12-13 開発者の決定「擬似言語 → Python の変換」）
  ================================================================
  「擬似言語を書いて実行」のタブで、いま欄にあるプログラムを Python に訳して表示します。
  ふだん Python を書いている人が、科目B のプログラムを読み慣れた形で読み直せるようにするためです。
  （逆向きの「Python から訳す」は PythonTranslator.tsx）

  ■ しくみ
    ・翻訳は shared/pseudo2py の translatePseudo（ブラウザの中で、決まった規則で置き換えるだけ）。
      プログラムはサーバーに送らず、訳した Python も実行しません（文字として見せるだけ）。
    ・「Python に訳す」を押したときだけ訳します。1文字書くたびに訳すと、書きかけの文法の誤りが
      ずっと出続けて読みにくいためです。訳したあとにプログラムを書き換えたら「古い訳」だと知らせます。
    ・Python の各行の左に、もとの擬似言語の行番号（「←擬 3」）を出します。対応する行がない行（補った関数など）は空けます。
    ・表示は React の文字として出し、dangerouslySetInnerHTML は使いません（CLAUDE.md の「絶対に守るルール」7 と同じ考え）。
*/

import { useState } from "react";

import { translatePseudo, type TranslatePseudoResult } from "../../../shared/pseudo2py";

import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";

/** 1回の翻訳の記録（結果と、そのとき訳したプログラム・設定） */
type Translation = { source: string; arrayBase: 0 | 1; result: TranslatePseudoResult };

/**
 * 擬似言語を Python に訳す欄。
 *
 * @param props.source いま欄にある擬似言語のプログラム
 * @param props.arrayBase 配列の要素番号の始まり（1 か 0）。実行と同じ設定で訳す
 * @param props.headingId 見出しの id（ページの中で重ならないものを親から渡す）
 */
export function PseudoToPython({ source, arrayBase, headingId }: { source: string; arrayBase: 0 | 1; headingId: string }) {
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [copied, setCopied] = useState(false);

  // 訳したあとに、プログラムか設定を変えたかどうか（変えていたら「古い訳」と知らせる）
  const isStale = translation !== null && (translation.source !== source || translation.arrayBase !== arrayBase);

  /** 「Python に訳す」を押したとき：いまのプログラムを訳す */
  function translate() {
    setTranslation({ source, arrayBase, result: translatePseudo(source, { arrayBase }) });
    setCopied(false);
  }

  /**
   * 「コピーする」を押したとき：訳した Python をクリップボードに入れる。
   * 使えない環境（古いブラウザ・許可がない）では何もしない（画面の文字を選んでコピーできるので困らない）。
   */
  async function copy(python: string) {
    try {
      await navigator.clipboard.writeText(python);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const result = translation?.result;

  return (
    <Card as="section" aria-labelledby={headingId} data-testid="pseudo-to-python">
      <h2 id={headingId} className="section-title mb-2">
        Python に訳す
      </h2>
      <p className="mb-3 text-sm">
        上の擬似言語を、同じ動きの Python に訳します（配列の要素番号の始まりは、上の設定に合わせます）。
        Python で読み直したり、手元の Python で動かして確かめたりするのに使えます。
      </p>
      <Button variant="secondary" onClick={translate} disabled={source.trim() === ""}>
        Python に訳す
      </Button>

      {result && (
        <div className="mt-4 space-y-3">
          {isStale && (
            <Notice kind="warning" title="訳したあとに、プログラムか設定が変わりました">
              <p>もう一度「Python に訳す」を押すと、いまのプログラムで訳し直します。</p>
            </Notice>
          )}
          {!result.ok ? (
            <Notice kind="error" title="訳せませんでした" data-testid="pseudo-to-python-error">
              {result.errors.map((e, i) => (
                <p key={i} className="break-words">
                  {e.message}
                </p>
              ))}
            </Notice>
          ) : (
            <>
              {/* overflow-x-auto ＝ 長い行は、ページ全体ではなくこの枠の中で横にスクロールする（スマホ幅ではみ出さないように） */}
              <pre
                className="overflow-x-auto rounded-md border border-line bg-paper p-3 font-mono text-sm leading-6"
                data-testid="pseudo-to-python-code"
              >
                {result.python.split("\n").map((line, i) => {
                  const from = result.lineMap[i] ?? 0;
                  return (
                    <div key={i} className="flex">
                      {/* もとの擬似言語の行番号。コピーしたときに入らないよう select-none、読み上げでは飛ばす */}
                      <span aria-hidden="true" className="mr-3 inline-block w-12 shrink-0 text-right text-xs text-sub select-none">
                        {from > 0 ? `←擬 ${from}` : ""}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  );
                })}
              </pre>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" className="text-sm" onClick={() => copy(result.python)}>
                  Python をコピーする
                </Button>
                {/* role="status" ＝ 「コピーしました」を読み上げソフトに伝える */}
                <span role="status" className="text-sm">
                  {copied ? "コピーしました。" : ""}
                </span>
              </div>
              {result.notes.length > 0 && (
                <div>
                  <h3 className="font-bold">訳すときに補ったこと</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-6 text-sm">
                    {result.notes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-xs text-sub">
                途中でエラーになるプログラム（範囲の外の要素番号など）や、実数の細かい誤差では、Python で動かした結果が
                この画面の実行と変わることがあります。
              </p>
            </>
          )}
        </div>
      )}
    </Card>
  );
}
