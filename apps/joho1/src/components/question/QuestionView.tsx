/*
  ================================================================
  QuestionView：問題文（問題冊子の1問分）を表示する部品
  ================================================================
  問題文の部品（packages/joho1-core/src/types.ts の Block）を、上から順に、種類に合った形で並べます。

    h       … 小見出し（「問1」など）
    p       … 段落
    talk    … 会話文（話し手の名前を左に）
    ul      … 箇条書き
    table   … 表（横に長いときは表の中だけ横に動かせる。中身の短い列は折り返さず中央に。
              共通のルール packages/ui/src/table-layout.ts。2026-12-03）
    program … プログラム（ProgramView）
    group   … 解答群（⓪①②…。マークは解答欄〈AnswerSheet〉でする）

  正解・解説は、ここには来ません（画面に届くのは問題文だけ。CLAUDE.md の「絶対に守るルール」1）。
  "use client" を付けていないので、サーバー側の部品からも、ブラウザ側の部品からも使えます。
*/

import { CHOICE_LABELS, type Block, type PublicQuestion } from "@study-shiken/joho1-core/types";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";

import { InlineText } from "@/components/question/InlineText";
import { ProgramView } from "@/components/question/ProgramView";

/**
 * 問題文の部品1つを表示する。
 *
 * @param props.block 部品
 */
function BlockView({ block }: { block: Block }) {
  switch (block.t) {
    case "h":
      return <h3 className="mt-2 border-l-4 border-navy pl-2 font-bold text-navy">{block.text}</h3>;
    case "p":
      return (
        <p className="leading-loose">
          <InlineText text={block.text} />
        </p>
      );
    case "talk":
      return (
        // 会話文：話し手の名前を左に出し、文はその右で折り返す
        <p className="flex gap-3 leading-loose">
          <span className="shrink-0 font-bold text-navy">{block.speaker}：</span>
          <span className="min-w-0">
            <InlineText text={block.text} />
          </span>
        </p>
      );
    case "ul":
      return (
        <ul className="space-y-1 pl-2 leading-loose">
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );
    case "table": {
      // 列ごとの並べ方（短い列は折り返さず・中央、文の列は左寄せ。packages/ui/src/table-layout.ts）
      const layout = analyzeTable(block.head, block.rows);
      return (
        <figure>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {block.head.map((h, i) => (
                    <th key={i} scope="col" className={`border border-line bg-bg px-2 py-1 font-bold ${headCellClass(layout, i, h)}`}>
                      <InlineText text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className={`border border-line px-2 py-1 ${bodyCellClass(layout, j, cell)}`}>
                        <InlineText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption className="mt-1 text-center text-sm text-sub">{block.caption}</figcaption>}
        </figure>
      );
    }
    case "program":
      return <ProgramView lines={block.lines} caption={block.caption} />;
    case "group":
      return (
        // 解答群：本番の問題冊子と同じく、⓪①②… の記号つきで並べる（ここではマークしない）
        <div className="rounded-md border border-line p-3" data-testid="choice-group">
          {block.title && <p className="mb-2 text-sm font-bold text-sub">{block.title}</p>}
          <ul className="space-y-1.5">
            {block.choices.map((c, i) => (
              <li key={i} className="flex gap-2 leading-relaxed">
                <span className="shrink-0 font-bold">{CHOICE_LABELS[i]}</span>
                <span className="min-w-0 break-words">
                  <InlineText text={c} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
  }
}

/**
 * 問題文（1問分）を表示する。
 *
 * @param props.question 画面に送られた問題（正解は入っていない）
 */
export function QuestionView({ question }: { question: PublicQuestion }) {
  return (
    <div className="space-y-4" data-testid="question-body">
      {question.blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}
