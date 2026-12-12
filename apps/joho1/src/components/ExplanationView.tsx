/*
  ================================================================
  ExplanationView：情報Ⅰの解説を、見出し・表・図・プログラム・トレース表で表示する部品
  ================================================================
  解説のデータは「部品（ブロック）の並び」です（packages/joho1-core/src/explanation.ts）。
  この部品は、並びを先頭から1つずつ、種類に合った HTML にして並べます。
  AWS AI のアプリの同じ名前の部品（apps/aif/src/components/ExplanationView.tsx）をもとに、
  プログラム・トレース表・計算の段階・選択肢ごとの理由を足しました。

  ■ 安全のために
    文字は、すべて React に書き出してもらいます（InlineText。< や > は自動で無害な文字になる）。
    HTML の文字列を流し込む dangerouslySetInnerHTML は使いません。

  ■ 図の描き方
    流れの図（flow）と入れ子の図（nest）は、SVG ではなく、四角い枠（div）と矢印の文字（→・↓）で描きます。
    文字が長くても枠の中で折り返すので、スマホの幅でもはみ出しません（表とプログラムは、その枠の中だけ横に動かせる）。

  ■ 表の列の並べ方（2026-12-03）
    中身の短い列（選択肢・判定など）が「判／定」と1文字ずつ折れたり、「〇」「×」がマスの左に寄ったりしないよう、
    共通のルール（packages/ui/src/table-layout.ts）で列ごとに並べ方を決めます（短い列は折り返さず・中央、文の列は左寄せ）。
    トレース表は、数字の桁をそろえるための右寄せ（等幅）のままにします（意図のある並べ方なので、このルールは当てない）。

  ■ 置く場所（2026-12-01 UI の見直し）
    答え合わせ（GradedDetail.tsx）の「解説」の見出しの下の、薄い色の枠（bg-[#f6f8fb]）の中に置きます。
    表・図・プログラム・計算の段階は白い地（bg-paper）にして、枠の色の上でも、線や文字がくっきり読めるようにしています。
*/

import type { ExplBlock } from "@study-shiken/joho1-core/explanation";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";

import { InlineText } from "@/components/question/InlineText";
import { ProgramView } from "@/components/question/ProgramView";

/** 図の下の説明（ある図だけ） */
function Caption({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <figcaption className="mt-1 text-center text-xs text-sub">
      <InlineText text={text} />
    </figcaption>
  );
}

/**
 * 表（ふつうの表とトレース表で共通）。
 *
 * @param props.head 見出し
 * @param props.rows 行
 * @param props.mono 等幅のフォントにするか（トレース表は、数字の桁をそろえて読みやすくするため）
 */
