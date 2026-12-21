"use client";
/*
  ================================================================
  RunProgramLink：解説の中の「このプログラムを動かす」のリンク（2026-12-13 開発者の決定）
  ================================================================
  押すと、その問題のプログラムを入れた状態で /playground（擬似言語を動かす画面）を新しいタブで開きます。
  解説を読みながら、自分で値を変えて動かし、トレース表で確かめられるようにするためです。

  ・プログラムの受け渡しは src/lib/playground-import.ts（localStorage に1回だけ置く）。
  ・新しいタブで開くのは、結果の画面（模擬試験の20問の解説など）を閉じずに戻れるようにするためです。
  ・この部品は、解説（採点のあと）の中にだけ置きます。渡すのは問題文のプログラムだけで、空欄は答えで埋めません。
  ・"use client" ＝ ブラウザで動く部品の印。押したときに localStorage に書くので、ブラウザで動かす必要があります。
*/

// withBasePath ＝ 住所の頭（/fe）を付ける関数。ふつうの <a> には Next.js が頭を付けないため（2026-12-21）
import { withBasePath } from "@study-shiken/ui/base-path";

import { programFromBlocks, saveImport } from "@/lib/playground-import";
import type { Block } from "@/types/question";

/**
 * 「このプログラムを動かす」のリンク。プログラム（code の部品）がない問題では何も出さない。
 *
 * @param props.questionId 問題の ID（/playground で「問題 alg-0123 のプログラム」と出すため）
 * @param props.blocks 問題文の部品
 * @returns リンクと短い説明。プログラムがなければ null
 */
export function RunProgramLink({ questionId, blocks }: { questionId: string; blocks: readonly Block[] }) {
  const program = programFromBlocks(blocks);
  if (program === null) return null;

  return (
    <p className="mt-4 text-sm" data-testid="run-program">
      {/*
        ふつうのリンク（<a>）にして、押したときにだけプログラムを置く。
        ボタンにしないのは、キーボード・中クリック・長押しなど、リンクとしてのふつうの操作ができるようにするためです。
        rel="noopener" ＝ 開いたタブから、この画面を操作できないようにする（新しいタブで開くときの決まり）。
      */}
      <a
        href={withBasePath("/playground")}
        target="_blank"
        rel="noopener"
        onClick={() => saveImport({ questionId, ...program })}
        className="font-bold text-navy underline"
      >
        このプログラムを「擬似言語を動かす」で実行する（新しいタブ）
      </a>
      <br />
      {program.hasBlanks
        ? "空欄は［a］のように残してあります。選んだ答えに書き換えて実行すると、トレース表で動きを確かめられます。"
        : "値を変えて実行すると、トレース表で動きを確かめられます。"}
    </p>
  );
}
