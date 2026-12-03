/*
  ================================================================
  ChoicesView：解答群（①〜の選択肢）を表示する
  ================================================================
  共通テストの問題冊子と同じく、選択肢は「記号と文の並び」か「組合せの表」で見せます（packages/bio-core/src/types.ts の ChoiceList）。
  選ぶ操作は、この下に出すマークの欄（ExamRunner の MarkRow）で行います。
  結果の画面では、正解の選択肢とあなたの解答に印を付けます（色だけでなく文字でも示す）。
  状態を持たないので、サーバーでもブラウザでも使える部品です。
*/

import type { ChoiceList } from "@study-shiken/bio-core/types";
import { choiceSymbol } from "@study-shiken/bio-core/symbols";
import { analyzeTable } from "@study-shiken/ui/table-layout";

import { Inline } from "@/components/BlockView";

/**
 * 選択肢の印（結果の画面だけ）。
 *
 * @param props.correct 正解の選択肢か
 * @param props.picked あなたが選んだ選択肢か
 */
function Marks({ correct, picked }: { correct: boolean; picked: boolean }) {
  return (
    <>
      {correct && <span className="ml-1 font-bold text-ok">（正解）</span>}
      {picked && <span className="ml-1 font-bold text-sel">（あなたの解答）</span>}
    </>
  );
}

/**
 * 解答群。
 *
 * @param props.choices 解答群
 * @param props.answer 正解の選択肢の番号（結果の画面だけ）
 * @param props.picked 選んだ選択肢の番号（結果の画面だけ）
 */
export function ChoicesView({ choices, answer, picked }: { choices: ChoiceList; answer?: readonly number[]; picked?: readonly (number | null)[] }) {
  const isAns = (i: number) => !!answer?.includes(i);
  const isPicked = (i: number) => !!picked?.includes(i);
  if (choices.t === "list") {
    return (
      <ol className="space-y-1.5" data-testid="choices">
        {choices.items.map((c, i) => (
          <li key={i} className={`flex gap-2 ${isAns(i) ? "font-bold text-ok" : ""}`}>
            <span className="shrink-0 font-bold">{choiceSymbol(i)}</span>
            <span className="min-w-0 break-words">
              <Inline text={c} />
              <Marks correct={isAns(i)} picked={isPicked(i)} />
            </span>
          </li>
        ))}
      </ol>
    );
  }
  /*
    組合せの表：1行が1つの選択肢。左の列に記号。
    問題冊子と同じく、どのマスも左右・上下の中央にそろえる。
    さらに、中身の短い列（「正しい」「+」など）は折り返さない（見出しが「は／たらき」のように1文字ずつ折れないように）。
    長い文の入る列（「雨で表土が流失し，…」など）は、はみ出さないよう折り返してよい。
    短い列かどうかは、ほかの表と同じ共通のルール（packages/ui/src/table-layout.ts。2026-12-03）で決める
  */
  const layout = analyzeTable(choices.head, choices.rows);
  /** 列 j が折り返さない列（短い列・名前の列）なら whitespace-nowrap */
  const wrapClass = (j: number) => (layout.kinds[j] === "text" ? "" : "whitespace-nowrap");
  return (
    <div className="overflow-x-auto" data-testid="choices">
      <table className="border-collapse text-sm">
        <thead>
          <tr>
            <th scope="col" className="border border-line bg-bg px-2 py-1 text-center align-middle whitespace-nowrap">
              <span className="sr-only">選択肢</span>
            </th>
            {choices.head.map((h, i) => (
              <th key={i} scope="col" className={`border border-line bg-bg px-3 py-1 text-center align-middle font-bold ${wrapClass(i)}`}>
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {choices.rows.map((row, i) => (
            <tr key={i} className={isAns(i) ? "font-bold text-ok" : ""}>
              <th scope="row" className="border border-line bg-paper px-2 py-1 text-center align-middle font-bold whitespace-nowrap">
                {choiceSymbol(i)}
                <Marks correct={isAns(i)} picked={isPicked(i)} />
              </th>
              {row.map((cell, j) => (
                <td key={j} className={`border border-line bg-paper px-3 py-1 text-center align-middle ${wrapClass(j)}`}>
                  <Inline text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