function Grid({ head, rows, mono }: { head: string[]; rows: string[][]; mono?: boolean }) {
  // 列ごとの並べ方（短い列は折り返さず・中央。packages/ui/src/table-layout.ts）。トレース表（mono）は右寄せのまま
  const layout = analyzeTable(head, rows);
  return (
    <div className="overflow-x-auto">
      {/* bg-paper ＝ 白い地（解説の薄い色の枠の中でも、表のマス目が読みやすいように） */}
      <table className={`w-full border-collapse bg-paper text-sm ${mono ? "font-code text-left tabular-nums" : ""}`}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className={`border border-line bg-bg px-2 py-1 font-bold whitespace-nowrap ${mono ? "" : headCellClass(layout, i, h)}`}
              >
                <InlineText text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`border border-line px-2 py-1 ${mono ? "text-right align-top" : bodyCellClass(layout, j, cell)}`}
                >
                  <InlineText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 入れ子の図。items[0] をいちばん外側の枠にして、後ろの項目ほど内側に入れる（自分自身を呼び出す「再帰」で描く）。
 *
 * @param items まだ描いていない項目（先頭が今の枠）
 * @param depth 今の深さ（深いほど背景を濃くする）
 */
function NestBox({ items, depth }: { items: string[]; depth: number }) {
  const [head, ...rest] = items;
  // 深さごとの背景の色（Tailwind のクラスは、文字をつなげて作ると読み込まれないので、そのまま並べる）
  const shades = ["bg-paper", "bg-bg", "bg-sel/10", "bg-sel/20", "bg-sel/30"];
  return (
    <div className={`rounded-md border-2 border-navy/40 p-2 ${shades[depth] ?? shades[shades.length - 1]}`}>
      <p className="mb-1 font-bold text-navy">
        <InlineText text={head} />
      </p>
      {rest.length > 0 && <NestBox items={rest} depth={depth + 1} />}
    </div>
  );
}

/**
 * 解説の部品1つを表示する。
 *
 * @param block 解説の部品
 */
function Block({ block }: { block: ExplBlock }) {
  switch (block.t) {
    case "h":
      return (
        <h4 className="border-l-4 border-navy pl-2 text-sm font-bold text-navy">
          <InlineText text={block.text} />
        </h4>
      );
    case "p":
      return (
        <p className="leading-relaxed">
          <InlineText text={block.text} />
        </p>
      );
    case "point":
      return (
        <p className="rounded-md border border-accent/60 bg-accent/10 p-3 leading-relaxed max-sm:p-2.5">
          <span className="mr-1 font-bold text-navy">ポイント</span>
          <InlineText text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <figure>
          <Grid head={block.head} rows={block.rows} />
          <Caption text={block.caption} />
        </figure>
      );
    case "trace":
      return (
        <figure data-testid="trace-table">
          <Grid head={block.head} rows={block.rows} mono />
          <Caption text={block.caption ?? "トレース表"} />
        </figure>
      );
    case "program":
      return <ProgramView lines={block.lines} caption={block.caption} mark={block.mark} />;
    case "calc":
      return (
        <figure>
          {/* 計算の段階：1段ずつ番号を付けて、上から順に読めるようにする */}
          <ol className="space-y-1 rounded-md border border-line bg-paper p-3">
            {block.steps.map((s, i) => (
              <li key={i} className="flex gap-2 leading-relaxed">
                <span className="shrink-0 font-bold text-navy tabular-nums">{i + 1}.</span>
                <span className="min-w-0">
                  <InlineText text={s} />
                </span>
              </li>
            ))}
          </ol>
          <Caption text={block.caption} />
        </figure>
      );
    case "why":
      return (
        <dl className="space-y-1.5">
          {block.items.map(([label, text]) => (
            <div key={label} className="flex gap-2 leading-relaxed">
              <dt className="shrink-0 font-bold">{label}</dt>
              <dd className="min-w-0">
                <InlineText text={text} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case "flow":
      return (
        <figure>
          {/* スマホの幅では縦に（↓）、640px 以上では横に（→）並べる */}
          <ol className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center">
            {block.steps.map((step, i) => (
              <li key={i} className="flex flex-col items-center gap-1 sm:flex-1 sm:flex-row">
                <span className="w-full rounded-md border-2 border-navy/40 bg-paper px-2 py-2 text-center text-sm">
                  <InlineText text={step} />
                </span>
                {i < block.steps.length - 1 && (
                  <span aria-hidden="true" className="font-bold text-navy">
                    <span className="sm:hidden">↓</span>
                    <span className="hidden sm:inline">→</span>
                  </span>
                )}
              </li>
            ))}
          </ol>
          <Caption text={block.caption} />
        </figure>
      );
    case "nest":
      return (
        <figure>
          <NestBox items={block.items} depth={0} />
          <Caption text={block.caption} />
        </figure>
      );
  }
}

/**
 * 解説の部品の並びを表示する。
 *
 * @param expl 解説の部品の並び（採点の結果の expl）
 */
export function ExplanationView({ expl }: { expl: ExplBlock[] }) {
  return (
    <div className="space-y-3" data-testid="explanation">
      {expl.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}
